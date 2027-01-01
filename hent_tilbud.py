import argparse
import http.client
import json
import os
import re
import urllib.request
from datetime import datetime, timezone
from urllib.error import HTTPError, URLError
from urllib.parse import urlparse

MCP_URL = "https://etilbudsavis.dk/mcp"
USER_AGENT = "Indkoebsapp/2.0"

# Kæder vi henter ugens tilbudsavis for
KAEDER = [
    "REMA 1000",
    "Netto",
    "Lidl",
]

# Rækkefølge + mapping fra eTilbudsavis `department` -> danske gang-navne i appen
DEPARTMENT_TIL_GANG = [
    ("fruits-and-vegetables", "Frugt & grønt"),
    ("bread-and-cakes", "Brød & kager"),
    ("dairy-and-cold", "Kølevarer & mejeri"),
    ("cold-cuts", "Kølevarer & mejeri"),
    ("meat-and-fish", "Kød, fisk & fjerkræ"),
    ("frozen", "Frost"),
    ("colonial", "Kolonial & tørvarer"),
    ("snacks-and-candies", "Kolonial & tørvarer"),
    ("beverages", "Drikkevarer"),
    ("household", "Husholdning & personlig pleje"),
    ("beauty", "Husholdning & personlig pleje"),
    ("pharmacy", "Husholdning & personlig pleje"),
    ("baby", "Husholdning & personlig pleje"),
    ("animal", "Øvrige"),
    ("home", "Øvrige"),
    ("garden", "Øvrige"),
    ("electronics", "Øvrige"),
    ("apparel", "Øvrige"),
    ("sports", "Øvrige"),
    ("do-it-yourself", "Øvrige"),
    ("outdoor", "Øvrige"),
    ("entertainment", "Øvrige"),
    ("automotive", "Øvrige"),
]

# Filtrering af langtidskampagner og rene nonfood-/temakataloger
FRAVALGTE_AVISTITLER = ("fast lav pris", "nonfood")
MAKS_AVIS_DAGE = 14

# Regex til udtræk af pakkestørrelse/enhed fra description (fx "400 g", "10 stk.", "6 x 33 cl", "485-950 g")
ENHED_REGEX = re.compile(
    r"(?<!maks\. )(?<!max\. )(?<!maks )(?<!max )"
    r"(?:(?:\d+\s*[x×]\s*)?\d+(?:[.,]\d+)?(?:\s*-\s*\d+(?:[.,]\d+)?)?\s*"
    r"(?:kg|g|ml|cl|dl|liter|l|stk\.?|pk\.?|ruller?|kapsler|breve|poser?|bdt\.?|bundt))\b",
    re.IGNORECASE,
)


def mcp_kald(req_id, tool_name, arguments):
    """Kalder eTilbudsavis MCP via http.client (håndterer manglende chunk-framing)."""
    parsed = urlparse(MCP_URL)
    conn = http.client.HTTPSConnection(parsed.hostname, parsed.port or 443, timeout=30)
    payload = {
        "jsonrpc": "2.0",
        "id": req_id,
        "method": "tools/call",
        "params": {
            "name": tool_name,
            "arguments": arguments,
        },
    }
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json, text/event-stream",
        "Accept-Encoding": "identity",
        "Connection": "close",
        "User-Agent": USER_AGENT,
    }
    try:
        conn.request("POST", parsed.path, body=json.dumps(payload).encode("utf-8"), headers=headers)
        resp = conn.getresponse()
        raw = resp.fp.read() if resp.chunked else resp.read()
    finally:
        conn.close()

    if resp.status >= 400:
        raise RuntimeError(f"eTilbudsavis MCP returnerede HTTP {resp.status} ved {tool_name}")

    data = json.loads(raw.decode("utf-8", errors="replace"))
    if "error" in data:
        raise RuntimeError(f"MCP-fejl ved {tool_name}: {data['error']}")

    result = data.get("result", {})
    if "structuredContent" in result:
        return result["structuredContent"]
    texts = [c.get("text", "") for c in result.get("content", []) if c.get("type") == "text"]
    return json.loads(texts[0]) if texts else result


def parse_iso_dato(dato_str):
    if not dato_str:
        return None
    s = str(dato_str).strip()
    if s.endswith("Z"):
        s = s[:-1] + "+00:00"
    # Håndter +0000 uden kolon
    if len(s) >= 5 and s[-5] in ("+", "-") and ":" not in s[-5:]:
        s = s[:-2] + ":" + s[-2:]
    try:
        return datetime.fromisoformat(s)
    except ValueError:
        return None


def find_ugens_avis(butik_navn, req_id_start=1):
    """Finder ugens aktuelle tilbudsavis for en kæde via publications_list."""
    res = mcp_kald(req_id_start, "publications_list", {"query": butik_navn, "limit": 20})
    kandidater = []

    for cat in res.get("categories", []):
        for biz in cat.get("businesses", []):
            if butik_navn.lower() not in (biz.get("name") or "").lower():
                continue
            for pub in biz.get("publications", []):
                label = (pub.get("label") or "").strip()
                low = label.lower()
                if any(ord_ in low for ord_ in FRAVALGTE_AVISTITLER):
                    continue

                fra = parse_iso_dato(pub.get("validFrom"))
                til = parse_iso_dato(pub.get("validUntil"))
                varighed = (til - fra).days if (fra and til) else 7
                if varighed > MAKS_AVIS_DAGE:
                    continue

                kandidater.append((fra or datetime.max.replace(tzinfo=timezone.utc), varighed, pub))

    if not kandidater:
        return None, req_id_start + 1

    # Vælg den avis der starter tidligst (aktuel uge frem for næste uges forhåndsvisning)
    kandidater.sort(key=lambda item: (item[0], item[1]))
    return kandidater[0][2], req_id_start + 1


def udtraek_enhed(description):
    """Udtrækker pakkestørrelse/enhed (fx '400 g', '10 stk.') fra description."""
    if not description:
        return None
    for linje in str(description).splitlines():
        linje_ren = linje.strip()
        if not linje_ren:
            continue
        match = ENHED_REGEX.search(linje_ren)
        if match:
            enhed = re.sub(r"\s+", " ", match.group(0)).strip()
            return enhed.rstrip(".") if not enhed.lower().endswith(("stk.", "pk.", "bdt.")) else enhed
    return None


def beregn_foer_pris(offer, pris):
    """Returnerer førpris hvis fromPrice eller savings er angivet og højere end tilbudsprisen."""
    from_price = offer.get("fromPrice")
    if isinstance(from_price, (int, float)) and from_price > pris:
        return round(float(from_price), 2)

    savings = offer.get("savings")
    if isinstance(savings, (int, float)) and savings > 0:
        return round(float(pris) + float(savings), 2)

    return None


def hent_tilbud_for_kaede(butik_navn, req_id_start=1):
    """Henter alle tilbud i ugens avis for én kæde, mappet til danske gang-navne."""
    avis, req_id = find_ugens_avis(butik_navn, req_id_start=req_id_start)
    if not avis:
        print(f"[{butik_navn}] Fandt ingen aktiv ugeavis.")
        return [], req_id

    pub_id = avis["id"]
    pub_label = avis.get("label", pub_id)
    print(f"[{butik_navn}] Valgte avis: '{pub_label}' (id={pub_id})")

    alle_tilbud = []
    sete_ids = set()

    for department, dansk_gang in DEPARTMENT_TIL_GANG:
        offset = 0
        while True:
            res = mcp_kald(
                req_id,
                "offers_search",
                {
                    "publicationIds": [pub_id],
                    "department": department,
                    "limit": 100,
                    "offset": offset,
                },
            )
            req_id += 1

            batch = []
            for q in res.get("queries", []):
                batch.extend(q.get("offers", []))

            for item in batch:
                offer_id = item.get("id")
                if offer_id in sete_ids:
                    continue

                navn = (item.get("name") or "").strip()
                pris_val = item.get("price")
                if not navn or pris_val is None:
                    continue

                sete_ids.add(offer_id)
                pris = round(float(pris_val), 2)
                foer_pris = beregn_foer_pris(item, pris)
                enhed = udtraek_enhed(item.get("description"))
                gyldig_til = str(item.get("validUntil") or "")[:10] or None

                alle_tilbud.append(
                    {
                        "varenavn": navn,
                        "pris": pris,
                        "foer_pris": foer_pris,
                        "enhed": enhed,
                        "butik": butik_navn,
                        "gyldig_til": gyldig_til,
                        "kategori": dansk_gang,
                    }
                )

            if len(batch) < 100:
                break
            offset += 100
            if offset >= 1000:
                break

    print(f"  -> Hentede {len(alle_tilbud)} unikke tilbud for {butik_navn}.")
    return alle_tilbud, req_id


def opdater_supabase_for_kaede(supabase_url, supabase_key, butik_navn, tilbud):
    headers_supabase = {
        "apikey": supabase_key,
        "Authorization": f"Bearer {supabase_key}",
        "Content-Type": "application/json",
    }

    # 1. Ryd kun gamle tilbud for denne specifikke kæde (BR-02: kaldes kun når tilbud ikke er tom)
    encoded_butik = butik_navn.replace(" ", "%20")
    del_url = f"{supabase_url}/rest/v1/ugens_tilbud_v2?butik=eq.{encoded_butik}"
    del_req = urllib.request.Request(del_url, headers=headers_supabase, method="DELETE")
    with urllib.request.urlopen(del_req, timeout=30):
        pass

    # 2. Indsæt de nye tilbud i batches à 200 rækker
    post_url = f"{supabase_url}/rest/v1/ugens_tilbud_v2"
    for i in range(0, len(tilbud), 200):
        batch = tilbud[i : i + 200]
        body = json.dumps(batch).encode("utf-8")
        post_req = urllib.request.Request(
            post_url,
            data=body,
            headers={**headers_supabase, "Prefer": "return=minimal"},
            method="POST",
        )
        with urllib.request.urlopen(post_req, timeout=30):
            pass


def main():
    parser = argparse.ArgumentParser(description="Henter ugens tilbud fra eTilbudsavis MCP til Supabase.")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Henter og udskriver stikprøve lokalt uden at skrive til Supabase.",
    )
    args = parser.parse_args()

    supabase_url = os.environ.get("SUPABASE_URL", "").rstrip("/")
    supabase_key = os.environ.get("SUPABASE_KEY", "")

    if not args.dry_run and (not supabase_url or not supabase_key):
        raise RuntimeError("Mangler SUPABASE_URL eller SUPABASE_KEY i miljøvariablerne.")

    total = 0
    req_id = 1

    for butik_navn in KAEDER:
        tilbud, req_id = hent_tilbud_for_kaede(butik_navn, req_id_start=req_id)
        if not tilbud:
            print(f"  -> Ingen tilbud fundet for {butik_navn}, beholder evt. eksisterende data.")
            continue

        total += len(tilbud)
        if args.dry_run:
            med_enhed = sum(1 for t in tilbud if t["enhed"])
            med_foer = sum(1 for t in tilbud if t["foer_pris"] is not None)
            print(f"  -> [DRY-RUN] Med enhed: {med_enhed}/{len(tilbud)} | Med førpris: {med_foer}/{len(tilbud)}")
            print("  -> Eksempler:")
            for ex in tilbud[:5]:
                print("    ", json.dumps(ex, ensure_ascii=False))
        else:
            opdater_supabase_for_kaede(supabase_url, supabase_key, butik_navn, tilbud)

    if args.dry_run:
        print(f"\n[DRY-RUN] Færdig! Hentede i alt {total} tilbud (intet skrevet til Supabase).")
    else:
        print(f"Færdig! Supabase 'ugens_tilbud_v2' er opdateret med {total} tilbud i alt.")


if __name__ == "__main__":
    try:
        main()
    except (HTTPError, URLError, http.client.HTTPException, OSError, RuntimeError) as e:
        raise SystemExit(f"Fejl under hentning/opdatering af tilbud: {e}")

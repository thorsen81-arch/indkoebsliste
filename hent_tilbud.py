import os
import json
import urllib.request
from urllib.parse import urlencode
from urllib.error import HTTPError, URLError

SUPABASE_URL = os.environ.get("SUPABASE_URL", "").rstrip("/")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY", "")
PREJ_API_KEY = os.environ.get("PREJ_API_KEY", "")

if not SUPABASE_URL or not SUPABASE_KEY:
    raise RuntimeError("Mangler SUPABASE_URL eller SUPABASE_KEY i miljøvariablerne.")
if not PREJ_API_KEY:
    raise RuntimeError("Mangler PREJ_API_KEY i miljøvariablerne.")

HEADERS_SUPABASE = {
    "apikey": SUPABASE_KEY,
    "Authorization": f"Bearer {SUPABASE_KEY}",
    "Content-Type": "application/json",
}

# Prej chain_slug -> Navn der vises i din app
KAEDER = {
    "rema1000": "REMA 1000",
    "netto": "Netto",
    "lidl": "Lidl",
}

def hent_tilbud_for_kaede(chain_slug, butik_navn, limit=100, max_pages=10):
    """Henter alle tilbud for én kæde fra Prej API via pagination."""
    alle_tilbud = []

    for page in range(1, max_pages + 1):
        params = urlencode({"chain": chain_slug, "limit": limit, "page": page})
        url = f"https://api.prej.app/v1/offers?{params}"
        req = urllib.request.Request(
            url,
            headers={
                "Authorization": f"Bearer {PREJ_API_KEY}",
                "Accept": "application/json",
                "User-Agent": "Indkoebsapp/1.0",
            },
        )
        print(f"[{butik_navn}] Henter side {page}...")
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = json.loads(resp.read().decode("utf-8"))

        items = data.get("offers", []) if isinstance(data, dict) else []
        print(f"  -> Modtog {len(items)} varer.")

        if not items:
            break

        for item in items:
            navn = (item.get("name") or "").strip()
            pris_oere = item.get("price")
            foer_pris_oere = item.get("normal_price")
            enhed = (item.get("quantity_label") or "").strip()
            gyldig_til = item.get("offer_ends") or ""
            kategori = (item.get("brand") or "").strip()

            if navn and pris_oere is not None:
                alle_tilbud.append({
                    "varenavn": navn,
                    "pris": round(float(pris_oere) / 100, 2),
                    "foer_pris": round(float(foer_pris_oere) / 100, 2) if foer_pris_oere is not None else None,
                    "enhed": enhed or None,
                    "butik": butik_navn,
                    "gyldig_til": str(gyldig_til)[:10] if gyldig_til else None,
                    "kategori": kategori or None,
                })

        if len(items) < limit:
            break

    return alle_tilbud

def opdater_supabase_for_kaede(butik_navn, tilbud):
    # 1. Ryd kun gamle tilbud for denne specifikke kæde
    encoded_butik = butik_navn.replace(" ", "%20")
    del_url = f"{SUPABASE_URL}/rest/v1/ugens_tilbud?butik=eq.{encoded_butik}"
    del_req = urllib.request.Request(del_url, headers=HEADERS_SUPABASE, method="DELETE")
    with urllib.request.urlopen(del_req, timeout=30):
        pass

    # 2. Indsæt de nye tilbud i batches à 200 rækker
    post_url = f"{SUPABASE_URL}/rest/v1/ugens_tilbud"
    for i in range(0, len(tilbud), 200):
        batch = tilbud[i : i + 200]
        body = json.dumps(batch).encode("utf-8")
        post_req = urllib.request.Request(
            post_url,
            data=body,
            headers={**HEADERS_SUPABASE, "Prefer": "return=minimal"},
            method="POST",
        )
        with urllib.request.urlopen(post_req, timeout=30):
            pass

def main():
    total = 0
    for chain_slug, butik_navn in KAEDER.items():
        tilbud = hent_tilbud_for_kaede(chain_slug, butik_navn)
        print(f"Fandt i alt {len(tilbud)} tilbud for {butik_navn}.")
        if tilbud:
            opdater_supabase_for_kaede(butik_navn, tilbud)
            total += len(tilbud)
        else:
            print(f"  -> Ingen tilbud fundet for {butik_navn}, beholder evt. eksisterende data.")

    print(f"Færdig! Supabase 'ugens_tilbud' er opdateret med {total} tilbud i alt.")

if __name__ == "__main__":
    try:
        main()
    except (HTTPError, URLError) as e:
        raise SystemExit(f"Netværks-/API-fejl: {e}")

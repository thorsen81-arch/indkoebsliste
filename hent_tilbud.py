import os
import json
import urllib.request
from urllib.error import HTTPError, URLError

SUPABASE_URL = os.environ.get("SUPABASE_URL", "").rstrip("/")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY", "")

if not SUPABASE_URL or not SUPABASE_KEY:
    raise RuntimeError("Mangler SUPABASE_URL eller SUPABASE_KEY i miljøvariablerne.")

HEADERS_SUPABASE = {
    "apikey": SUPABASE_KEY,
    "Authorization": f"Bearer {SUPABASE_KEY}",
    "Content-Type": "application/json",
}

def hent_rema_tilbud():
    """Henter aktuelle tilbud fra REMA 1000's webshop-feed."""
    url = "https://api.digital.rema1000.dk/api/v3/catalog/store/1/with_extra"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    tilbud = []
    items = data.get("data", []) if isinstance(data, dict) else data
    if isinstance(items, dict):
        items = items.get("products", [])

    for item in items:
        prices = item.get("prices", []) or []
        kampagne = next((p for p in prices if p.get("is_campaign")), None)
        if not kampagne:
            continue

        navn = (item.get("name") or "").strip()
        pris = kampagne.get("price")
        enhed = (item.get("underline") or "").strip()
        gyldig_til = kampagne.get("ending_at") or ""
        kategori = (item.get("department_name") or "").strip()

        if navn and pris is not None:
            tilbud.append({
                "varenavn": navn,
                "pris": float(pris),
                "enhed": enhed,
                "butik": "REMA 1000",
                "gyldig_til": str(gyldig_til)[:10] if gyldig_til else None,
                "kategori": kategori,
            })

    return tilbud

def opdater_supabase(tilbud):
    # 1. Ryd gamle REMA 1000-tilbud
    del_url = f"{SUPABASE_URL}/rest/v1/ugens_tilbud?butik=eq.REMA%201000"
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
    print("Henter REMA 1000-tilbud...")
    tilbud = hent_rema_tilbud()
    print(f"Fandt {len(tilbud)} tilbudsvarer.")
    if not tilbud:
        print("Ingen tilbud fundet – afbryder uden at slette eksisterende data.")
        return

    opdater_supabase(tilbud)
    print("Supabase-tabellen 'ugens_tilbud' er opdateret!")

if __name__ == "__main__":
    try:
        main()
    except (HTTPError, URLError) as e:
        raise SystemExit(f"Netværks-/API-fejl: {e}")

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

def hent_rema_tilbud_fra_prej(limit=100, max_pages=10):
    """Henter alle REMA 1000-tilbud fra Prej API via pagination (page=1, 2, 3...)."""
    alle_tilbud = []

    for page in range(1, max_pages + 1):
        params = urlencode({"chain": "rema1000", "limit": limit, "page": page})
        url = f"https://api.prej.app/v1/offers?{params}"
        req = urllib.request.Request(
            url,
            headers={
                "Authorization": f"Bearer {PREJ_API_KEY}",
                "Accept": "application/json",
                "User-Agent": "Indkoebsapp/1.0",
            },
        )
        print(f"Henter side {page}...")
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = json.loads(resp.read().decode("utf-8"))

        items = data.get("offers", []) if isinstance(data, dict) else []
        print(f"  -> Modtog {len(items)} varer på side {page}.")

        if not items:
            break

        for item in items:
            navn = (item.get("name") or "").strip()
            pris_oere = item.get("price")
            enhed = (item.get("quantity_label") or "").strip()
            gyldig_til = item.get("offer_ends") or ""
            kategori = (item.get("brand") or "").strip()

            if navn and pris_oere is not None:
                alle_tilbud.append({
                    "varenavn": navn,
                    "pris": round(float(pris_oere) / 100, 2),
                    "enhed": enhed or None,
                    "butik": "REMA 1000",
                    "gyldig_til": str(gyldig_til)[:10] if gyldig_til else None,
                    "kategori": kategori or None,
                })

        # Hvis vi fik færre varer end 'limit', er der ikke flere sider
        if len(items) < limit:
            break

    return alle_tilbud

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
    print("Henter alle REMA 1000-tilbud fra Prej API...")
    tilbud = hent_rema_tilbud_fra_prej()
    print(f"Fandt i alt {len(tilbud)} tilbudsvarer.")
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

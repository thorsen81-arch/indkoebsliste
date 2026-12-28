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

def hent_rema_tilbud_fra_prej():
    """Henter tilbud fra Prej API (https://api.prej.app/v1/offers) og logger strukturen."""
    # Prøv først uden chain-filter for at se det rå format og kædenavne
    url = "https://api.prej.app/v1/offers?limit=5"
    req = urllib.request.Request(
        url,
        headers={
            "Authorization": f"Bearer {PREJ_API_KEY}",
            "Accept": "application/json",
            "User-Agent": "Indkoebsapp/1.0",
        },
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        rå_tekst = resp.read().decode("utf-8")

    print("--- RÅT SVAR FRA PREJ (første 1500 tegn) ---")
    print(rå_tekst[:1500])
    print("--- SLUT PÅ RÅT SVAR ---")

    data = json.loads(rå_tekst)

    if isinstance(data, list):
        items = data
    elif isinstance(data, dict):
        items = data.get("data") or data.get("offers") or data.get("items") or []
    else:
        items = []

    tilbud = []
    for item in items:
        navn = (item.get("name") or item.get("title") or item.get("varenavn") or "").strip()
        pris = item.get("price") or item.get("offer_price") or item.get("pris")
        enhed = (item.get("unit") or item.get("size") or item.get("quantity") or item.get("enhed") or "").strip()
        gyldig_til = item.get("valid_to") or item.get("expires_at") or item.get("gyldig_til") or ""
        kategori = (item.get("category") or item.get("kategori") or "").strip()

        if navn and pris is not None:
            tilbud.append({
                "varenavn": navn,
                "pris": float(pris),
                "enhed": str(enhed) if enhed else None,
                "butik": "REMA 1000",
                "gyldig_til": str(gyldig_til)[:10] if gyldig_til else None,
                "kategori": kategori or None,
            })

    return tilbud

def main():
    print("Tester format fra Prej API...")
    tilbud = hent_rema_tilbud_fra_prej()
    print(f"Fandt {len(tilbud)} tilbudsvarer i testen.")

if __name__ == "__main__":
    try:
        main()
    except (HTTPError, URLError) as e:
        raise SystemExit(f"Netværks-/API-fejl: {e}")

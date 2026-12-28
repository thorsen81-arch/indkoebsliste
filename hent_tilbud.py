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
    """Henter aktuelle REMA 1000-tilbud fra Prej.dk API (/v1/offers)."""
    params = urlencode({"chain": "REMA 1000", "limit": 200})
    url = f"https://api.prej.dk/v1/offers?{params}"
    req = urllib.request.Request(
        url,
        headers={
            "Authorization": f"Bearer {PREJ_API_KEY}",
            "X-API-Key": PREJ_API_KEY,
            "Accept": "application/json",
            "User-Agent": "Indkoebsapp/1.0",
        },
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    # Understøt både liste direkte og {"data": [...]} / {"offers": [...]}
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
    print("Henter REMA 1000-tilbud fra Prej.dk...")
    tilbud = hent_rema_tilbud_fra_prej()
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

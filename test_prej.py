import os
import json
import urllib.request
from urllib.parse import urlencode
from urllib.error import HTTPError, URLError

PREJ_API_KEY = os.environ.get("PREJ_API_KEY", "")
if not PREJ_API_KEY:
    raise RuntimeError("Mangler PREJ_API_KEY i miljøvariablerne.")

# Bruger KUN 1 enkelt API-kald (5 tilbud fra REMA 1000) og rører IKKE Supabase
params = urlencode({"chain": "rema1000", "limit": 5, "page": 1})
url = f"https://api.prej.app/v1/offers?{params}"

req = urllib.request.Request(
    url,
    headers={
        "Authorization": f"Bearer {PREJ_API_KEY}",
        "Accept": "application/json",
        "User-Agent": "Indkoebsapp/1.0",
    },
)

try:
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read().decode("utf-8"))
except (HTTPError, URLError) as e:
    raise SystemExit(f"API-fejl: {e}")

print("=== TOP-NIVEAU NØGLER I SVARET ===")
print(list(data.keys()) if isinstance(data, dict) else type(data))

offers = data.get("offers", []) if isinstance(data, dict) else []
print(f"\nAntal varer i denne test: {len(offers)}")

if offers:
    print("\n=== ALLE FELTER PÅ FØRSTE VARE (komplet JSON) ===")
    print(json.dumps(offers[0], ensure_ascii=False, indent=2))

    # Samler unikke feltnavne på tværs af de 5 varer
    alle_felter = set()
    for o in offers:
        alle_felter.update(o.keys())
    print("\n=== ALLE TILGÆNGELIGE FELTER PÅ TVÆRS AF DE 5 VARER ===")
    print(sorted(alle_felter))

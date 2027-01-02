# Process Definition Document (PDD)

**Projektnavn:** Indkøbsapp (Version 2\)  
**Version:** 2.0  
**Dato:** 2027-01-01  
**Status:** Udkast  
**Værktøj:** Google Antigravity

---

## 1\. Formål & Afgrænsning

- **Problemstilling:** Vi bruger i dag eTilbudsavis, når vi storhandler om søndagen, og i Version 1 har vi en simpel, delt indkøbsliste i realtid med tilbud som gul bonusmarkering. Uden gruppering efter butik og sortering efter varegruppe/gang tager det dog længere tid at handle på tværs af flere butikker.  
- **Mål:** En hurtig, enkel og gratis (0 kr./md.) indkøbsapp (PWA) til hverdagen og søndagshandlen, som grupperer indkøbslisten efter butik, sorterer varer efter gang/varegruppe og undersøger eTilbudsavis MCP som supplement eller alternativ til Prej API.  
- **In-Scope (skal med i denne version):**  
  - Sikker kopi af den fungerende Version 1 (`index.html`, `style.css`, `app.js`, `manifest.json`, `hent_tilbud.py`, `.github/workflows/opdater_tilbud.yml`) i separat projektmappe (`indkoebsliste-v2`).  
  - **Gruppering efter butik:** Indkøbslisten opdeles automatisk efter butik (**REMA 1000**, **Netto**, **Lidl**), mens ikke-tilbudsvarer samles i en fælles gruppe.  
  - **Automatisk sortering efter varekategori/gang:** Varer sorteres efter formodet placering i butikken: *Frugt & grønt → Brød & kager → Kølevarer & mejeri (fx mælk, smør, yoghurt) → Kød, fisk & fjerkræ → Frost → Kolonial & tørvarer → Drikkevarer → Husholdning & personlig pleje → Øvrige / ukendt kategori*.  
  - **Skift af datakilde til eTilbudsavis MCP** (`https://etilbudsavis.dk/mcp`): Primær datakilde i `hent_tilbud.py` (via Pythons `http.client` og filtrering på ugens aktuelle avis pr. kæde), så vi får 100 % strukturerede varekategorier (`department`) uden API-nøgle. Prej API udfases.
  - **Mængdeangivelse og egne noter på varer:** Hurtig `- / +`-tæller for `antal` (minimum 1) samt mulighed for at tilføje/redigere en kort `note` pr. vare, gemt og synkroniseret i realtid i `indkoebsliste_v2`.
  - **Flere separate indkøbslister & overskrifts-rullemenu:** Rullemenu øverst med flere lister (`liste_navn`, opret, omdøb, sikker sletning) samt faste punkter til *Tilbuds info* og *Indstillinger*.
- **Out-of-Scope (skal IKKE med nu – Nice-to-have til senere versioner):**  
  - Priser på alle varer (ikke kun tilbudsvarer / normalpriser på hele sortimentet).  
  - Simpel PIN-kode ved åbning (fælles husstandskode).  
  - `standardvarer`\-tabel (historik/autoudfyldning for varer uden tilbud).  
  - Estimeret totalpris på indkøbslisten (baseret på tilbuds- og normalpriser).  
  - Stregkodescanner eller hurtige genveje til faste søndagsvarer.  
  - Lokation / nærmeste butikker ("I nærheden"-knap via GPS/OpenStreetMap).  
  - Skift mellem 'Mine Top 3' og 'Alle butikker'.

---

## 2\. Systemer, Miljø & Integrationer

| Komponent | Type / Værktøj | Formål | Autentificering / Secrets |
| :---- | :---- | :---- | :---- |
| **Datakilde (primær)** | eTilbudsavis MCP (`https://etilbudsavis.dk/mcp`) | Henter ugens aktuelle tilbudsavis fra REMA 1000, Netto og Lidl via `http.client` med `department`-kategorier | Ingen login/API-nøgle |
| **Datakilde (udfases)** | Prej API (`https://api.prej.app/v1/offers`) | Tidligere datakilde i Version 1 – udfases i Version 2 | `PREJ_API_KEY` (ikke længere nødvendig) |
| **Lagring** | Supabase (PostgreSQL \+ Realtime) | Gemmer `ugens_tilbud_v2` og live delt `indkoebsliste_v2` (Version 1-tabellerne forbliver urørte) | `SUPABASE_URL` & `SUPABASE_KEY` |
| **Frontend / Hosting** | PWA (HTML/CSS/JS) på GitHub Pages | Mobil-først web-app gemt på hjemmeskærmen | Public repo (`thorsen81-arch/indkoebsliste`) |
| **Afvikling** | GitHub Actions (`.github/workflows/opdater_tilbud.yml`) | Kører `hent_tilbud.py` automatisk i skyen | Cron: `0 5 * * 0` (søndag kl. 06:00 vinter / 07:00 sommer) |

---

## 3\. Datakontrakt (Input & Output mellem moduler)

### 3.1 Input / Rådata (`ugens_tilbud_v2` via `hent_tilbud.py`)

- **Format:** JSON-RPC fra eTilbudsavis MCP (`publications_list` + `offers_search` pr. `department`) → gemmes som rækker i Supabase (`ugens_tilbud_v2`).  
- **Felter / Kolonner:**  
  - `varenavn` (text, påkrævet – varens navn)  
  - `pris` (numeric, påkrævet – tilbudspris i kr.)  
  - `foer_pris` (numeric, valgfri – førpris i kr.)  
  - `enhed` (text, valgfri – pakkestørrelse/enhed, fx `1 l` eller `500 g`)  
  - `butik` (text, påkrævet – `REMA 1000`, `Netto` eller `Lidl`)  
  - `gyldig_til` (text, valgfri – udløbsdato `YYYY-MM-DD`)  
  - `kategori` (text, valgfri – bruges til sortering efter varegruppe/gang)

### 3.2 Analyseret output (`indkoebsliste_v2` i PWA)

- **Format:** Supabase-tabel med realtids-synkronisering mellem husstandens telefoner.  
- **Felter:**  
  - `varenavn` (text, påkrævet – varens navn)  
  - `er_tilbud` (boolean – `true` giver gul markering)  
  - `butik` (text, valgfri – til gruppering efter butik)  
  - `pris` (numeric, valgfri – tilbudspris)  
  - `foer_pris` (numeric, valgfri – førpris vist under tilbudspris)  
  - `enhed` (text, valgfri – pakkestørrelse/enhed)  
  - `liste_navn` (text, påkrævet, standard `'Liste 1'` – angiver hvilken indkøbsliste varen tilhører)  
  - `antal` (integer, standard `1`)  
  - `note` (text, valgfri – kort brugerdefineret note, fx `"modne"` eller `"uden laktose"`)  
  - `koebt` (boolean – `true` / `false` ved afkrydsning)  
  - `created_at` (timestamp, UTC)

---

## 4\. Procesflow (Step-by-Step)

1. **Start / Trigger:** GitHub Actions starter automatisk hver søndag kl. 05:00 UTC (`0 5 * * 0`) eller manuelt via `workflow_dispatch`.  
2. **Trin 1 – Dataindsamling (`hent_tilbud.py`):** Finder ugens aktuelle avis for **REMA 1000**, **Netto** og **Lidl** via eTilbudsavis MCP (`publications_list` over `http.client`, hvor langtidskampagner som Lidls *"Fast lav pris"* og nonfood-særudgivelser filtreres fra), og henter tilbud pr. `department` med pagination (maks 100 varer pr. kald). Danske gang-navne gemmes i `kategori`, pakkestørrelse udtrækkes til `enhed`, og `foer_pris` medtages hvor den findes.  
3. **Trin 2 – Opdatering af database (Supabase):** Gamle tilbud for hver kæde slettes, og nye tilbud indsættes i batches à 200 rækker i `ugens_tilbud_v2`.  
4. **Trin 3 – Søndagshandel i realtid (PWA):**  
   - Appen henter alle `ugens_tilbud_v2` ned i telefonens hukommelse én gang ved opstart (lokal søgning uden ekstra API-kald).  
   - Brugeren søger/tilføjer varer (gule tilbudsforslag eller almindelig fritekst).  
   - Indkøbslisten grupperes efter butik og sorteres efter varegruppe/gang.  
   - Afkrydsninger synkroniseres live mellem husstandens telefoner via Supabase Realtime, og "Ryd købte"-knappen fjerner købte varer.  
5. **Afslutning:** I Antigravity dokumenteres ændringer kort på dansk og testes lokalt, før noget committes eller merges til `main`.

---

## 5\. Forretningsregler & Edge Cases

- **BR-01:** Adskil hentning af tilbud fra selve indkøbsappen – frontend'en må aldrig kalde eksterne tilbuds-API'er direkte på tastetryk.  
- **BR-02:** Ved tomme svar fra API for en kæde afbrydes sletningen for den kæde, så eksisterende tilbud i `ugens_tilbud_v2` ikke går tabt.  
- **BR-03:** Dublet-tilbud – alle matchende tilbud vises, så man selv kan vælge det ønskede.  
- **BR-04:** Eksisterende HTML element-ID'er (`add-form`, `vare-input`, `tilbud-forslag`, `indkoebsliste`, `antal-var`, `ryd-btn`, `status-badge`) bevares, medmindre `app.js` opdateres tilsvarende i samme commit.  
- **BR-05:** Version 1 på `main` forbliver urørt, og Supabase-tabeller ændres ikke uden forudgående aftale og backup/bagudkompatibilitet.

---

## 6\. Fejlhåndtering

- **Netværk / API-fejl:** Indpak kald i `try / except` (`HTTPError`, `URLError`) i `hent_tilbud.py` og udskriv en læsbar fejlbesked.  
- **Manglende nøgler:** Hvis `SUPABASE_URL` eller `SUPABASE_KEY` mangler (uden `--dry-run`), stoppes scriptet kontrolleret med en tydelig fejlbesked.

---

## 7\. Sikkerhed, Git & Pakker

- **Hemmeligheder:** API-nøgler og tokens gemmes i GitHub Secrets ved sky-kørsel (og i `.env` ved lokal Python-test).  
- **`.gitignore` (kun ved Git/GitHub):** Udeluk `.env`, `data/` og `__pycache__/`.  
- **Pakker / Afhængigheder:**  
  - Python 3.11+ standardbibliotek (`os`, `re`, `sys`, `json`, `datetime`, `http.client`, `urllib.request`, `urllib.parse`, `urllib.error`) – ingen tunge eksterne pakker nødvendige i `hent_tilbud.py`.  
  - Frontend: `@supabase/supabase-js@2` via CDN i `index.html`.
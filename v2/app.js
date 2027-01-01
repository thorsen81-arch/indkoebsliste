// Dine Supabase-nøgler
const SUPABASE_URL = "https://fgbxdivotvzyexduslpg.supabase.co";
const SUPABASE_KEY = "sb_publishable_a38oSSu93mJtZPr6r8GG3g_dULEkptE";

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Version 2 tabeller (Version 1 forbliver urørt)
const TILBUD_TABEL = "ugens_tilbud_v2";
const LISTE_TABEL = "indkoebsliste_v2";

// Fast rækkefølge for butikker og butiksgange (jf. PDD.md)
const BUTIK_RAEKKFOELGE = [
  "REMA 1000",
  "Netto",
  "Lidl",
  "Øvrige / ikke-tilbudsvarer",
];

const GANG_RAEKKFOELGE = [
  "Frugt & grønt",
  "Brød & kager",
  "Kølevarer & mejeri",
  "Kød, fisk & fjerkræ",
  "Frost",
  "Kolonial & tørvarer",
  "Drikkevarer",
  "Husholdning & personlig pleje",
  "Øvrige",
];

// Let keyword-baseret fallback til fritekstvarer uden tilbud
const GANG_KEYWORDS = [
  {
    gang: "Frugt & grønt",
    ord: [
      "æble", "pære", "banan", "appelsin", "clementin", "mandarin", "citron", "lime",
      "vindrue", "jordbær", "blåbær", "hindbær", "melon", "kiwi", "mango", "avocado",
      "ananas", "blomme", "fersken", "nektarin", "tomat", "agurk", "peberfrugt", "salat",
      "iceberg", "spinat", "rucola", "kål", "spidskål", "hvidkål", "rødkål", "broccoli",
      "blomkål", "gulerod", "gulerødder", "kartoffel", "kartofler", "løg", "hvidløg",
      "porre", "selleri", "squash", "aubergine", "champignon", "svampe", "radise",
      "majs", "ærter", "bønner", "krydderurt", "persille", "dild", "basilikum", "ingefær",
      "græskar", "rødbede", "pastinak", "frugt", "grønt",
    ],
  },
  {
    gang: "Brød & kager",
    ord: [
      "brød", "rugbrød", "franskbrød", "toast", "bolle", "boller", "rundstyk", "flute",
      "baguette", "ciabatta", "focaccia", "pitabrød", "tortilla", "wrap", "burgerbolle",
      "pølsebrød", "knækbrød", "kage", "wienerbrød", "croissant", "kanelsnegl", "muffin",
      "lagkage", "kiks", "småkage", "tvebak", "bager",
    ],
  },
  {
    gang: "Kølevarer & mejeri",
    ord: [
      "mælk", "minimælk", "letmælk", "sødmælk", "skummetmælk", "kærnemælk", "kakaomælk",
      "havredrik", "mandeldrik", "fløde", "piskefløde", "madlavningsfløde", "creme fraiche",
      "yoghurt", "skyr", "ymer", "a38", "tykmælk", "smør", "kærgården", "lurpak", "bakkedal",
      "margarine", "ost", "flødeost", "hytteost", "mozzarella", "parmesan", "cheddar",
      "feta", "brie", "revet ost", "æg", "pålæg", "leverpostej", "salami", "spegepølse",
      "rullepølse", "skinke", "kalkunbryst", "kyllingepålæg", "makrel", "pålægssalat",
      "hummus", "pesto", "gær", "koldskål", "risalamande", "bacon",
    ],
  },
  {
    gang: "Kød, fisk & fjerkræ",
    ord: [
      "oksekød", "hakket", "kalvekød", "svinekød", "grisekød", "flæskesteg", "kotelet",
      "mørbrad", "ribeye", "entrecote", "bøf", "steak", "culotte", "kylling", "kalkun",
      "and", "lammekød", "pølse", "medister", "frikadelle", "kødbolle", "fisk", "laks",
      "torsk", "rødspætte", "tun", "rejer", "sild", "fiskefrikadelle", "kød", "fjerkræ",
    ],
  },
  {
    gang: "Frost",
    ord: [
      "frost", "frossen", "frosne", "is ", "flødeis", "sodavandsis", "ispind", "magnum",
      "pommes", "fritter", "pizza", "frysepizza", "forårsrulle", "lasagne", "ærter",
      "spinat", "bær", "suppe", "rundstykker", "butterdej", "fiskepinde",
    ],
  },
  {
    gang: "Drikkevarer",
    ord: [
      "vand", "danskvand", "kildevand", "sodavand", "cola", "pepsi", "fanta", "sprite",
      "faxekondi", "faxe kondi", "squash", "energidrik", "red bull", "monster", "juice",
      "æblejuice", "appelsinjuice", "saft", "saftevand", "iste", "smoothie", "øl", "pilsner",
      "classic", "ipa", "cider", "vin", "rødvin", "hvidvin", "rosé", "bobler", "champagne",
      "spiritus", "gin", "vodka", "rom", "whisky", "snaps",
    ],
  },
  {
    gang: "Husholdning & personlig pleje",
    ord: [
      "toiletpapir", "køkkenrulle", "serviet", "vaskemiddel", "skyllemiddel", "opvask",
      "opvasketabs", "sulfo", "rengøring", "wc-rens", "klorin", "affaldspose", "skraldepose",
      "frysepose", "bagepapir", "stanniol", "folie", "svamp", "klud", "tandpasta",
      "tandbørste", "shampoo", "balsam", "sæbe", "håndsæbe", "bodywash", "deodorant",
      "deo", "creme", "lotion", "barber", "vat", "bind", "tampon", "ble", "bleer",
      "vådserviet", "plaster", "panodil", "ipren", "batteri", "fyrfadslys", "stearinlys",
    ],
  },
  {
    gang: "Kolonial & tørvarer",
    ord: [
      "pasta", "spaghetti", "penne", "makaroni", "nudler", "ris", "bulgur", "couscous",
      "quinoa", "mel", "hvedemel", "havregryn", "müsli", "cornflakes", "morgenmad",
      "sukker", "flormelis", "farin", "salt", "peber", "krydderi", "olie", "olivenolie",
      "rapsolie", "eddike", "balsamico", "soja", "ketchup", "remoulade", "mayonnaise",
      "sennep", "dressing", "tomatpuré", "hakkede tomater", "flåede tomater", "passata",
      "kokosmælk", "bønner", "kikærter", "linser", "majs", "tun på dåse", "kaffe",
      "nescafe", "te", "kakao", "marmelade", "honning", "nutella", "peanutbutter",
      "chips", "popcorn", "slik", "vingummi", "lakrids", "chokolade", "nødder", "mandler",
      "rosiner", "bouillon", "fond", "bagepulver", "vanilje", "tørgær", "rasp",
    ],
  },
];

let alleTilbud = [];
let indkoebsliste = [];

// Matcher de præcise id'er fra index.html (BR-04)
const formEl = document.getElementById("add-form");
const inputEl = document.getElementById("vare-input");
const forslagEl = document.getElementById("tilbud-forslag");
const listeEl = document.getElementById("indkoebsliste");
const antalVarEl = document.getElementById("antal-var");
const rydBtn = document.getElementById("ryd-btn");
const statusBadge = document.getElementById("status-badge");

function formatPris(pris) {
  return Number(pris).toFixed(2).replace(".", ",") + " kr.";
}

function normaliserButik(butik) {
  if (!butik) return "Øvrige / ikke-tilbudsvarer";
  const ren = butik.trim();
  if (BUTIK_RAEKKFOELGE.includes(ren)) return ren;
  return "Øvrige / ikke-tilbudsvarer";
}

function gaetGangFraNavn(varenavn) {
  const tekst = ` ${(varenavn || "").toLowerCase()} `;
  for (const gruppe of GANG_KEYWORDS) {
    for (const kw of gruppe.ord) {
      if (tekst.includes(kw)) {
        return gruppe.gang;
      }
    }
  }
  return "Øvrige";
}

function findGang(item) {
  // 1. Hvis rækken selv har en gyldig kategori
  if (item.kategori && GANG_RAEKKFOELGE.includes(item.kategori)) {
    return item.kategori;
  }

  // 2. Slå op i indlæste ugens_tilbud_v2 (matcher navn + butik, derefter kun navn)
  const navnLav = (item.varenavn || "").trim().toLowerCase();
  if (navnLav && alleTilbud.length > 0) {
    const eksakt = alleTilbud.find(
      (t) =>
        (t.varenavn || "").trim().toLowerCase() === navnLav &&
        (!item.butik || t.butik === item.butik) &&
        GANG_RAEKKFOELGE.includes(t.kategori)
    );
    if (eksakt) return eksakt.kategori;
  }

  // 3. Eksakt match i STANDARD_VARER (fra standardvarer.js)
  if (navnLav && typeof STANDARD_VARER !== "undefined") {
    const std = STANDARD_VARER.find((v) => v.navn.toLowerCase() === navnLav);
    if (std && GANG_RAEKKFOELGE.includes(std.gang)) {
      return std.gang;
    }
  }

  // 4. Keyword-baseret fallback til fritekstvarer
  return gaetGangFraNavn(item.varenavn);
}

function gangIndex(gang) {
  const idx = GANG_RAEKKFOELGE.indexOf(gang);
  return idx === -1 ? GANG_RAEKKFOELGE.length - 1 : idx;
}

function butikKlasse(butikNavn) {
  if (butikNavn === "REMA 1000") return "butik-rema";
  if (butikNavn === "Netto") return "butik-netto";
  if (butikNavn === "Lidl") return "butik-lidl";
  return "butik-oevrige";
}

async function hentTilbud() {
  const { data, error } = await supabaseClient
    .from(TILBUD_TABEL)
    .select("*")
    .order("pris", { ascending: true });

  if (!error && data) {
    alleTilbud = data;
    if (statusBadge) {
      statusBadge.textContent = `${data.length} tilbud`;
      statusBadge.classList.add("ok");
    }
    // Gentegn listen, når tilbud/kategorier er indlæst
    if (indkoebsliste.length > 0) {
      tegnListe();
    }
  } else if (statusBadge) {
    statusBadge.textContent = "Fejl";
    statusBadge.classList.remove("ok");
    console.error("Fejl ved hentning af tilbud:", error);
  }
}

async function hentListe() {
  const { data, error } = await supabaseClient
    .from(LISTE_TABEL)
    .select("*")
    .order("koebt", { ascending: true })
    .order("created_at", { ascending: false });

  if (!error && data) {
    indkoebsliste = data;
    tegnListe();
  } else if (error) {
    console.error("Fejl ved hentning af indkøbsliste:", error);
  }
}

function bygVareKort(item) {
  const li = document.createElement("li");
  li.className = `vare-kort ${item.er_tilbud ? "tilbud" : ""} ${item.koebt ? "koebt" : ""}`;

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = !!item.koebt;
  checkbox.className = "vare-check";
  checkbox.setAttribute("aria-label", `Markér ${item.varenavn} som købt`);
  checkbox.addEventListener("change", () => toggleKoebt(item.id, checkbox.checked));

  const info = document.createElement("div");
  info.className = "vare-info";
  const metaDele = [];
  if (item.enhed) metaDele.push(item.enhed);
  if (item.butik && !BUTIK_RAEKKFOELGE.includes(item.butik)) {
    metaDele.push(item.butik);
  }

  info.innerHTML = `
    <div class="vare-navn">${escapeHtml(item.varenavn)}</div>
    ${metaDele.length > 0 ? `<div class="vare-meta">${escapeHtml(metaDele.join(" · "))}</div>` : ""}
  `;

  // Klik på selve teksten toggler også afkrydsning for hurtig betjening på mobil
  info.addEventListener("click", () => {
    checkbox.checked = !checkbox.checked;
    toggleKoebt(item.id, checkbox.checked);
  });

  li.appendChild(checkbox);
  li.appendChild(info);

  if (item.pris !== null && item.pris !== undefined) {
    const prisBoks = document.createElement("div");
    prisBoks.className = "pris-boks";
    prisBoks.innerHTML = `
      <span class="vare-pris">${formatPris(item.pris)}</span>
      ${item.foer_pris !== null && item.foer_pris !== undefined ? `<span class="foer-pris">Før ${formatPris(item.foer_pris)}</span>` : ""}
    `;
    li.appendChild(prisBoks);
  }

  return li;
}

function tegnListe() {
  listeEl.innerHTML = "";
  if (antalVarEl) {
    antalVarEl.textContent = indkoebsliste.length;
  }

  if (indkoebsliste.length === 0) {
    listeEl.innerHTML = `<li class="tom-tekst">Din indkøbsliste er tom.</li>`;
    return;
  }

  // Grupper varer efter butik
  const grupper = new Map();
  for (const butik of BUTIK_RAEKKFOELGE) {
    grupper.set(butik, []);
  }

  for (const item of indkoebsliste) {
    const butikGruppe = normaliserButik(item.butik);
    grupper.get(butikGruppe).push({
      ...item,
      _gang: findGang(item),
    });
  }

  // Tegn hver ikke-tom butiksgruppe i fast rækkefølge
  for (const [butikNavn, varer] of grupper.entries()) {
    if (varer.length === 0) continue;

    // Sortér: u-købte først, derefter efter gang-rækkefølge, derefter alfabetisk
    varer.sort((a, b) => {
      const koebtDiff = Number(!!a.koebt) - Number(!!b.koebt);
      if (koebtDiff !== 0) return koebtDiff;
      const gangDiff = gangIndex(a._gang) - gangIndex(b._gang);
      if (gangDiff !== 0) return gangDiff;
      return (a.varenavn || "").localeCompare(b.varenavn || "", "da");
    });

    const gruppeLi = document.createElement("li");
    gruppeLi.className = `butik-gruppe ${butikKlasse(butikNavn)}`;

    const ukobteAntal = varer.filter((v) => !v.koebt).length;
    const headerDiv = document.createElement("div");
    headerDiv.className = "butik-header";
    headerDiv.innerHTML = `
      <span class="butik-titel">${escapeHtml(butikNavn)}</span>
      <span class="butik-taeller">${ukobteAntal}/${varer.length}</span>
    `;
    gruppeLi.appendChild(headerDiv);

    const underListe = document.createElement("ul");
    underListe.className = "butik-varer";

    let senesteGang = null;
    let koebtHeaderVist = false;

    for (const item of varer) {
      if (item.koebt) {
        if (!koebtHeaderVist) {
          const koebtLabel = document.createElement("li");
          koebtLabel.className = "gang-header gang-koebt";
          koebtLabel.textContent = "Købt";
          underListe.appendChild(koebtLabel);
          koebtHeaderVist = true;
        }
      } else if (item._gang !== senesteGang) {
        const gangLabel = document.createElement("li");
        gangLabel.className = "gang-header";
        gangLabel.textContent = item._gang;
        underListe.appendChild(gangLabel);
        senesteGang = item._gang;
      }

      underListe.appendChild(bygVareKort(item));
    }

    gruppeLi.appendChild(underListe);
    listeEl.appendChild(gruppeLi);
  }
}

function findStandardForslag(tekst, maksAntal = 8) {
  if (typeof STANDARD_VARER === "undefined" || !Array.isArray(STANDARD_VARER)) {
    return [];
  }

  const starterMed = [];
  const indeholder = [];

  for (const v of STANDARD_VARER) {
    const lav = v.navn.toLowerCase();
    if (lav.startsWith(tekst)) {
      starterMed.push(v);
    } else if (lav.includes(tekst)) {
      indeholder.push(v);
    }
  }

  starterMed.sort((a, b) => a.navn.localeCompare(b.navn, "da"));
  indeholder.sort((a, b) => a.navn.localeCompare(b.navn, "da"));

  return [...starterMed, ...indeholder].slice(0, maksAntal);
}

function visTilbudForslag(soeg) {
  const tekst = soeg.trim().toLowerCase();
  forslagEl.innerHTML = "";

  if (tekst.length < 2) {
    forslagEl.classList.add("hidden");
    return;
  }

  // 1. Gule tilbudsforslag øverst (BR-03: alle matchende dublet-tilbud vises)
  const tilbudMatches = alleTilbud
    .filter((t) => (t.varenavn || "").toLowerCase().includes(tekst))
    .slice(0, 10);

  // 2. Hvide standardvare-forslag nedenunder (starter-med prioriteret før indeholder)
  const standardMatches = findStandardForslag(tekst, 8);

  if (tilbudMatches.length === 0 && standardMatches.length === 0) {
    forslagEl.classList.add("hidden");
    return;
  }

  forslagEl.classList.remove("hidden");

  for (const t of tilbudMatches) {
    const div = document.createElement("div");
    div.className = "forslag-item";
    const metaDele = [];
    if (t.butik) metaDele.push(t.butik);
    if (t.enhed) metaDele.push(t.enhed);
    if (t.kategori) metaDele.push(t.kategori);

    div.innerHTML = `
      <div class="forslag-info">
        <div class="forslag-navn">${escapeHtml(t.varenavn)}</div>
        <div class="forslag-meta">${escapeHtml(metaDele.join(" · "))}</div>
      </div>
      <div class="pris-boks">
        <span class="forslag-pris">${formatPris(t.pris)}</span>
        ${t.foer_pris !== null && t.foer_pris !== undefined ? `<span class="foer-pris">Før ${formatPris(t.foer_pris)}</span>` : ""}
      </div>
    `;

    div.addEventListener("click", async () => {
      await tilfoejVare({
        varenavn: t.varenavn,
        er_tilbud: true,
        butik: t.butik,
        pris: t.pris,
        foer_pris: t.foer_pris,
        enhed: t.enhed,
      });
      inputEl.value = "";
      forslagEl.classList.add("hidden");
    });

    forslagEl.appendChild(div);
  }

  for (const s of standardMatches) {
    const div = document.createElement("div");
    div.className = "forslag-item standard-vare";

    div.innerHTML = `
      <div class="forslag-info">
        <div class="forslag-navn">${escapeHtml(s.navn)}</div>
        <div class="forslag-meta">${escapeHtml(s.gang)}</div>
      </div>
      <span class="standard-badge">+ Tilføj</span>
    `;

    div.addEventListener("click", async () => {
      await tilfoejVare({
        varenavn: s.navn,
        er_tilbud: false,
      });
      inputEl.value = "";
      forslagEl.classList.add("hidden");
    });

    forslagEl.appendChild(div);
  }
}

async function tilfoejVare(obj) {
  const { error } = await supabaseClient.from(LISTE_TABEL).insert([obj]);
  if (error) {
    console.error("Fejl ved tilføjelse af vare:", error);
  }
}

async function tilfoejFritekst() {
  const navn = inputEl.value.trim();
  if (!navn) return;
  await tilfoejVare({ varenavn: navn, er_tilbud: false });
  inputEl.value = "";
  forslagEl.classList.add("hidden");
}

async function toggleKoebt(id, koebt) {
  const { error } = await supabaseClient
    .from(LISTE_TABEL)
    .update({ koebt })
    .eq("id", id);
  if (error) {
    console.error("Fejl ved opdatering af vare:", error);
  }
}

async function rydKoebte() {
  const { error } = await supabaseClient
    .from(LISTE_TABEL)
    .delete()
    .eq("koebt", true);
  if (error) {
    console.error("Fejl ved rydning af købte varer:", error);
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

if (inputEl) {
  inputEl.addEventListener("input", () => visTilbudForslag(inputEl.value));
}
if (formEl) {
  formEl.addEventListener("submit", (e) => {
    e.preventDefault();
    tilfoejFritekst();
  });
}
if (rydBtn) {
  rydBtn.addEventListener("click", rydKoebte);
}

// Live-synkronisering mellem telefoner på indkoebsliste_v2
supabaseClient
  .channel("indkoebsliste-v2-changes")
  .on(
    "postgres_changes",
    { event: "*", schema: "public", table: LISTE_TABEL },
    () => hentListe()
  )
  .subscribe();

hentTilbud();
hentListe();

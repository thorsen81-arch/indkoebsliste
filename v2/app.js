// Dine Supabase-nøgler
const SUPABASE_URL = "https://fgbxdivotvzyexduslpg.supabase.co";
const SUPABASE_KEY = "sb_publishable_a38oSSu93mJtZPr6r8GG3g_dULEkptE";

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Version 2 tabeller (Version 1 forbliver urørt)
const TILBUD_TABEL = "ugens_tilbud_v2";
const LISTE_TABEL = "indkoebsliste_v2";

// Flere lister (gemmes i localStorage + synkroniseres med liste_navn i Supabase)
const STANDARD_LISTER = ["Liste 1", "Liste 2", "Liste 3"];
const STORAGE_LISTER_KEY = "indkoebsliste_v2_lister";
const STORAGE_AKTIV_LISTE_KEY = "indkoebsliste_v2_aktiv_liste";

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
let alleListeVarer = [];
let mineLister = hentGemteLister();
let aktivListe = hentSidstValgteListe();
let aktivVisning = "liste"; // "liste" | "tilbuds-info" | "indstillinger"
let omdoebListeNavn = null;
let sletBekraeftListe = null;
let redigerNoteId = null;
let fritekstAntal = 1;

// Matcher de præcise id'er fra index.html (BR-04)
const formEl = document.getElementById("add-form");
const inputEl = document.getElementById("vare-input");
const inputRydBtn = document.getElementById("input-ryd-btn");
const inputAntalMinusBtn = document.getElementById("input-antal-minus");
const inputAntalPlusBtn = document.getElementById("input-antal-plus");
const inputAntalVaerdiEl = document.getElementById("input-antal-vaerdi");
const forslagEl = document.getElementById("tilbud-forslag");
const listeEl = document.getElementById("indkoebsliste");
const antalVarEl = document.getElementById("antal-var");
const rydBtn = document.getElementById("ryd-btn");
const statusBadge = document.getElementById("status-badge");

// Rullemenu & sidevisninger
const menuTriggerBtn = document.getElementById("menu-trigger");
const menuTitelEl = document.getElementById("menu-titel");
const appMenuEl = document.getElementById("app-menu");
const menuListerEl = document.getElementById("menu-lister");
const nyListeBtn = document.getElementById("ny-liste-btn");
const nyListeForm = document.getElementById("ny-liste-form");
const nyListeInput = document.getElementById("ny-liste-input");
const menuFasteBtns = document.querySelectorAll(".menu-fast-punkt");
const listeViewEl = document.getElementById("liste-view");
const tilbudsInfoViewEl = document.getElementById("tilbuds-info-view");
const indstillingerViewEl = document.getElementById("indstillinger-view");

function hentGemteLister() {
  try {
    const raw = localStorage.getItem(STORAGE_LISTER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.filter((s) => typeof s === "string" && s.trim().length > 0);
      }
    }
  } catch (e) {
    console.warn("Kunne ikke læse gemte lister fra localStorage:", e);
  }
  return [...STANDARD_LISTER];
}

function gemLister() {
  try {
    localStorage.setItem(STORAGE_LISTER_KEY, JSON.stringify(mineLister));
  } catch (e) {
    console.warn("Kunne ikke gemme lister i localStorage:", e);
  }
}

function hentSidstValgteListe() {
  try {
    const gemt = localStorage.getItem(STORAGE_AKTIV_LISTE_KEY);
    if (gemt && mineLister.includes(gemt)) {
      return gemt;
    }
  } catch (e) {
    console.warn("Kunne ikke læse aktiv liste fra localStorage:", e);
  }
  return mineLister[0] || "Liste 1";
}

function gemAktivListe(listeNavn) {
  try {
    localStorage.setItem(STORAGE_AKTIV_LISTE_KEY, listeNavn);
  } catch (e) {
    console.warn("Kunne ikke gemme aktiv liste i localStorage:", e);
  }
}

function getVarerForListe(listeNavn) {
  return alleListeVarer.filter((v) => (v.liste_navn || "Liste 1") === listeNavn);
}

function synkroniserListerFraData() {
  let aendret = false;
  for (const item of alleListeVarer) {
    const navn = (item.liste_navn || "Liste 1").trim();
    if (navn && !mineLister.includes(navn)) {
      mineLister.push(navn);
      aendret = true;
    }
  }
  if (aendret) {
    gemLister();
  }
}

function lukMenu() {
  if (!appMenuEl || !menuTriggerBtn) return;
  omdoebListeNavn = null;
  sletBekraeftListe = null;
  appMenuEl.classList.add("hidden");
  appMenuEl.hidden = true;
  menuTriggerBtn.setAttribute("aria-expanded", "false");
  if (nyListeForm && nyListeBtn) {
    nyListeForm.classList.add("hidden");
    nyListeForm.hidden = true;
    nyListeBtn.classList.remove("hidden");
    nyListeBtn.hidden = false;
    if (nyListeInput) nyListeInput.value = "";
  }
}

function aabnMenu() {
  if (!appMenuEl || !menuTriggerBtn) return;
  tegnMenu();
  appMenuEl.classList.remove("hidden");
  appMenuEl.hidden = false;
  menuTriggerBtn.setAttribute("aria-expanded", "true");
}

function opdaterVisning() {
  const visListe = aktivVisning === "liste";
  const visTilbud = aktivVisning === "tilbuds-info";
  const visIndst = aktivVisning === "indstillinger";

  if (listeViewEl) {
    listeViewEl.classList.toggle("hidden", !visListe);
    listeViewEl.hidden = !visListe;
  }
  if (tilbudsInfoViewEl) {
    tilbudsInfoViewEl.classList.toggle("hidden", !visTilbud);
    tilbudsInfoViewEl.hidden = !visTilbud;
  }
  if (indstillingerViewEl) {
    indstillingerViewEl.classList.toggle("hidden", !visIndst);
    indstillingerViewEl.hidden = !visIndst;
  }

  if (menuTitelEl) {
    if (aktivVisning === "tilbuds-info") {
      menuTitelEl.textContent = "Tilbuds info";
    } else if (aktivVisning === "indstillinger") {
      menuTitelEl.textContent = "Indstillinger";
    } else {
      menuTitelEl.textContent = aktivListe;
    }
  }

  for (const btn of menuFasteBtns) {
    btn.classList.toggle("aktiv", btn.dataset.view === aktivVisning);
  }
}

function tegnMenu() {
  if (!menuListerEl) return;
  menuListerEl.innerHTML = "";

  for (const listeNavn of mineLister) {
    const varer = getVarerForListe(listeNavn);
    const ukobte = varer.filter((v) => !v.koebt).length;

    // Inline omdøbning
    if (omdoebListeNavn === listeNavn) {
      const form = document.createElement("form");
      form.className = "menu-omdoeb-form";

      const input = document.createElement("input");
      input.type = "text";
      input.className = "menu-omdoeb-input";
      input.maxLength = 40;
      input.value = listeNavn;
      input.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          omdoebListeNavn = null;
          tegnMenu();
        }
      });

      const gemBtn = document.createElement("button");
      gemBtn.type = "submit";
      gemBtn.className = "menu-omdoeb-gem-btn";
      gemBtn.textContent = "Gem";

      const fortrydBtn = document.createElement("button");
      fortrydBtn.type = "button";
      fortrydBtn.className = "menu-slet-btn";
      fortrydBtn.textContent = "×";
      fortrydBtn.setAttribute("aria-label", "Annullér omdøbning");
      fortrydBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        omdoebListeNavn = null;
        tegnMenu();
      });

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        await omdoebListe(listeNavn, input.value);
      });

      form.appendChild(input);
      form.appendChild(gemBtn);
      form.appendChild(fortrydBtn);
      menuListerEl.appendChild(form);

      requestAnimationFrame(() => {
        input.focus();
        input.select();
      });
      continue;
    }

    // Inline bekræftelse af sletning
    if (sletBekraeftListe === listeNavn) {
      const boks = document.createElement("div");
      boks.className = "menu-slet-bekraeft";

      const antal = varer.length;
      const tekst = document.createElement("div");
      tekst.className = "menu-slet-tekst";
      tekst.textContent =
        antal > 0
          ? `Slet '${listeNavn}' og ${antal} ${antal === 1 ? "vare" : "varer"}?`
          : `Slet '${listeNavn}'?`;

      const handlinger = document.createElement("div");
      handlinger.className = "menu-slet-handlinger";

      const sletNuBtn = document.createElement("button");
      sletNuBtn.type = "button";
      sletNuBtn.className = "menu-bekraeft-slet-btn";
      sletNuBtn.textContent = "Slet";
      sletNuBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        await udfoerSletListe(listeNavn);
      });

      const fortrydBtn = document.createElement("button");
      fortrydBtn.type = "button";
      fortrydBtn.className = "menu-fortryd-btn";
      fortrydBtn.textContent = "Fortryd";
      fortrydBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        sletBekraeftListe = null;
        tegnMenu();
      });

      handlinger.appendChild(sletNuBtn);
      handlinger.appendChild(fortrydBtn);
      boks.appendChild(tekst);
      boks.appendChild(handlinger);
      menuListerEl.appendChild(boks);
      continue;
    }

    const raekke = document.createElement("div");
    raekke.className = "menu-liste-raekke";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `menu-punkt ${aktivVisning === "liste" && aktivListe === listeNavn ? "aktiv" : ""}`;
    btn.innerHTML = `
      <span class="menu-liste-navn">${escapeHtml(listeNavn)}</span>
      <span class="menu-liste-antal">(${ukobte})</span>
    `;
    btn.addEventListener("click", () => {
      aktivListe = listeNavn;
      aktivVisning = "liste";
      redigerNoteId = null;
      gemAktivListe(aktivListe);
      opdaterVisning();
      tegnListe();
      lukMenu();
    });

    raekke.appendChild(btn);

    const omdoebBtn = document.createElement("button");
    omdoebBtn.type = "button";
    omdoebBtn.className = "menu-omdoeb-btn";
    omdoebBtn.textContent = "✎";
    omdoebBtn.setAttribute("aria-label", `Omdøb ${listeNavn}`);
    omdoebBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      sletBekraeftListe = null;
      omdoebListeNavn = listeNavn;
      tegnMenu();
    });
    raekke.appendChild(omdoebBtn);

    if (mineLister.length > 1) {
      const sletBtn = document.createElement("button");
      sletBtn.type = "button";
      sletBtn.className = "menu-slet-btn";
      sletBtn.textContent = "×";
      sletBtn.setAttribute("aria-label", `Slet ${listeNavn}`);
      sletBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        omdoebListeNavn = null;
        sletBekraeftListe = listeNavn;
        tegnMenu();
      });
      raekke.appendChild(sletBtn);
    }

    menuListerEl.appendChild(raekke);
  }

  for (const btn of menuFasteBtns) {
    btn.classList.toggle("aktiv", btn.dataset.view === aktivVisning);
  }
}

async function omdoebListe(gammeltNavn, nytNavnRaat) {
  const nytNavn = (nytNavnRaat || "").trim();
  if (!nytNavn || nytNavn === gammeltNavn) {
    omdoebListeNavn = null;
    tegnMenu();
    return;
  }

  // Undgå kollision med en anden eksisterende liste
  const kollision = mineLister.some(
    (l) => l !== gammeltNavn && l.toLowerCase() === nytNavn.toLowerCase()
  );
  if (kollision) {
    omdoebListeNavn = null;
    tegnMenu();
    return;
  }

  // Opdatér alle varer i Supabase fra det gamle til det nye listenavn
  const harVarer = getVarerForListe(gammeltNavn).length > 0;
  if (harVarer) {
    const { error } = await supabaseClient
      .from(LISTE_TABEL)
      .update({ liste_navn: nytNavn })
      .eq("liste_navn", gammeltNavn);
    if (error) {
      console.error("Fejl ved omdøbning af liste i Supabase:", error);
      return;
    }
    for (const v of alleListeVarer) {
      if ((v.liste_navn || "Liste 1") === gammeltNavn) {
        v.liste_navn = nytNavn;
      }
    }
  }

  mineLister = mineLister.map((l) => (l === gammeltNavn ? nytNavn : l));
  gemLister();

  if (aktivListe === gammeltNavn) {
    aktivListe = nytNavn;
    gemAktivListe(aktivListe);
  }

  omdoebListeNavn = null;
  opdaterVisning();
  tegnListe();
  tegnMenu();
}

async function opretNyListe(navn) {
  const ren = (navn || "").trim();
  if (!ren) return;

  const eksisterende = mineLister.find((l) => l.toLowerCase() === ren.toLowerCase());
  if (eksisterende) {
    aktivListe = eksisterende;
  } else {
    mineLister.push(ren);
    gemLister();
    aktivListe = ren;
  }

  aktivVisning = "liste";
  redigerNoteId = null;
  gemAktivListe(aktivListe);
  opdaterVisning();
  tegnListe();
  lukMenu();
}

async function udfoerSletListe(listeNavn) {
  if (mineLister.length <= 1) return;
  const antalVarer = getVarerForListe(listeNavn).length;

  if (antalVarer > 0) {
    const { error } = await supabaseClient
      .from(LISTE_TABEL)
      .delete()
      .eq("liste_navn", listeNavn);
    if (error) {
      console.error("Fejl ved sletning af varer på liste:", error);
      return;
    }
    alleListeVarer = alleListeVarer.filter((v) => (v.liste_navn || "Liste 1") !== listeNavn);
  }

  mineLister = mineLister.filter((l) => l !== listeNavn);
  gemLister();

  if (aktivListe === listeNavn) {
    aktivListe = mineLister[0] || "Liste 1";
    gemAktivListe(aktivListe);
  }

  sletBekraeftListe = null;
  opdaterVisning();
  tegnListe();
  tegnMenu();
}

function saetFritekstAntal(nytAntal) {
  fritekstAntal = Math.max(1, Number(nytAntal) || 1);
  if (inputAntalVaerdiEl) {
    inputAntalVaerdiEl.textContent = String(fritekstAntal);
  }
  if (inputAntalMinusBtn) {
    inputAntalMinusBtn.disabled = fritekstAntal <= 1;
  }
}

function opdaterRydKnap() {
  if (!inputRydBtn || !inputEl) return;
  inputRydBtn.classList.toggle("hidden", inputEl.value.length === 0);
}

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
    if (alleListeVarer.length > 0) {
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
    alleListeVarer = data;
    synkroniserListerFraData();
    tegnListe();
    if (appMenuEl && !appMenuEl.classList.contains("hidden")) {
      tegnMenu();
    }
  } else if (error) {
    console.error("Fejl ved hentning af indkøbsliste:", error);
  }
}

function bygVareKort(item) {
  const antal = Math.max(1, Number(item.antal) || 1);
  const noteTekst = (item.note || "").trim();
  const redigererNote = redigerNoteId === item.id;

  const li = document.createElement("li");
  li.className = `vare-kort ${item.er_tilbud ? "tilbud" : ""} ${item.koebt ? "koebt" : ""}`;

  // Øverste række: afkrydsning + vareinfo + pris
  const top = document.createElement("div");
  top.className = "vare-top";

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
    ${noteTekst ? `<div class="vare-note">${escapeHtml(noteTekst)}</div>` : ""}
  `;

  // Klik på selve teksten toggler afkrydsning for hurtig betjening på mobil
  info.addEventListener("click", () => {
    checkbox.checked = !checkbox.checked;
    toggleKoebt(item.id, checkbox.checked);
  });

  top.appendChild(checkbox);
  top.appendChild(info);

  if (item.pris !== null && item.pris !== undefined) {
    const prisBoks = document.createElement("div");
    prisBoks.className = "pris-boks";
    prisBoks.innerHTML = `
      <span class="vare-pris">${formatPris(item.pris)}</span>
      ${item.foer_pris !== null && item.foer_pris !== undefined ? `<span class="foer-pris">Før ${formatPris(item.foer_pris)}</span>` : ""}
    `;
    top.appendChild(prisBoks);
  }

  li.appendChild(top);

  // Nederste række: mængde-tæller (- / +) og hurtig note-knap (afkrydser ikke varen)
  const bund = document.createElement("div");
  bund.className = "vare-bund";
  bund.addEventListener("click", (e) => e.stopPropagation());

  const stepper = document.createElement("div");
  stepper.className = "antal-stepper";

  const minusBtn = document.createElement("button");
  minusBtn.type = "button";
  minusBtn.className = "antal-btn";
  minusBtn.textContent = "−";
  minusBtn.disabled = antal <= 1;
  minusBtn.setAttribute("aria-label", `Mindsk antal for ${item.varenavn}`);
  minusBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (antal > 1) opdaterAntal(item.id, antal - 1);
  });

  const antalTal = document.createElement("span");
  antalTal.className = "antal-vaerdi";
  antalTal.textContent = `${antal} stk.`;

  const plusBtn = document.createElement("button");
  plusBtn.type = "button";
  plusBtn.className = "antal-btn";
  plusBtn.textContent = "+";
  plusBtn.setAttribute("aria-label", `Øg antal for ${item.varenavn}`);
  plusBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    opdaterAntal(item.id, antal + 1);
  });

  stepper.appendChild(minusBtn);
  stepper.appendChild(antalTal);
  stepper.appendChild(plusBtn);

  const noteBtn = document.createElement("button");
  noteBtn.type = "button";
  noteBtn.className = `note-btn ${noteTekst ? "har-note" : ""}`;
  noteBtn.setAttribute("aria-label", noteTekst ? `Redigér note for ${item.varenavn}` : `Tilføj note til ${item.varenavn}`);
  noteBtn.innerHTML = `✎ <span>${noteTekst ? "Redigér note" : "Note"}</span>`;
  noteBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    redigerNoteId = redigererNote ? null : item.id;
    tegnListe();
    if (redigerNoteId === item.id) {
      const aktivInput = listeEl.querySelector(`.note-input[data-id="${item.id}"]`);
      if (aktivInput) {
        aktivInput.focus();
        aktivInput.setSelectionRange(aktivInput.value.length, aktivInput.value.length);
      }
    }
  });

  bund.appendChild(stepper);
  bund.appendChild(noteBtn);
  li.appendChild(bund);

  // Let inline-editor til note
  if (redigererNote) {
    const noteForm = document.createElement("form");
    noteForm.className = "note-editor";
    noteForm.addEventListener("click", (e) => e.stopPropagation());

    const noteInput = document.createElement("input");
    noteInput.type = "text";
    noteInput.className = "note-input";
    noteInput.dataset.id = item.id;
    noteInput.maxLength = 120;
    noteInput.placeholder = "Fx modne, uden laktose, 2 pakker...";
    noteInput.value = noteTekst;
    noteInput.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        redigerNoteId = null;
        tegnListe();
      }
    });

    const gemBtn = document.createElement("button");
    gemBtn.type = "submit";
    gemBtn.className = "note-gem-btn";
    gemBtn.textContent = "Gem";

    const lukBtn = document.createElement("button");
    lukBtn.type = "button";
    lukBtn.className = "note-luk-btn";
    lukBtn.textContent = "Luk";
    lukBtn.addEventListener("click", () => {
      redigerNoteId = null;
      tegnListe();
    });

    noteForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const nyNote = noteInput.value.trim();
      redigerNoteId = null;
      await opdaterNote(item.id, nyNote);
    });

    noteForm.appendChild(noteInput);
    noteForm.appendChild(gemBtn);
    noteForm.appendChild(lukBtn);
    li.appendChild(noteForm);
  }

  return li;
}

function tegnListe() {
  const aktiveVarer = getVarerForListe(aktivListe);
  listeEl.innerHTML = "";
  if (antalVarEl) {
    antalVarEl.textContent = aktiveVarer.length;
  }

  if (aktiveVarer.length === 0) {
    listeEl.innerHTML = `<li class="tom-tekst">Din indkøbsliste (${escapeHtml(aktivListe)}) er tom.</li>`;
    return;
  }

  // Grupper varer efter butik
  const grupper = new Map();
  for (const butik of BUTIK_RAEKKFOELGE) {
    grupper.set(butik, []);
  }

  for (const item of aktiveVarer) {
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

function bygForslagStepper(onChange) {
  let valgtAntal = 1;

  const stepper = document.createElement("div");
  stepper.className = "forslag-stepper";
  stepper.addEventListener("click", (e) => e.stopPropagation());

  const minusBtn = document.createElement("button");
  minusBtn.type = "button";
  minusBtn.className = "forslag-antal-btn";
  minusBtn.textContent = "−";
  minusBtn.disabled = true;
  minusBtn.setAttribute("aria-label", "Mindsk antal");

  const talSpan = document.createElement("span");
  talSpan.className = "forslag-antal-vaerdi";
  talSpan.textContent = "1";

  const plusBtn = document.createElement("button");
  plusBtn.type = "button";
  plusBtn.className = "forslag-antal-btn";
  plusBtn.textContent = "+";
  plusBtn.setAttribute("aria-label", "Øg antal");

  const opdaterVisning = () => {
    talSpan.textContent = String(valgtAntal);
    minusBtn.disabled = valgtAntal <= 1;
    onChange(valgtAntal);
  };

  minusBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (valgtAntal > 1) {
      valgtAntal -= 1;
      opdaterVisning();
    }
  });

  plusBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    valgtAntal += 1;
    opdaterVisning();
  });

  stepper.appendChild(minusBtn);
  stepper.appendChild(talSpan);
  stepper.appendChild(plusBtn);
  return stepper;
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
    let valgtAntal = 1;
    const div = document.createElement("div");
    div.className = "forslag-item";

    const metaDele = [];
    if (t.butik) metaDele.push(t.butik);
    if (t.enhed) metaDele.push(t.enhed);
    if (t.kategori) metaDele.push(t.kategori);

    const infoDiv = document.createElement("div");
    infoDiv.className = "forslag-info";
    infoDiv.innerHTML = `
      <div class="forslag-navn">${escapeHtml(t.varenavn)}</div>
      <div class="forslag-meta">${escapeHtml(metaDele.join(" · "))}</div>
      <div class="forslag-pris-linje">
        <span class="forslag-pris">${formatPris(t.pris)}</span>
        ${t.foer_pris !== null && t.foer_pris !== undefined ? `<span class="foer-pris">Før ${formatPris(t.foer_pris)}</span>` : ""}
      </div>
    `;

    const udfoerTilfoej = async () => {
      await tilfoejVare({
        varenavn: t.varenavn,
        er_tilbud: true,
        butik: t.butik,
        pris: t.pris,
        foer_pris: t.foer_pris,
        enhed: t.enhed,
        antal: valgtAntal,
      });
      inputEl.value = "";
      opdaterRydKnap();
      forslagEl.classList.add("hidden");
    };

    infoDiv.addEventListener("click", udfoerTilfoej);

    const handlinger = document.createElement("div");
    handlinger.className = "forslag-handlinger";
    handlinger.addEventListener("click", (e) => e.stopPropagation());

    const stepper = bygForslagStepper((nyt) => {
      valgtAntal = nyt;
    });

    const tilfoejBtn = document.createElement("button");
    tilfoejBtn.type = "button";
    tilfoejBtn.className = "forslag-tilfoej-btn";
    tilfoejBtn.textContent = "+ Tilføj";
    tilfoejBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      udfoerTilfoej();
    });

    handlinger.appendChild(stepper);
    handlinger.appendChild(tilfoejBtn);

    div.appendChild(infoDiv);
    div.appendChild(handlinger);
    forslagEl.appendChild(div);
  }

  for (const s of standardMatches) {
    let valgtAntal = 1;
    const div = document.createElement("div");
    div.className = "forslag-item standard-vare";

    const infoDiv = document.createElement("div");
    infoDiv.className = "forslag-info";
    infoDiv.innerHTML = `
      <div class="forslag-navn">${escapeHtml(s.navn)}</div>
      <div class="forslag-meta">${escapeHtml(s.gang)}</div>
    `;

    const udfoerTilfoej = async () => {
      await tilfoejVare({
        varenavn: s.navn,
        er_tilbud: false,
        antal: valgtAntal,
      });
      inputEl.value = "";
      opdaterRydKnap();
      forslagEl.classList.add("hidden");
    };

    infoDiv.addEventListener("click", udfoerTilfoej);

    const handlinger = document.createElement("div");
    handlinger.className = "forslag-handlinger";
    handlinger.addEventListener("click", (e) => e.stopPropagation());

    const stepper = bygForslagStepper((nyt) => {
      valgtAntal = nyt;
    });

    const tilfoejBtn = document.createElement("button");
    tilfoejBtn.type = "button";
    tilfoejBtn.className = "forslag-tilfoej-btn";
    tilfoejBtn.textContent = "+ Tilføj";
    tilfoejBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      udfoerTilfoej();
    });

    handlinger.appendChild(stepper);
    handlinger.appendChild(tilfoejBtn);

    div.appendChild(infoDiv);
    div.appendChild(handlinger);
    forslagEl.appendChild(div);
  }
}

async function tilfoejVare(obj) {
  const tilfoejAntal = Math.max(1, Number(obj.antal) || 1);
  const navnLav = (obj.varenavn || "").trim().toLowerCase();
  const butik = obj.butik || "";
  const erTilbud = !!obj.er_tilbud;
  const aktiveVarer = getVarerForListe(aktivListe);

  // Undgå dubletter på den aktive liste: hvis samme ukøbte vare (navn + butik + er_tilbud) allerede er på listen, læg antal oveni
  const eksisterende = aktiveVarer.find(
    (v) =>
      !v.koebt &&
      (v.varenavn || "").trim().toLowerCase() === navnLav &&
      (v.butik || "") === butik &&
      !!v.er_tilbud === erTilbud
  );

  if (eksisterende) {
    const nuvaerendeAntal = Math.max(1, Number(eksisterende.antal) || 1);
    await opdaterAntal(eksisterende.id, nuvaerendeAntal + tilfoejAntal);
    return;
  }

  const { error } = await supabaseClient
    .from(LISTE_TABEL)
    .insert([{ ...obj, antal: tilfoejAntal, liste_navn: aktivListe }]);
  if (error) {
    console.error("Fejl ved tilføjelse af vare:", error);
  }
}

async function tilfoejFritekst() {
  const navn = inputEl.value.trim();
  if (!navn) return;
  const antal = fritekstAntal;
  await tilfoejVare({ varenavn: navn, er_tilbud: false, antal });
  inputEl.value = "";
  opdaterRydKnap();
  saetFritekstAntal(1);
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

async function opdaterAntal(id, nytAntal) {
  const gyldigtAntal = Math.max(1, Number(nytAntal) || 1);
  // Optimistisk opdatering så - / + føles øjeblikkelig på mobilen
  const lokal = alleListeVarer.find((v) => v.id === id);
  if (lokal) {
    lokal.antal = gyldigtAntal;
    tegnListe();
  }

  const { error } = await supabaseClient
    .from(LISTE_TABEL)
    .update({ antal: gyldigtAntal })
    .eq("id", id);
  if (error) {
    console.error("Fejl ved opdatering af antal:", error);
    hentListe();
  }
}

async function opdaterNote(id, nyNote) {
  const renNote = (nyNote || "").trim() || null;
  const lokal = alleListeVarer.find((v) => v.id === id);
  if (lokal) {
    lokal.note = renNote;
    tegnListe();
  }

  const { error } = await supabaseClient
    .from(LISTE_TABEL)
    .update({ note: renNote })
    .eq("id", id);
  if (error) {
    console.error("Fejl ved opdatering af note:", error);
    hentListe();
  }
}

async function rydKoebte() {
  const { error } = await supabaseClient
    .from(LISTE_TABEL)
    .delete()
    .eq("koebt", true)
    .eq("liste_navn", aktivListe);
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
  inputEl.addEventListener("input", () => {
    opdaterRydKnap();
    visTilbudForslag(inputEl.value);
  });
}
if (inputRydBtn) {
  const rydSoegefelt = (e) => {
    e.preventDefault();
    e.stopPropagation();
    inputEl.value = "";
    opdaterRydKnap();
    forslagEl.innerHTML = "";
    forslagEl.classList.add("hidden");
    inputEl.focus();
  };
  inputRydBtn.addEventListener("pointerdown", rydSoegefelt);
  inputRydBtn.addEventListener("click", rydSoegefelt);
}
if (inputAntalMinusBtn) {
  inputAntalMinusBtn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (fritekstAntal > 1) saetFritekstAntal(fritekstAntal - 1);
  });
}
if (inputAntalPlusBtn) {
  inputAntalPlusBtn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    saetFritekstAntal(fritekstAntal + 1);
  });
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

// Hændelser for overskrifts-rullemenuen
if (menuTriggerBtn) {
  menuTriggerBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (appMenuEl && appMenuEl.classList.contains("hidden")) {
      aabnMenu();
    } else {
      lukMenu();
    }
  });
}

if (appMenuEl) {
  appMenuEl.addEventListener("click", (e) => e.stopPropagation());
}

if (nyListeBtn && nyListeForm && nyListeInput) {
  nyListeBtn.addEventListener("click", () => {
    nyListeBtn.classList.add("hidden");
    nyListeBtn.hidden = true;
    nyListeForm.classList.remove("hidden");
    nyListeForm.hidden = false;
    nyListeInput.focus();
  });

  nyListeForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    await opretNyListe(nyListeInput.value);
  });
}

for (const btn of menuFasteBtns) {
  btn.addEventListener("click", () => {
    aktivVisning = btn.dataset.view;
    opdaterVisning();
    lukMenu();
  });
}

document.addEventListener("click", () => lukMenu());
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") lukMenu();
});

// Live-synkronisering mellem telefoner på indkoebsliste_v2
supabaseClient
  .channel("indkoebsliste-v2-changes")
  .on(
    "postgres_changes",
    { event: "*", schema: "public", table: LISTE_TABEL },
    () => hentListe()
  )
  .subscribe();

opdaterVisning();
hentTilbud();
hentListe();

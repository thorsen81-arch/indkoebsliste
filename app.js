// Dine Supabase-nøgler
const SUPABASE_URL = "https://fgbxdivotvzyexduslpg.supabase.co";
const SUPABASE_KEY = "sb_publishable_a38oSSu93mJtZPr6r8GG3g_dULEkptE";

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

let alleTilbud = [];
let indkoebsliste = [];

// Matcher de præcise id'er fra din index.html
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

async function hentTilbud() {
  const { data, error } = await supabaseClient
    .from("ugens_tilbud")
    .select("*")
    .order("pris", { ascending: true });

  if (!error && data) {
    alleTilbud = data;
    if (statusBadge) {
      statusBadge.textContent = `${data.length} tilbud`;
    }
  } else if (statusBadge) {
    statusBadge.textContent = "Fejl";
    console.error("Fejl ved hentning af tilbud:", error);
  }
}

async function hentListe() {
  const { data, error } = await supabaseClient
    .from("indkoebsliste")
    .select("*")
    .order("koebt", { ascending: true })
    .order("created_at", { ascending: false });

  if (!error && data) {
    indkoebsliste = data;
    tegnListe();
  }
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

  for (const item of indkoebsliste) {
    const li = document.createElement("li");
    li.className = `vare-kort ${item.er_tilbud ? "tilbud" : ""} ${item.koebt ? "koebt" : ""}`;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = !!item.koebt;
    checkbox.className = "vare-check";
    checkbox.addEventListener("change", () => toggleKoebt(item.id, checkbox.checked));

    const info = document.createElement("div");
    info.className = "vare-info";
    const metaDele = [];
    if (item.butik) metaDele.push(item.butik);
    if (item.enhed) metaDele.push(item.enhed);

    info.innerHTML = `
      <div class="vare-navn">${escapeHtml(item.varenavn)}</div>
      ${metaDele.length > 0 ? `<div class="vare-meta">${escapeHtml(metaDele.join(" · "))}</div>` : ""}
    `;

    li.appendChild(checkbox);
    li.appendChild(info);

    if (item.pris !== null && item.pris !== undefined) {
      const prisBoks = document.createElement("div");
      prisBoks.className = "pris-boks";
      prisBoks.innerHTML = `
        <span class="vare-pris">${formatPris(item.pris)}</span>
        ${item.foer_pris !== null && item.foer_pris !== undefined ? `<span class="foer-pris">Førpris ${formatPris(item.foer_pris)}</span>` : ""}
      `;
      li.appendChild(prisBoks);
    }

    listeEl.appendChild(li);
  }
}

function visTilbudForslag(soeg) {
  const tekst = soeg.trim().toLowerCase();
  forslagEl.innerHTML = "";

  if (tekst.length < 2) {
    forslagEl.classList.add("hidden");
    return;
  }

  const matches = alleTilbud
    .filter((t) => (t.varenavn || "").toLowerCase().includes(tekst))
    .slice(0, 8);

  if (matches.length === 0) {
    forslagEl.classList.add("hidden");
    return;
  }

  forslagEl.classList.remove("hidden");

  for (const t of matches) {
    const div = document.createElement("div");
    div.className = "forslag-item";
    const metaDele = [];
    if (t.butik) metaDele.push(t.butik);
    if (t.enhed) metaDele.push(t.enhed);

    div.innerHTML = `
      <div class="forslag-info">
        <div class="forslag-navn">${escapeHtml(t.varenavn)}</div>
        <div class="forslag-meta">${escapeHtml(metaDele.join(" · "))}</div>
      </div>
      <div class="pris-boks">
        <span class="forslag-pris">${formatPris(t.pris)}</span>
        ${t.foer_pris !== null && t.foer_pris !== undefined ? `<span class="foer-pris">Førpris ${formatPris(t.foer_pris)}</span>` : ""}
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
}

async function tilfoejVare(obj) {
  await supabaseClient.from("indkoebsliste").insert([obj]);
}

async function tilfoejFritekst() {
  const navn = inputEl.value.trim();
  if (!navn) return;
  await tilfoejVare({ varenavn: navn, er_tilbud: false });
  inputEl.value = "";
  forslagEl.classList.add("hidden");
}

async function toggleKoebt(id, koebt) {
  await supabaseClient.from("indkoebsliste").update({ koebt }).eq("id", id);
}

async function rydKoebte() {
  await supabaseClient.from("indkoebsliste").delete().eq("koebt", true);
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

// Live-synkronisering mellem telefoner
supabaseClient
  .channel("indkoebsliste-changes")
  .on(
    "postgres_changes",
    { event: "*", schema: "public", table: "indkoebsliste" },
    () => hentListe()
  )
  .subscribe();

hentTilbud();
hentListe();

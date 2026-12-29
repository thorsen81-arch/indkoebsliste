// Indsæt din egen Project URL og Publishable key fra Supabase:
const SUPABASE_URL = "https://fgbxdivotvzyexduslpg.supabase.co";
const SUPABASE_KEY = "sb_publishable_a38oSSu93mJtZPr6r8GG3g_dULEkptE";

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const vareInput = document.getElementById("vare-input");
const addForm = document.getElementById("add-form");
const forslagEl = document.getElementById("tilbud-forslag");
const listeEl = document.getElementById("indkoebsliste");
const rydBtn = document.getElementById("ryd-btn");
const antalEl = document.getElementById("antal-var");
const statusBadge = document.getElementById("status-badge");

let alleTilbud = [];
let indkoebsliste = [];

function formatPris(pris) {
  if (pris === null || pris === undefined) return "";
  return Number(pris).toFixed(2).replace(".", ",") + " kr.";
}

async function hentTilbud() {
  const { data, error } = await sb
    .from("ugens_tilbud")
    .select("*")
    .order("pris", { ascending: true });

  if (!error && data) {
    alleTilbud = data;
    statusBadge.textContent = `${data.length} REMA-tilbud`;
    statusBadge.classList.add("ok");
  } else {
    statusBadge.textContent = "Ingen tilbud";
  }
}

async function hentListe() {
  const { data, error } = await sb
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
  antalEl.textContent = indkoebsliste.filter((v) => !v.koebt).length;
  listeEl.innerHTML = "";

  for (const item of indkoebsliste) {
    const li = document.createElement("li");
    li.className = "vare-item"
      + (item.er_tilbud ? " er-tilbud" : "")
      + (item.koebt ? " koebt" : "");

    const detaljer = [];
    if (item.er_tilbud && item.butik) detaljer.push(item.butik);
    if (item.enhed) detaljer.push(item.enhed);

    li.innerHTML = `
      <div class="vare-venstre">
        <input type="checkbox" class="checkbox" ${item.koebt ? "checked" : ""} />
        <div class="vare-tekst">
          <strong>${escapeHtml(item.varenavn)}</strong>
          ${detaljer.length ? `<span class="vare-detaljer">${escapeHtml(detaljer.join(" · "))}</span>` : ""}
        </div>
      </div>
      ${item.pris !== null ? `<span class="vare-pris">${formatPris(item.pris)}</span>` : ""}
    `;

    li.addEventListener("click", () => skiftKoebt(item));
    listeEl.appendChild(li);
  }
}

function escapeHtml(tekst) {
  const div = document.createElement("div");
  div.textContent = tekst ?? "";
  return div.innerHTML;
}

function visTilbudForslag(soegning) {
  const q = soegning.trim().toLowerCase();
  if (q.length < 2) {
    forslagEl.classList.add("hidden");
    forslagEl.innerHTML = "";
    return;
  }

  const matches = alleTilbud
    .filter((t) => (t.varenavn || "").toLowerCase().includes(q))
    .slice(0, 8);

  if (matches.length === 0) {
    forslagEl.classList.add("hidden");
    forslagEl.innerHTML = "";
    return;
  }

  forslagEl.innerHTML = "";
  for (const t of matches) {
    const div = document.createElement("div");
    div.className = "forslag-item";
    div.innerHTML = `
      <div class="forslag-info">
        <strong>${escapeHtml(t.varenavn)}</strong>
        <span class="forslag-meta">${escapeHtml(t.butik)}${t.enhed ? " · " + escapeHtml(t.enhed) : ""}</span>
      </div>
      <span class="forslag-pris">${formatPris(t.pris)}</span>
    `;
    div.addEventListener("click", async () => {
      await tilfoejVare({
        varenavn: t.varenavn,
        er_tilbud: true,
        butik: t.butik,
        pris: t.pris,
        enhed: t.enhed,
      });
      vareInput.value = "";
      forslagEl.classList.add("hidden");
      forslagEl.innerHTML = "";
    });
    forslagEl.appendChild(div);
  }
  forslagEl.classList.remove("hidden");
}

async function tilfoejVare(vare) {
  await sb.from("indkoebsliste").insert([vare]);
}

async function skiftKoebt(item) {
  await sb
    .from("indkoebsliste")
    .update({ koebt: !item.koebt })
    .eq("id", item.id);
}

rydBtn.addEventListener("click", async () => {
  await sb.from("indkoebsliste").delete().eq("koebt", true);
});

vareInput.addEventListener("input", (e) => visTilbudForslag(e.target.value));

addForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const navn = vareInput.value.trim();
  if (!navn) return;
  await tilfoejVare({ varenavn: navn, er_tilbud: false });
  vareInput.value = "";
  forslagEl.classList.add("hidden");
  forslagEl.innerHTML = "";
});

// Realtids-synkronisering mellem husstandens telefoner
sb.channel("indkoebsliste-realtime")
  .on(
    "postgres_changes",
    { event: "*", schema: "public", table: "indkoebsliste" },
    () => hentListe()
  )
  .subscribe();

hentTilbud();
hentListe();

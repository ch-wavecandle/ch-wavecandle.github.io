(function() {
function normaliserListeIndex(liste) {
  return (Array.isArray(liste) ? liste : []).map(x => {
    if (typeof x === "string") return { Name: x, name: x, Length: 0, Mtime: 0 };
    const n = x.Name || x.name || x.chemin || x.path || "";
    return { ...x, Name: n, name: n, Length: x.Length ?? x.size ?? 0, Mtime: x.Mtime ?? x.mtime ?? 0 };
  }).filter(x => x.Name);
}
async function lireIndexUniversel(url) {
  const candidates = ["/index.json?t=" + Date.now(), "/file=index.json?t=" + Date.now(), url];
  for (const u of candidates) {
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 1500);
      const r = await fetch(u, { cache: "no-store", signal: ctrl.signal });
      clearTimeout(tid);
      if (!r.ok) continue;
      const raw = await r.text();
      if (raw.trim().startsWith("{")) return JSON.parse(raw);
      const dLn = raw.split(/\r?\n/).reverse().find(l => l.startsWith("data:"));
      if (dLn) {
        const arr = JSON.parse(dLn.slice(5).trim());
        const first = Array.isArray(arr) ? arr[0] : arr;
        return typeof first === "string" ? JSON.parse(first) : first;
      }
    } catch (_) {}
  }
  throw new Error("Impossible de lire l'index local");
}
  const t0 = performance.now();
  const logs = [];
  function ts() { return "+" + Math.round(performance.now() - t0) + "ms"; }

  function creerBoiteNoire() {
    if (document.getElementById("ch-boot-trace-box")) return document.getElementById("ch-boot-trace-box");
    const box = document.createElement("div");
    box.id = "ch-boot-trace-box";
    box.style.cssText = "position:fixed; bottom:34px; left:10px; z-index:99985; width:min(540px, 92vw); max-height:190px; background:rgba(5,8,15,0.94); color:#e2e8f0; border:1px solid #334155; border-radius:7px; font-family:Consolas,monospace; font-size:11px; box-shadow:0 8px 28px rgba(0,0,0,0.75); display:flex; flex-direction:column; overflow:hidden;";
    box.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; padding:4px 8px; background:#0f172a; border-bottom:1px solid #1e293b;">
        <span style="color:#38bdf8; font-weight:700;">⬛ JOURNAL DÉMARRAGE STATION (A → Z)</span>
        <div style="display:flex; gap:6px;">
          <button id="ch-bt-copy" type="button" style="background:#1e293b; color:#93c5fd; border:1px solid #334155; border-radius:4px; padding:1px 6px; cursor:pointer; font-size:10px;">Copier</button>
          <button id="ch-bt-min" type="button" style="background:#1e293b; color:#cbd5e1; border:1px solid #334155; border-radius:4px; padding:1px 6px; cursor:pointer; font-size:10px;">—</button>
        </div>
      </div>
      <div id="ch-bt-body" style="padding:6px 8px; overflow-y:auto; line-height:1.45; max-height:155px;"></div>
    `;
    document.body.appendChild(box);
    const body = box.querySelector("#ch-bt-body");
    box.querySelector("#ch-bt-copy").onclick = () => { navigator.clipboard?.writeText(logs.join("\n")); };
    box.querySelector("#ch-bt-min").onclick = (e) => {
      const hidden = body.style.display === "none";
      body.style.display = hidden ? "block" : "none";
      e.target.textContent = hidden ? "—" : "+";
    };
    return box;
  }

  window.chBootLog = function(etape, msg, couleur = "#cbd5e1") {
    const line = `[${ts()}] [${etape}] ${msg}`;
    logs.push(line);
    const box = creerBoiteNoire();
    const body = box?.querySelector("#ch-bt-body");
    if (body) {
      const div = document.createElement("div");
      div.style.color = couleur;
      div.textContent = line;
      body.appendChild(div);
      body.scrollTop = body.scrollHeight;
    }
  };

  window.chBootLog("1.INIT", "Ouverture interface HTML & vérification mémoire locale...", "#38bdf8");

  window.addEventListener("DOMContentLoaded", async () => {
    window.chBootLog("2.DOM", "DOM prêt. Lecture cache IndexedDB (CH_DisqueLocal)...", "#93c5fd");
    try {
      if (window.CH_DisqueLocal && typeof window.CH_DisqueLocal.listerFichiersLocaux === "function") {
        const loc = await window.CH_DisqueLocal.listerFichiersLocaux();
        window.chBootLog("2.CACHE", `Fichiers en mémoire IndexedDB : ${(loc || []).length}`, (loc && loc.length) ? "#34d399" : "#fbbf24");
      }
    } catch (e) {
      window.chBootLog("2.CACHE-ERR", e.message, "#f87171");
    }

    // Étape 3 : Appel réel au disque local via /api/index
    try {
      window.chBootLog("3.DISQUE", "Interrogation serveur local /api/index?live=1...", "#93c5fd");
      const idx = await lireIndexUniversel("/api/index?live=1&t=" + Date.now());
      if (idx) {
        const nbHist = (normaliserListeIndex(idx.hist)).length;
        const nbLive = (idx.live || []).length;
        const dates = (normaliserListeIndex(idx.hist)).slice(0, 3).map(x => String(x.Name || x.name || x.chemin || "").split("/").pop()).join(", ");
        window.chBootLog("3.DISQUE-OK", `Index reçu : ${nbHist} séances hist, ${nbLive} live | Derniers : ${dates}`, "#34d399");
        if (typeof construireSeancesDepuisListe === "function") {
          seancesLocales = construireSeancesDepuisListe(normaliserListeIndex(idx.hist));
        }
      }
    } catch (e) {
      window.chBootLog("3.DISQUE-ERR", `Serveur local injoignable : ${e.message}`, "#f87171");
    }

    // Étape 4 : Traçage du bouton Charger
    const btnCharger = document.getElementById("btnChargerDate");
    if (btnCharger) {
      const oldClick = btnCharger.onclick;
      btnCharger.onclick = async (ev) => {
        const dVal = document.getElementById("txtDateSeance")?.value || "";
        const tkVal = document.getElementById("selTicker")?.value || "";
        window.chBootLog("4.CHARGER", `Clic Charger -> Date='${dVal}' | Ticker='${tkVal}'`, "#fbbf24");
        try {
          const idx = await lireIndexUniversel("/api/index?live=1&t=" + Date.now());
          if (idx) {
            if (typeof construireSeancesDepuisListe === "function") {
              seancesLocales = construireSeancesDepuisListe(normaliserListeIndex(idx.hist));
            }
            window.chBootLog("4.INDEX-SYNC", `seancesLocales actualisé (${seancesLocales.length} séances)`, "#34d399");
          }
        } catch (_) {}
        if (typeof oldClick === "function") return oldClick(ev);
      };
    }
  });
})();
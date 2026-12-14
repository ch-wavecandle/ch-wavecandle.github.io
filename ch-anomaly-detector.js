(function(){
  if (window.__CH_TICKS_SEANCE_SHIM_V4) return;
  window.__CH_TICKS_SEANCE_SHIM_V4 = true;
  const _f0 = window.fetch.bind(window);
  const _okJson = (obj) => new Response(JSON.stringify(obj), {
    status: 200,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
  window.fetch = async function(input, init) {
    const uStr = typeof input === "string" ? input : (input && input.url ? input.url : "");
    let u = null;
    try { u = new URL(uStr, window.location.origin); } catch (_) {}
    if (u && u.origin === window.location.origin) {
      const p = u.pathname;
      const isGh = /github\.io$/i.test(window.location.hostname);
      const isHf = /hf\.space$/i.test(window.location.hostname);
      const _db = window.__BVMT_OFFLINE_DB || {};
      if ((isGh || isHf) && /\/DonneesSource\.txt$/i.test(p)) {
        return new Response("", { status: 200, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      }
      if (p === "/api/ticks_seance") {
        const valQ = String(u.searchParams.get("valeur") || "").trim().toUpperCase();
        const isoQ = String(u.searchParams.get("seance_iso") || "").trim();
        const arrRaw = (_db.ticks_live && _db.ticks_live[valQ] && _db.ticks_live[valQ][isoQ]) || [];
        const ticksOut = arrRaw.map((r, i) => ({
          idx: i + 1, heure: String(r[0] || ""), cours: Number(r[1] || 0), delta_qte: Number(r[2] || 1),
          statut: String(r[3] || "ACHAT"), nature_operation: String(r[4] || ""), marq_vague: String(r[4] || ""),
          qte_seance: Number(r[5] || 0), capitaux: Number(r[6] || 0), cloture_veille: Number(r[7] || 0), ouverture: Number(r[8] || 0)
        }));
        if (isGh || isHf || ticksOut.length > 0) {
          return _okJson({ ok: true, source: "OFFLINE_DB", ticks: ticksOut });
        }
      }
      if (p === "/api/chandeliers_window" && _db.bougies) {
        const valC = String(u.searchParams.get("valeur") || "").trim().toUpperCase();
        const utC = String(u.searchParams.get("ut") || "1J").trim();
        const mapC = _db.bougies[valC] || {};
        const arrC = Array.isArray(mapC[utC]) ? mapC[utC] : (Array.isArray(mapC["1J"]) ? mapC["1J"] : []);
        if (isGh || isHf || arrC.length > 0) {
          return _okJson({ ok: true, source: "OFFLINE_DB", bougies: arrC });
        }
      }
      if ((isGh || isHf) && (p === "/api/status_flux" || p === "/api/microstructure" || p === "/api/delta" || p === "/bvmt_api/marche_580" || p === "/api/synthese_wal_all")) {
        if (p === "/api/status_flux") return _okJson({ ok: true, actif: true, mode: "CLOUD_HYBRIDE", source: "OFFLINE_DB" });
        if (p === "/api/microstructure") return _okJson({ ok: true, ticker: u.searchParams.get("ticker") || "", carnet: { achat: [], vente: [] }, source: "OFFLINE_DB" });
        if (p === "/api/delta") return _okJson({ ok: true, seq: 0, deltas: [], rows: [], source: "OFFLINE_DB" });
        if (p === "/bvmt_api/marche_580") return _okJson({ ok: true, items: [], rows: [], source: "OFFLINE_DB" });
        if (p === "/api/synthese_wal_all") return _okJson({ ok: true, rows: [], seances: _db.seances_desc || [], source: "OFFLINE_DB" });
      }
    }
    return _f0(input, init);
  };
})();
/* GUARD GITHUB PAGES STATIQUE (0-404) */
(function(){
  if ((window.location.hostname || "").toLowerCase().endsWith("github.io") && !window.__CH_GHP_FETCH_GUARD) {
    window.__CH_GHP_FETCH_GUARD = true;
    const _origF = window.fetch.bind(window);
    window.fetch = function(input, init) {
      const uStr = typeof input === "string" ? input : (input && input.url ? input.url : "");
      try {
        const u = new URL(uStr, window.location.origin);
        if (u.origin === window.location.origin && (u.pathname.startsWith("/api/") || u.pathname.startsWith("/bvmt_api/") || u.pathname === "/index.json" || u.pathname === "/file=index.json" || u.pathname.startsWith("/Synthese_cloture/"))) {
          const _dbG = window.__BVMT_OFFLINE_DB || {};
          const _hfG = Array.isArray(_dbG.seances_desc) ? _dbG.seances_desc.map(s => "bourse_historique_reel/bourse_historique_reel_" + String(s.seance || "").replace(/\//g, "") + ".csv") : [];
          return Promise.resolve(new Response(JSON.stringify({
            ok: true, source: "GITHUB_PAGES_STATIC", status: "STATIC_OFFLINE_DB",
            last_seq_id: 0, compteurs: { actions: 75, secondaire: 235, obligations: 251, indices: 19, all: 580 },
            valeurs: [], carnet: [], ticks: [], rows: [], bougies: [], hf: _hfG, local: []
          }), { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } }));
        }
      } catch (_) {}
      return _origF(input, init);
    };
  }
})();
// Détecteur d'anomalies générique déplaçable & repliable avec suivi d'ID de version (v02.12-1548)
(function(){
  const isLocal = ["localhost", "127.0.0.1", ""].includes(location.hostname)
               || location.protocol === "file:"
               || location.search.includes("debug=1");
  if (!isLocal) return;

  function getVersionId(){
    const meta = document.querySelector('meta[name="ch-version"]');
    if (meta && meta.content) return meta.content.trim();
    if (window.__CH_VERSION_ID) return String(window.__CH_VERSION_ID).trim();
    const titleMatch = document.title.match(/v[\d.]+(?:-[a-zA-Z0-9_]+)?/i);
    return titleMatch ? titleMatch[0] : "v-untagged";
  }

  const anomalies = [];
  const seenKeys = new Set();
  const mutRates = new Map();

  function record(type, detail){
    const key = type + "|" + detail;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    const ver = getVersionId();
    const entry = `[${new Date().toLocaleTimeString()}] [${ver}] [${type}] ${detail}`;
    anomalies.push(entry);
    if (anomalies.length > 50) anomalies.shift();
    console.warn("🚨 ANOMALIE :", entry);
    updateHud();
  }

  window.addEventListener("error", e => {
    const src = e.target && (e.target.src || e.target.href);
    if (src) {
      record("RESSOURCE_404", src.length > 140 ? src.slice(0, 120) + "..." : src);
    } else {
      const rawFn = (e.filename || "").split("/").pop();
      const fn = (!rawFn || rawFn.startsWith("data:") || rawFn.length > 60) ? "bundle/inline" : rawFn;
      record("JS_ERROR", `${e.message} (${fn}:L${e.lineno}:C${e.colno})`);
    }
  }, true);

  window.addEventListener("unhandledrejection", e => {
    record("PROMISE_ERR", String(e.reason?.message || e.reason));
  });

  // 2. Détection de mutations DOM en boucle (>=60x/sec hors streaming normal)
  const ignoredIds = new Set([
    "ch-anomaly-hud", "ch-anomaly-pill", "ch-radar-cockpit-box",
    "ch-hud-tools", "chCacheBadge", "statusText", "selTicker", "chFloatingPencil"
  ]);
  const obs = new MutationObserver(muts => {
    const now = Date.now();
    muts.forEach(m => {
      const el = m.target.nodeType === 1 ? m.target : m.target.parentElement;
      if (!el || ignoredIds.has(el.id) || el.closest("#ch-anomaly-hud") || el.closest("#chart-container")) return;
      const cls = (el.className||"").toString().trim().split(/\s+/).slice(0, 2).join(".");
      const sig = `${el.tagName}#${el.id || "-"}${cls ? "." + cls : ""} (${m.type}:${m.attributeName||"text"})`;
      const arr = mutRates.get(sig) || [];
      arr.push(now);
      while (arr.length && now - arr[0] > 1000) arr.shift();
      mutRates.set(sig, arr);
      if (arr.length === 60 && !window.__CH_UI_WIDGET_ACTIVE) {
        record("BOUCLE_DOM", `${sig} >=60x/sec`);
      }
    });
  });

  // 3. Détection de détachement des composants HUD critiques
  const criticalIds = ["ch-radar-cockpit-box", "rcTicker", "ch-cockpit-gauge", "ch-hud-tools"];
  const wasVisible = new Set();

  setInterval(() => {
    criticalIds.forEach(id => {
      const el = document.getElementById(id);
      if (!el || !el.isConnected) {
        if (wasVisible.has(id)) {
          wasVisible.delete(id);
          record("DETACHEMENT_DOM", `#${id} a été supprimé du DOM`);
        }
        return;
      }
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (r.width > 0 && r.height > 0 && cs.display !== "none" && cs.visibility !== "hidden") {
        wasVisible.add(id);
      }
    });
  }, 250);

  function updateHud(){
    const c = document.getElementById("ch-anom-cnt");
    const pc = document.getElementById("ch-pill-cnt");
    const l = document.getElementById("ch-anom-last");
    const v = document.getElementById("ch-anom-ver");
    if (v) v.textContent = getVersionId();
    if (c) c.textContent = anomalies.length;
    if (pc) pc.textContent = anomalies.length;
    if (l && anomalies.length) l.textContent = anomalies[anomalies.length - 1];
  }

  window.addEventListener("DOMContentLoaded", () => {
    obs.observe(document.body, { attributes: true, childList: true, subtree: true, characterData: true });
    const ver = getVersionId();

    const savedPos = JSON.parse(localStorage.getItem("ch_guard_pos") || "null");
    const hud = document.createElement("div");
    hud.id = "ch-anomaly-hud";
    hud.style.cssText = "position:fixed;z-index:99999;background:rgba(15,23,42,0.94);color:#e2e8f0;border:1px solid rgba(56,189,248,0.75);border-radius:8px;padding:5px 9px;font:11px Consolas,monospace;max-width:340px;box-shadow:0 4px 16px rgba(0,0,0,0.6);user-select:none;";
    if (savedPos && typeof savedPos.left === "number" && typeof savedPos.top === "number") {
      hud.style.left = Math.max(4, Math.min(window.innerWidth - 220, savedPos.left)) + "px";
      hud.style.top = Math.max(4, Math.min(window.innerHeight - 60, savedPos.top)) + "px";
    } else {
      hud.style.top = "52px";
      hud.style.right = "74px";
    }

    hud.innerHTML = `
      <div id="ch-guard-drag" style="display:flex;align-items:center;justify-content:space-between;gap:6px;cursor:grab;">
        <span>⋮⋮ 🛡️ <b>Guard</b> [<span id="ch-anom-ver" style="color:#a7f3d0;">${ver}</span>] : <span id="ch-anom-cnt" style="color:#38bdf8;font-weight:bold;">0</span></span>
        <span style="display:inline-flex;align-items:center;gap:4px;">
          <button id="ch-anom-copy" type="button" title="Copier le rapport" style="background:#1e293b;color:#38bdf8;border:1px solid #38bdf8;border-radius:4px;padding:1px 6px;cursor:pointer;font-size:10px;">Copier</button>
          <button id="ch-anom-close" type="button" title="Réduire / Fermer" style="background:transparent;color:#94a3b8;border:none;cursor:pointer;font-size:13px;line-height:1;padding:0 2px;">✕</button>
        </span>
      </div>
      <div id="ch-anom-last" style="color:#94a3b8;font-size:10px;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">RAS (${ver})</div>
    `;
    document.body.appendChild(hud);

    const pill = document.createElement("button");
    pill.id = "ch-anomaly-pill";
    pill.type = "button";
    pill.title = "Rouvrir Guard (" + ver + ")";
    pill.style.cssText = "display:none;position:fixed;top:52px;right:74px;z-index:99999;background:rgba(15,23,42,0.92);color:#38bdf8;border:1px solid rgba(56,189,248,0.7);border-radius:999px;padding:3px 9px;font:11px Consolas,monospace;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,0.5);";
    pill.innerHTML = `🛡️ <span id="ch-pill-cnt">0</span>`;
    document.body.appendChild(pill);

    const dragHandle = document.getElementById("ch-guard-drag");
    let dragging = false, sx = 0, sy = 0, ol = 0, ot = 0;
    dragHandle.addEventListener("mousedown", e => {
      if (e.target && e.target.closest("button")) return;
      e.preventDefault();
      dragging = true;
      dragHandle.style.cursor = "grabbing";
      const r = hud.getBoundingClientRect();
      ol = r.left; ot = r.top; sx = e.clientX; sy = e.clientY;
      hud.style.right = "auto";
      hud.style.left = ol + "px";
      hud.style.top = ot + "px";
    });
    window.addEventListener("mousemove", e => {
      if (!dragging) return;
      const nl = Math.max(4, Math.min(window.innerWidth - hud.offsetWidth - 4, ol + (e.clientX - sx)));
      const nt = Math.max(4, Math.min(window.innerHeight - hud.offsetHeight - 4, ot + (e.clientY - sy)));
      hud.style.left = nl + "px";
      hud.style.top = nt + "px";
    });
    window.addEventListener("mouseup", () => {
      if (!dragging) return;
      dragging = false;
      dragHandle.style.cursor = "grab";
      const r = hud.getBoundingClientRect();
      localStorage.setItem("ch_guard_pos", JSON.stringify({ left: Math.round(r.left), top: Math.round(r.top) }));
    });

    document.getElementById("ch-anom-copy").onclick = () => {
      const header = `=== RAPPORT GUARD (${getVersionId()}) ===\n`;
      navigator.clipboard.writeText(header + (anomalies.join("\n") || "Aucune anomalie détectée."));
      document.getElementById("ch-anom-copy").textContent = "Copié ✓";
      setTimeout(() => { document.getElementById("ch-anom-copy").textContent = "Copier"; }, 1200);
    };
    document.getElementById("ch-anom-close").onclick = () => {
      hud.style.display = "none";
      pill.style.display = "inline-flex";
    };
    pill.onclick = () => {
      pill.style.display = "none";
      hud.style.display = "block";
    };
  });

  window.__CH_ANOMALY_REPORT = () => ({ version: getVersionId(), anomalies: anomalies.slice() });
})();


/* JOURNAL DEVELOPPEUR : CAPTURE DES ERREURS NATIVES NAVIGATEUR (IMG / SCRIPT / CSS 404) */
(function(){
  if (window.__CH_DEV_BROWSER_ERR_HOOK) return;
  window.__CH_DEV_BROWSER_ERR_HOOK = true;
  window.addEventListener("error", function(ev) {
    const t = ev && ev.target;
    if (t && t !== window && (t.tagName === "IMG" || t.tagName === "SCRIPT" || t.tagName === "LINK")) {
      const srcUrl = t.src || t.href || "";
      if (srcUrl && typeof window.__chLogAnomaly === "function") {
        window.__chLogAnomaly("BROWSER_ASSET_404", `Ressource introuvable (${t.tagName}) : ${srcUrl}`);
      } else if (srcUrl) {
        console.warn("[BROWSER_ASSET_404]", t.tagName, srcUrl);
      }
    }
  }, true);
})();


/* DETECTEUR D'ERREURS COMPLET (EXCEPTIONS + PROMESSES + CONSOLE.ERROR + DONNEES VIDES) */
(function(){
  if (window.__CH_DEEP_ERR_DETECTOR) return;
  window.__CH_DEEP_ERR_DETECTOR = true;
  const pushDevErr = (code, msg) => {
    try {
      if (typeof window.__chLogAnomaly === "function") window.__chLogAnomaly(code, msg);
      const jLog = document.getElementById("bootLogContent");
      if (jLog) jLog.textContent += `\n[ERR:${code}] ${msg}`;
    } catch (_) {}
  };
  window.addEventListener("error", (ev) => {
    if (ev && ev.message) pushDevErr("JS_RUNTIME", `${ev.message} (${ev.filename || ""}:${ev.lineno || 0})`);
  });
  window.addEventListener("unhandledrejection", (ev) => {
    const r = ev && ev.reason;
    pushDevErr("PROMISE_ERR", r && r.message ? r.message : String(r || "Rejection inconnue"));
  });
  const _origErr = console.error.bind(console);
  console.error = function(...args) {
    try { pushDevErr("CONSOLE_ERR", args.map(a => typeof a === "object" ? JSON.stringify(a) : String(a)).join(" ").slice(0, 220)); } catch (_) {}
    return _origErr(...args);
  };
})();

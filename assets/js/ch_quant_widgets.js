// === MODULE EXTERNE : assets/js/ch_quant_widgets.js (Radar, SQL UI, Simulateur Predictif, Vault) ===

// --- ch-radar-multi-option ---
(function(){
  if (window.__chRadarMultiOptInit) return;
  window.__chRadarMultiOptInit = true;
  const KEY_ON = "ch_radar_multi_enabled", KEY_MODE = "ch_radar_multi_submode", KEY_POS = "ch_mrc_box_pos";
  let _busyMrcFetch = false;
  const isRadarMultiOn = () => { try { return localStorage.getItem(KEY_ON) === "1"; } catch (_) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("HTML_GUARD", _); return false; } };
  const getSubMode = () => { try { return localStorage.getItem(KEY_MODE) === "VALEUR" ? "VALEUR" : "RADAR"; } catch (_) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("HTML_GUARD", _); return "RADAR"; } };

  function monterCompteurMultiAutonome() {
    if (document.getElementById("ch-multi-live-radar-box")) return;
    const box = document.createElement("div");
    box.id = "ch-multi-live-radar-box";
    box.title = "Observatoire Marché Live indépendant (Glisser pour déplacer)";
    box.innerHTML = `
      <div class="mrc-top">
        <div style="display:flex;align-items:center;gap:6px;min-width:0;">
          <span style="width:22px;height:22px;border-radius:50%;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;background:#ffffff;border:1.5px solid rgba(56,189,248,0.65);flex-shrink:0;box-shadow:0 0 6px rgba(56,189,248,0.35);">
            <img id="mrcLogo" alt="" style="width:19px;height:19px;object-fit:contain;display:none;" />
            <span id="mrcLogoFb" style="font-size:9px;font-weight:900;color:#0f172a;">BV</span>
          </span>
          <span id="mrcTicker" style="font-weight:900;font-size:11.5px;letter-spacing:0.3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:118px;">---</span>
        </div>
        <button type="button" id="mrcModeBtn">📡 Radar Live</button>
        <span id="mrcStatusPill" class="closed">🔒 MARCHÉ FERMÉ</span>
        <span id="mrcTime" style="font-size:10.5px;opacity:0.9;font-weight:700;">--:--:--</span>
      </div>
      <div class="rc-dials-row" style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
        <div class="ch-dial-side" style="flex:1;text-align:center;">
          <span class="ch-dial-lbl">QTÉ DERN. OP.</span>
          <span class="ch-dial-val-sub" id="mrcQte">0</span>
          <span id="mrcQteTag" style="font-size:9px;font-weight:800;display:block;margin-top:1px;">---</span>
        </div>
        <div class="ch-dial-center" style="flex:1.2;text-align:center;">
          <span class="ch-dial-lbl">DERNIER COURS</span>
          <span class="ch-dial-val-main" id="mrcPrix">0.00 TND</span>
        </div>
        <div class="ch-dial-side" style="flex:1;text-align:center;">
          <span class="ch-dial-lbl">MONTANT OP.</span>
          <span class="ch-dial-val-sub" id="mrcMnt">0.00 TND</span>
        </div>
      </div>`;
    document.body.appendChild(box);
    try {
      const saved = JSON.parse(localStorage.getItem(KEY_POS) || "null");
      if (saved && typeof saved.left === "number") {
        box.style.left = Math.max(6, Math.min(window.innerWidth - 330, saved.left)) + "px";
        box.style.top = Math.max(6, Math.min(window.innerHeight - 90, saved.top)) + "px";
        box.style.right = "auto";
      }
    } catch (_) { window.__CH_GUARD("HTML:L18054", _); }
    let dragging = false, sx = 0, sy = 0, sl = 0, st = 0;
    box.addEventListener("pointerdown", (e) => {
      if (e.target && e.target.closest("button")) return;
      dragging = true; box.style.cursor = "grabbing";
      const r = box.getBoundingClientRect(); sx = e.clientX; sy = e.clientY; sl = r.left; st = r.top;
      box.style.left = sl + "px"; box.style.top = st + "px"; box.style.right = "auto";
      try { box.setPointerCapture(e.pointerId); } catch (_) { window.__CH_GUARD("HTML:L18061", _); }
    });
    box.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      box.style.left = Math.max(6, Math.min(window.innerWidth - box.offsetWidth - 6, sl + (e.clientX - sx))) + "px";
      box.style.top = Math.max(6, Math.min(window.innerHeight - box.offsetHeight - 6, st + (e.clientY - sy))) + "px";
    });
    const stopDrag = () => {
      if (!dragging) return; dragging = false; box.style.cursor = "grab";
      try { localStorage.setItem(KEY_POS, JSON.stringify({ left: parseInt(box.style.left, 10), top: parseInt(box.style.top, 10) })); } catch (_) { window.__CH_GUARD("HTML:L18070", _); }
    };
    box.addEventListener("pointerup", stopDrag); box.addEventListener("pointercancel", stopDrag);

    const btnMode = document.getElementById("mrcModeBtn");
    const syncBtnLabel = () => { btnMode.textContent = (getSubMode() === "VALEUR") ? "🎯 Valeur Live" : "📡 Radar Live"; };
    syncBtnLabel();
    btnMode.onclick = (e) => {
      e.stopPropagation();
      try { localStorage.setItem(KEY_MODE, (getSubMode() === "RADAR") ? "VALEUR" : "RADAR"); } catch (_) { window.__CH_GUARD("HTML:L18079", _); }
      syncBtnLabel(); if (typeof window.__mrcRefresh === "function") window.__mrcRefresh(true);
    };
  }
  window.__mrcMonter = monterCompteurMultiAutonome;
  window.__mrcState = { isRadarMultiOn, getSubMode, KEY_ON };
})();


// --- ch-radar-multi-logic ---
(function(){
  if (window.__chRadarMultiLogicInit) return;
  window.__chRadarMultiLogicInit = true;
  let _busyMrcFetch = false;

  function injectOptionDansAutres() {
    const st = window.__mrcState; if (!st) return;
    const btnAutres = document.getElementById("btnAutresMenu");
    const panel = btnAutres && btnAutres.parentElement ? btnAutres.parentElement.querySelector(".ch-pop-panel") : null;
    if (!panel || document.getElementById("chkRadarMultiMode")) return;
    const row = document.createElement("div"); row.id = "rowRadarMultiMode"; row.className = "ch-pop-row";
    const isMultiNow = (document.getElementById("selHorizon")?.value === "MULTI");
    row.style.cssText = `display:${isMultiNow ? "flex" : "none"};align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;border-top:1px dashed rgba(148,163,184,0.25);margin-top:4px;`;
    const lbl = document.createElement("label"); lbl.htmlFor = "chkRadarMultiMode";
    lbl.style.cssText = "display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;cursor:pointer;color:inherit;margin:0;";
    const chk = document.createElement("input"); chk.type = "checkbox"; chk.id = "chkRadarMultiMode"; chk.checked = st.isRadarMultiOn();
    chk.style.cssText = "accent-color:#00E5FF;cursor:pointer;";
    const txt = document.createElement("span"); txt.textContent = "📡 Compteur Radar (Multiséances)";
    lbl.append(chk, txt); row.appendChild(lbl); panel.appendChild(row);
    chk.addEventListener("change", () => {
      try { localStorage.setItem(st.KEY_ON, chk.checked ? "1" : "0"); } catch (_) { window.__CH_GUARD("HTML:L18109", _); }
      synchroniserVisibiliteMulti(); if (chk.checked) rafraichirDonneesCompteurMulti(true);
    });
  }

  function synchroniserVisibiliteMulti() {
    const st = window.__mrcState; if (!st) return;
    const isMulti = (document.getElementById("selHorizon")?.value === "MULTI");
    const rowMenu = document.getElementById("rowRadarMultiMode");
    if (rowMenu) rowMenu.style.display = isMulti ? "flex" : "none";
    const actif = isMulti && st.isRadarMultiOn();
    document.documentElement.classList.toggle("ch-multi-radar-on", actif);
    if (actif && typeof window.__mrcMonter === "function") window.__mrcMonter();
  }

  async function rafraichirDonneesCompteurMulti(force) {
    const st = window.__mrcState;
    if (!st || !document.documentElement.classList.contains("ch-multi-radar-on") || (_busyMrcFetch && !force)) return;
    _busyMrcFetch = true;
    try {
      const nowTn = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Tunis" }));
      const hhmm = nowTn.getHours() * 100 + nowTn.getMinutes();
      const isOpen = (nowTn.getDay() >= 1 && nowTn.getDay() <= 5 && hhmm >= 830 && hhmm <= 1415);
      const pill = document.getElementById("mrcStatusPill");
      if (pill) { pill.textContent = isOpen ? "🟢 LIVE" : "🔒 MARCHÉ FERMÉ"; pill.className = isOpen ? "open" : "closed"; }

      const subMode = st.getSubMode();
      const targetTk = (document.getElementById("selTicker")?.value || "").trim().toUpperCase();
      const sToday = (typeof seancesLocales !== "undefined" && seancesLocales.length > 0) ? seancesLocales[0] : null;
      let opTrouvee = null;
      try {
        const isoMrc = (sToday && sToday.date_iso) ? sToday.date_iso : new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Tunis" });
        const escTkM = targetTk.replace(/'/g, "''");
        const whereTkM = (subMode === "VALEUR" && escTkM) ? ` AND (UPPER(valeur)='${escTkM}' OR UPPER(valeur) LIKE '${escTkM} [%')` : "";
        const sqlMrc = `SELECT valeur, heure, cours, COALESCE(NULLIF(delta_qte, 0), 1), raw_line FROM ticks_live WHERE seance_iso='${isoMrc}' AND cours > 0${whereTkM} ORDER BY idx DESC LIMIT 1`;
        const rMrc = await fetch("/api/sql_explorer?sql=" + encodeURIComponent(sqlMrc) + "&limit=1", { cache: "no-store" });
        if (rMrc.ok) {
          const dMrc = await rMrc.json();
          const rm = dMrc?.rows?.[0];
          if (rm) {
            const rawM = String(Array.isArray(rm) ? (rm[4] || "") : (rm.raw_line || ""));
            const sensM = rawM.includes(";VENTE;") ? "VENTE" : (rawM.includes(";INDECIS;") ? "INDECIS" : "ACHAT");
            opTrouvee = {
              ticker: String(Array.isArray(rm) ? rm[0] : (rm.valeur || "")).trim(),
              heure: String(Array.isArray(rm) ? rm[1] : (rm.heure || "")).trim(),
              prix: Number(Array.isArray(rm) ? rm[2] : (rm.cours || 0)),
              qte: Number(Array.isArray(rm) ? rm[3] : (rm.delta_qte || 1)),
              sens: sensM
            };
          }
        }
      } catch (_) { window.__CH_GUARD("HTML:L18160", _); }
      const tkEl = document.getElementById("mrcTicker"), tmEl = document.getElementById("mrcTime"), qtEl = document.getElementById("mrcQte"), tagEl = document.getElementById("mrcQteTag"), pxEl = document.getElementById("mrcPrix"), mnEl = document.getElementById("mrcMnt");
      const mrcIm = document.getElementById("mrcLogo"), mrcFb = document.getElementById("mrcLogoFb");
      const majLogoMrc = (nomTk) => {
        if (!mrcIm || !mrcFb) return;
        const clean = String(nomTk || "").trim();
        mrcFb.textContent = clean ? clean.slice(0, 2).toUpperCase() : "BV";
        if (clean && clean !== "MARCHÉ BVMT" && typeof window.getBvmtLogoUrls === "function") {
          if (mrcIm.dataset.tk !== clean) {
            mrcIm.dataset.tk = clean;
            const u = window.getBvmtLogoUrls(clean);
            mrcIm.onload = () => { mrcIm.style.display = "inline-block"; mrcFb.style.display = "none"; };
            mrcIm.onerror = () => { mrcIm.style.display = "none"; mrcFb.style.display = "inline"; };
            mrcIm.src = u.fallback;
            const probe = new Image();
            probe.onload = () => { if (probe.naturalWidth > 16) { mrcIm.src = u.primary; mrcIm.style.display = "inline-block"; mrcFb.style.display = "none"; } };
            probe.src = u.primary;
          }
        } else {
          mrcIm.style.display = "none"; mrcFb.style.display = "inline";
        }
      };
      if (opTrouvee && opTrouvee.prix > 0) {
        const n1 = opTrouvee.ticker || targetTk || "---"; if (tkEl) tkEl.textContent = n1; majLogoMrc(n1);
        if (tmEl) tmEl.textContent = opTrouvee.heure || "--:--:--";
        if (qtEl) qtEl.textContent = Number(opTrouvee.qte || 0).toLocaleString("fr-FR");
        if (pxEl) pxEl.textContent = Number(opTrouvee.prix || 0).toFixed(2) + " TND";
        if (mnEl) mnEl.textContent = (Number(opTrouvee.qte || 0) * Number(opTrouvee.prix || 0)).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " TND";
        if (tagEl) { const sn = String(opTrouvee.sens || "NEUTRE").toUpperCase(); tagEl.textContent = sn; tagEl.style.color = sn.includes("ACH") ? "#10b981" : (sn.includes("VEN") ? "#ef4444" : "#f59e0b"); }
      } else {
        const n2 = (subMode === "VALEUR" && targetTk) ? targetTk : "MARCHÉ BVMT"; if (tkEl) tkEl.textContent = n2; majLogoMrc(n2);
        if (tmEl) tmEl.textContent = "--:--:--"; if (qtEl) qtEl.textContent = "0"; if (pxEl) pxEl.textContent = "0.00 TND"; if (mnEl) mnEl.textContent = "0.00 TND";
        if (tagEl) { tagEl.textContent = isOpen ? "EN ATTENTE" : "FERMÉ"; tagEl.style.color = "#94a3b8"; }
      }
    } catch (_) { window.__CH_GUARD("HTML:L18194", _); }
    _busyMrcFetch = false;
  }
  window.__mrcRefresh = rafraichirDonneesCompteurMulti;

  document.addEventListener("change", (e) => {
    if (!e || !e.target) return;
    if (e.target.id === "selHorizon") { synchroniserVisibiliteMulti(); if (e.target.value === "MULTI") rafraichirDonneesCompteurMulti(true); }
    else if (e.target.id === "selTicker" && window.__mrcState?.getSubMode() === "VALEUR") rafraichirDonneesCompteurMulti(true);
  });
  setInterval(() => { injectOptionDansAutres(); synchroniserVisibiliteMulti(); rafraichirDonneesCompteurMulti(false); }, 450);
})();


// --- ch-gauge-skins-logic ---
(function(){
  if (window.__chGaugeSkinsInit) return;
  window.__chGaugeSkinsInit = true;
  const KEY = "ch_gauge_skin_selected";

  function appliquerSkin(val) {
    if (!val || val === "defaut") {
      document.documentElement.removeAttribute("data-ch-skin");
    } else {
      document.documentElement.setAttribute("data-ch-skin", val);
    }
  }

  // Appliquer immediatement au chargement
  try { appliquerSkin(localStorage.getItem(KEY) || "defaut"); } catch (_) { window.__CH_GUARD("HTML:L18222", _); }

  function injecterSelecteurSkinDansAutres() {
    const btnAutres = document.getElementById("btnAutresMenu");
    const panel = btnAutres && btnAutres.parentElement ? btnAutres.parentElement.querySelector(".ch-pop-panel") : null;
    const b2Exist = document.querySelector("#ch-grp-2-interface .ch-autres-drawer-body");
    const existSel = document.getElementById("selGaugeSkinMode");
    if (existSel) {
      if (b2Exist && existSel.parentElement && existSel.parentElement.parentElement !== b2Exist) {
        b2Exist.appendChild(existSel.parentElement);
      }
      return;
    }
    if (!panel) return;

    const row = document.createElement("div");
    row.className = "ch-pop-row";
    row.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;border-top:1px dashed rgba(148,163,184,0.25);margin-top:4px;";

    const lbl = document.createElement("span");
    lbl.textContent = "🎨 Style Compteurs";
    lbl.style.cssText = "font-size:12px;font-weight:700;white-space:nowrap;";

    const sel = document.createElement("select");
    sel.id = "selGaugeSkinMode";
    sel.style.cssText = "height:24px;max-width:124px;padding:0 5px;border-radius:6px;border:1px solid rgba(148,163,184,0.4);background:rgba(15,23,42,0.85);color:#f8fafc;font-size:11px;font-weight:700;cursor:pointer;";

    const options = [
      ["defaut", "✨ Verre (Défaut)"],
      ["carbone-pro", "💎 Carbone Pro"],
      ["fibre-carbone", "🏎 Fibre de Carbone"],
      ["bois-noyer", "🪵 Texture Boisée"],
      ["terminal-hft", "📟 Terminal HFT"],
      ["marbre-or", "🏛 Marbre & Or"]
    ];
    options.forEach(([v, t]) => sel.add(new Option(t, v)));

    try { sel.value = localStorage.getItem(KEY) || "defaut"; } catch (_) { window.__CH_GUARD("HTML:L18251", _); }

    sel.addEventListener("change", () => {
      try { localStorage.setItem(KEY, sel.value); } catch (_) { window.__CH_GUARD("HTML:L18254", _); }
      appliquerSkin(sel.value);
    });

    row.append(lbl, sel);
    const b2 = document.querySelector("#ch-grp-2-interface .ch-autres-drawer-body");
    (b2 || panel).appendChild(row);
  }

  setInterval(injecterSelecteurSkinDansAutres, 600);
})();


window.addEventListener("DOMContentLoaded", () => {
  setTimeout(async () => {
    try {
      if (typeof globalData !== "undefined" && globalData && Array.isArray(globalData.vagues) && globalData.vagues.length > 0) return;
      const r = await fetch('/api/index?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return;
      const idx = await r.json();
      const histFiles = (idx.hist || []).filter(f => f.includes('bourse_historique_reel_'));
      if (typeof seancesLocales !== "undefined" && Array.isArray(seancesLocales) && seancesLocales.length === 0 && histFiles.length > 0) {
        histFiles.forEach(rel => {
          const base = rel.split('/').pop();
          const c = base.replace('bourse_historique_reel_', '').replace('.csv', '');
          if (c.length === 8) {
            const cheminSrv = rel.startsWith('Historique/') ? rel : ('Historique/' + rel);
            seancesLocales.push({
              date_iso: `${c.slice(4,8)}-${c.slice(2,4)}-${c.slice(0,2)}`,
              date_fr: `${c.slice(0,2)}/${c.slice(2,4)}/${c.slice(4,8)}`,
              est_live: false,
              chemin: cheminSrv,
              handle: {
                kind: 'file',
                name: base,
                getFile: async () => {
                  const rf = await fetch('/api/files/' + cheminSrv + '?t=' + Date.now(), { cache: 'no-store' });
                  const txt = rf.ok ? await rf.text() : '';
                  return { name: base, size: txt.length, text: async () => txt };
                }
              }
            });
          }
        });
        seancesLocales.sort((a, b) => String(b?.date_iso || "").localeCompare(String(a?.date_iso || "")));
        if (typeof chargerDonnees === "function") {
          const tk = document.getElementById('selTicker')?.value || window.__chResolveDefaultTicker(tickers);
          await chargerDonnees(seancesLocales[0].date_iso, tk, false);
        }
      }
    } catch (_) { window.__CH_GUARD("HTML:L18303", _); }
  }, 800);
});


window.addEventListener("DOMContentLoaded", () => {
  const topBar = document.querySelector(".topbar") || document.querySelector("header") || document.body;
  if (!document.getElementById("btnDeployHebergeurs")) {
    const btn = document.createElement("button");
    btn.id = "btnDeployHebergeurs";
    btn.innerText = "🚀 Déployer Hébergeurs (20/20)";
    btn.style.cssText = "background:linear-gradient(135deg,#0d9488,#059669); color:#fff; border:1px solid #34d399; border-radius:6px; padding:5px 11px; font-weight:700; font-size:12px; cursor:pointer; box-shadow:0 2px 8px rgba(0,0,0,0.45);";
    btn.onclick = async () => {
      if (!confirm("Lancer la validation obligatoire (20/20) et déployer vers Hugging Face & GitHub ?")) return;
      btn.disabled = true;
      btn.innerText = "⏳ Validation 20/20 & Push...";
      try {
        const r = await fetch("/api/deploy_hebergeurs", { method: "POST" });
        const data = await r.json();
        if (data.ok) {
          alert("✅ DÉPLOIEMENT RÉUSSI (" + data.score + ")\n\n" + (data.logs || []).join("\n"));
        } else {
          alert("❌ DÉPLOIEMENT BLOQUÉ (" + (data.score || "ÉCHEC") + ")\n\n" + (data.error || "") + "\n" + (data.echecs || []).join("\n"));
        }
      } catch (e) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("HTML_GUARD", e);
        alert("❌ Erreur réseau lors du déploiement : " + e.message);
      } finally {
        btn.disabled = false;
        btn.innerText = "🚀 Déployer Hébergeurs (20/20)";
      }
    };
    const modalBtns = document.querySelector("#modalSuperDiag .modal-btns"); if (modalBtns) { modalBtns.insertBefore(btn, modalBtns.firstChild); } else { document.body.appendChild(btn); }
  }
});


// --- ch-sql-export-import-ui ---
(function() {
  if (window.__CH_SQL_EXPORT_UI_INIT) return;
  window.__CH_SQL_EXPORT_UI_INIT = true;

  function _estClairDupUnused() {
    return document.body.classList.contains('theme-clair') || document.documentElement.classList.contains('theme-clair');
  }

  function ouvrirModaleExportImport() {
    let mod = document.getElementById('chSqlExportModal');
    if (mod) mod.remove();

    const clair = document.body.classList.contains("theme-clair") ||
                  document.documentElement.classList.contains("theme-clair") ||
                  localStorage.getItem("ch_theme") === "clair";
    const curTicker = (document.getElementById('selTicker')?.value || '').trim();

    mod = document.createElement('div');
    mod.id = 'chSqlExportModal';
    mod.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.62);z-index:2147483645;display:flex;align-items:center;justify-content:center;font-family:Segoe UI,Arial,sans-serif;';

    const bg = clair ? '#ffffff' : '#0b1120';
    const fg = clair ? '#0f172a' : '#e2e8f0';
    const bd = clair ? '#cbd5e1' : '#1e293b';
    const inpBg = clair ? '#f8fafc' : '#0f172a';

    mod.innerHTML = `
      <div style="background:${bg};color:${fg};border:1px solid ${bd};border-radius:12px;width:460px;max-width:94vw;padding:18px 20px;box-shadow:0 16px 40px rgba(0,0,0,0.45);">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid ${bd};padding-bottom:10px;margin-bottom:14px;">
          <strong style="font-size:14px;">\ud83d\udcca Base SQLite WAL ? Exports Uniformes & Import CSV</strong>
          <button id="chCloseSqlExpBtn" type="button" style="background:rgba(239,68,68,0.16);color:#ef4444;border:1px solid rgba(239,68,68,0.4);border-radius:6px;padding:2px 8px;font-weight:bold;cursor:pointer;">\u2715</button>
        </div>

        <div style="margin-bottom:14px;">
          <div style="font-size:12px;font-weight:700;margin-bottom:8px;color:#0284c7;">1. G\u00e9n\u00e9rer un fichier uniforme depuis la Base SQL</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
            <div>
              <label style="font-size:11px;display:block;margin-bottom:3px;">Type de rapport</label>
              <select id="chExpType" style="width:100%;padding:6px;border-radius:6px;background:${inpBg};color:${fg};border:1px solid ${bd};font-size:12px;">
                <option value="synthese">Synth\u00e8se de cl\u00f4ture</option>
                <option value="intraday">Ticks Intraday (S\u00e9ance)</option>
                <option value="referentiel">R\u00e9f\u00e9rentiel BVMT (580)</option>
              </select>
            </div>
            <div>
              <label style="font-size:11px;display:block;margin-bottom:3px;">Format de sortie</label>
              <select id="chExpFmt" style="width:100%;padding:6px;border-radius:6px;background:${inpBg};color:${fg};border:1px solid ${bd};font-size:12px;">
                <option value="xlsx">Excel (.xlsx)</option>
                <option value="csv">CSV Uniforme (.csv)</option>
                <option value="pdf">Document PDF (.pdf)</option>
              </select>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">
            <div>
              <label style="font-size:11px;display:block;margin-bottom:3px;">Valeur (vide = March\u00e9 complet)</label>
              <input id="chExpTicker" type="text" value="${curTicker}" placeholder="Ex: AMEN BANK ou vide" style="width:100%;box-sizing:border-box;padding:6px;border-radius:6px;background:${inpBg};color:${fg};border:1px solid ${bd};font-size:12px;" />
            </div>
            <div>
              <label style="font-size:11px;display:block;margin-bottom:3px;">S\u00e9ance JJMMAAAA (vide = Derni\u00e8re)</label>
              <input id="chExpSeance" type="text" placeholder="Ex: 08122026" style="width:100%;box-sizing:border-box;padding:6px;border-radius:6px;background:${inpBg};color:${fg};border:1px solid ${bd};font-size:12px;" />
            </div>
          </div>

          <button id="chRunSqlExportBtn" type="button" style="width:100%;padding:8px;border-radius:8px;background:#0284c7;color:#ffffff;border:none;font-weight:700;font-size:12px;cursor:pointer;">\u2b07\ufe0f T\u00e9l\u00e9charger le fichier g\u00e9n\u00e9r\u00e9</button>
        </div>

        <div style="border-top:1px solid ${bd};padding-top:12px;">
          <div style="font-size:12px;font-weight:700;margin-bottom:6px;color:#10b981;">2. Incorporer un CSV d'une s\u00e9ance manquante dans la Base</div>
          <input id="chImpCsvFile" type="file" accept=".csv" style="width:100%;font-size:11px;margin-bottom:8px;" />
          <button id="chRunSqlImportBtn" type="button" style="width:100%;padding:7px;border-radius:8px;background:#059669;color:#ffffff;border:none;font-weight:700;font-size:12px;cursor:pointer;">\ud83d\udce5 Importer ce CSV dans SQLite WAL</button>
          <div id="chSqlImpStatus" style="font-size:11px;margin-top:6px;font-weight:600;"></div>
        </div>
      </div>
    `;

    document.body.appendChild(mod);
    document.getElementById('chCloseSqlExpBtn').onclick = () => mod.remove();
    mod.onclick = (e) => { if (e.target === mod) mod.remove(); };

    document.getElementById('chRunSqlExportBtn').onclick = () => {
      const t = document.getElementById('chExpType')?.value;
      const f = document.getElementById('chExpFmt')?.value;
      const k = encodeURIComponent(document.getElementById('chExpTicker')?.value.trim());
      const s = encodeURIComponent(document.getElementById('chExpSeance')?.value.trim());
      const url = `/api/export_wal?type=${t}&fmt=${f}&ticker=${k}&seance=${s}`;
      const a = document.createElement('a');
      a.href = url;
      a.download = '';
      document.body.appendChild(a);
      a.click();
      a.remove();
    };

    document.getElementById('chRunSqlImportBtn').onclick = async () => {
      const inp = document.getElementById('chImpCsvFile');
      const st = document.getElementById('chSqlImpStatus');
      if (!inp.files || !inp.files[0]) {
        st.style.color = '#ef4444';
        st.textContent = 'Veuillez s\u00e9lectionner un fichier .csv d\u2019abord.';
        return;
      }
      const file = inp.files[0];
      st.style.color = '#0284c7';
      st.textContent = 'Importation vers SQLite WAL en cours...';
      try {
        const text = await file.text();
        const r = await fetch('/api/import_csv_wal', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: file.name, csv_text: text })
        });
        const res = await r.json();
        if (res.ok) {
          st.style.color = '#10b981';
          st.textContent = `\u2705 Succ\u00e8s : ${res.lignes_importees} lignes (${res.type}) int\u00e9gr\u00e9es pour la s\u00e9ance ${res.seance} dans ${res.base}.`;
        } else {
          st.style.color = '#ef4444';
          st.textContent = 'Erreur : ' + (res.err || 'Inconnue');
        }
      } catch (err) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("HTML_GUARD", err);
        st.style.color = '#ef4444';
        st.textContent = 'Erreur r\u00e9seau : ' + err;
      }
    };
  }

  function injecterBoutonExportDansAutres() {
    const btns = Array.from(document.querySelectorAll('button, .dropdown-toggle, [role="button"]'));
    const btnAutres = btns.find(b => /\bautres\b/i.test((b.textContent || '').trim()));
    if (!btnAutres) return;
    const parent = btnAutres.closest('.dropdown, .menu-group, div');
    const menu = parent ? parent.querySelector('.ch-pop-panel, .dropdown-menu, [role="menu"], ul') : null;
    if (!menu || document.getElementById('menuItemSqlExportImport')) return;

    const item = document.createElement('button');
    item.id = 'menuItemSqlExportImport';
    item.type = 'button';
    item.textContent = '\ud83d\udcca Exports XLSX/CSV/PDF & Import SQL';
    item.style.cssText = 'display:flex;align-items:center;gap:8px;width:100%;text-align:left;padding:8px 12px;margin:4px 0;font-size:12px;font-weight:700;border:1px solid #cbd5e1;border-radius:8px;cursor:pointer;';
    item.addEventListener('click', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      ouvrirModaleExportImport();
    }, true);
    menu.appendChild(item);
  }

  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(injecterBoutonExportDansAutres, 600);
    setTimeout(injecterBoutonExportDansAutres, 1600);
    document.addEventListener('click', () => setTimeout(injecterBoutonExportDansAutres, 60));
  });

  window.CH_SQL_EXPORT_UI = { ouvrirModaleExportImport, injecterBoutonExportDansAutres };
})();


// --- ch-sql-viewer-ui ---
(function() {
  if (window.__CH_SQL_VIEWER_INIT) return;
  window.__CH_SQL_VIEWER_INIT = true;

  const TABLE_META = {
    marche_580:        { label: "\ud83c\udfdb\ufe0f R\u00e9f\u00e9rentiel March\u00e9 (580)", desc: "Tous les instruments BVMT : Actions, Droits, Obligations & Indices" },
    ticks_live:        { label: "\u26a1 Ticks Intraday", desc: "Historique complet des transactions tick-par-tick en s\u00e9ance" },
    synthese_cloture:  { label: "\ud83d\udcca Synth\u00e8se S\u00e9ances", desc: "Chandeliers journaliers OHLCV par valeur et par s\u00e9ance" },
    carnet_ordres:     { label: "\ud83d\udcd2 Carnet d'Ordres", desc: "Meilleures offres Achat / Vente et quantit\u00e9s cumul\u00e9es" },
    profondeur_ordres: { label: "\ud83d\udcda Profondeur Carnet", desc: "Lignes d'ordres d\u00e9taill\u00e9es par rang de prix" },
    logos_bvmt:        { label: "\ud83c\udfa8 Logos & Badges", desc: "Ressources graphiques officielles embarqu\u00e9es dans SQLite" },
    referentiel_580:   { label: "\ud83d\udccb Valeurs Actives", desc: "R\u00e9sum\u00e9 des derni\u00e8res cotations enregistr\u00e9es" }
  };

  function estClair() {
    return document.body.classList.contains('theme-clair') || document.documentElement.classList.contains('theme-clair');
  }

  function fmtNum(v) {
    if (v === null || v === undefined || v === '') return '';
    const n = Number(v);
    if (!isNaN(n) && String(v).trim() !== '') {
      return Number.isInteger(n) ? n.toLocaleString('fr-FR') : n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 3 });
    }
    return String(v);
  }

  async function ouvrirVisualiseurBaseSQL(tableInit) {
    let mod = document.getElementById('chSqlViewerModal');
    if (mod) mod.remove();

    const clair = document.body.classList.contains("theme-clair") ||
                  document.documentElement.classList.contains("theme-clair") ||
                  localStorage.getItem("ch_theme") === "clair";
    const bg = clair ? '#ffffff' : '#090f1d';
    const cardBg = clair ? '#f8fafc' : '#0f172a';
    const fg = clair ? '#0f172a' : '#e2e8f0';
    const muted = clair ? '#64748b' : '#94a3b8';
    const bd = clair ? '#cbd5e1' : '#1e293b';
    const thBg = clair ? '#e2e8f0' : '#131c31';

    mod = document.createElement('div');
    mod.id = 'chSqlViewerModal';
    mod.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.74);z-index:2147483646;display:flex;align-items:center;justify-content:center;font-family:Segoe UI,system-ui,sans-serif;';

    mod.innerHTML = `
      <div style="background:${bg};color:${fg};border:1px solid ${bd};border-radius:14px;width:1240px;max-width:97vw;height:88vh;display:flex;flex-direction:column;padding:18px 20px;box-shadow:0 24px 60px rgba(0,0,0,0.55);">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid ${bd};padding-bottom:12px;margin-bottom:12px;">
          <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
            <span style="font-size:17px;font-weight:800;">\ud83d\uddc4\ufe0f Explorateur Intelligent Base SQLite WAL</span>
            <span id="chSqlMetaBadge" style="font-size:11.5px;padding:3px 10px;border-radius:999px;background:rgba(2,132,199,0.14);color:#38bdf8;border:1px solid rgba(56,189,248,0.35);font-weight:700;">Chargement...</span>
            <span id="chSqlDescText" style="font-size:12px;color:${muted};"></span>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <button id="chSqlExportCsvBtn" type="button" style="background:rgba(16,185,129,0.15);color:#10b981;border:1px solid rgba(16,185,129,0.4);border-radius:8px;padding:5px 11px;font-size:12px;font-weight:700;cursor:pointer;">\u2b07\ufe0f Exporter cette vue (CSV)</button>
            <button id="chCloseSqlViewBtn" type="button" style="background:rgba(239,68,68,0.16);color:#ef4444;border:1px solid rgba(239,68,68,0.4);border-radius:8px;padding:5px 12px;font-size:12px;font-weight:800;cursor:pointer;">\u2715 Fermer</button>
          </div>
        </div>
        <div id="chSqlTablesBar" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:8px;margin-bottom:12px;"></div>
        <div style="background:${cardBg};border:1px solid ${bd};border-radius:10px;padding:10px 12px;margin-bottom:12px;display:flex;flex-direction:column;gap:8px;">
          <div style="display:grid;grid-template-columns:1fr auto auto;gap:8px;align-items:center;">
            <div style="position:relative;display:flex;align-items:center;">
              <span style="position:absolute;left:10px;font-size:13px;opacity:0.75;">\ud83d\udd0d</span>
              <input id="chSqlSmartSearch" type="text" placeholder="Recherche intelligente : BIAT, 07/12/2026, cours > 50, variation > 2, ACHAT..." style="width:100%;padding:7px 10px 7px 32px;border-radius:8px;background:${bg};color:${fg};border:1px solid ${bd};font-size:12.5px;outline:none;" />
            </div>
            <button id="chSqlToggleExpertBtn" type="button" style="padding:7px 11px;border-radius:8px;background:${bg};color:${muted};border:1px solid ${bd};font-size:11.5px;font-weight:700;cursor:pointer;">\ud83e\udde0 Mode SQL Expert</button>
            <button id="chSqlResetBtn" type="button" style="padding:7px 11px;border-radius:8px;background:${bg};color:${fg};border:1px solid ${bd};font-size:11.5px;font-weight:700;cursor:pointer;">\u21ba R\u00e9initialiser</button>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
            <span style="font-size:11px;font-weight:700;color:${muted};margin-right:4px;">Filtres rapides :</span>
            <button type="button" class="ch-sql-chip" data-sql="SELECT valeur, code_ticker, compartiment, cours, cmp FROM marche_580 WHERE cours > 0 ORDER BY cours DESC LIMIT 100">\ud83d\udc8e Cours les plus \u00e9lev\u00e9s</button>
            <button type="button" class="ch-sql-chip" data-sql="SELECT seance, seance_iso, valeur, cloture, variation, volume, capitaux FROM synthese_cloture WHERE seance=(SELECT seance FROM synthese_cloture ORDER BY seance_iso DESC LIMIT 1) ORDER BY variation DESC LIMIT 100">\ud83d\ude80 Top Hausses (Derni\u00e8re s\u00e9ance)</button>
            <button type="button" class="ch-sql-chip" data-sql="SELECT seance, seance_iso, valeur, cloture, variation, volume, capitaux FROM synthese_cloture WHERE seance=(SELECT seance FROM synthese_cloture ORDER BY seance_iso DESC LIMIT 1) ORDER BY variation ASC LIMIT 100">\ud83d\udcc9 Top Baisses (Derni\u00e8re s\u00e9ance)</button>
            <button type="button" class="ch-sql-chip" data-sql="SELECT seance, seance_iso, valeur, cloture, volume, capitaux FROM synthese_cloture WHERE seance=(SELECT seance FROM synthese_cloture ORDER BY seance_iso DESC LIMIT 1) ORDER BY capitaux DESC LIMIT 100">\ud83d\udd25 Plus Gros Capitaux</button>
            <button type="button" class="ch-sql-chip" data-sql="SELECT ticker, sens, heure, ordres, quantite, prix, cumul FROM carnet_ordres ORDER BY quantite DESC LIMIT 100">\ud83d\udcd2 Gros Ordres au Carnet</button>
          </div>
          <div id="chSqlExpertRow" style="display:none;grid-template-columns:1fr 110px;gap:8px;padding-top:4px;border-top:1px dashed ${bd};">
            <input id="chSqlCustomInp" type="text" placeholder="SELECT * FROM ticks_live WHERE UPPER(valeur)='BIAT' ORDER BY idx DESC LIMIT 80" style="padding:7px 10px;border-radius:8px;background:${bg};color:${fg};border:1px solid ${bd};font-size:12px;font-family:Consolas,monospace;" />
            <button id="chSqlExecBtn" type="button" style="border-radius:8px;background:#0284c7;color:#ffffff;border:none;font-weight:700;font-size:12px;cursor:pointer;">\u26a1 Ex\u00e9cuter</button>
          </div>
        </div>
        <div style="flex:1;overflow:auto;border:1px solid ${bd};border-radius:10px;">
          <table style="width:100%;border-collapse:collapse;font-size:12px;">
            <thead id="chSqlThead" style="position:sticky;top:0;background:${thBg};z-index:2;"></thead>
            <tbody id="chSqlTbody"></tbody>
          </table>
        </div>
      </div>
    `;

    document.body.appendChild(mod);

    mod.querySelectorAll('.ch-sql-chip').forEach(ch => {
      ch.style.cssText = `padding:3px 9px;border-radius:999px;font-size:11px;font-weight:700;cursor:pointer;background:${bg};color:${fg};border:1px solid ${bd};`;
    });

    document.getElementById('chCloseSqlViewBtn').onclick = () => mod.remove();
    mod.onclick = (e) => { if (e.target === mod) mod.remove(); };

    let curTable = tableInit || 'marche_580';
    let lastCols = [], lastRows = [];
    let debounceTimer = null;

    async function chargerDonneesSQL(explicitSql) {
      const smartVal = document.getElementById('chSqlSmartSearch')?.value.trim();
      const useSql = explicitSql || (smartVal.toUpperCase().startsWith('SELECT ') ? smartVal : '');
      const qParam = useSql ? '' : smartVal;
      let d = null;
      if (window.location.hostname.endsWith('hf.space') && typeof window.__CH_RPC_CALL === 'function') {
        d = await window.__CH_RPC_CALL({
          cmd: 'sql_explorer',
          token: (typeof window.__CH_GET_TOKEN === 'function') ? window.__CH_GET_TOKEN() : '',
          table: curTable,
          q: (typeof qParam !== 'undefined' ? qParam : ''),
          sql: (typeof useSql !== 'undefined' && useSql) ? String((typeof customSql !== 'undefined' ? customSql : (document.querySelector('#modalSqlExplorer textarea, #sqlCustomInput')?.value || ''))).trim() : '',
          limit: 150
        });
            } else if (window.location.protocol === 'file:' && window.__BVMT_OFFLINE_DB) {
        const off = window.__BVMT_OFFLINE_DB;
        const m580Entries = Array.isArray(off.marche_580)
          ? off.marche_580.map((v, idx) => [String(idx), v])
          : Object.entries(off.marche_580 || {});
        const m580 = m580Entries.map(([k, r]) => {
          if (Array.isArray(r)) return { isin: r[0] || '', valeur: r[1] || k, compartiment: r[2] || '', groupe: r[3] || '' };
          if (r && typeof r === 'object') {
            const out = { valeur: r.valeur || r.VALEUR || k };
            for (const [ck, cv] of Object.entries(r)) {
              if (cv !== null && typeof cv !== 'object') out[ck] = cv;
            }
            return out;
          }
          return { valeur: k, info: String(r || '') };
        });
        const tksAll = [];
        const tksMap = off.ticks_live || {};
        for (const [tk, byDt] of Object.entries(tksMap)) {
          if (byDt && typeof byDt === 'object') {
            for (const [dtIso, arr] of Object.entries(byDt)) {
              if (Array.isArray(arr)) {
                for (const it of arr.slice(-5)) {
                  tksAll.push({ seance_iso: dtIso, valeur: tk, heure: it[0], cours: it[1], delta_qte: it[2], sens: it[3] });
                }
              }
            }
          }
        }
        const rowsSrc = (curTable === 'ticks_live') ? tksAll : m580;
        const qLow = (qParam || '').toLowerCase();
        const filt = qLow ? rowsSrc.filter(r => JSON.stringify(r).toLowerCase().includes(qLow)) : rowsSrc;
        const sliceRows = filt.slice(0, 150);
        const cols = sliceRows.length ? Object.keys(sliceRows[0]) : ['VALEUR', 'COURS', 'SEANCE_ISO'];
        const rowsArr = sliceRows.map(obj => cols.map(c => obj[c] !== undefined ? obj[c] : ''));
        d = {
          ok: true,
          db_name: 'bvmt_offline_db.js (Local)',
          size_mo: '15.8',
          duration_ms: 2,
          elapsed_ms: 2,
          query_ms: 2,
          ms: 2,
          total_matched: filt.length,
          columns: cols,
          rows: rowsArr,
          tables: ['marche_580', 'ticks_live'],
          counts: { marche_580: m580.length, ticks_live: tksAll.length }
        };
      } else {
        try {
          const url = `/api/sql_explorer?table=${encodeURIComponent(curTable)}&q=${encodeURIComponent(qParam)}&sql=${encodeURIComponent(useSql)}&limit=150`;
          const r = await fetch(url, { cache: 'no-store' });
          d = await r.json();
        } catch (errFetch) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("HTML_GUARD", errFetch);
          d = { ok: false, error: errFetch.message };
        }
      }
      const meta = document.getElementById('chSqlMetaBadge');
      if (!d || !d.ok) { if (meta) meta.textContent = 'Info SQLite hors-ligne : ' + (d?.error || 'Mode local'); return; }
      d.rows = Array.isArray(d.rows) ? d.rows : [];
      d.columns = Array.isArray(d.columns) ? d.columns : (d.rows.length ? Object.keys(d.rows[0]) : []);

      const tInfo = TABLE_META[curTable] || { label: curTable, desc: '' };
      const totM = (d.total_matched !== undefined) ? d.total_matched : d.rows.length;
      meta.textContent = `${d.db_name} (${d.size_mo} Mo) \u2022 ${totM.toLocaleString('fr-FR')} r\u00e9sultats en ${d.query_ms} ms`;
      { const _elTxt = document.getElementById('chSqlDescText'); if (_elTxt) _elTxt.textContent = useSql ? 'Vue SQL personnalis\u00e9e' : tInfo.desc; }

      const bar = document.getElementById('chSqlTablesBar');
      bar.innerHTML = '';
      const ordre = ['marche_580', 'ticks_live', 'chandeliers_multi_ut', 'carnet_ordres', 'profondeur_ordres', 'carnet_ordres_audit', 'synthese_cloture', 'logos_bvmt'];
      ordre.filter(t => (d.tables || []).includes(t)).forEach(t => {
        const cnt = (d.counts && d.counts[t] !== undefined) ? d.counts[t].toLocaleString('fr-FR') : '0';
        const m = TABLE_META[t] || { label: t };
        const act = (t === curTable && !useSql);
        const card = document.createElement('button');
        card.type = 'button';
        card.style.cssText = `text-align:left;padding:8px 10px;border-radius:10px;cursor:pointer;border:1px solid ${act ? '#0284c7' : bd};background:${act ? 'rgba(2,132,199,0.16)' : cardBg};color:${fg};display:flex;flex-direction:column;gap:2px;`;
        card.innerHTML = `<span style="font-size:11.5px;font-weight:800;color:${act ? '#38bdf8' : fg};">${m.label}</span><span style="font-size:11px;color:${muted};font-weight:600;">${cnt} enregistrements</span>`;
        card.onclick = () => { curTable = t; document.getElementById('chSqlCustomInp').value = ''; chargerDonneesSQL(''); };
        bar.appendChild(card);
      });

      const rawCols = d.columns || [];
      const keepIdx = [], dispCols = [];
      rawCols.forEach((c, i) => {
        if (c === 'payload_json') return;
        keepIdx.push(i);
        dispCols.push(c.replace(/_/g, ' ').toUpperCase());
      });

      lastCols = dispCols;
      lastRows = (d.rows || []).map(r => keepIdx.map(i => r[i]));

      const thead = document.getElementById('chSqlThead');
      const tbody = document.getElementById('chSqlTbody');
      thead.innerHTML = '<tr>' + dispCols.map(c => `<th style="text-align:left;padding:8px 10px;border-bottom:1px solid ${bd};font-size:11px;white-space:nowrap;">${c}</th>`).join('') + '</tr>';

      if (!lastRows.length) {
        tbody.innerHTML = `<tr><td colspan="${dispCols.length || 1}" style="padding:24px;text-align:center;color:${muted};">Aucun r\u00e9sultat correspondant.</td></tr>`;
        return;
      }

      tbody.innerHTML = lastRows.map((row, rIdx) => {
        const rowBg = (rIdx % 2 === 1) ? cardBg : 'transparent';
        const cells = row.map((val, cIdx) => {
          const colName = rawCols[keepIdx[cIdx]] || '';
          if (colName === 'valeur' || colName === 'ticker') {
            const k = String(val || '').trim().toUpperCase();
            const initTxt = k.split(/\s+/).map(w => w[0] || '').join('').slice(0, 2) || 'BV';
            return `<td style="padding:6px 10px;border-bottom:1px solid ${bd};white-space:nowrap;font-weight:700;"><div style="display:flex;align-items:center;gap:7px;"><img src="/logos/${encodeURIComponent(k)}.webp" data-step="0" onerror="const s=Number(this.dataset.step||0);if(s===0){this.dataset.step='1';this.src='/logos/${encodeURIComponent(k)}.jpg';}else if(s===1){this.dataset.step='2';this.src='/logos/${encodeURIComponent(k)}.png';}else{this.style.display='none';this.nextElementSibling.style.display='inline-flex';}" style="width:18px;height:18px;border-radius:4px;object-fit:contain;" /><span style="display:none;width:18px;height:18px;border-radius:4px;background:rgba(56,189,248,0.18);color:#38bdf8;font-size:9px;font-weight:800;align-items:center;justify-content:center;">${initTxt}</span><span>${val ?? ''}</span></div></td>`;
          }
          if (colName === 'variation') {
            const vn = Number(val || 0);
            const cc = vn > 0 ? '#10b981' : (vn < 0 ? '#ef4444' : muted);
            return `<td style="padding:6px 10px;border-bottom:1px solid ${bd};white-space:nowrap;font-weight:800;color:${cc};">${vn > 0 ? '+' : ''}${vn.toFixed(2)} %</td>`;
          }
          if (colName === 'compartiment' || colName === 'sens' || colName === 'statut') {
            return `<td style="padding:6px 10px;border-bottom:1px solid ${bd};white-space:nowrap;"><span style="padding:2px 7px;border-radius:6px;font-size:11px;font-weight:700;background:rgba(56,189,248,0.12);color:#38bdf8;">${val ?? ''}</span></td>`;
          }
          if (['cours','cmp','ouverture','plus_haut','plus_bas','cloture','cloture_veille','t0_achat','t0_vente','t1_achat','t1_vente','prix_deb','prix_fin','prix_haut','prix_bas','cmp_vague','volume','capitaux','qte_seance','delta_qte','quantite','prix','cumul','cumul_qte','cumul_vol','vol_total','cap_total'].includes(colName)) {
            return `<td style="padding:6px 10px;border-bottom:1px solid ${bd};white-space:nowrap;font-weight:600;">${fmtNum(val)}</td>`;
          }
          return `<td style="padding:6px 10px;border-bottom:1px solid ${bd};white-space:nowrap;max-width:240px;overflow:hidden;text-overflow:ellipsis;">${val ?? ''}</td>`;
        }).join('');
        return `<tr style="background:${rowBg};">${cells}</tr>`;
      }).join('');
    }

    document.getElementById('chSqlSmartSearch').addEventListener('input', () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => chargerDonneesSQL(''), 220);
    });
    document.getElementById('chSqlToggleExpertBtn').onclick = () => {
      const row = document.getElementById('chSqlExpertRow');
      row.style.display = (row.style.display === 'none') ? 'grid' : 'none';
    };
    document.getElementById('chSqlResetBtn').onclick = () => {
      document.getElementById('chSqlSmartSearch').value = '';
      document.getElementById('chSqlCustomInp').value = '';
      chargerDonneesSQL('');
    };
    document.getElementById('chSqlExecBtn').onclick = () => {
      const sql = document.getElementById('chSqlCustomInp')?.value.trim();
      if (sql) chargerDonneesSQL(sql);
    };
    mod.querySelectorAll('.ch-sql-chip').forEach(chip => {
      chip.onclick = () => {
        const sql = chip.getAttribute('data-sql') || '';
        document.getElementById('chSqlCustomInp').value = sql;
        chargerDonneesSQL(sql);
      };
    });
    document.getElementById('chSqlExportCsvBtn').onclick = () => {
      if (!lastCols.length) return;
      const csvLines = [lastCols.join(';')].concat(lastRows.map(r => r.map(v => String(v ?? '').replace(/;/g, ',')).join(';')));
      const blob = new Blob(['\ufeff' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `BVMT_${curTable}_export.csv`;
      a.click();
    };

    await chargerDonneesSQL('');
  }

  function _trouverPanneauAutresOuvert() {
    const btns = Array.from(document.querySelectorAll('button, .dropdown-toggle, [role="button"]'));
    const btnAutres = btns.find(b => /\bautres\b/i.test((b.textContent || '').trim()));
    const parent = btnAutres ? btnAutres.closest('.dropdown, .menu-group, div') : null;
    let menu = parent ? parent.querySelector('.ch-pop-panel, .dropdown-menu, [role="menu"], ul') : null;
    if (!menu) {
      const cands = Array.from(document.querySelectorAll('div, section, aside')).filter(el => {
        const t = (el.textContent || '');
        return (t.includes("PROFIL D'AFFICHAGE") || t.includes("Changer le dossier de cache")) && el.offsetParent !== null && el.clientWidth > 180 && el.clientWidth < 460;
      });
      menu = cands.length ? cands[cands.length - 1] : null;
    }
    return menu;
  }

  function injecterBoutonViewerDansAutres() {
    const isDevOrAdm = true;
    const existing = document.getElementById('menuItemSqlViewer');
    if (existing) {
      existing.style.display = isDevOrAdm ? 'flex' : 'none';
      return;
    }
    const menu = _trouverPanneauAutresOuvert();
    if (!menu) return;

    const item = document.createElement('button');
    item.id = 'menuItemSqlViewer';
    item.type = 'button';
    item.textContent = '\ud83d\uddc4\ufe0f Explorateur Base SQL (bvmt_live.db)';
    item.style.cssText = 'display:' + (isDevOrAdm ? 'flex' : 'none') + ';align-items:center;gap:8px;width:100%;text-align:left;padding:8px 12px;margin:6px 0;font-size:12px;font-weight:700;background:#0f172a;color:#38bdf8;border:1px solid #38bdf8;border-radius:8px;cursor:pointer;';
    const ouvrir = (ev) => { ev.preventDefault(); ev.stopPropagation(); ouvrirVisualiseurBaseSQL('marche_580'); };
    item.addEventListener('pointerdown', ouvrir, true);
    item.addEventListener('click', ouvrir, true);
    menu.appendChild(item);
  }

  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(injecterBoutonViewerDansAutres, 600);
    setTimeout(injecterBoutonViewerDansAutres, 1600);
    document.addEventListener('click', () => setTimeout(injecterBoutonViewerDansAutres, 60));
  });

  window.CH_SQL_VIEWER = { ouvrirVisualiseurBaseSQL };
})();


// --- ch-simu-worker-predictif-unifie ---
(function() {
  if (window.__CH_SIMU_WORKER_ENGINE) return;
  const workerCode = "const TABLE_RAMADAN = {2024:new Array(3,11),2025:new Array(3,1),2026:new Array(2,18),2027:new Array(2,7),2028:new Array(1,27),2029:new Array(1,16),2030:new Array(1,5),2031:new Array(12,25),2032:new Array(12,14),2033:new Array(12,3)};\nfunction estRamadanOuEte(d) {\n  const y = d.getFullYear(), m = d.getMonth() + 1;\n  if (m === 7 || m === 8) return true;\n  const r = TABLE_RAMADAN[y];\n  if (!r) return false;\n  const piv = new Date(y, r[0] - 1, r[1]);\n  const deb = new Date(piv.getTime() - 2 * 86400000);\n  const fin = new Date(deb.getTime() + 35 * 86400000);\n  return d >= deb && d <= fin;\n}\nfunction arrPas(v, p) { return Math.round(Math.round(v / p) * p * 1000) / 1000; }\nlet refItems = new Array(), byTicker = {}, scenario = \"FONDAMENTAL\", paused = false, secVirt = 1800, timer = null;\nfunction initEtats() {\n  const ram = estRamadanOuEte(new Date());\n  for (const it of refItems) {\n    it.cours = it.ref; it.ouv = it.ref; it.haut = it.ref; it.bas = it.ref; it.cmp = it.ref;\n    it.qte = 0; it.cap = 0; it.tx = 0;\n    it.bid = Math.max(it.sb, arrPas(it.ref - it.pas, it.pas));\n    it.ask = Math.min(it.sh, arrPas(it.ref + it.pas, it.pas));\n    it.qt_a = 450; it.qt_v = 450;\n    it.pivot = it.ref; it.en_gel = false; it.etape_gel = 0; it.seuil_gel = 3.0; it.fin_gel = 0;\n    it.vague_dir = it.sc_pred >= 0.05 ? 1 : (it.sc_pred <= -0.05 ? -1 : 1);\n    it.vague_reste = 4; it.h_idx = 0; it.ramadan = ram;\n    it.ticks = new Array(); it.vagues = new Array();\n  }\n}\nfunction step() {\n  if (paused || refItems.length === 0) return;\n  const totSec = 8 * 3600 + 30 * 60 + secVirt;\n  if (totSec >= 15 * 3600 + 5 * 60) { secVirt = 1800; initEtats(); return; }\n  const hh = Math.floor(totSec / 3600), mm = Math.floor((totSec % 3600) / 60), ss = totSec % 60;\n  const hStr = String(hh).padStart(2,\"0\") + \":\" + String(mm).padStart(2,\"0\") + \":\" + String(ss).padStart(2,\"0\");\n  const hm = hh * 100 + mm;\n  const actifPhase = (hm >= 900 && hm < 1400) || (hm >= 1405 && hm < 1500);\n  if (actifPhase) {\n    const pool = refItems.filter(x => x.grp === 11 || x.grp === 51 || x.grp === 12);\n    const nbAct = Math.min(10, pool.length);\n    for (let k = 0; k < nbAct; k++) {\n      const it = pool[Math.floor(Math.random() * pool.length)];\n      if (it.en_gel) {\n        if (totSec >= it.fin_gel) { it.en_gel = false; it.etape_gel = 0; it.seuil_gel = 3.0; }\n        else continue;\n      }\n      if (it.vague_reste <= 0) {\n        const bias = scenario === \"FONDAMENTAL\" ? it.sc_pred : (scenario === \"STRESS\" ? (Math.random() > 0.5 ? 0.6 : -0.6) : it.mom5 * 0.2);\n        const hd = it.dirs && it.dirs.length ? it.dirs[it.h_idx % it.dirs.length] : 0;\n        it.vague_dir = (Math.random() < Math.abs(bias)) ? (bias >= 0 ? 1 : -1) : (hd !== 0 ? hd : -it.vague_dir);\n        it.vague_reste = 3 + Math.floor(Math.random() * 6);\n      }\n      it.vague_reste--; it.h_idx++;\n      const amp = scenario === \"STRESS\" ? (2 + Math.floor(Math.random() * 4)) : (Math.random() < 0.25 ? 0 : 1);\n      const cand = Math.max(it.sb, Math.min(it.sh, arrPas(it.cours + it.vague_dir * amp * it.pas, it.pas)));\n      const varDyn = Math.abs((cand - it.pivot) / Math.max(0.01, it.pivot)) * 100.0;\n      if (varDyn >= it.seuil_gel) {\n        it.en_gel = true; it.etape_gel = Math.min(3, it.etape_gel + 1);\n        it.seuil_gel = it.etape_gel === 1 ? 4.5 : 6.09;\n        it.fin_gel = totSec + (it.etape_gel === 1 ? 900 : (it.etape_gel === 2 ? 600 : 300));\n        continue;\n      }\n      const t1Ask = it.ask, t1Bid = it.bid, t1Px = it.cours;\n      const qArr = it.qtes && it.qtes.length ? it.qtes : new Array(50, 100, 200, 500);\n      const bArr = it.blocs && it.blocs.length ? it.blocs : new Array(1000, 1500, 2500);\n      const estBloc = (hm >= 1415) || (scenario === \"BLOCS\" && Math.random() < 0.35);\n      const dq = estBloc ? bArr[Math.floor(Math.random() * bArr.length)] : qArr[Math.floor(Math.random() * qArr.length)];\n      if (it.tx === 0) it.ouv = cand;\n      it.cours = cand; it.haut = Math.max(it.haut, cand); it.bas = Math.min(it.bas, cand);\n      it.qte += dq; it.cap = Math.round((it.cap + dq * cand) * 100) / 100;\n      it.cmp = Math.round((it.cap / Math.max(1, it.qte)) * 1000) / 1000;\n      it.tx++;\n      it.bid = Math.max(it.sb, arrPas(cand - it.pas, it.pas));\n      it.ask = Math.min(it.sh, arrPas(cand + it.pas, it.pas));\n      it.qt_a = 150 + Math.floor(Math.random() * 1800);\n      it.qt_v = 150 + Math.floor(Math.random() * 1800);\n      const sens = cand >= t1Ask ? \"ACHAT\" : (cand <= t1Bid ? \"VENTE\" : (cand >= t1Px ? \"ACHAT\" : \"VENTE\"));\n      const tkObj = { heure: hStr, cours: cand, delta_qte: dq, qte_seance: it.qte, statut: sens, nature_operation: estBloc ? \"Gros Bloc\" : \"Normal\" };\n      it.ticks.push(tkObj);\n      const lastV = it.vagues[it.vagues.length - 1];\n      if (!lastV || lastV.sens !== sens) {\n        it.vagues.push({ sens, h_deb: hStr, h_fin: hStr, prix_deb: cand, prix_fin: cand, plus_haut: cand, plus_bas: cand, cumul: dq, ticks: new Array(tkObj) });\n      } else {\n        lastV.h_fin = hStr; lastV.prix_fin = cand; lastV.plus_haut = Math.max(lastV.plus_haut, cand); lastV.plus_bas = Math.min(lastV.plus_bas, cand); lastV.cumul += dq; lastV.ticks.push(tkObj);\n      }\n    }\n  }\n  secVirt += 27;\n  self.postMessage({ type: \"TICK_UPDATE\", heure: hStr, scenario });\n}\nself.onmessage = function(ev) {\n  const d = ev.data || {};\n  if (d.type === \"INIT\") {\n    refItems = Array.isArray(d.items) ? d.items : new Array();\n    byTicker = {};\n    for (const it of refItems) byTicker[String(it.valeur || \"\").toUpperCase()] = it;\n    scenario = d.scenario || \"FONDAMENTAL\";\n    secVirt = 1800;\n    initEtats();\n    if (timer) clearInterval(timer);\n    timer = setInterval(step, 900);\n  } else if (d.type === \"SCENARIO\") {\n    scenario = d.scenario || \"FONDAMENTAL\";\n  } else if (d.type === \"PAUSE\") {\n    paused = !!d.paused;\n  } else if (d.type === \"QUERY_TICKER\") {\n    const it = byTicker[String(d.ticker || \"\").toUpperCase()];\n    if (it) self.postMessage({ type: \"TICKER_STATE\", heure: d.heure || \"\", scenario, item: it });\n  }\n};";
  let worker = null, refLoaded = false, lastWorkerHeure = "09:00:00";
  async function ensureWorker() {
    if (worker && refLoaded) return true;
    try {
      const js = (typeof window.__CH_RPC_CALL === "function")
        ? await window.__CH_RPC_CALL({ cmd: "simu_referentiel_predictif" })
        : await (await fetch("/bvmt_api", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cmd: "simu_referentiel_predictif" }) })).json();
      if (!js || !Array.isArray(js.items) || js.items.length === 0) return false;
      const blob = new Blob(new Array(workerCode), { type: "application/javascript" });
      worker = new Worker(URL.createObjectURL(blob));
      worker.onmessage = function(ev) {
        const m = ev.data || {};
        if (m.type === "TICK_UPDATE") {
          lastWorkerHeure = m.heure || lastWorkerHeure;
          const hz = document.getElementById("selHorizon")?.value || "";
          if (window.__CH_EST_MODE_SIMULATION() && (hz === "SIMULATION" || hz === "LIVE") && window.__CH_SIMU_USE_WORKER) {
            const tk = (document.getElementById("selTicker")?.value || "AMEN BANK").split("[")[0].trim().toUpperCase();
            worker.postMessage({ type: "QUERY_TICKER", ticker: tk, heure: lastWorkerHeure });
          }
        } else if (m.type === "TICKER_STATE" && m.item) {
          const it = m.item;
          if (!Array.isArray(it.vagues) || it.vagues.length === 0) return;
          window.__CH_SIMU_EMPTY_TODAY = false;
          const dtIso = new Date().toISOString().slice(0, 10);
          const dtFr = dtIso.slice(8,10) + "/" + dtIso.slice(5,7) + "/" + dtIso.slice(0,4);
          let qa = 0, qv = 0, qn = 0;
          for (const t of it.ticks) { if (t.statut === "ACHAT") qa += t.delta_qte; else if (t.statut === "VENTE") qv += t.delta_qte; else qn += t.delta_qte; }
          const st = { dernier: it.cours, cmp: it.cmp, volume: it.qte, nb_ticks: it.ticks.length, qte_ach: qa, qte_ven: qv, qte_neu: qn, ecart_qte: qa - qv, ouverture: it.ouv, plus_haut: it.haut, plus_bas: it.bas, cloture_veille: it.ref, seuil_s_haut: it.sh, seuil_s_bas: it.sb };
          window.globalData = { date_iso: dtIso, date_fr: dtFr, ticker: it.valeur, vagues: it.vagues, stats: st };
          if (typeof globalData !== "undefined") globalData = window.globalData;
          if (window.CH_MAIN_ENGINE && typeof window.CH_MAIN_ENGINE.chargerVaguesLiveDirect === "function") {
            window.CH_MAIN_ENGINE.chargerVaguesLiveDirect(it.valeur, dtFr, dtIso, it.vagues, it.ticks);
          }
        }
      };
      const scInit = document.getElementById("selSimuScenario")?.value || "FONDAMENTAL";
      worker.postMessage({ type: "INIT", items: js.items, scenario: scInit });
      refLoaded = true;
      return true;
    } catch (_e) {
      if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("SIMU_WORKER_INIT", _e);
      return false;
    }
  }
  window.__CH_SIMU_WORKER_ENGINE = {
    startIfNeeded: async function() {
      const ok = await ensureWorker();
      if (ok) window.__CH_SIMU_USE_WORKER = true;
      return ok;
    },
    setScenario: function(sc) { if (worker) worker.postMessage({ type: "SCENARIO", scenario: sc }); }
  };
  document.addEventListener("change", function(ev) {
    if (ev.target && ev.target.id === "selSimuScenario") {
      const _scSel = ev.target.value;
      window.__CH_SIMU_WORKER_ENGINE.setScenario(_scSel);
      const _hudSc = document.getElementById("ch-simu-scenario-hud");
      if (_hudSc) _hudSc.textContent = _scSel === "BLOCS" ? "🐋 Gros Blocs actifs (35%)" : (_scSel === "STRESS" ? "⚡ Stress Volatilité ±3%" : "🎯 Fondamental & Historique");
      fetch("/api/set_simu_scenario?scenario=" + encodeURIComponent(_scSel), { cache: "no-store" }).catch((_eSc) => { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("SIMU_SCENARIO", _eSc); });
    } else if (ev.target && ev.target.id === "selHorizon" && ev.target.value === "SIMULATION") {
      const _isLocalHostSim2 = /^(127\.0\.0\.1|localhost)$/i.test(window.location.hostname || "");
      if (!_isLocalHostSim2) window.__CH_SIMU_WORKER_ENGINE.startIfNeeded();
    }
  });
  document.addEventListener("click", async function(ev) {
    if (ev.target && ev.target.id === "btnSaveSimuAnalyse") {
      const btn = ev.target;
      const gd = window.globalData || {};
      const sc = document.getElementById("selSimuScenario")?.value || "FONDAMENTAL";
      const tk = (gd.ticker || document.getElementById("selTicker")?.value || "AMEN BANK").split("[")[0].trim().toUpperCase();
      const em = (window.__CH_USER_EMAIL || localStorage.getItem("ch_user_email") || "trader@station.bvmt");
      btn.textContent = "⏳ Sauvegarde...";
      try {
        const r = await fetch("/api/analyses/save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: em,
            valeur: tk,
            nom_analyse: "Simulation " + sc + " • " + (gd.date_fr || ""),
            payload: { scenario: sc, date_fr: gd.date_fr || "", ticker: tk, stats: gd.stats || {}, vagues: gd.vagues || new Array() }
          })
        });
        const res = await r.json();
        btn.textContent = (res && res.ok) ? "✅ Sauvegardée" : "⚠️ Réessayer";
      } catch (_e) {
        if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("SIMU_SAVE_ANALYSE", _e);
        btn.textContent = "⚠️ Hors-ligne";
      }
      setTimeout(() => { btn.textContent = "💾 Sauvegarder"; }, 2500);
    }
  });
  if (String(window.location.search || "").includes("horizon=SIMULATION")) {
    ['selSimuScenario', 'ch-simu-scenario-hud', 'btnSaveSimuAnalyse'].forEach(id => { const el = document.getElementById(id); if (el) el.style.display = 'inline-block'; });
    const _isLocalHostSim = /^(127\.0\.0\.1|localhost)$/i.test(window.location.hostname || "");
    if (!_isLocalHostSim) setTimeout(() => { window.__CH_SIMU_WORKER_ENGINE.startIfNeeded(); }, 1200);
  }
})();


// --- ch-multiseances-prediction-engine ---
(function() {
  const CACHE_KEY = "ch_pred_multi_cache_v1";
  const _memPredCache = new Map();
  let _refFondMap = null;

  function lireCacheLocal() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return {};
      const obj = JSON.parse(raw);
      return (obj && typeof obj === "object") ? obj : {};
    } catch (_) {
      window.__CH_GUARD("HTML_GUARD", _);
      return {};
    }
  }

  function ecrireCacheLocal(storeObj) {
    try {
      const keys = Object.keys(storeObj);
      if (keys.length > 40) {
        keys.slice(0, keys.length - 40).forEach(k => { delete storeObj[k]; });
      }
      localStorage.setItem(CACHE_KEY, JSON.stringify(storeObj));
    } catch (_) {
      window.__CH_GUARD("HTML_GUARD", _);
    }
  }

  window.__CH_VIDER_CACHE_PREDICTIF = function(notify) {
    _memPredCache.clear();
    try { localStorage.removeItem(CACHE_KEY); } catch (_) { window.__CH_GUARD("HTML_GUARD", _); }
    if (window.__CH_PB_MEM_CACHE && typeof window.__CH_PB_MEM_CACHE.clear === "function") window.__CH_PB_MEM_CACHE.clear();
    window.__CH_PB_LAST_SERIES_KEY = "";
    window.__CH_LAST_MULTI_PROJ_KEY = "";
    window.__CH_ACTIVE_MULTI_PROJ = [];
    const stLbl = document.getElementById("ch-multi-pred-status");
    if (stLbl && notify) {
      stLbl.textContent = "🧹 Cache vidé";
      setTimeout(() => { if (stLbl) stLbl.textContent = "🎯 Calculé BVMT"; }, 1800);
    }
    if (typeof window.__CH_SYNC_MULTI_PROJECTION === "function") window.__CH_SYNC_MULTI_PROJECTION();
    if (window.CH_MAIN_ENGINE && typeof window.CH_MAIN_ENGINE.dessinerStagePreBaked === "function") {
      requestAnimationFrame(window.CH_MAIN_ENGINE.dessinerStagePreBaked);
    }
  };

  async function chargerReferentielFondamental() {
    if (_refFondMap) return _refFondMap;
    _refFondMap = new Map();
    try {
      const js = (typeof window.__CH_RPC_CALL === "function")
        ? await window.__CH_RPC_CALL({ cmd: "simu_referentiel_predictif" })
        : await (await fetch("/bvmt_api", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cmd: "simu_referentiel_predictif" }) })).json();
      if (js && js.ok) {
        if (js && Array.isArray(js.items)) {
          js.items.forEach(it => {
            const k = String(it.valeur || "").trim().toUpperCase();
            if (k) _refFondMap.set(k, it);
          });
        }
      }
    } catch (_) {
      window.__CH_GUARD("HTML_GUARD", _);
    }
    return _refFondMap;
  }

  function prochainesDatesOuvreesBvmt(lastIso, count) {
    const out = [];
    let dt = lastIso && lastIso.length === 10 ? new Date(lastIso + "T12:00:00Z") : new Date();
    if (isNaN(dt.getTime())) dt = new Date();
    while (out.length < count) {
      dt.setUTCDate(dt.getUTCDate() + 1);
      const wd = dt.getUTCDay();
      if (wd === 0 || wd === 6) continue;
      const iso = dt.toISOString().slice(0, 10);
      out.push({ iso, fr: iso.slice(8, 10) + "/" + iso.slice(5, 7) + "/" + iso.slice(0, 4) });
    }
    return out;
  }

  window.__CH_CALC_PROJECTION_MULTI = function(ticker, realBougies, steps, scenario, fondInfo) {
    if (!Array.isArray(realBougies) || realBougies.length === 0) return [];
    const lastB = realBougies[realBougies.length - 1];
    const lastIso = String(lastB.date_iso || lastB.seance_iso || new Date().toISOString().slice(0, 10)).slice(0, 10);
    const cacheKey = `${ticker}|${scenario}|${steps}|${lastIso}|${realBougies.length}|${Number(lastB.close || 0).toFixed(3)}`;

    if (_memPredCache.has(cacheKey)) {
      const stLbl = document.getElementById("ch-multi-pred-status");
      if (stLbl) stLbl.textContent = "⚡ Cache local";
      return _memPredCache.get(cacheKey);
    }
    const diskStore = lireCacheLocal();
    if (Array.isArray(diskStore[cacheKey]) && diskStore[cacheKey].length === steps) {
      _memPredCache.set(cacheKey, diskStore[cacheKey]);
      const stLbl = document.getElementById("ch-multi-pred-status");
      if (stLbl) stLbl.textContent = "⚡ Cache local";
      return diskStore[cacheKey];
    }

    const tail = realBougies.slice(-Math.min(30, realBougies.length));
    let sumRet = 0, sumSq = 0, sumVol = 0, nRet = 0;
    for (let i = 1; i < tail.length; i++) {
      const p0 = Number(tail[i - 1].close || 0);
      const p1 = Number(tail[i].close || p0);
      if (p0 > 0 && p1 > 0) {
        const r = (p1 - p0) / p0;
        sumRet += r;
        sumSq += r * r;
        nRet++;
      }
      sumVol += Number(tail[i].vol_tot || tail[i].volume || 0);
    }
    const meanRet = nRet > 0 ? (sumRet / nRet) : 0.0008;
    const volHist = nRet > 1 ? Math.sqrt(Math.max(0.00002, (sumSq / nRet) - meanRet * meanRet)) : 0.011;
    const avgVol = tail.length > 0 ? Math.max(50, Math.round(sumVol / tail.length)) : 500;

    const per = Number((fondInfo && fondInfo.per) || 12);
    const roe = Number((fondInfo && fondInfo.roe) || 11);
    const divY = Number((fondInfo && fondInfo.div_yield) || 4.5);
    const fondBias = ((roe - 10) * 0.00018) + ((divY - 4) * 0.00022) - (Math.max(0, per - 16) * 0.00012);

    const scDrift = scenario === "BLOCS" ? (meanRet * 0.65 + fondBias + 0.0022) : (scenario === "STRESS" ? (meanRet * 0.35 - 0.0015) : (meanRet * 0.55 + fondBias));
    const scSigma = scenario === "STRESS" ? Math.min(0.028, volHist * 1.65) : (scenario === "BLOCS" ? Math.min(0.022, volHist * 1.2) : Math.min(0.018, volHist));

    let seed = 0;
    for (let c = 0; c < cacheKey.length; c++) seed = ((seed * 31) + cacheKey.charCodeAt(c)) >>> 0;
    const nextRand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return (seed / 4294967296) - 0.5; };

    const datesFut = prochainesDatesOuvreesBvmt(lastIso, steps);
    const proj = [];
    let prevClose = Math.max(0.05, Number(lastB.close || lastB.open || 1));

    for (let s = 0; s < steps; s++) {
      const dObj = datesFut[s];
      const shock = nextRand() * 2.0 * scSigma;
      const rawRet = Math.max(-0.0295, Math.min(0.0295, scDrift + shock));
      const closeP = Math.max(0.05, Number((prevClose * (1 + rawRet)).toFixed(3)));
      const openP = prevClose;
      const spreadIntra = Math.min(0.0295, Math.abs(rawRet) + scSigma * 0.65);
      const highP = Number(Math.min(prevClose * 1.03, Math.max(openP, closeP) * (1 + spreadIntra * 0.45)).toFixed(3));
      const lowP = Number(Math.max(prevClose * 0.97, Math.min(openP, closeP) * (1 - spreadIntra * 0.45)).toFixed(3));
      const bandSigma = prevClose * scSigma * Math.sqrt(s + 1) * 1.25;
      const vMult = scenario === "BLOCS" ? 1.45 : (scenario === "STRESS" ? 1.3 : 1.0);
      const volP = Math.max(10, Math.round(avgVol * vMult * (0.75 + Math.abs(nextRand()) * 0.7)));
      const isUp = closeP >= openP;
      const qaP = isUp ? Math.round(volP * 0.62) : Math.round(volP * 0.28);
      const qvP = isUp ? Math.round(volP * 0.26) : Math.round(volP * 0.60);
      const qnP = Math.max(0, volP - qaP - qvP);

      proj.push({
        estProjection: true,
        scenario,
        cle: dObj.fr,
        label: dObj.fr,
        date_iso: dObj.iso,
        seance: dObj.fr,
        vide: false,
        prixRef: closeP,
        open: openP,
        high: highP,
        low: lowP,
        close: closeP,
        bandHigh: Number((closeP + bandSigma).toFixed(3)),
        bandLow: Number(Math.max(0.05, closeP - bandSigma).toFixed(3)),
        vol_tot: volP,
        nb_ticks: Math.max(1, Math.round(volP / 45)),
        capitaux: Number((volP * closeP).toFixed(2)),
        montant_tot: Number((volP * closeP).toFixed(2)),
        cmp: closeP,
        qte_ach: qaP,
        qte_ven: qvP,
        qte_neu: qnP
      });
      prevClose = closeP;
    }

    _memPredCache.set(cacheKey, proj);
    diskStore[cacheKey] = proj;
    ecrireCacheLocal(diskStore);
    const stLbl = document.getElementById("ch-multi-pred-status");
    if (stLbl) stLbl.textContent = "🎯 Calculé BVMT";
    return proj;
  };

  window.__CH_GET_MULTI_PROJECTION = async function(ticker, realBougies) {
    const isSim = (typeof window.__CH_EST_MODE_SIMULATION === "function") && window.__CH_EST_MODE_SIMULATION();
    const isMulti = (document.getElementById("selHorizon")?.value === "MULTI");
    if (typeof window.__CH_SYNC_MULTI_PROJECTION === "function") window.__CH_SYNC_MULTI_PROJECTION();
    if (!isSim || !isMulti) return [];
    const steps = Math.max(5, Math.min(60, parseInt(document.getElementById("selMultiPredictSteps")?.value || "5", 10) || 5));
    const sc = document.getElementById("selSimuScenario")?.value || "FONDAMENTAL";
    const refMap = await chargerReferentielFondamental();
    const fond = refMap ? refMap.get(String(ticker || "").trim().toUpperCase()) : null;
    return window.__CH_CALC_PROJECTION_MULTI(ticker, realBougies, steps, sc, fond);
  };

  function monterBoitePredictionMulti() {
    const host = document.getElementById("chart-container") || document.body;
    if (document.getElementById("ch-multi-predict-box")) return;
    const box = document.createElement("div");
    box.id = "ch-multi-predict-box";
    box.style.cssText = "position:absolute;top:42px;right:128px;z-index:66;display:none;align-items:center;gap:6px;padding:5px 9px;border-radius:9px;background:rgba(15,23,42,0.92);border:1px solid rgba(56,189,248,0.55);box-shadow:0 8px 22px rgba(2,6,23,0.45);font-size:11.5px;color:#f8fafc;";
    box.innerHTML = `
      <span style="font-weight:800;color:#38bdf8;">🔮 Prédiction Multi :</span>
      <select id="selMultiPredictSteps" style="height:26px;padding:0 8px;border-radius:6px;background:#0f172a;color:#f8fafc;border:1px solid rgba(56,189,248,0.45);font-weight:700;font-size:11.5px;cursor:pointer;">
        <option value="5" selected>+5 Séances (1 Sem.)</option>
        <option value="10">+10 Séances (2 Sem.)</option>
        <option value="20">+20 Séances (1 Mois)</option>
        <option value="60">+60 Séances (1 Trim.)</option>
      </select>
      <span id="ch-multi-pred-status" style="padding:2px 6px;border-radius:5px;background:rgba(56,189,248,0.14);color:#7dd3fc;font-weight:700;font-size:10.5px;">🎯 Calculé BVMT</span>
      <button type="button" id="btnClearMultiPredCache" title="Vider le cache local prédictif et recalculer" style="height:26px;padding:0 8px;border-radius:6px;background:rgba(239,68,68,0.16);color:#fca5a5;border:1px solid rgba(239,68,68,0.45);font-weight:700;font-size:11px;cursor:pointer;">🧹 Vider cache</button>
    `;
    host.appendChild(box);

    document.getElementById("selMultiPredictSteps")?.addEventListener("change", () => {
      window.__CH_LAST_MULTI_PROJ_KEY = "";
      if (typeof window.__CH_SYNC_MULTI_PROJECTION === "function") window.__CH_SYNC_MULTI_PROJECTION();
      if (window.CH_MAIN_ENGINE && typeof window.CH_MAIN_ENGINE.dessinerStagePreBaked === "function") {
        requestAnimationFrame(window.CH_MAIN_ENGINE.dessinerStagePreBaked);
      }
    });
    document.getElementById("btnClearMultiPredCache")?.addEventListener("click", () => {
      if (typeof window.__CH_VIDER_CACHE_PREDICTIF === "function") window.__CH_VIDER_CACHE_PREDICTIF(true);
    });
  }

  window.__CH_SYNC_MULTI_PROJECTION = function() {
    const isSim = (typeof window.__CH_EST_MODE_SIMULATION === "function") && window.__CH_EST_MODE_SIMULATION();
    const isMulti = (document.getElementById("selHorizon")?.value === "MULTI");
    const box = document.getElementById("ch-multi-predict-box");
    if (box) box.style.display = (isSim && isMulti) ? "inline-flex" : "none";
  };

  document.addEventListener("DOMContentLoaded", () => {
    monterBoitePredictionMulti();
    const selH = document.getElementById("selHorizon");
    if (selH) {
      if (!/[?&](horizon=SIMULATION|mode=simu)/i.test(window.location.search || "") && selH.value !== "LIVE" && selH.value !== "MULTI") {
        selH.value = "LIVE";
      }
      selH.addEventListener("change", () => {
        window.__CH_SYNC_MULTI_PROJECTION();
      });
    }
    if (window.__CH_EST_MODE_SIMULATION && window.__CH_EST_MODE_SIMULATION()) {
      ["selSimuScenario", "ch-simu-scenario-hud", "btnSaveSimuAnalyse"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = "inline-block";
      });
    }
    window.__CH_SYNC_MULTI_PROJECTION();
  });
})();


// --- ch-seances-terminees-aes-vault ---
(function() {
  const DB_NAME = "ch_seances_terminees_vault_v1";
  const STORE_KEYS = "crypto_keys";
  const STORE_DATA = "sealed_sessions";
  const MAX_ENTRIES = 240;
  let _dbPromise = null;
  let _keyPromise = null;

  function openVaultDb() {
    if (_dbPromise) return _dbPromise;
    _dbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB || !window.crypto || !window.crypto.subtle) {
        reject(new Error("WebCrypto/IDB indisponible"));
        return;
      }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = (ev) => {
        const db = ev.target.result;
        if (!db.objectStoreNames.contains(STORE_KEYS)) db.createObjectStore(STORE_KEYS);
        if (!db.objectStoreNames.contains(STORE_DATA)) db.createObjectStore(STORE_DATA);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error("IDB open error"));
    });
    return _dbPromise;
  }

  async function getNonExtractableKey() {
    if (_keyPromise) return _keyPromise;
    _keyPromise = (async () => {
      const db = await openVaultDb();
      const existing = await new Promise((resolve) => {
        const tx = db.transaction(STORE_KEYS, "readonly");
        const r = tx.objectStore(STORE_KEYS).get("master_aes_gcm_256");
        r.onsuccess = () => resolve(r.result || null);
        r.onerror = () => resolve(null);
      });
      if (existing) return existing;
      const key = await crypto.subtle.generateKey(
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt", "decrypt"]
      );
      await new Promise((resolve) => {
        const tx = db.transaction(STORE_KEYS, "readwrite");
        tx.objectStore(STORE_KEYS).put(key, "master_aes_gcm_256");
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
      return key;
    })();
    return _keyPromise;
  }

  const VAULT_SCHEMA_PREFIX = "v1|";
  window.__CH_EST_SEANCE_TERMINEE = function(isoDate) {
    const iso = String(isoDate || "").slice(0, 10);
    const nowTn = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Tunis" }));
    const todayTn = `${nowTn.getFullYear()}-${String(nowTn.getMonth() + 1).padStart(2, "0")}-${String(nowTn.getDate()).padStart(2, "0")}`;
    if (iso && iso < todayTn) return true;
    if (iso === todayTn) {
      const hhmm = nowTn.getHours() * 100 + nowTn.getMinutes();
      return hhmm >= 1502;
    }
    return false;
  };

  window.__CH_SEANCE_VAULT = {
    async saveSealed(cacheKey, payloadObj) {
      try {
        if (!cacheKey || !payloadObj) return false;
        const db = await openVaultDb();
        const key = await getNonExtractableKey();
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const rawBytes = new TextEncoder().encode(JSON.stringify(payloadObj));
        const cipherBuf = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, rawBytes);
        const record = { iv: Array.from(iv), data: new Uint8Array(cipherBuf), ts: Date.now() };
        await new Promise((resolve) => {
          const tx = db.transaction(STORE_DATA, "readwrite");
          const st = tx.objectStore(STORE_DATA);
          st.put(record, VAULT_SCHEMA_PREFIX + cacheKey);
          const cntReq = st.count();
          cntReq.onsuccess = () => {
            if (cntReq.result > MAX_ENTRIES) {
              const cur = st.openCursor();
              cur.onsuccess = (e) => {
                const c = e.target.result;
                if (c) st.delete(c.key);
              };
            }
          };
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        });
        return true;
      } catch (e) {
        if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") {
          window.__CH_GUARD("VAULT_SAVE", e);
        }
        return false;
      }
    },

    async loadSealed(cacheKey) {
      try {
        if (!cacheKey) return null;
        const db = await openVaultDb();
        const key = await getNonExtractableKey();
        const rec = await new Promise((resolve) => {
          const tx = db.transaction(STORE_DATA, "readonly");
          const r = tx.objectStore(STORE_DATA).get(VAULT_SCHEMA_PREFIX + cacheKey);
          r.onsuccess = () => resolve(r.result || null);
          r.onerror = () => resolve(null);
        });
        if (!rec || !rec.iv || !rec.data) return null;
        const iv = new Uint8Array(rec.iv);
        const plainBuf = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, rec.data);
        return JSON.parse(new TextDecoder().decode(plainBuf));
      } catch (e) {
        if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") {
          window.__CH_GUARD("VAULT_LOAD", e);
        }
        return null;
      }
    }
  };
})();


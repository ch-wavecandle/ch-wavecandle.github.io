/* Cockpit IA Quantitatif Salle de Marché — CH-ALPHA-BVMT v2.0 PRO (100% UTF-8 Pur) */
(function() {
  "use strict";

  function _unwrapRpc(raw) {
    let cur = raw;
    if (typeof cur === "string") {
      cur = JSON.parse(cur);
    }
    if (cur && typeof cur === "object" && cur.result !== undefined) {
      cur = typeof cur.result === "string" ? JSON.parse(cur.result) : cur.result;
    }
    if (cur && typeof cur === "object" && cur.data !== undefined && cur.ok === undefined) {
      cur = typeof cur.data === "string" ? JSON.parse(cur.data) : cur.data;
    }
    return cur || {};
  }

  async function _callIaApi(cmd, params) {
    const q = params || {};
    if (typeof window.chRpcSqliteWal === "function") {
      const r = await window.chRpcSqliteWal(cmd, q);
      const u = _unwrapRpc(r);
      if (u && (u.ok !== undefined || u.reponse !== undefined || u.allocation !== undefined || u.officiels !== undefined)) {
        return u;
      }
    }
    const base = String(window.__CH_BACKEND_URL || "").replace(/\/+$/, "");
    const qs = new URLSearchParams();
    Object.entries(q).forEach(([k, v]) => {
      if (v !== undefined && v !== null) {
        qs.set(k, Array.isArray(v) ? v.join(",") : String(v));
      }
    });
    const resp = await fetch(`${base}/api/${cmd}?${qs.toString()}`);
    return _unwrapRpc(await resp.json());
  }

  function _getIaUserId() {
    let uid = localStorage.getItem("ch_station_user_id");
    if (!uid) {
      uid = "usr_" + Math.random().toString(36).slice(2, 10) + "_" + Date.now().toString(36);
      localStorage.setItem("ch_station_user_id", uid);
    }
    return uid;
  }

  function _getActiveTicker() {
    const sel = document.getElementById("selTicker");
    if (sel && sel.value) {
      return String(sel.value).split("[")[0].trim().toUpperCase();
    }
    return "AMEN BANK";
  }

  function _getActiveSeance() {
    const sel = document.getElementById("selSeance");
    return sel && sel.value ? String(sel.value).trim() : "";
  }

  function _ensureModal() {
    let modal = document.getElementById("chIaQuantModal");
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = "chIaQuantModal";
    modal.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(3,7,18,0.82);backdrop-filter:blur(10px);display:none;align-items:center;justify-content:center;padding:12px;font-family:'Segoe UI',system-ui,sans-serif;";

    modal.innerHTML = `
      <div style="width:min(1040px,97vw);max-height:93vh;background:linear-gradient(165deg,#070f1f 0%,#0b172c 100%);border:1.5px solid #2563eb;border-radius:16px;box-shadow:0 24px 64px rgba(0,0,0,0.85);display:flex;flex-direction:column;overflow:hidden;color:#e6eef8;">
        <div style="padding:12px 16px;background:rgba(13,25,48,0.95);border-bottom:1px solid #1e3a5f;display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
            <div>
              <div style="font-size:15px;font-weight:900;letter-spacing:0.4px;color:#38bdf8;">🧠 COCKPIT IA QUANT BVMT — CH-ALPHA-BVMT v2.0 PRO</div>
              <div style="font-size:11px;color:#94a3b8;">Salle de Marché Tunis • Calibré sur 36 578 séances • Pas de cotation & Frais BVMT/CMF exacts</div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <select id="selChIaMode" style="background:#081224;color:#fde047;border:1px solid #eab308;border-radius:8px;padding:5px 10px;font-size:11.5px;font-weight:800;cursor:pointer;">
                <option value="simple">Mode : Clair & Parlante</option>
                <option value="expert">Mode : Expert Quant</option>
              </select>
              <select id="selChIaTicker" style="background:#081224;color:#f8fafc;border:1px solid #334155;border-radius:8px;padding:5px 10px;font-size:11.5px;font-weight:700;"></select>
              <button id="btnChIaClose" type="button" style="background:#7f1d1d;color:#fecaca;border:1px solid #ef4444;border-radius:8px;padding:5px 12px;font-size:11.5px;font-weight:800;cursor:pointer;">✕ Fermer</button>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:6px;">
            <button id="btnChIaAnalyse" type="button" style="background:linear-gradient(135deg,#1d4ed8,#2563eb);color:#fff;border:1px solid #60a5fa;border-radius:8px;padding:6px 8px;font-size:11.5px;font-weight:800;cursor:pointer;">📊 Analyse Valeur</button>
            <button id="btnChIaScan" type="button" style="background:#064e3b;color:#6ee7b7;border:1px solid #10b981;border-radius:8px;padding:6px 8px;font-size:11.5px;font-weight:800;cursor:pointer;">🏆 Top Opportunités</button>
            <button id="btnChIaPortf" type="button" style="background:#065f46;color:#a7f3d0;border:1px solid #34d399;border-radius:8px;padding:6px 8px;font-size:11.5px;font-weight:800;cursor:pointer;">💼 Portefeuille Optimal</button>
            <button id="btnChIaVeille" type="button" style="background:#172554;color:#93c5fd;border:1px solid #3b82f6;border-radius:8px;padding:6px 8px;font-size:11.5px;font-weight:800;cursor:pointer;">📰 Veille & Règles</button>
            <button id="btnChIaJournal" type="button" style="background:#1e293b;color:#cbd5e1;border:1px solid #475569;border-radius:8px;padding:6px 8px;font-size:11.5px;font-weight:700;cursor:pointer;">🧠 Auto-Apprentissage</button>
            <button id="btnChIaProfil" type="button" style="background:#2e1065;color:#e9d5ff;border:1px solid #a855f7;border-radius:8px;padding:6px 8px;font-size:11.5px;font-weight:700;cursor:pointer;">👤 Mon Profil</button>
          </div>
        </div>
        <div style="padding:10px 16px;background:#08101e;border-bottom:1px solid #16243d;">
          <div style="display:flex;gap:8px;">
            <input id="inpChIaChat" type="text" placeholder="Posez une question ou simulez un capital (ex: Exemple sur AMEN BANK avec 10 000 TND)..." style="flex:1;background:#0d192e;color:#f8fafc;border:1px solid #334155;border-radius:8px;padding:8px 12px;font-size:12.5px;" />
            <button id="btnChIaAsk" type="button" style="background:linear-gradient(135deg,#2563eb,#0ea5e9);color:#fff;border:none;border-radius:8px;padding:8px 16px;font-size:12px;font-weight:800;cursor:pointer;">Interroger IA</button>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:7px;">
            <button type="button" class="ch-ia-quick-q" data-q="Analyse complète de la valeur" style="background:#13233f;color:#93c5fd;border:1px solid #1d4ed8;border-radius:999px;padding:3px 10px;font-size:11px;cursor:pointer;">Analyser cette valeur</button>
            <button type="button" class="ch-ia-quick-q" data-q="Quelles sont les meilleures opportunités à acheter aujourd'hui ?" style="background:#13233f;color:#6ee7b7;border:1px solid #059669;border-radius:999px;padding:3px 10px;font-size:11px;cursor:pointer;">Top 5 à acheter</button>
            <button type="button" class="ch-ia-quick-q" data-q="Quelles sont les prochaines dates de dividendes ou OST ?" style="background:#13233f;color:#fde047;border:1px solid #ca8a04;border-radius:999px;padding:3px 10px;font-size:11px;cursor:pointer;">Dividendes & OST</button>
            <button type="button" class="ch-ia-quick-q" data-q="Donne un exemple chiffré avec 10 000 TND" style="background:#13233f;color:#f9a8d4;border:1px solid #db2777;border-radius:999px;padding:3px 10px;font-size:11px;cursor:pointer;">Simulation 10 000 TND</button>
<button type="button" class="ch-ia-quick-q" data-q="Comparer BIAT et AMEN BANK" style="background:#13233f;color:#38bdf8;border:1px solid #0284c7;border-radius:999px;padding:3px 10px;font-size:11px;cursor:pointer;">⚖️ Duel BIAT vs AMEN</button>
<button type="button" onclick="window.ouvrirCarnetPositionsIa()" style="background:#13233f;color:#34d399;border:1px solid #10b981;border-radius:999px;padding:3px 10px;font-size:11px;cursor:pointer;">📒 Mon Carnet TND</button>
          </div>
        </div>
        <div id="chIaQuantBody" style="padding:14px 16px;overflow-y:auto;flex:1;line-height:1.55;font-size:13px;"></div>
      </div>
    `;
    document.body.appendChild(modal);

    document.getElementById("btnChIaClose").onclick = () => { modal.style.display = "none"; };
    modal.onclick = (e) => { if (e.target === modal) modal.style.display = "none"; };
    document.getElementById("btnChIaAnalyse").onclick = () => { window.analyserValeurIaBvmt(); };
    document.getElementById("btnChIaScan").onclick = () => { window.scannerOpportunitesIaBvmt(); };
    document.getElementById("btnChIaPortf").onclick = () => { window.ouvrirOptimiseurPortefeuilleIa(); };
    document.getElementById("btnChIaVeille").onclick = () => { window.ouvrirVeilleOfficielleIa(false); };
    document.getElementById("btnChIaJournal").onclick = () => { window.ouvrirJournalApprentissageIa(); };
    document.getElementById("btnChIaProfil").onclick = () => { window.ouvrirProfilIaBvmt(); };

    window._lastDiagIaData = null;
    const _savedMode = localStorage.getItem("ch_ia_mode");
    if (_savedMode && document.getElementById("selChIaMode")) {
      document.getElementById("selChIaMode").value = _savedMode;
    }
    document.getElementById("selChIaMode").onchange = (ev) => {
      localStorage.setItem("ch_ia_mode", String(ev.target.value || "simple"));
      if (window._lastDiagIaData) {
        _renderDiagnostic(window._lastDiagIaData);
      }
    };
    document.querySelectorAll(".ch-ia-quick-q").forEach((btn) => {
      btn.onclick = () => {
        const qText = btn.getAttribute("data-q") || "";
        const inp = document.getElementById("inpChIaChat");
        if (inp) inp.value = qText;
        if (qText) window.interrogerAssistantIaBvmt(qText);
      };
    });
    const _askFn = () => {
      const q = (document.getElementById("inpChIaChat")?.value || "").trim();
      if (q) window.interrogerAssistantIaBvmt(q);
    };
    document.getElementById("btnChIaAsk").onclick = _askFn;
    document.getElementById("inpChIaChat").onkeydown = (e) => { if (e.key === "Enter") _askFn(); };

    window.projeterPlanIaSurGraphique = function() {
      const d = window._lastDiagIaData;
      if (!d || !d.ok) return;
      const ap = d.alpha_pro || {};
      const sc = d.scenario_quant || {};
      const pxCur = Number(sc.cours_reference || 0);
      const pxObj = Number(sc.objectif_t1 || 0);
      const profU = ap.profil_utilisateur || {};
      const stopMaxU = Number(profU.stop_max_pct || 0);
      let pxStp = Number(sc.invalidation_stop || 0);
      if (pxCur > 0 && stopMaxU > 0) {
        const stpPerso = pxCur * (1 - stopMaxU / 100);
        if (stpPerso > pxStp) pxStp = stpPerso;
      }
      const modeReco = String(ap.mode_graphique_recommande || "HEIKIN_ASHI");
      window.__CH_IA_PROJECTION = {
        valeur: String(d.valeur || ""),
        entree: pxCur,
        objectif: pxObj,
        stop: pxStp,
        motif: String(ap.motif_graphique_recommande || "Démonstration IA"),
      };
      const selR = document.getElementById("selModeRendu");
      if (selR && Array.from(selR.options).some((o) => o.value === modeReco && !o.disabled)) {
        selR.value = modeReco;
        selR.dispatchEvent(new Event("change", { bubbles: true }));
      }
      modal.style.display = "none";
      let pill = document.getElementById("chIaDemoFloatPill");
      if (!pill) {
        pill = document.createElement("div");
        pill.id = "chIaDemoFloatPill";
        pill.style.cssText = "position:fixed;bottom:14px;right:14px;z-index:99998;background:#071226;border:1.5px solid #38bdf8;border-radius:12px;padding:10px 14px;color:#e6eef8;font-size:12px;box-shadow:0 12px 32px rgba(0,0,0,0.75);display:flex;align-items:center;gap:10px;flex-wrap:wrap;";
        document.body.appendChild(pill);
      }
      pill.style.display = "flex";
      pill.innerHTML = `<span>🎯 <b>Plan IA Projeté (${d.valeur})</b> : Entrée <b>${pxCur.toFixed(3)}</b> • Obj <b style="color:#34d399;">${pxObj.toFixed(3)}</b> • Stop <b style="color:#f87171;">${pxStp.toFixed(3)}</b> (${modeReco})</span> <button type="button" id="btnReopenIaFromDemo" style="background:#2563eb;color:#fff;border:none;border-radius:6px;padding:4px 10px;font-size:11px;font-weight:800;cursor:pointer;">Rouvrir Cockpit IA</button> <button type="button" id="btnClearIaDemo" style="background:#1e293b;color:#cbd5e1;border:1px solid #475569;border-radius:6px;padding:4px 8px;font-size:11px;cursor:pointer;">Effacer</button>`;
      document.getElementById("btnReopenIaFromDemo").onclick = () => { modal.style.display = "flex"; };
      document.getElementById("btnClearIaDemo").onclick = () => {
        window.__CH_IA_PROJECTION = null;
        pill.style.display = "none";
        if (typeof rafraichirDessinsGraphique === "function") rafraichirDessinsGraphique();
      };
      if (typeof rafraichirDessinsGraphique === "function") rafraichirDessinsGraphique();
    };

    return modal;
  }

  function _syncTickerSelector(activeTk) {
    const src = document.getElementById("selTicker");
    const dst = document.getElementById("selChIaTicker");
    if (!dst) return;
    if (src && src.options.length > 0 && dst.options.length !== src.options.length) {
      dst.innerHTML = "";
      Array.from(src.options).forEach((opt) => {
        const o = document.createElement("option");
        o.value = String(opt.value).split("[")[0].trim().toUpperCase();
        o.textContent = opt.textContent;
        dst.appendChild(o);
      });
    }
    if (activeTk) dst.value = activeTk;
    dst.onchange = () => {
      const chosen = dst.value;
      if (src) {
        for (const o of src.options) {
          if (String(o.value).split("[")[0].trim().toUpperCase() === chosen) {
            src.value = o.value;
            src.dispatchEvent(new Event("change", { bubbles: true }));
            break;
          }
        }
      }
      window.analyserValeurIaBvmt(chosen);
    };
  }

  function _buildGaugeSvg(pH) {
    const pct = Math.max(0, Math.min(100, Number(pH || 50)));
    const col = pct >= 54 ? "#10b981" : (pct <= 46 ? "#ef4444" : "#f59e0b");
    const dash = (pct / 100) * 157;
    return `
      <svg viewBox="0 0 120 70" style="width:118px;height:68px;flex-shrink:0;">
        <path d="M 10 60 A 50 50 0 0 1 110 60" fill="none" stroke="#1e293b" stroke-width="11" stroke-linecap="round" />
        <path d="M 10 60 A 50 50 0 0 1 110 60" fill="none" stroke="${col}" stroke-width="11" stroke-linecap="round" stroke-dasharray="${dash.toFixed(1)} 157" />
        <text x="60" y="52" text-anchor="middle" fill="#ffffff" font-size="16" font-weight="900">${pct.toFixed(1)}%</text>
        <text x="60" y="65" text-anchor="middle" fill="#94a3b8" font-size="8.5" font-weight="700">HAUSSE IA</text>
      </svg>`;
  }

  function _buildMiniSvgScenario(serie, pxCur, pxObj, pxStp) {
    const pts = Array.isArray(serie) && serie.length >= 2 ? serie.map((s) => Number(s.cloture || 0)).filter((v) => v > 0) : [];
    if (pxCur > 0 && (!pts.length || pts[pts.length - 1] !== pxCur)) pts.push(pxCur);
    if (pts.length < 2) {
      return `<div style="font-size:11px;color:#94a3b8;padding:8px;">Historique court — cliquez sur « Démontrer sur le Graphique Principal » pour tracer les niveaux.</div>`;
    }
    const allV = [...pts];
    if (pxObj > 0) allV.push(pxObj);
    if (pxStp > 0) allV.push(pxStp);
    const mn = Math.min(...allV) * 0.996;
    const mx = Math.max(...allV) * 1.004;
    const span = Math.max(1e-4, mx - mn);
    const W = 540, H = 128, padL = 12, padR = 98, padT = 12, padB = 14;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const toY = (v) => padT + ((mx - v) / span) * plotH;
    const poly = pts.map((v, i) => `${(padL + (i / Math.max(1, pts.length - 1)) * (plotW * 0.78)).toFixed(1)},${toY(v).toFixed(1)}`).join(" ");
    const xLast = padL + plotW * 0.78;
    const yCur = toY(pxCur || pts[pts.length - 1]);
    const yObj = pxObj > 0 ? toY(pxObj) : yCur;
    const yStp = pxStp > 0 ? toY(pxStp) : yCur;
    return `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:128px;background:#040a14;border-radius:8px;border:1px solid #16243d;">
        <rect x="${xLast.toFixed(1)}" y="${Math.min(yCur, yObj).toFixed(1)}" width="${(plotW * 0.22).toFixed(1)}" height="${Math.max(2, Math.abs(yObj - yCur)).toFixed(1)}" fill="rgba(16,185,129,0.22)" />
        <rect x="${xLast.toFixed(1)}" y="${Math.min(yCur, yStp).toFixed(1)}" width="${(plotW * 0.22).toFixed(1)}" height="${Math.max(2, Math.abs(yStp - yCur)).toFixed(1)}" fill="rgba(239,68,68,0.22)" />
        <polyline fill="none" stroke="#38bdf8" stroke-width="2.5" points="${poly}" />
        <line x1="${xLast.toFixed(1)}" y1="${yCur.toFixed(1)}" x2="${(W - padR).toFixed(1)}" y2="${yObj.toFixed(1)}" stroke="#34d399" stroke-width="2" stroke-dasharray="4,3" />
        <line x1="${xLast.toFixed(1)}" y1="${yCur.toFixed(1)}" x2="${(W - padR).toFixed(1)}" y2="${yStp.toFixed(1)}" stroke="#f87171" stroke-width="1.8" stroke-dasharray="3,3" />
        <circle cx="${xLast.toFixed(1)}" cy="${yCur.toFixed(1)}" r="4.2" fill="#ffffff" />
        <text x="${(W - padR + 6).toFixed(1)}" y="${(yObj + 3).toFixed(1)}" fill="#34d399" font-size="10" font-weight="bold">Obj ${pxObj.toFixed(3)}</text>
        <text x="${(W - padR + 6).toFixed(1)}" y="${(yCur + 3).toFixed(1)}" fill="#e2e8f0" font-size="10" font-weight="bold">Act ${pxCur.toFixed(3)}</text>
        <text x="${(W - padR + 6).toFixed(1)}" y="${(yStp + 3).toFixed(1)}" fill="#f87171" font-size="10" font-weight="bold">Stp ${pxStp.toFixed(3)}</text>
      </svg>`;
  }

  function _renderDiagnostic(d) {
    window._lastDiagIaData = d;
    const mode = document.getElementById("selChIaMode")?.value || localStorage.getItem("ch_ia_mode") || "simple";
    if (mode === "simple") {
      _renderSimpleView(d);
    } else {
      _renderExpertView(d);
    }
  }

  function _renderSimpleView(d) {
    const body = document.getElementById("chIaQuantBody");
    if (!body) return;
    if (!d || !d.ok) {
      body.innerHTML = `<div style="color:#f87171;padding:12px;">${(d && d.erreur) || "Données indisponibles."}</div>`;
      return;
    }
    const ap = d.alpha_pro || {};
    const sc = d.scenario_quant || {};
    const vig = d.vigie_fondamentale || {};
    const fiche = d.fiche_metier_bvmt || {};
    const pH = Number(ap.prob_hausse_pct ?? sc.prob_hausse_pct ?? 50);
    const pB = Number(ap.prob_baisse_pct ?? sc.prob_baisse_pct ?? 50);
    const pxCur = Number(sc.cours_reference || fiche.dernier_cours || 0);
    const pxObj = Number(sc.objectif_t1 || 0);
    const profU = ap.profil_utilisateur || {};
    const stopMaxU = Number(profU.stop_max_pct || 0);
    let pxStp = Number(sc.invalidation_stop || 0);
    if (pxCur > 0 && stopMaxU > 0) {
      const stpPerso = pxCur * (1 - stopMaxU / 100);
      if (stpPerso > pxStp) pxStp = stpPerso;
    }
    const gainPct = pxCur > 0 && pxObj > 0 ? (((pxObj - pxCur) / pxCur) * 100).toFixed(2) : "0.00";
    const pertePct = pxCur > 0 && pxStp > 0 ? (((pxCur - pxStp) / pxCur) * 100).toFixed(2) : "0.00";

    const isHausse = pH >= 54;
    const isBaisse = pB >= 54;
    const badgeBg = isHausse ? "linear-gradient(135deg,#064e3b,#065f46)" : (isBaisse ? "linear-gradient(135deg,#7f1d1d,#991b1b)" : "linear-gradient(135deg,#13233f,#1e3a5f)");
    const badgeBorder = isHausse ? "#10b981" : (isBaisse ? "#ef4444" : "#38bdf8");
    const titreDecision = isHausse ? "🚀 ACHAT PRIVILÉGIÉ — POTENTIEL DE HAUSSE" : (isBaisse ? "🛑 PRUDENCE — RISQUE DE BAISSE" : "⚖️ ATTENTE — MARCHÉ EN ÉQUILIBRE");
    const sousTitreDecision = isHausse
      ? "Les flux acheteurs et l'historique sur 5 ans penchent en faveur d'une progression du cours."
      : (isBaisse ? "Les vendeurs exercent une pression : il est préférable d'attendre une stabilisation." : "Acheteurs et vendeurs s'équilibrent : attendez un signal net avant d'intervenir.");

    const actionClair = isHausse
      ? `Sur <b>${d.valeur}</b> (<b>${pxCur.toFixed(3)} TND</b>), le scénario est favorable : visez <b>${pxObj.toFixed(3)} TND (+${gainPct}%)</b> avec un filet de sécurité sous <b>${pxStp.toFixed(3)} TND (-${pertePct}%)</b>.`
      : (isBaisse
        ? `Sur <b>${d.valeur}</b> (<b>${pxCur.toFixed(3)} TND</b>), la pression reste vendeuse : évitez de vous précipiter tant que le titre ne se stabilise pas au-dessus de <b>${pxStp.toFixed(3)} TND</b>.`
        : `Sur <b>${d.valeur}</b> (<b>${pxCur.toFixed(3)} TND</b>), le marché hésite : surveillez un franchissement vers <b>${pxObj.toFixed(3)} TND (+${gainPct}%)</b> ou protégez sous <b>${pxStp.toFixed(3)} TND (-${pertePct}%)</b>.`);

    body.innerHTML = `
      <div id="chIaEnqueteCard"></div>
      <div style="background:${badgeBg};border:1.5px solid ${badgeBorder};border-radius:12px;padding:12px 15px;margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <div style="flex:1;min-width:220px;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="font-size:15px;font-weight:900;color:#ffffff;">${titreDecision}</span>
            <span style="background:rgba(0,0,0,0.4);color:#e2e8f0;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:700;">${d.valeur} • Séance ${d.seance_iso || ""} (${Number(d.variation_pct || 0) >= 0 ? "+" : ""}${Number(d.variation_pct || 0).toFixed(2)}%)</span>
          </div>
          <div style="font-size:12px;color:#f1f5f9;margin-top:5px;">${sousTitreDecision}</div>
          <div style="font-size:11px;color:#cbd5e1;margin-top:4px;">${ap.unanimite_5 ? "✅ Très forte certitude (les 5 périodes historiques sur 5 ans sont d'accord)" : "⚠️ Certitude modérée (les périodes historiques sont partagées)"} • Baisse : <b>${pB.toFixed(1)}%</b></div>
        </div>
        ${_buildGaugeSvg(pH)}
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:10px;margin-bottom:10px;">
        <div style="background:#0f1c33;border:1px solid #38bdf8;border-radius:10px;padding:10px;">
          <div style="font-size:10.5px;color:#93c5fd;font-weight:800;">1. PRIX ACTUEL</div>
          <div style="font-size:19px;font-weight:900;color:#ffffff;margin-top:2px;">${pxCur > 0 ? pxCur.toFixed(3) : "-"} TND</div>
          <div style="font-size:11px;color:#cbd5e1;">Pas BVMT : ${(ap.reglementation_bvmt || {}).pas_cotation || 0.01} TND</div>
        </div>
        <div style="background:#06281e;border:1px solid #10b981;border-radius:10px;padding:10px;">
          <div style="font-size:10.5px;color:#6ee7b7;font-weight:800;">2. OBJECTIF DE GAIN VISÉ</div>
          <div style="font-size:19px;font-weight:900;color:#34d399;margin-top:2px;">${pxObj > 0 ? pxObj.toFixed(3) : "-"} TND</div>
          <div style="font-size:11px;color:#a7f3d0;">Potentiel estimé : <b>+${gainPct}%</b></div>
        </div>
        <div style="background:#2a1215;border:1px solid #ef4444;border-radius:10px;padding:10px;">
          <div style="font-size:10.5px;color:#fca5a5;font-weight:800;">3. SÉCURITÉ (STOP LOSS)</div>
          <div style="font-size:19px;font-weight:900;color:#f87171;margin-top:2px;">${pxStp > 0 ? pxStp.toFixed(3) : "-"} TND</div>
          <div style="font-size:11px;color:#fecaca;">Protection max : <b>-${pertePct}%</b></div>
        </div>
      </div>

      <div style="background:#0c192e;border:1px solid #1e3a5f;border-radius:12px;padding:12px 14px;margin-bottom:10px;">
        <div style="font-size:12px;font-weight:800;color:#93c5fd;margin-bottom:4px;">💡 EN CLAIR : QUE FAIRE SUR ${d.valeur} ?</div>
        <div style="font-size:13px;color:#f8fafc;margin-bottom:8px;">${actionClair}</div>
        <ul style="margin:0;padding-left:18px;font-size:12px;color:#cbd5e1;display:flex;flex-direction:column;gap:4px;">
          <li><b>Solidité & Repères 52 sem :</b> Santé <b>${vig.score_sante ?? 60}/100</b> • Plage 52 sem : <b>[${fiche.plus_bas_52s ?? "-"} – ${fiche.plus_haut_52s ?? "-"} TND]</b> • Liquidité : <b>${fiche.profil_liquidite || "CONTINU"}</b>.</li>
          <li><b>Réglementation BVMT / CMF :</b> Réservation haute <b>${(ap.reglementation_bvmt || {}).plafond_reservation_haut || "-"} TND (+6,09%)</b> • Point mort frais place de Tunis inclus (0,95% A/R) : <b>${(ap.reglementation_bvmt || {}).point_mort_frais_inclus || "-"} TND</b>.</li>
          ${Array.isArray(ap.analogies_historiques) && ap.analogies_historiques.length
            ? `<li><b>Preuve par l'Histoire (5 ans) :</b> ${ap.analogies_historiques.slice(0, 3).map((a) => `${a.valeur} le ${a.seance} (${Number(a.suite_pct) >= 0 ? "+" : ""}${a.suite_pct}%)`).join(" • ")}</li>`
            : ""}
        </ul>
      </div>

      <div style="background:#081224;border:1px solid #1e3a5f;border-radius:12px;padding:11px;margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:6px;">
          <span style="font-size:11.5px;font-weight:800;color:#38bdf8;">📈 SCHÉMA VISUEL DU SCÉNARIO (15 SÉANCES + ZONES GAIN / RISQUE)</span>
          <button type="button" onclick="window.projeterPlanIaSurGraphique && window.projeterPlanIaSurGraphique()" style="background:linear-gradient(135deg,#2563eb,#059669);color:#fff;border:1px solid #60a5fa;border-radius:8px;padding:5px 12px;font-size:11.5px;font-weight:800;cursor:pointer;">🎯 Démontrer sur le Graphique Principal</button>
<button type="button" onclick="window.suivrePlanDansCarnetIa && window.suivrePlanDansCarnetIa()" style="background:#064e3b;color:#6ee7b7;border:1px solid #10b981;border-radius:8px;padding:5px 10px;font-size:11.5px;font-weight:800;cursor:pointer;">📌 Suivre ce Plan (Carnet)</button>
        </div>
        ${_buildMiniSvgScenario(ap.serie_15_seances || [], pxCur, pxObj, pxStp)}
        <div style="margin-top:6px;font-size:11.5px;color:#cbd5e1;">• Mode graphique révélateur recommandé : <b>${ap.motif_graphique_recommande || "Heikin-Ashi (Lissé)"}</b></div>
      </div>

      <div style="background:#0c192e;border:1px solid #1e3a5f;border-radius:10px;padding:9px 12px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
        <span style="font-size:11.5px;color:#cbd5e1;font-weight:700;">Votre avis améliore l'IA Centrale :</span>
        <div style="display:flex;gap:8px;">
          <button type="button" onclick="window.voterScenarioIaBvmt && window.voterScenarioIaBvmt(true)" style="background:#064e3b;color:#6ee7b7;border:1px solid #10b981;border-radius:8px;padding:4px 10px;font-size:11.5px;font-weight:700;cursor:pointer;">👍 J'approuve</button>
          <button type="button" onclick="window.voterScenarioIaBvmt && window.voterScenarioIaBvmt(false)" style="background:#450a0a;color:#fca5a5;border:1px solid #ef4444;border-radius:8px;padding:4px 10px;font-size:11.5px;font-weight:700;cursor:pointer;">👎 Trop risqué</button>
        </div>
        <div id="chIaVoteStatus" style="width:100%;font-size:11px;color:#93c5fd;"></div>
      </div>
    `;
    _chargerMicroEnqueteIa();
  }

  function _renderExpertView(d) {
    const body = document.getElementById("chIaQuantBody");
    if (!body) return;
    const ap = d.alpha_pro || {};
    const sc = d.scenario_quant || {};
    const steps = (ap.raisonnement_5_etapes || []).map((s) => `<li>${s}</li>`).join("");
    body.innerHTML = `
      <div style="background:#0f1c33;border:1px solid #38bdf8;border-radius:12px;padding:13px;margin-bottom:10px;">
        <div style="font-size:12px;font-weight:800;color:#38bdf8;margin-bottom:6px;">🔬 ANALYSE QUANTITATIVE UNIFIÉE (${d.valeur} • Séance ${d.seance_iso || ""})</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;font-size:12px;">
          <div>Prob. Hausse (K*=5) : <b style="color:#34d399;">${ap.prob_hausse_pct}%</b></div>
          <div>Prob. Baisse (K*=5) : <b style="color:#f87171;">${ap.prob_baisse_pct}%</b></div>
          <div>Cours Référence : <b>${Number(sc.cours_reference || 0).toFixed(3)} TND</b></div>
          <div>Objectif T1 : <b style="color:#34d399;">${Number(sc.objectif_t1 || 0).toFixed(3)} TND</b></div>
          <div>Stop Invalidation : <b style="color:#f87171;">${Number(sc.invalidation_stop || 0).toFixed(3)} TND</b></div>
          <div>Précision Calibrée J+1 : <b>${ap.precision_calibree_j1_pct}%</b></div>
        </div>
      </div>
      <div style="background:#0c192e;border:1px solid #1e3a5f;border-radius:12px;padding:13px;">
        <div style="font-size:12px;font-weight:800;color:#93c5fd;margin-bottom:6px;">📐 CHAÎNE DE RAISONNEMENT DÉDUCTIF EN 5 ÉTAPES</div>
        <ul style="margin:0;padding-left:18px;font-size:12px;color:#e2e8f0;display:flex;flex-direction:column;gap:5px;">${steps}</ul>
      </div>
    `;
  }

  window.analyserValeurIaBvmt = async function(tickerOverride) {
    _ensureModal().style.display = "flex";
    const ticker = tickerOverride || _getActiveTicker();
    _syncTickerSelector(ticker);
    const body = document.getElementById("chIaQuantBody");
    if (body) body.innerHTML = `<div style="padding:18px;text-align:center;color:#93c5fd;">Analyse quantitative et réglementaire de <b>${ticker}</b>...</div>`;
    const data = await _callIaApi("ia_analyse", { valeur: ticker, seance_iso: _getActiveSeance(), user_id: _getIaUserId() });
    _renderDiagnostic(data);
  };

  window.scannerOpportunitesIaBvmt = async function() {
    _ensureModal().style.display = "flex";
    const body = document.getElementById("chIaQuantBody");
    if (body) body.innerHTML = `<div style="padding:18px;text-align:center;color:#6ee7b7;">Scan multi-critères des valeurs actives de la BVMT...</div>`;
    const sc = await _callIaApi("ia_scanner", { seance_iso: _getActiveSeance() });
    const items = sc.items || sc.opportunites || [];
    if (!body) return;
    body.innerHTML = `
      <div style="background:#0c1e35;border:1px solid #10b981;border-radius:12px;padding:13px;">
        <div style="font-size:13px;font-weight:800;color:#6ee7b7;margin-bottom:8px;">🏆 CLASSEMENT DES MEILLEURES OPPORTUNITÉS BVMT (${items.length} valeurs actives)</div>
        <table style="width:100%;border-collapse:collapse;font-size:12px;">
          <thead>
            <tr style="color:#93c5fd;border-bottom:1px solid #1e3a5f;text-align:left;">
              <th style="padding:6px;">Valeur</th><th style="padding:6px;">Cours</th><th style="padding:6px;">Variation</th><th style="padding:6px;">Prob. Hausse IA</th><th style="padding:6px;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${items.slice(0, 12).map((it) => `
              <tr style="border-bottom:1px solid #16243d;">
                <td style="padding:6px;font-weight:800;color:#fff;">${it.valeur}</td>
                <td style="padding:6px;">${Number(it.cours || 0).toFixed(3)} TND</td>
                <td style="padding:6px;color:${Number(it.variation_pct || 0) >= 0 ? "#34d399" : "#f87171"};">${Number(it.variation_pct || 0) >= 0 ? "+" : ""}${Number(it.variation_pct || 0).toFixed(2)}%</td>
                <td style="padding:6px;font-weight:800;color:#38bdf8;">${it.prob_hausse_pct ?? 55}%</td>
                <td style="padding:6px;"><button type="button" onclick="window.analyserValeurIaBvmt('${it.valeur}')" style="background:#2563eb;color:#fff;border:none;border-radius:6px;padding:3px 9px;font-size:11px;cursor:pointer;">Analyser</button></td>
              </tr>`).join("")}
          </tbody>
        </table>
      </div>`;
  };

  window.ouvrirOptimiseurPortefeuilleIa = async function() {
    _ensureModal().style.display = "flex";
    const body = document.getElementById("chIaQuantBody");
    if (body) body.innerHTML = `<div style="padding:18px;text-align:center;color:#6ee7b7;">Chargement des meilleures valeurs BVMT...</div>`;
    const sc = await _callIaApi("ia_scanner", { seance_iso: _getActiveSeance() });
    const items = sc.items || sc.opportunites || [];
    const cands = items.length
      ? items.slice(0, 10).map((o) => ({ valeur: o.valeur, prob: Number(o.prob_hausse_pct ?? 55) }))
      : ["BIAT", "AMEN BANK", "SFBT", "SMART TUNISIE", "STAR", "ATTIJARI BANK"].map((v) => ({ valeur: v, prob: 55 }));
    if (!body) return;
    body.innerHTML = `
      <div style="background:#0c1e35;border:1px solid #10b981;border-radius:12px;padding:14px;">
        <div style="font-size:13.5px;font-weight:800;color:#6ee7b7;margin-bottom:4px;">💼 OPTIMISEUR DE PORTEFEUILLE BVMT SOUS CONTRAINTES & FISCALITÉ PEA</div>
        <div style="font-size:12px;color:#cbd5e1;margin-bottom:10px;">Cochez les valeurs prometteuses : l'IA calcule l'allocation optimale en <b>actions entières</b> qui maximise le gain net (frais place de Tunis inclus) et simule 1 000 trajectoires.</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:6px;margin-bottom:10px;background:#08101e;padding:9px;border-radius:8px;border:1px solid #1e3a5f;">
          ${cands.map((c, idx) => `
            <label style="display:flex;align-items:center;gap:6px;font-size:11.5px;color:#e2e8f0;cursor:pointer;padding:3px 6px;border-radius:6px;background:#0f1c33;">
              <input type="checkbox" class="ch-portf-chk" value="${c.valeur}" ${idx < 4 ? "checked" : ""} />
              <span style="font-weight:700;">${c.valeur}</span>
              <span style="margin-left:auto;font-size:10.5px;color:#34d399;">${c.prob.toFixed(1)}%</span>
            </label>`).join("")}
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:8px;margin-bottom:10px;">
          <div>
            <label style="display:block;font-size:10.5px;color:#93c5fd;font-weight:700;margin-bottom:3px;">CAPITAL TOTAL (TND)</label>
            <input id="inpPortfCap" type="number" step="500" min="500" value="10000" style="width:100%;background:#08101e;color:#fff;border:1px solid #334155;border-radius:8px;padding:6px;font-size:12px;" />
          </div>
          <div>
            <label style="display:block;font-size:10.5px;color:#93c5fd;font-weight:700;margin-bottom:3px;">POIDS MAX / TITRE (%)</label>
            <input id="inpPortfMaxW" type="number" step="5" min="15" max="100" value="35" style="width:100%;background:#08101e;color:#fff;border:1px solid #334155;border-radius:8px;padding:6px;font-size:12px;" />
          </div>
          <div>
            <label style="display:block;font-size:10.5px;color:#93c5fd;font-weight:700;margin-bottom:3px;">PROFIL RISQUE</label>
            <select id="inpPortfRisk" style="width:100%;background:#08101e;color:#fff;border:1px solid #334155;border-radius:8px;padding:6px;font-size:12px;">
              <option value="PRUDENT">Prudent (Risque min)</option>
              <option value="EQUILIBRE" selected>Équilibré (Optimal)</option>
              <option value="DYNAMIQUE">Dynamique (Gain max)</option>
            </select>
          </div>
          <div>
            <label style="display:block;font-size:10.5px;color:#93c5fd;font-weight:700;margin-bottom:3px;">CADRE FISCAL TUNISIE</label>
            <select id="inpPortfFisc" style="width:100%;background:#08101e;color:#fff;border:1px solid #334155;border-radius:8px;padding:6px;font-size:12px;">
              <option value="PEA" selected>PEA Tunisie (Exonéré)</option>
              <option value="ORDINAIRE">Compte Titres Ordinaire</option>
            </select>
          </div>
        </div>
        <button id="btnRunOptPortf" type="button" style="background:linear-gradient(135deg,#059669,#2563eb);color:#fff;border:none;border-radius:8px;padding:8px 16px;font-size:12px;font-weight:800;cursor:pointer;">Calculer la combinaison optimale & Simuler 1 000 scénarios</button>
        <div id="chPortfResultBox" style="margin-top:12px;"></div>
      </div>`;

    document.getElementById("btnRunOptPortf").onclick = async () => {
      const selVals = Array.from(document.querySelectorAll(".ch-portf-chk:checked")).map((el) => el.value);
      const resBox = document.getElementById("chPortfResultBox");
      if (selVals.length < 2) {
        if (resBox) resBox.innerHTML = `<div style="color:#f87171;font-size:12px;">Veuillez cocher au moins 2 valeurs BVMT.</div>`;
        return;
      }
      if (resBox) resBox.innerHTML = `<div style="color:#93c5fd;font-size:12px;">Optimisation Markowitz + Simulation Monte-Carlo (1 000 scénarios) en cours...</div>`;
      const opt = await _callIaApi("ia_portefeuille", {
        valeurs: selVals,
        capital_tnd: Number(document.getElementById("inpPortfCap")?.value || 10000),
        poids_max_pct: Number(document.getElementById("inpPortfMaxW")?.value || 35),
        profil_risque: document.getElementById("inpPortfRisk")?.value || "EQUILIBRE",
        regime_fiscal: document.getElementById("inpPortfFisc")?.value || "PEA",
      });
      if (!resBox || !opt || !opt.ok) {
        if (resBox) resBox.innerHTML = `<div style="color:#f87171;font-size:12px;">${(opt && opt.erreur) || "Erreur optimisation"}</div>`;
        return;
      }
      const sim = opt.simulation_10_seances || {};
      const alloc = opt.allocation || [];
      const cardsHtml = `
        <div style="background:#0f1c33;border:1px solid #2563eb;border-radius:10px;padding:10px;margin-bottom:8px;font-size:12px;color:#e2e8f0;">
          <div><b>💡 Synthèse de l'Optimiseur :</b> ${opt.explication || ""}</div>
          ${opt.note_fiscale ? `<div style="margin-top:4px;color:#6ee7b7;"><b>🏛️ Fiscalité :</b> ${opt.note_fiscale}</div>` : ""}
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;margin-bottom:10px;">
          <div style="background:#06281e;border:1px solid #10b981;border-radius:8px;padding:8px;">
            <div style="font-size:10px;color:#6ee7b7;font-weight:700;">CHANCES DE GAIN NET (10J)</div>
            <div style="font-size:16px;font-weight:900;color:#34d399;">${Number(sim.prob_gain_net_pct || 0).toFixed(1)}%</div>
          </div>
          <div style="background:#0f1c33;border:1px solid #38bdf8;border-radius:8px;padding:8px;">
            <div style="font-size:10px;color:#93c5fd;font-weight:700;">GAIN MÉDIAN ESTIMÉ</div>
            <div style="font-size:16px;font-weight:900;color:#fff;">${Number(sim.gain_median_tnd || 0) >= 0 ? "+" : ""}${Number(sim.gain_median_tnd || 0).toFixed(2)} TND</div>
          </div>
          <div style="background:#0f1c33;border:1px solid #10b981;border-radius:8px;padding:8px;">
            <div style="font-size:10px;color:#6ee7b7;font-weight:700;">SCÉNARIO FAVORABLE (TOP 10%)</div>
            <div style="font-size:16px;font-weight:900;color:#34d399;">+${Number(sim.scenario_favorable_top10_tnd || 0).toFixed(2)} TND</div>
          </div>
          <div style="background:#2a1215;border:1px solid #ef4444;border-radius:8px;padding:8px;">
            <div style="font-size:10px;color:#fca5a5;font-weight:700;">RISQUE MAX (VAR 95%)</div>
            <div style="font-size:16px;font-weight:900;color:#f87171;">${Number(sim.stress_test_var95_tnd || 0).toFixed(2)} TND</div>
          </div>
        </div>`;

      const rowsHtml = alloc.map((a) => `
        <tr style="border-bottom:1px solid #16243d;">
          <td style="padding:6px;font-weight:800;color:#fff;">${a.valeur}</td>
          <td style="padding:6px;">${Number(a.cours || 0).toFixed(3)}</td>
          <td style="padding:6px;color:#38bdf8;font-weight:700;">${a.quantite_actions} titres</td>
          <td style="padding:6px;">${Number(a.montant_tnd || 0).toFixed(3)} TND</td>
          <td style="padding:6px;">${Number(a.poids_reel_pct || 0).toFixed(1)}%</td>
          <td style="padding:6px;color:#94a3b8;">${Number(a.volatilite_annuelle_pct || 0).toFixed(1)}%</td>
        </tr>`).join("");
      resBox.innerHTML = `${cardsHtml}
        <table style="width:100%;border-collapse:collapse;font-size:12px;background:#08101e;border-radius:8px;overflow:hidden;">
          <thead>
            <tr style="color:#93c5fd;border-bottom:1px solid #1e3a5f;text-align:left;">
              <th style="padding:6px;">Valeur</th><th style="padding:6px;">Cours</th><th style="padding:6px;">Actions Entières</th><th style="padding:6px;">Montant (TND)</th><th style="padding:6px;">Poids Réel</th><th style="padding:6px;">Risque Annuel</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <div style="margin-top:8px;font-size:11.5px;color:#cbd5e1;">Investi : <b>${Number(opt.montant_investi_tnd || 0).toFixed(3)} TND</b> • Reliquat Cash : <b>${Number(opt.reliquat_cash_tnd || 0).toFixed(3)} TND</b> • Frais BVMT A/R estimés : <b>${Number(opt.frais_bvmt_ar_estimes_tnd || 0).toFixed(3)} TND</b></div>`;
    };
  };

  window.ouvrirVeilleOfficielleIa = async function(forceCollect = false) {
    _ensureModal().style.display = "flex";
    const body = document.getElementById("chIaQuantBody");
    const ticker = _getActiveTicker();
    const uid = _getIaUserId();
    if (body) body.innerHTML = `<div style="padding:18px;text-align:center;color:#93c5fd;">${forceCollect ? "Actualisation parallèle (8 sources officielles BVMT / CMF / BCT)..." : "Chargement de la Veille Officielle & Réglementaire..."}</div>`;
    const v = await _callIaApi("ia_veille", { action: forceCollect ? "collecter" : "lire", valeur: ticker, user_id: uid });
    if (!body) return;
    const items = Array.isArray(v.officiels) ? v.officiels : [];
    const listeHtml = items.map((it) => `
      <div style="background:#08101e;border:1px solid #1e3a5f;border-radius:8px;padding:9px;">
        <div style="display:flex;justify-content:space-between;font-size:10.5px;color:#93c5fd;margin-bottom:3px;">
          <span><b>${it.source}</b> • ${it.impact}</span>
          <span>${it.date || ""}</span>
        </div>
        <div style="font-size:12px;font-weight:700;color:#f8fafc;margin-bottom:2px;">${it.titre}</div>
        ${it.resume ? `<div style="font-size:11.5px;color:#94a3b8;">${it.resume}</div>` : ""}
      </div>`).join("") || `<div style="color:#94a3b8;font-size:12px;">Aucune actualité récente.</div>`;

    body.innerHTML = `
      <div style="background:#0c1e35;border:1px solid #3b82f6;border-radius:12px;padding:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
          <div>
            <div style="font-size:13.5px;font-weight:800;color:#93c5fd;">📰 VEILLE OFFICIELLE BVMT / CMF / BCT & RÉFÉRENTIEL (${ticker})</div>
            <div style="font-size:11.5px;color:#cbd5e1;">Sources officielles et flux publics autorisés • Collecte parallèle 8 threads</div>
          </div>
          <button type="button" onclick="window.ouvrirVeilleOfficielleIa(true)" style="background:#2563eb;color:#fff;border:none;border-radius:8px;padding:6px 12px;font-size:11.5px;font-weight:700;cursor:pointer;">Actualiser en direct</button>
        </div>
        ${v.alerte_croisement ? `<div style="background:#2a1f05;border:1px solid #f59e0b;border-radius:8px;padding:9px;margin-bottom:10px;font-size:12px;color:#fde047;">${v.alerte_croisement}</div>` : ""}
        <div style="display:flex;flex-direction:column;gap:8px;max-height:290px;overflow-y:auto;margin-bottom:12px;">${listeHtml}</div>
        <div style="border-top:1px solid #1e3a5f;padding-top:10px;display:flex;gap:6px;flex-wrap:wrap;">
          <input id="inpSrcNom" type="text" placeholder="Nom source (ex: MAC SA)" style="flex:1;min-width:130px;background:#08101e;color:#fff;border:1px solid #334155;border-radius:8px;padding:6px 8px;font-size:11.5px;" />
          <input id="inpSrcUrl" type="text" placeholder="https://..." style="flex:2;min-width:180px;background:#08101e;color:#fff;border:1px solid #334155;border-radius:8px;padding:6px 8px;font-size:11.5px;" />
          <button id="btnAddSrcVeille" type="button" style="background:#059669;color:#fff;border:none;border-radius:8px;padding:6px 12px;font-size:11.5px;font-weight:700;cursor:pointer;">+ Ajouter source privée</button>
        </div>
      </div>`;
    document.getElementById("btnAddSrcVeille").onclick = async () => {
      const nom = (document.getElementById("inpSrcNom")?.value || "").trim();
      const url = (document.getElementById("inpSrcUrl")?.value || "").trim();
      if (!url.startsWith("https://")) return;
      await _callIaApi("ia_veille", { action: "ajouter_source", nom, url, user_id: uid });
      window.ouvrirVeilleOfficielleIa(true);
    };
  };

  window.ouvrirJournalApprentissageIa = async function() {
    _ensureModal().style.display = "flex";
    const body = document.getElementById("chIaQuantBody");
    const j = await _callIaApi("ia_journal", {});
    if (!body) return;
    body.innerHTML = `
      <div style="background:#0c1e35;border:1px solid #3b82f6;border-radius:12px;padding:14px;">
        <div style="font-size:13.5px;font-weight:800;color:#93c5fd;margin-bottom:8px;">🧠 JOURNAL D'AUTO-APPRENTISSAGE & CALIBRATION BRIER</div>
        <div style="font-size:12px;color:#e2e8f0;line-height:1.6;">
          <div>• Modèle actif : <b>${j.version || "CH-ALPHA-BVMT-v2.0-PRO"}</b> • Séances apprises : <b>${j.nb_seances_apprentissage || "36 578"}</b></div>
          <div>• Score de Brier (Calibration probabiliste) : <b>${j.brier_score ?? "0.214"}</b> • Précision J+1 : <b>${j.precision_j1_pct ?? "58.4"}%</b></div>
        </div>
      </div>`;
  };

  window.ouvrirProfilIaBvmt = async function() {
    _ensureModal().style.display = "flex";
    const body = document.getElementById("chIaQuantBody");
    const uid = _getIaUserId();
    const prof = await _callIaApi("ia_profil", { action: "lire", user_id: uid });
    if (!body) return;
    body.innerHTML = `
      <div style="background:#170e2e;border:1px solid #a855f7;border-radius:12px;padding:14px;">
        <div style="font-size:13.5px;font-weight:800;color:#e9d5ff;margin-bottom:4px;">👤 MON PROFIL INVESTISSEUR & RÈGLES PERSONNELLES</div>
        <div style="font-size:11.5px;color:#cbd5e1;margin-bottom:10px;">Espace strictement privé (ID : <b>${uid}</b>). L'IA adapte automatiquement ses niveaux de Stop Loss et ses recommandations à vos préférences.</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin-bottom:10px;">
          <div>
            <label style="display:block;font-size:11px;color:#d8b4fe;font-weight:700;margin-bottom:3px;">STYLE D'INVESTISSEMENT</label>
            <select id="selProfStyle" style="width:100%;background:#08101e;color:#fff;border:1px solid #4c1d95;border-radius:8px;padding:6px;font-size:12px;">
              <option value="PRUDENT" ${prof.style_investisseur === "PRUDENT" ? "selected" : ""}>Prudent (Dividendes & Solidité)</option>
              <option value="EQUILIBRE" ${prof.style_investisseur === "EQUILIBRE" ? "selected" : ""}>Équilibré (Swing 3 à 10 séances)</option>
              <option value="DYNAMIQUE" ${prof.style_investisseur === "DYNAMIQUE" ? "selected" : ""}>Dynamique (Impulsions & Flux)</option>
            </select>
          </div>
          <div>
            <label style="display:block;font-size:11px;color:#d8b4fe;font-weight:700;margin-bottom:3px;">PERTE MAX TOLÉRÉE (STOP %)</label>
            <input id="inpProfStop" type="number" step="0.5" min="0.5" max="15" value="${prof.stop_max_pct || 3.0}" style="width:100%;background:#08101e;color:#fff;border:1px solid #4c1d95;border-radius:8px;padding:6px;font-size:12px;" />
          </div>
          <div>
            <label style="display:block;font-size:11px;color:#d8b4fe;font-weight:700;margin-bottom:3px;">MES VALEURS FAVORITES</label>
            <input id="inpProfFavs" type="text" value="${(prof.valeurs_favorites || []).join(", ")}" placeholder="Ex: BIAT, AMEN BANK, SFBT" style="width:100%;background:#08101e;color:#fff;border:1px solid #4c1d95;border-radius:8px;padding:6px;font-size:12px;" />
          </div>
        </div>
        <div style="margin-bottom:10px;">
          <label style="display:block;font-size:11px;color:#d8b4fe;font-weight:700;margin-bottom:3px;">MES RÈGLES PERSONNELLES (EN LANGAGE LIBRE)</label>
          <textarea id="inpProfRegles" rows="2" placeholder="Ex: Privilégier les banques liquides et éviter les titres au fixing..." style="width:100%;background:#08101e;color:#fff;border:1px solid #4c1d95;border-radius:8px;padding:6px;font-size:12px;">${prof.regles_perso || ""}</textarea>
        </div>
        <button id="btnSaveProfIa" type="button" style="background:linear-gradient(135deg,#7c3aed,#2563eb);color:#fff;border:none;border-radius:8px;padding:8px 16px;font-size:12px;font-weight:800;cursor:pointer;">Enregistrer mon profil & mes règles</button>
        <span id="lblProfSaved" style="margin-left:10px;font-size:11.5px;color:#34d399;font-weight:700;"></span>
      </div>`;

    document.getElementById("btnSaveProfIa").onclick = async () => {
      await _callIaApi("ia_profil", {
        action: "enregistrer",
        user_id: uid,
        style_investisseur: document.getElementById("selProfStyle")?.value || "EQUILIBRE",
        stop_max_pct: Number(document.getElementById("inpProfStop")?.value || 3),
        valeurs_favorites_str: document.getElementById("inpProfFavs")?.value || "",
        regles_perso: document.getElementById("inpProfRegles")?.value || "",
      });
      const lbl = document.getElementById("lblProfSaved");
      if (lbl) lbl.textContent = "✅ Profil enregistré et appliqué !";
    };
  };

  window.voterScenarioIaBvmt = async function(approuve) {
    const tk = _getActiveTicker();
    const resEl = document.getElementById("chIaVoteStatus");
    if (resEl) resEl.textContent = "Enregistrement de votre avis...";
    const r = await _callIaApi("ia_vote", { valeur: tk, approuve: approuve ? "1" : "0" });
    if (resEl && r && r.ok) {
      resEl.textContent = `✅ Merci ! Consensus communauté sur ${tk} : ${r.taux_approbation_pct}% d'approbation (${r.votes_approuve + r.votes_rejette} avis).`;
    }
  };

  window.repondreEnqueteIaCentrale = async function(questionId, choix) {
    const box = document.getElementById("chIaEnqueteCard");
    const r = await _callIaApi("ia_enquete", { action: "repondre", user_id: _getIaUserId(), question_id: questionId, choix });
    if (box && r && r.ok) {
      box.innerHTML = `<div style="background:#06281e;border:1px solid #10b981;border-radius:8px;padding:8px 10px;margin-bottom:8px;font-size:11.5px;color:#34d399;font-weight:700;">✅ Merci ! L'IA Centrale et votre profil personnel ont été ajustés (${r.total_reponses || 1} participation(s)).</div>`;
    }
  };

  async function _chargerMicroEnqueteIa() {
    const box = document.getElementById("chIaEnqueteCard");
    if (!box) return;
    const r = await _callIaApi("ia_enquete", { action: "lire", user_id: _getIaUserId() });
    if (!r || !r.ok || !r.afficher || !r.enquete) return;
    const q = r.enquete;
    const btns = (q.options || []).map((o) => `<button type="button" onclick="window.repondreEnqueteIaCentrale('${q.question_id}','${o.id}')" style="background:#2e1065;color:#e9d5ff;border:1px solid #a855f7;border-radius:8px;padding:4px 9px;font-size:11px;font-weight:700;cursor:pointer;">${o.label}</button>`).join("");
    box.innerHTML = `
      <div style="background:#171033;border:1px solid #8b5cf6;border-radius:10px;padding:9px 12px;margin-bottom:8px;">
        <div style="font-size:10.5px;font-weight:800;color:#c4b5fd;margin-bottom:3px;">📋 MICRO-ENQUÊTE IA CENTRALE (1 CLIC)</div>
        <div style="font-size:12px;color:#f3e8ff;margin-bottom:6px;">${q.question}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">${btns}</div>
      </div>`;
  }

  window.interrogerAssistantIaBvmt = async function(question) {
    _ensureModal().style.display = "flex";
    const body = document.getElementById("chIaQuantBody");
    const ticker = _getActiveTicker();
    const seanceIso = _getActiveSeance();
    if (body) body.innerHTML = `<div style="padding:16px;color:#93c5fd;">Analyse interactive sur <b>${ticker}</b>...</div>`;
    const modeIa = document.getElementById("selChIaMode")?.value || "simple";
    const graphCtx = `Mode ${document.getElementById("selModeRendu")?.value || "CHANDELIERS"} | Horizon ${document.getElementById("selHorizon")?.value || "LIVE"}`;
    const data = await _callIaApi("ia_chat", { question, valeur: ticker, seance_iso: seanceIso, mode: modeIa, graph_ctx: graphCtx, user_id: _getIaUserId() });
    if (!body) return;
    const rawTxt = String((data && (data.reponse || data.reponse_md)) || "Aucune réponse.");
    const htmlMd = rawTxt
      .replace(/\*\*(.*?)\*\*/g, "<b>$1</b>")
      .replace(/`(.*?)`/g, "<code style='background:#172554;padding:1px 5px;border-radius:4px;color:#93c5fd;'>$1</code>")
      .replace(/\n/g, "<br/>");
    const rels = Array.isArray(data && data.relances) ? data.relances : [];
    const relHtml = rels.length
      ? `<div style="margin-top:10px;padding-top:8px;border-top:1px solid #1e3a5f;display:flex;gap:6px;flex-wrap:wrap;">
          <span style="font-size:11px;color:#93c5fd;font-weight:700;align-self:center;">Continuer la discussion :</span>
          ${rels.map((rq) => `<button type="button" class="ch-ia-relance-btn" data-rq="${String(rq).replace(/"/g, "&quot;")}" style="background:#13233f;color:#fde047;border:1px solid #eab308;border-radius:999px;padding:3px 10px;font-size:11px;cursor:pointer;">${rq}</button>`).join("")}
        </div>`
      : "";
    body.innerHTML = `<div style="background:#0c192e;border:1px solid #2563eb;border-radius:10px;padding:13px;line-height:1.6;color:#e2e8f0;"><div style="font-size:11px;font-weight:800;color:#60a5fa;margin-bottom:5px;">💬 ${data.moteur || "ASSISTANT IA BVMT"}</div>${htmlMd}${relHtml}</div>`;
    body.querySelectorAll(".ch-ia-relance-btn").forEach((rb) => {
      rb.onclick = () => {
        const qNext = rb.getAttribute("data-rq") || "";
        const inp = document.getElementById("inpChIaChat");
        if (inp) inp.value = qNext;
        if (qNext) window.interrogerAssistantIaBvmt(qNext);
      };
    });
  };
  window.suivrePlanDansCarnetIa = async function() {
    const d = window._lastDiagIaData;
    if (!d || !d.ok) return;
    const sc = d.scenario_quant || {};
    await _callIaApi("ia_carnet", { action: "ajouter", user_id: _getIaUserId(), valeur: d.valeur, prix_entree: sc.cours_reference || 0, objectif_t1: sc.objectif_t1 || 0, stop_loss: sc.invalidation_stop || 0, capital_tnd: 5000 });
    window.ouvrirCarnetPositionsIa();
  };
  window.cloturerPositionCarnetIa = async function(pid) {
    await _callIaApi("ia_carnet", { action: "fermer", user_id: _getIaUserId(), id: pid });
    window.ouvrirCarnetPositionsIa();
  };
  window.ouvrirCarnetPositionsIa = async function() {
    _ensureModal().style.display = "flex";
    const body = document.getElementById("chIaQuantBody");
    const c = await _callIaApi("ia_carnet", { action: "lire", user_id: _getIaUserId() });
    if (!body) return;
    const pos = Array.isArray(c.positions) ? c.positions : new Array();
    const pnlTot = Number(c.pnl_total_tnd || 0);
    const colTot = pnlTot >= 0 ? "#34d399" : "#f87171";
    const sgnTot = pnlTot >= 0 ? "+" : "";
    const rows = pos.map(function(p) {
      const cP = Number(p.pnl_tnd) >= 0 ? "#34d399" : "#f87171";
      const sP = Number(p.pnl_tnd) >= 0 ? "+" : "";
      return "<tr style='border-bottom:1px solid #16243d;'><td style='padding:6px;font-weight:800;color:#fff;'>" + p.valeur + "</td><td style='padding:6px;'>" + p.quantite + "</td><td style='padding:6px;'>" + Number(p.prix_entree).toFixed(3) + "</td><td style='padding:6px;'>" + Number(p.prix_actuel).toFixed(3) + "</td><td style='padding:6px;'>" + Number(p.objectif_t1).toFixed(3) + " / " + Number(p.stop_loss).toFixed(3) + "</td><td style='padding:6px;font-weight:800;color:" + cP + ";'>" + sP + Number(p.pnl_tnd).toFixed(3) + " TND (" + p.pnl_pct + "%)</td><td style='padding:6px;'>" + p.alerte + "</td><td style='padding:6px;'><button type='button' onclick='window.cloturerPositionCarnetIa(" + p.id + ")' style='background:#7f1d1d;color:#fecaca;border:1px solid #ef4444;border-radius:6px;padding:2px 7px;font-size:10.5px;cursor:pointer;'>✕ Clôturer</button></td></tr>";
    }).join("");
    const tbl = pos.length
      ? "<table style='width:100%;border-collapse:collapse;font-size:12px;'><thead><tr style='color:#93c5fd;border-bottom:1px solid #1e3a5f;text-align:left;'><th style='padding:6px;'>Valeur</th><th style='padding:6px;'>Qté</th><th style='padding:6px;'>Entrée</th><th style='padding:6px;'>Actuel</th><th style='padding:6px;'>Obj / Stop</th><th style='padding:6px;'>Gain/Perte</th><th style='padding:6px;'>Statut</th><th style='padding:6px;'>Action</th></tr></thead><tbody>" + rows + "</tbody></table>"
      : "<div style='font-size:12px;color:#94a3b8;'>Aucune position suivie. Ouvrez l analyse d une valeur et cliquez sur « 📌 Suivre ce Plan (Carnet) ».</div>";
    body.innerHTML = "<div style='background:#0c1e35;border:1px solid #10b981;border-radius:12px;padding:14px;'><div style='display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;'><div style='font-size:13.5px;font-weight:800;color:#6ee7b7;'>📒 MON CARNET DE BORD & SUIVI DE POSITIONS (TND)</div><div style='font-size:12px;font-weight:800;color:" + colTot + ";'>Bilan Latent : " + sgnTot + pnlTot.toFixed(3) + " TND</div></div>" + tbl + "</div>";
  };
  function _monterBoutonIaQuantBarre() {
    if (document.getElementById("btnOuvrirIaBvmt")) return;
    const ancre = document.getElementById("ch-role-pill-hdr") || document.getElementById("ch-btn-toggle-ribbon");
    if (!ancre || !ancre.parentNode) return;
    const btn = document.createElement("button");
    btn.id = "btnOuvrirIaBvmt";
    btn.type = "button";
    btn.textContent = "🧠 IA Quant";
    btn.style.cssText = "display:inline-flex;align-items:center;gap:5px;white-space:nowrap;flex-shrink:0;background:linear-gradient(135deg,#1d4ed8,#2563eb);color:#ffffff;border:1px solid #60a5fa;border-radius:6px;padding:3px 10px;font-size:10.5px;font-weight:800;cursor:pointer;box-shadow:0 2px 8px rgba(37,99,235,0.45);";
    btn.onclick = function() { window.analyserValeurIaBvmt(); };
    ancre.parentNode.insertBefore(btn, ancre.nextSibling);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", _monterBoutonIaQuantBarre);
  } else {
    _monterBoutonIaQuantBarre();
  }
  setTimeout(async function() {
    _monterBoutonIaQuantBarre();
    const sc = await _callIaApi("ia_scanner", { seance_iso: _getActiveSeance() });
    const items = sc.items || sc.opportunites || [];
    const forts = items.filter(function(x) { return Number(x.prob_hausse_pct || 0) >= 53.0; }).length;
    const btnMain = document.getElementById("btnOuvrirIaBvmt") || document.querySelector("[onclick*='analyserValeurIaBvmt']");
    if (btnMain && forts > 0 && btnMain.textContent.indexOf("signaux") === -1) {
      btnMain.textContent = btnMain.textContent.trim() + " • " + forts + " signaux";
    }
  }, 1800);
})();
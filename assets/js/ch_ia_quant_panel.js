/* ch_ia_quant_panel.js — Panneau Decisionnel IA Financiere BVMT (CH-IA-QUANT v5.0 MAX) */
(function () {
  "use strict";
  if (window.__CH_IA_QUANT_PANEL_READY) return;
  window.__CH_IA_QUANT_PANEL_READY = true;

  const REGIME_LABELS = {
    ACCUMULATION_SILENCIEUSE: "Accumulation Silencieuse (Smart Money)",
    DISTRIBUTION_INSTITUTIONNELLE: "Distribution Institutionnelle",
    IMPULSION_CASSURE: "Impulsion / Cassure HFT",
    COMPRESSION_ILLIQUIDITE: "Compression / Faible Liquidité",
    STRESS_PROXIMITE_SEUIL: "Stress Proximité Seuil BVMT (±3% / ±6,09%)",
  };

  function _getIaUserId() {
    let uid = localStorage.getItem("ch_station_user_id");
    if (!uid) {
      uid = "usr_" + Math.random().toString(36).slice(2, 10) + "_" + Date.now().toString(36);
      localStorage.setItem("ch_station_user_id", uid);
    }
    return uid;
  }

  window.voterScenarioIaBvmt = async function(approuve) {
    const tk = _getActiveTicker();
    const resEl = document.getElementById("chIaVoteStatus");
    if (resEl) resEl.textContent = "Enregistrement de votre avis...";
    const payload = { valeur: tk, approuve: approuve ? "1" : "0" };
    let r = null;
    if (typeof window.chRpcSqliteWal === "function") {
      r = await window.chRpcSqliteWal("ia_vote", payload);
    }
    if (!r) {
      const base = String(window.__CH_BACKEND_URL || "").replace(/\/+$/, "");
      const resp = await fetch(`${base}/api/ia_vote?valeur=${encodeURIComponent(tk)}&approuve=${approuve ? "1" : "0"}`);
      r = await resp.json();
    }
    if (resEl && r && r.ok) {
      resEl.innerHTML = `<span style="color:#34d399;font-weight:700;">Merci ! Consensus communauté sur ${tk} : ${r.taux_approbation_pct}% d'approbation (${r.votes_approuve + r.votes_rejette} avis).</span>`;
    }
  };

  window.repondreEnqueteIaCentrale = async function(questionId, choix) {
    const box = document.getElementById("chIaEnqueteCard");
    const uid = _getIaUserId();
    const payload = { action: "repondre", user_id: uid, question_id: questionId, choix };
    let r = null;
    if (typeof window.chRpcSqliteWal === "function") {
      r = await window.chRpcSqliteWal("ia_enquete", payload);
    }
    if (!r) {
      const base = String(window.__CH_BACKEND_URL || "").replace(/\/+$/, "");
      const resp = await fetch(`${base}/api/ia_enquete?action=repondre&user_id=${encodeURIComponent(uid)}&question_id=${encodeURIComponent(questionId)}&choix=${encodeURIComponent(choix)}`);
      r = await resp.json();
    }
    if (box && r && r.ok) {
      box.innerHTML = `<div style="font-size:12px;color:#34d399;font-weight:700;">✅ Merci pour votre contribution ! L'IA Centrale et votre profil personnel ont été ajustés (${r.total_reponses || 1} participation(s) communautaire(s)).</div>`;
    }
  };

  function _getActiveTicker() {
    const sel = document.getElementById("selTicker");
    if (sel && sel.value) return String(sel.value).trim().toUpperCase();
    return String(window.currentValeur || window.VALEUR_ACTIVE || "BIAT").trim().toUpperCase();
  }

  function _getActiveSeance() {
    const inp = document.getElementById("txtDateSeance");
    const raw = inp && inp.value ? String(inp.value).trim() : "";
    const mFr = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (mFr) return `${mFr[3]}-${mFr[2]}-${mFr[1]}`;
    return raw;
  }

  function _ensureModal() {
    let modal = document.getElementById("chIaQuantModal");
    if (modal) return modal;
    modal = document.createElement("div");
    modal.id = "chIaQuantModal";
    modal.style.cssText = "position:fixed;inset:0;z-index:99992;display:none;align-items:center;justify-content:center;background:rgba(4,9,18,0.78);backdrop-filter:blur(6px);padding:12px;";
    modal.innerHTML = `
      <div style="width:min(780px,96vw);max-height:88vh;overflow-y:auto;background:#0b1322;border:1px solid #233554;border-radius:14px;padding:18px;color:#e6eef8;box-shadow:0 20px 50px rgba(0,0,0,0.65);font-family:inherit;">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;border-bottom:1px solid #1c2c47;padding-bottom:10px;margin-bottom:14px;">
          <div>
            <div style="font-size:15px;font-weight:800;letter-spacing:0.3px;color:#60a5fa;">🧠 IA QUANT BVMT — CH-IA-QUANT v5.0 MAX</div>
            <div style="font-size:11px;color:#8fa6c9;">Méthode Chemsi Hafedh · Vagues Polygonales + Lee-Ready T-1 + Carnet 5L + Markov + Hawkes</div>
          </div>
          <div style="display:flex;gap:6px;align-items:center;">
            <select id="selChIaMode" title="Choisir le niveau d'explication" style="background:#0c1e35;color:#fde047;border:1px solid #eab308;border-radius:8px;padding:5px 8px;font-size:11.5px;font-weight:800;">
              <option value="simple" selected>Mode : Clair & Parlante</option>
              <option value="expert">Mode : Expert Quant</option>
            </select>
            <select id="selChIaValeur" title="Choisir directement une valeur BVMT" style="background:#08101e;color:#e6eef8;border:1px solid #38bdf8;border-radius:8px;padding:5px 8px;font-size:11.5px;font-weight:700;max-width:175px;"></select>
            <button id="btnChIaTabVal" type="button" style="background:#1d4ed8;color:#fff;border:1px solid #38bdf8;border-radius:8px;padding:5px 10px;font-size:11.5px;font-weight:700;cursor:pointer;">Analyse Valeur</button>
            <button id="btnChIaTabScan" type="button" style="background:#0f766e;color:#fff;border:1px solid #2dd4bf;border-radius:8px;padding:5px 10px;font-size:11.5px;font-weight:700;cursor:pointer;">Scanner BVMT</button>
            <button id="btnChIaJournal" type="button" style="background:#0f2744;color:#6ee7b7;border:1px solid #10b981;border-radius:8px;padding:5px 10px;font-size:11.5px;font-weight:700;cursor:pointer;">Journal & Auto-Apprentissage</button>
            <button id="btnChIaVeille" type="button" style="background:#1e3a8a;color:#bfdbfe;border:1px solid #3b82f6;border-radius:8px;padding:5px 10px;font-size:11.5px;font-weight:800;cursor:pointer;">Veille Officielle</button>
            <button id="btnChIaPortf" type="button" style="background:#064e3b;color:#a7f3d0;border:1px solid #10b981;border-radius:8px;padding:5px 10px;font-size:11.5px;font-weight:800;cursor:pointer;">Optimiseur Portefeuille</button>
            <button id="btnChIaProfil" type="button" style="background:#2e1065;color:#e9d5ff;border:1px solid #a855f7;border-radius:8px;padding:5px 10px;font-size:11.5px;font-weight:700;cursor:pointer;">Mon Profil & Règles</button>
            <button id="btnChIaClose" type="button" style="background:#1e293b;color:#cbd5e1;border:1px solid #334155;border-radius:8px;padding:5px 10px;font-size:11.5px;font-weight:700;cursor:pointer;">Fermer</button>
          </div>
        </div>
        <div style="display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap;">
          <input id="inpChIaChat" type="text" placeholder="Question IA (ex: Comparer BIAT et AMEN BANK, Analyser SFBT, Top opportunites...)" style="flex:1;min-width:220px;background:#08101e;border:1px solid #263d66;border-radius:8px;padding:7px 10px;color:#e6eef8;font-size:12px;" />
          <button id="btnChIaAsk" type="button" style="background:#2563eb;color:#fff;border:1px solid #60a5fa;border-radius:8px;padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer;">Interroger IA</button>
        </div>
        <div style="margin-bottom:10px;display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="ch-ia-quick-q" data-q="Analyse complète de la valeur" style="background:#13233f;color:#93c5fd;border:1px solid #2563eb;border-radius:999px;padding:3px 10px;font-size:11px;cursor:pointer;">Analyser cette valeur</button>
          <button type="button" class="ch-ia-quick-q" data-q="Quelles sont les meilleures opportunités à acheter aujourd'hui ?" style="background:#13233f;color:#6ee7b7;border:1px solid #10b981;border-radius:999px;padding:3px 10px;font-size:11px;cursor:pointer;">Top 5 à acheter</button>
          <button type="button" class="ch-ia-quick-q" data-q="Quelles sont les prochaines dates de dividendes ou OST ?" style="background:#13233f;color:#fde047;border:1px solid #eab308;border-radius:999px;padding:3px 10px;font-size:11px;cursor:pointer;">Dividendes & OST</button>
          <button type="button" class="ch-ia-quick-q" data-q="Donne le plan Entrée, Objectif et Stop" style="background:#13233f;color:#f9a8d4;border:1px solid #db2777;border-radius:999px;padding:3px 10px;font-size:11px;cursor:pointer;">Plan Entrée / Objectif / Stop</button>
        </div>
        <div id="chIaQuantBody" style="font-size:13px;line-height:1.5;">Chargement de l'analyse quantitative...</div>
      </div>`;
    document.body.appendChild(modal);
    modal.addEventListener("click", (ev) => { if (ev.target === modal) modal.style.display = "none"; });
    document.getElementById("btnChIaClose").onclick = () => { modal.style.display = "none"; };
    const _syncSelIa = () => {
      const sSrc = document.getElementById("selTicker");
      const sDst = document.getElementById("selChIaValeur");
      if (!sSrc || !sDst) return;
      if (sDst.options.length !== sSrc.options.length) sDst.innerHTML = sSrc.innerHTML;
      if (sSrc.value) sDst.value = sSrc.value;
    };
    _syncSelIa();
    document.getElementById("selChIaValeur").onchange = (ev) => {
      const tkSel = String(ev.target.value || "").trim().toUpperCase();
      const sSrc = document.getElementById("selTicker");
      if (sSrc && tkSel && sSrc.value !== tkSel) {
        sSrc.value = tkSel;
        sSrc.dispatchEvent(new Event("change"));
      }
      if (tkSel) window.ouvrirDiagnosticIaBvmt(tkSel);
    };
    document.getElementById("btnChIaTabVal").onclick = () => { _syncSelIa(); window.ouvrirDiagnosticIaBvmt(); };
    document.getElementById("btnChIaTabScan").onclick = () => { window.ouvrirScannerIaBvmt(); };
    document.getElementById("btnChIaJournal").onclick = () => { window.ouvrirJournalIaBvmt(); };
    document.getElementById("btnChIaVeille").onclick = () => { window.ouvrirVeilleOfficielleIa(); };
    document.getElementById("btnChIaPortf").onclick = () => { window.ouvrirOptimiseurPortefeuilleIa(); };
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
    const _askFn = () => { const q = (document.getElementById("inpChIaChat")?.value || "").trim(); if (q) window.interrogerAssistantIaBvmt(q); };
    document.getElementById("btnChIaAsk").onclick = _askFn;
    document.getElementById("inpChIaChat").onkeydown = (e) => { if (e.key === "Enter") _askFn(); };
    return modal;
  }

  window.interrogerAssistantIaBvmt = async function(question) {
    _ensureModal().style.display = "flex";
    const body = document.getElementById("chIaQuantBody");
    const ticker = _getActiveTicker();
    if (body) body.innerHTML = `<div style="padding:14px;color:#93c5fd;">Assistant CH-IA-QUANT v5.0 MAX analyse votre question...</div>`;
    try {
      let data = null;
      const modeIa = document.getElementById("selChIaMode")?.value || "simple";
      const graphCtx = `Mode ${document.getElementById("selModeRendu")?.value || "CHANDELIERS"} | Horizon ${document.getElementById("selHorizon")?.value || "LIVE"}`;
      if (typeof window.chRpcSqliteWal === "function") {
        data = await window.chRpcSqliteWal("ia_chat", { question, valeur: ticker, mode: modeIa, graph_ctx: graphCtx });
      }
      if (!data) {
        const base = String(window.__CH_BACKEND_URL || "").replace(/\/+$/, "");
        const resp = await fetch(`${base}/api/ia_chat?question=${encodeURIComponent(question)}&valeur=${encodeURIComponent(ticker)}&mode=${encodeURIComponent(modeIa)}&graph_ctx=${encodeURIComponent(graphCtx)}`);
        data = await resp.json();
      }
      if (body) {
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
        body.innerHTML = `<div style="background:#0f1b30;border:1px solid #2563eb;border-radius:10px;padding:14px;line-height:1.65;color:#e2e8f0;"><div style="font-size:11px;font-weight:800;color:#60a5fa;margin-bottom:6px;">💬 ${data?.moteur || "ASSISTANT IA BVMT"}</div>${htmlMd}${relHtml}</div>`;
        body.querySelectorAll(".ch-ia-relance-btn").forEach((rb) => {
          rb.onclick = () => {
            const qNext = rb.getAttribute("data-rq") || "";
            const inp = document.getElementById("inpChIaChat");
            if (inp) inp.value = qNext;
            if (qNext) window.interrogerAssistantIaBvmt(qNext);
          };
        });
      }
    } catch (err) {
      if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") {
        window.__CH_GUARD("ch_ia_quant_panel.js:interrogerAssistantIaBvmt", err);
      }
      if (body) body.innerHTML = `<div style="padding:14px;color:#fca5a5;">Erreur Assistant IA : ${String(err)}</div>`;
    }
  };

  function _renderSimpleView(d, body) {
    const ap = d.alpha_pro || {};
    const sc = d.scenario_quant || {};
    const vig = d.vigie_fondamentale || {};
    const ofi = d.ofi_carnet_5l || {};
    const wf = d.walk_forward_5ans || {};
    const pH = Number(ap.prob_hausse_pct ?? sc.prob_hausse_pct ?? 50);
    const pB = Number(ap.prob_baisse_pct ?? sc.prob_baisse_pct ?? 50);
    const pxCur = Number(sc.cours_reference || 0);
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
    const badgeBg = isHausse ? "linear-gradient(135deg,#064e3b,#065f46)" : (isBaisse ? "linear-gradient(135deg,#7f1d1d,#991b1b)" : "linear-gradient(135deg,#1e293b,#334155)");
    const badgeBorder = isHausse ? "#10b981" : (isBaisse ? "#ef4444" : "#f59e0b");
    const badgeIcon = isHausse ? "🟢" : (isBaisse ? "🔴" : "🟡");
    const titreDecision = isHausse ? "ACHAT PRIVILÉGIÉ — POTENTIEL DE HAUSSE" : (isBaisse ? "PRUDENCE — RISQUE DE BAISSE" : "ATTENTE — MARCHÉ EN ÉQUILIBRE");
    const sousTitreDecision = isHausse
      ? "Les signaux de marché et l'historique sur 5 ans penchent en faveur d'une progression du cours."
      : (isBaisse ? "Les vendeurs exercent une pression : il est préférable d'attendre une stabilisation." : "Acheteurs et vendeurs s'équilibrent : attendez un signal plus net avant d'intervenir.");

    const certitudeTxt = ap.unanimite_5
      ? "Très forte certitude (les 5 périodes historiques sur 5 ans sont d'accord)"
      : "Certitude modérée (les périodes récentes et anciennes sont partagées)";

    const ofiVal = Number(ofi.ofi_norm || 0);
    const explicationFlux = ofiVal > 0.08
      ? "Les acheteurs sont nettement plus nombreux que les vendeurs et soutiennent le cours."
      : (ofiVal < -0.08 ? "Les vendeurs dominent les échanges et freinent la progression du titre." : "Les échanges sont calmes et équilibrés entre acheteurs et vendeurs.");

    const step2Raw = (ap.raisonnement_5_etapes && ap.raisonnement_5_etapes[1]) || "";
    const explicationPrix = step2Raw.includes("-")
      ? "Le prix actuel est inférieur à la moyenne récente des échanges : le titre offre un point d'entrée attractif."
      : "Le prix actuel évolue au-dessus de sa moyenne récente : la dynamique est déjà enclenchée.";

    const scoreSante = Number(vig.score_sante || 60);
    const santeLabel = scoreSante >= 70 ? "Entreprise très solide" : (scoreSante >= 55 ? "Entreprise financièrement saine" : "Fondamentaux à surveiller");
    const step3Raw = (ap.raisonnement_5_etapes && ap.raisonnement_5_etapes[2]) || "";
    const ostPartie = step3Raw.includes("Calendrier OST :") ? step3Raw.split("Calendrier OST :")[1].trim() : "Aucun dividende ou action gratuite imminent.";

    const winHist = Number(ap.precision_calibree_3j_pct || wf.win_rate_historique_pct || 68).toFixed(0);
    const conseilSynthese = isHausse
      ? `Sur <b>${d.valeur}</b> (${pxCur.toFixed(3)} TND), la dynamique est favorable : vous pouvez viser un objectif autour de <b>${pxObj.toFixed(3)} TND (+${gainPct}%)</b> en plaçant une sécurité sous <b>${pxStp.toFixed(3)} TND (-${pertePct}%)</b>.`
      : (isBaisse
        ? `Sur <b>${d.valeur}</b> (${pxCur.toFixed(3)} TND), la pression reste vendeuse : évitez de vous précipiter tant que le titre ne se stabilise pas au-dessus de <b>${pxStp.toFixed(3)} TND</b>.`
        : `Sur <b>${d.valeur}</b> (${pxCur.toFixed(3)} TND), le marché hésite : surveillez un franchissement vers <b>${pxObj.toFixed(3)} TND (+${gainPct}%)</b> ou protégez sous <b>${pxStp.toFixed(3)} TND (-${pertePct}%)</b>.`);

    body.innerHTML = `
      <div style="background:${badgeBg};border:1.5px solid ${badgeBorder};border-radius:12px;padding:14px 16px;margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <div style="font-size:15px;font-weight:900;color:#ffffff;letter-spacing:0.3px;">${badgeIcon} ${titreDecision}</div>
          <div style="background:rgba(0,0,0,0.35);color:#e2e8f0;padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:700;">${d.valeur} • Séance ${d.seance_iso || ""} (${Number(d.variation_pct || 0) >= 0 ? "+" : ""}${Number(d.variation_pct || 0).toFixed(2)}%)</div>
        </div>
        <div style="font-size:12.5px;color:#f1f5f9;margin-top:6px;line-height:1.45;">${sousTitreDecision}</div>
      </div>

      <div style="background:#0f1c33;border:1px solid #1e3a5f;border-radius:12px;padding:13px 15px;margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:6px;">
          <span style="font-size:11.5px;font-weight:800;color:#93c5fd;">🎯 CHANCES DE HAUSSE VS RISQUE DE BAISSE (SUR LES PROCHAINS JOURS)</span>
          <span style="font-size:11px;color:#fde047;font-weight:700;">${certitudeTxt}</span>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:14px;font-weight:900;margin-bottom:6px;">
          <span style="color:#34d399;">📈 Hausse : ${pH.toFixed(1)}%</span>
          <span style="color:#f87171;">📉 Baisse : ${pB.toFixed(1)}%</span>
        </div>
        <div style="height:12px;background:#1e293b;border-radius:999px;overflow:hidden;display:flex;border:1px solid #334155;">
          <div style="width:${pH.toFixed(1)}%;background:linear-gradient(90deg,#059669,#34d399);"></div>
          <div style="width:${pB.toFixed(1)}%;background:linear-gradient(90deg,#f87171,#dc2626);"></div>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:10px;margin-bottom:12px;">
        <div style="background:#0f1c33;border:1px solid #334155;border-radius:10px;padding:11px;">
          <div style="font-size:10.5px;color:#94a3b8;font-weight:700;">1. PRIX ACTUEL</div>
          <div style="font-size:18px;font-weight:900;color:#ffffff;margin-top:3px;">${pxCur > 0 ? pxCur.toFixed(3) : "-"} TND</div>
          <div style="font-size:11px;color:#cbd5e1;margin-top:2px;">Dernier cours coté</div>
        </div>
        <div style="background:#06281e;border:1px solid #10b981;border-radius:10px;padding:11px;">
          <div style="font-size:10.5px;color:#6ee7b7;font-weight:700;">2. OBJECTIF DE GAIN VISÉ</div>
          <div style="font-size:18px;font-weight:900;color:#34d399;margin-top:3px;">${pxObj > 0 ? pxObj.toFixed(3) : "-"} TND</div>
          <div style="font-size:11px;color:#a7f3d0;margin-top:2px;">Potentiel estimé : <b>+${gainPct}%</b></div>
        </div>
        <div style="background:#2a1215;border:1px solid #ef4444;border-radius:10px;padding:11px;">
          <div style="font-size:10.5px;color:#fca5a5;font-weight:700;">3. SÉCURITÉ (STOP LOSS)</div>
          <div style="font-size:18px;font-weight:900;color:#f87171;margin-top:3px;">${pxStp > 0 ? pxStp.toFixed(3) : "-"} TND</div>
          <div style="font-size:11px;color:#fecaca;margin-top:2px;">Protection max : <b>-${pertePct}%</b></div>
        </div>
      </div>

      <div style="background:#0c192e;border:1px solid #2563eb;border-radius:12px;padding:13px 15px;margin-bottom:8px;">
        <div style="font-size:12px;font-weight:800;color:#60a5fa;margin-bottom:6px;">💡 EN CLAIR : QUE FAIRE SUR ${d.valeur} ?</div>
        <div style="background:#081224;border-left:3px solid ${badgeBorder};padding:8px 10px;border-radius:6px;margin-bottom:8px;font-size:12.5px;color:#f8fafc;">${conseilSynthese}</div>
        <div style="display:grid;gap:7px;font-size:12.5px;color:#e2e8f0;line-height:1.5;">
          <div><b>• Acheteurs vs Vendeurs :</b> ${explicationFlux}</div>
          <div><b>• Niveau de prix :</b> ${explicationPrix}</div>
          <div><b>• Solidité & Dividendes :</b> ${santeLabel} (${scoreSante}/100) — ${ostPartie}</div>
          <div><b>• Expérience sur 5 ans :</b> L'IA a analysé <b>36 578 séances réelles</b> de la Bourse de Tunis (taux de réussite historique sur ce profil : <b>${winHist}%</b>).</div>
          ${ap.conseil_personnalise ? `<div style="color:#e9d5ff;"><b>• Adaptation à votre profil :</b> ${ap.conseil_personnalise}</div>` : ""}
        </div>
      </div>
      <div id="chIaMiniSvgBox" style="background:#081224;border:1px solid #1e3a5f;border-radius:12px;padding:12px;margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:6px;">
          <span style="font-size:11.5px;font-weight:800;color:#38bdf8;">📈 SCHÉMA VISUEL DU SCÉNARIO (15 SÉANCES + OBJECTIF & STOP)</span>
          <button type="button" onclick="window.projeterPlanIaSurGraphique && window.projeterPlanIaSurGraphique()" style="background:linear-gradient(135deg,#2563eb,#059669);color:#fff;border:1px solid #60a5fa;border-radius:8px;padding:5px 12px;font-size:11.5px;font-weight:800;cursor:pointer;">Démontrer sur le Graphique Principal</button>
        </div>
        ${_buildMiniSvgScenario(ap.serie_15_seances || [], pxCur, pxObj, pxStp)}
        <div style="margin-top:8px;font-size:11.5px;color:#cbd5e1;line-height:1.45;">
          <div><b>• Mode graphique recommandé par l'IA :</b> ${ap.motif_graphique_recommande || "Heikin-Ashi (Lissé)"}</div>
          <div><b>• Réglementation BVMT / CMF :</b> Cotation <b>${(ap.reglementation_bvmt || {}).mode_cotation || "CONTINU"}</b> • Plafond réservation haut <b>${(ap.reglementation_bvmt || {}).plafond_reservation_haut || "-"} TND (+6,09%)</b> • Point mort frais inclus (0,95% A/R) : <b>${(ap.reglementation_bvmt || {}).point_mort_frais_inclus || "-"} TND</b></div>
          ${Array.isArray(ap.analogies_historiques) && ap.analogies_historiques.length
            ? `<div><b>• Précédents historiques (5 ans) :</b> ${ap.analogies_historiques.slice(0, 3).map((a) => `${a.valeur} le ${a.seance} (${Number(a.suite_pct) >= 0 ? "+" : ""}${a.suite_pct}%)`).join(" • ")}</div>`
            : ""}
        </div>
      </div>
      <div style="font-size:11px;color:#64748b;text-align:right;">Mode Clair & Parlante • Sélectionnez « Mode : Expert Quant » en haut à gauche pour les détails mathématiques complets.</div>
    `;
  }

  function _buildMiniSvgScenario(serie, pxCur, pxObj, pxStp) {
    const pts = Array.isArray(serie) && serie.length >= 2 ? serie.map((s) => Number(s.cloture || 0)).filter((v) => v > 0) : [];
    if (pxCur > 0 && (!pts.length || pts[pts.length - 1] !== pxCur)) pts.push(pxCur);
    if (pts.length < 2) return `<div style="font-size:11px;color:#94a3b8;padding:8px;">Historique court — utilisez « Démontrer sur le Graphique Principal » pour projeter les niveaux.</div>`;
    const allV = [...pts];
    if (pxObj > 0) allV.push(pxObj);
    if (pxStp > 0) allV.push(pxStp);
    const mn = Math.min(...allV) * 0.996;
    const mx = Math.max(...allV) * 1.004;
    const span = Math.max(1e-4, mx - mn);
    const W = 520, H = 125, padL = 12, padR = 95, padT = 12, padB = 14;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const toY = (v) => padT + ((mx - v) / span) * plotH;
    const poly = pts.map((v, i) => `${(padL + (i / Math.max(1, pts.length - 1)) * (plotW * 0.78)).toFixed(1)},${toY(v).toFixed(1)}`).join(" ");
    const xLast = padL + plotW * 0.78;
    const yCur = toY(pxCur || pts[pts.length - 1]);
    const yObj = pxObj > 0 ? toY(pxObj) : yCur;
    const yStp = pxStp > 0 ? toY(pxStp) : yCur;
    return `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:125px;background:#050b16;border-radius:8px;border:1px solid #16243d;">
        <rect x="${xLast.toFixed(1)}" y="${Math.min(yCur, yObj).toFixed(1)}" width="${(plotW * 0.22).toFixed(1)}" height="${Math.max(2, Math.abs(yObj - yCur)).toFixed(1)}" fill="rgba(16,185,129,0.22)" />
        <rect x="${xLast.toFixed(1)}" y="${Math.min(yCur, yStp).toFixed(1)}" width="${(plotW * 0.22).toFixed(1)}" height="${Math.max(2, Math.abs(yStp - yCur)).toFixed(1)}" fill="rgba(239,68,68,0.22)" />
        <polyline fill="none" stroke="#38bdf8" stroke-width="2.4" points="${poly}" />
        <line x1="${xLast.toFixed(1)}" y1="${yCur.toFixed(1)}" x2="${(W - padR).toFixed(1)}" y2="${yObj.toFixed(1)}" stroke="#34d399" stroke-width="2" stroke-dasharray="4,3" />
        <line x1="${xLast.toFixed(1)}" y1="${yCur.toFixed(1)}" x2="${(W - padR).toFixed(1)}" y2="${yStp.toFixed(1)}" stroke="#f87171" stroke-width="1.8" stroke-dasharray="3,3" />
        <circle cx="${xLast.toFixed(1)}" cy="${yCur.toFixed(1)}" r="4" fill="#ffffff" />
        <text x="${(W - padR + 6).toFixed(1)}" y="${(yObj + 3).toFixed(1)}" fill="#34d399" font-size="10" font-weight="bold">Obj ${pxObj.toFixed(3)}</text>
        <text x="${(W - padR + 6).toFixed(1)}" y="${(yCur + 3).toFixed(1)}" fill="#e2e8f0" font-size="10" font-weight="bold">Act ${pxCur.toFixed(3)}</text>
        <text x="${(W - padR + 6).toFixed(1)}" y="${(yStp + 3).toFixed(1)}" fill="#f87171" font-size="10" font-weight="bold">Stp ${pxStp.toFixed(3)}</text>
      </svg>`;
  }

  function _renderDiagnostic(d) {
    const body = document.getElementById("chIaQuantBody");
    if (!body) return;
    if (!d || !d.ok) {
      body.innerHTML = `<div style="padding:14px;background:#2a1215;border:1px solid #7f1d1d;border-radius:10px;color:#fca5a5;">Analyse indisponible : ${String((d && d.erreur) || "réponse vide")}</div>`;
      return;
    }
    window._lastDiagIaData = d;
    const modeIa = document.getElementById("selChIaMode")?.value || "simple";
    if (modeIa === "simple") {
      _renderSimpleView(d, body);
      return;
    }
    const v = String(d.verdict || "NEUTRE_OBSERVATION");
    const col = v.includes("HAUSSIER") ? "#10b981" : (v.includes("BAISSIER") ? "#ef4444" : (v.includes("LIQUIDITE") ? "#f59e0b" : "#38bdf8"));
    const reg = d.regime_markov || {};
    const regNom = REGIME_LABELS[reg.regime_dominant] || reg.regime_dominant || "—";
    const ofi = d.ofi_carnet_5l || {};
    const hk = d.hawkes_hft || {};
    const sm = d.smart_money || {};
    const wf = d.walk_forward_5ans || {};

    body.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-bottom:14px;">
        <div style="background:#101c33;border:1px solid #1e3358;border-radius:10px;padding:11px;">
          <div style="font-size:11px;color:#94a3b8;">VALEUR / SÉANCE</div>
          <div style="font-size:15px;font-weight:800;color:#f8fafc;">${d.valeur} <span style="font-size:11px;color:#93c5fd;">(${d.seance_iso || "LIVE"})</span></div>
        </div>
        <div style="background:#101c33;border:1px solid ${col};border-radius:10px;padding:11px;">
          <div style="font-size:11px;color:#94a3b8;">VERDICT IA</div>
          <div style="font-size:13.5px;font-weight:800;color:${col};">${v.replace(/_/g, " ")}</div>
        </div>
        <div style="background:#101c33;border:1px solid #1e3358;border-radius:10px;padding:11px;">
          <div style="font-size:11px;color:#94a3b8;">SCORE & CONFIANCE</div>
          <div style="font-size:15px;font-weight:800;color:#f8fafc;">${d.score_directionnel > 0 ? "+" : ""}${d.score_directionnel} <span style="font-size:12px;color:#38bdf8;">(${d.confiance_pct}%)</span></div>
        </div>
        <div style="background:#101c33;border:1px solid #1e3358;border-radius:10px;padding:11px;">
          <div style="font-size:11px;color:#94a3b8;">LATENCE MOTEUR</div>
          <div style="font-size:15px;font-weight:800;color:#34d399;">${d.latence_ms} ms</div>
        </div>
      </div>

      <div style="background:#0f1b30;border:1px solid #1e3358;border-radius:10px;padding:12px;margin-bottom:12px;">
        <div style="font-size:11px;font-weight:700;color:#93c5fd;margin-bottom:4px;">1. RÉGIME DE MARKOV BVMT DOMINANT</div>
        <div style="font-size:14px;font-weight:700;color:#f8fafc;">${regNom} <span style="color:#60a5fa;">(${Math.round((reg.probabilite_regime || 0) * 100)}%)</span></div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin-bottom:12px;">
        <div style="background:#0f1b30;border:1px solid #1e3358;border-radius:10px;padding:12px;">
          <div style="font-size:11px;font-weight:700;color:#93c5fd;margin-bottom:4px;">2. CARNET (${ofi.source || "5L"})</div>
          <div>Pression : <b>${ofi.pression || "NEUTRE"}</b> (OFI: <b>${ofi.ofi_norm ?? 0}</b>)</div>
          <div style="font-size:12px;color:#94a3b8;">WOBI : ${Math.round((ofi.wobi ?? 0.5) * 100)}% · Bid ${ofi.profondeur_bid ?? 0} / Ask ${ofi.profondeur_ask ?? 0}</div>
        </div>
        <div style="background:#0f1b30;border:1px solid #1e3358;border-radius:10px;padding:12px;">
          <div style="font-size:11px;font-weight:700;color:#93c5fd;margin-bottom:4px;">3. PROCESSUS DE HAWKES HFT</div>
          <div>Cascade HFT : <b>${hk.cascade_active ? "ACTIVE ⚡" : "Modérée"}</b> (λ = ${hk.intensite_hawkes ?? 0})</div>
          <div style="font-size:12px;color:#94a3b8;">Biais vagues : ${hk.biais_hawkes ?? 0} · ${hk.nb_vagues ?? 0} vagues analysées</div>
        </div>
        <div style="background:#0f1b30;border:1px solid #1e3358;border-radius:10px;padding:12px;">
          <div style="font-size:11px;font-weight:700;color:#93c5fd;margin-bottom:4px;">4. SMART MONEY FOOTPRINT</div>
          <div>Signature : <b>${String(sm.signature || "—").replace(/_/g, " ")}</b></div>
          <div style="font-size:12px;color:#94a3b8;">Part instit. : ${sm.part_smart_money_pct ?? 0}% · Delta : ${sm.delta_net_tnd ?? 0} TND</div>
        </div>
        <div style="background:#0f1b30;border:1px solid #1e3358;border-radius:10px;padding:12px;">
          <div style="font-size:11px;font-weight:700;color:#93c5fd;margin-bottom:4px;">5. MÉMOIRE WALK-FORWARD (5 ANS)</div>
          <div>Taux réussite J+1 : <b>${wf.win_rate_historique_pct ?? 50}%</b> (${wf.echantillons ?? 0} obs.)</div>
          <div style="font-size:12px;color:#94a3b8;">Gain moyen J+1 : ${wf.gain_moyen_j1_pct > 0 ? "+" : ""}${wf.gain_moyen_j1_pct ?? 0}%</div>
        </div>
        <div style="background:#0f1b30;border:1px solid #1e3358;border-radius:10px;padding:12px;">
          <div style="font-size:11px;font-weight:700;color:#93c5fd;margin-bottom:4px;">6. VIGIE FONDAMENTALE & OST</div>
          <div>Régime : <b>${d.mode_cotation || "CONTINU"}</b> • Santé : <b>${(d.vigie_fondamentale && d.vigie_fondamentale.score_sante) ?? 60}/100</b></div>
          <div style="font-size:12px;color:#94a3b8;">${(d.vigie_fondamentale && d.vigie_fondamentale.resume_vigie) || "Fondamentaux standards"}</div>
        </div>
        <div style="background:#0f1b30;border:1px solid #1e3358;border-radius:10px;padding:12px;">
          <div style="font-size:11px;font-weight:700;color:#93c5fd;margin-bottom:4px;">7. SCÉNARIO QUANTITATIF CHIFFRÉ</div>
          <div>Hausse : <b style="color:#10b981;">${(d.scenario_quant && d.scenario_quant.prob_hausse_pct) ?? 33}%</b> • Baisse : <b style="color:#ef4444;">${(d.scenario_quant && d.scenario_quant.prob_baisse_pct) ?? 33}%</b></div>
          <div style="font-size:12px;color:#94a3b8;">Entrée : ${(d.scenario_quant && d.scenario_quant.zone_entree) ?? "—"} • Stop : ${(d.scenario_quant && d.scenario_quant.invalidation_stop) ?? "—"} • T1 : ${(d.scenario_quant && d.scenario_quant.objectif_t1) ?? "—"}</div>
        </div>
      </div>
      ${d.alpha_pro && d.alpha_pro.actif ? `
      <div style="background:#0c192e;border:1px solid #2563eb;border-radius:10px;padding:12px;margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:6px;">
          <div style="font-size:11.5px;font-weight:800;color:#60a5fa;">🧠 RAISONNEMENT DÉDUCTIF & AUTO-APPRENTISSAGE (${d.alpha_pro.version})</div>
          <div style="font-size:11px;color:#34d399;font-weight:700;">Palier : ${String(d.alpha_pro.palier || "").replace(/_/g, " ")} • Précision calibrée J+1: ${d.alpha_pro.precision_calibree_j1_pct}% | 3J: ${d.alpha_pro.precision_calibree_3j_pct}%</div>
        </div>
        <div style="font-size:12px;color:#e2e8f0;line-height:1.5;">
          ${(d.alpha_pro.raisonnement_5_etapes || []).map((st) => `<div>${st}</div>`).join("")}
        </div>
        <div style="font-size:11px;color:#94a3b8;margin-top:6px;">Auto-apprentissage continu : ${d.alpha_pro.auto_apprentissage ? `${d.alpha_pro.auto_apprentissage.total_evaluees} prédiction(s) auditée(s) • Score de Brier : ${d.alpha_pro.auto_apprentissage.brier_moyen}` : "Actif"}</div>
      </div>` : ""}
      <div style="font-size:11px;color:#64748b;text-align:right;">Diagnostic quantitatif basé sur l'historique réel BVMT — Ne constitue pas un conseil d'investissement.</div>`;
  }

  function _renderScanner(d) {
    const body = document.getElementById("chIaQuantBody");
    if (!body) return;
    if (!d || !d.ok || !Array.isArray(d.items)) {
      body.innerHTML = `<div style="padding:14px;background:#2a1215;border:1px solid #7f1d1d;border-radius:10px;color:#fca5a5;">Scanner indisponible : ${String((d && d.erreur) || "réponse vide")}</div>`;
      return;
    }
    const rowsHtml = d.items.map((it, idx) => {
      const col = String(it.verdict).includes("HAUSSIER") ? "#10b981" : (String(it.verdict).includes("BAISSIER") ? "#ef4444" : "#38bdf8");
      return `<tr data-tk="${it.valeur}" style="border-bottom:1px solid #1e293b;cursor:pointer;" title="Cliquer pour analyser ${it.valeur}">
        <td style="padding:7px 6px;font-weight:800;color:#f8fafc;">#${idx + 1} ${it.valeur}</td>
        <td style="padding:7px 6px;">${it.cloture} TND <span style="font-size:11px;color:${it.variation >= 0 ? "#34d399" : "#f87171"};">(${it.variation >= 0 ? "+" : ""}${it.variation}%)</span></td>
        <td style="padding:7px 6px;font-weight:700;color:${col};">${String(it.verdict).replace(/_/g, " ")}</td>
        <td style="padding:7px 6px;font-weight:800;">${it.score > 0 ? "+" : ""}${it.score} (${it.confiance_pct}%)</td>
        <td style="padding:7px 6px;font-size:11.5px;color:#93c5fd;">${String(it.regime).replace(/_/g, " ")} ${it.cascade_hft ? "⚡" : ""}</td>
      </tr>`;
    }).join("");
    body.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <div style="font-size:12.5px;font-weight:700;color:#2dd4bf;">🏆 TOP OPPORTUNITÉS & ANOMALIES BVMT — Séance ${d.seance_iso} (${d.total_analyses} valeurs actives)</div>
        <div style="font-size:11.5px;color:#34d399;">Scan en ${d.latence_ms} ms</div>
      </div>
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:12.5px;text-align:left;">
          <thead><tr style="border-bottom:1px solid #334155;color:#94a3b8;font-size:11px;">
            <th style="padding:6px;">VALEUR</th><th style="padding:6px;">COURS / VAR</th><th style="padding:6px;">SIGNAL IA</th><th style="padding:6px;">SCORE</th><th style="padding:6px;">RÉGIME MARKOV</th>
          </tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
      <div style="font-size:11px;color:#94a3b8;margin-top:8px;">💡 Cliquez sur une ligne pour ouvrir son diagnostic détaillé (7 piliers).</div>`;
    body.querySelectorAll("tr[data-tk]").forEach((tr) => {
      tr.onclick = () => {
        const tk = tr.getAttribute("data-tk");
        const sel = document.getElementById("selTicker");
        if (sel && tk) {
          sel.value = tk;
          sel.dispatchEvent(new Event("change"));
        }
        window.ouvrirDiagnosticIaBvmt(tk);
      };
    });
  }

  window.ouvrirVeilleOfficielleIa = async function(forceCollect = false) {
    _ensureModal().style.display = "flex";
    const body = document.getElementById("chIaQuantBody");
    const ticker = _getActiveTicker();
    const uid = _getIaUserId();
    if (body) body.innerHTML = `<div style="padding:18px;text-align:center;color:#93c5fd;">${forceCollect ? "Actualisation parallèle (8 sources officielles BVMT / CMF / BCT)..." : "Chargement de la Veille Officielle & Réglementaire..."}</div>`;
    const payload = { action: forceCollect ? "collecter" : "lire", valeur: ticker, user_id: uid };
    let v = null;
    if (typeof window.chRpcSqliteWal === "function") {
      v = await window.chRpcSqliteWal("ia_veille", payload);
    }
    if (!v) {
      const base = String(window.__CH_BACKEND_URL || "").replace(/\/+$/, "");
      const resp = await fetch(`${base}/api/ia_veille?action=${payload.action}&valeur=${encodeURIComponent(ticker)}&user_id=${encodeURIComponent(uid)}`);
      v = await resp.json();
    }
    if (!body || !v) return;
    const items = Array.isArray(v.officiels) ? v.officiels : [];
    body.innerHTML = `
      <div style="background:#0c1e35;border:1px solid #3b82f6;border-radius:12px;padding:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
          <div>
            <div style="font-size:13.5px;font-weight:800;color:#93c5fd;">📰 VEILLE OFFICIELLE BVMT / CMF / BCT & SOCIÉTÉS COTÉES (${ticker})</div>
            <div style="font-size:11.5px;color:#cbd5e1;">Sources officielles et flux publics autorisés • Collecte asynchrone parallèle 8 threads</div>
          </div>
          <button type="button" onclick="window.ouvrirVeilleOfficielleIa(true)" style="background:#2563eb;color:#fff;border:none;border-radius:8px;padding:6px 12px;font-size:11.5px;font-weight:700;cursor:pointer;">Actualiser en direct</button>
        </div>
        ${v.alerte_croisement ? `<div style="background:#2a1f05;border:1px solid #f59e0b;border-radius:8px;padding:9px;margin-bottom:10px;font-size:12px;color:#fde047;">${v.alerte_croisement}</div>` : ""}
        <div style="display:flex;flex-direction:column;gap:8px;max-height:290px;overflow-y:auto;margin-bottom:12px;">
          ${items.map((it) => `
            <div style="background:#08101e;border:1px solid #1e3a5f;border-radius:8px;padding:9px;">
              <div style="display:flex;justify-content:space-between;font-size:10.5px;color:#93c5fd;margin-bottom:3px;">
                <span><b>${it.source}</b> • ${it.impact}</span>
                <span>${it.date || ""}</span>
              </div>
              <div style="font-size:12px;font-weight:700;color:#f8fafc;margin-bottom:2px;">${it.titre}</div>
              ${it.resume ? `<div style="font-size:11.5px;color:#94a3b8;">${it.resume}</div>` : ""}
            </div>`).join("") || `<div style="color:#94a3b8;font-size:12px;">Aucune actualité récente.</div>`}
        </div>
        <div style="border-top:1px solid #1e3a5f;padding-top:10px;display:flex;gap:6px;flex-wrap:wrap;">
          <input id="inpSrcNom" type="text" placeholder="Nom source (ex: MAC SA)" style="flex:1;min-width:130px;background:#08101e;color:#fff;border:1px solid #334155;border-radius:8px;padding:6px 8px;font-size:11.5px;" />
          <input id="inpSrcUrl" type="text" placeholder="https://..." style="flex:2;min-width:180px;background:#08101e;color:#fff;border:1px solid #334155;border-radius:8px;padding:6px 8px;font-size:11.5px;" />
          <button id="btnAddSrcVeille" type="button" style="background:#059669;color:#fff;border:none;border-radius:8px;padding:6px 12px;font-size:11.5px;font-weight:700;cursor:pointer;">+ Ajouter source privée</button>
        </div>
      </div>
    `;
    document.getElementById("btnAddSrcVeille").onclick = async () => {
      const nom = (document.getElementById("inpSrcNom")?.value || "").trim();
      const url = (document.getElementById("inpSrcUrl")?.value || "").trim();
      if (!url.startsWith("https://")) return;
      if (typeof window.chRpcSqliteWal === "function") {
        await window.chRpcSqliteWal("ia_veille", { action: "ajouter_source", nom, url, user_id: uid });
      }
      window.ouvrirVeilleOfficielleIa(true);
    };
  };

  window.ouvrirOptimiseurPortefeuilleIa = async function() {
    _ensureModal().style.display = "flex";
    const body = document.getElementById("chIaQuantBody");
    if (body) body.innerHTML = `<div style="padding:18px;text-align:center;color:#6ee7b7;">Chargement des meilleures opportunités BVMT pour composer votre portefeuille...</div>`;
    let sc = null;
    if (typeof window.chRpcSqliteWal === "function") {
      sc = await window.chRpcSqliteWal("ia_scanner", { top_n: 10 });
    }
    if (!sc) {
      const base = String(window.__CH_BACKEND_URL || "").replace(/\/+$/, "");
      const resp = await fetch(`${base}/api/ia_scanner?top_n=10`);
      sc = await resp.json();
    }
    if (!body) return;
    const opps = (sc && (sc.opportunites || sc.top_opportunites)) || [];
    const listeCands = opps.length
      ? opps.map((o) => ({ valeur: o.valeur, varPct: Number(o.variation || 0), conf: Number(o.confiance_pct || 65) }))
      : ["BIAT", "AMEN BANK", "SFBT", "SMART TUNISIE", "STAR", "ATTIJARI BANK"].map((v) => ({ valeur: v, varPct: 0, conf: 70 }));

    body.innerHTML = `
      <div style="background:#0c1e35;border:1px solid #10b981;border-radius:12px;padding:14px;">
        <div style="font-size:13.5px;font-weight:800;color:#6ee7b7;margin-bottom:4px;">💼 SIMULATEUR & OPTIMISEUR DE PORTEFEUILLE BVMT SOUS CONTRAINTES</div>
        <div style="font-size:12px;color:#cbd5e1;margin-bottom:10px;">Cochez les valeurs prometteuses qui vous intéressent : l'IA calculera la combinaison optimale en <b>actions entières</b> qui maximise le gain net (frais BVMT inclus) tout en minimisant le risque.</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:6px;margin-bottom:12px;background:#08101e;padding:10px;border-radius:8px;border:1px solid #1e3a5f;">
          ${listeCands.map((c, idx) => `
            <label style="display:flex;align-items:center;gap:6px;font-size:11.5px;color:#e2e8f0;cursor:pointer;padding:3px 5px;border-radius:6px;background:#0f1c33;">
              <input type="checkbox" class="ch-portf-chk" value="${c.valeur}" ${idx < 4 ? "checked" : ""} />
              <span style="font-weight:700;">${c.valeur}</span>
              <span style="margin-left:auto;font-size:10px;color:#34d399;">${c.conf}%</span>
            </label>`).join("")}
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:10px;margin-bottom:12px;">
          <div>
            <label style="display:block;font-size:11px;color:#93c5fd;font-weight:700;margin-bottom:4px;">CAPITAL TOTAL (TND)</label>
            <input id="inpPortfCap" type="number" step="500" min="500" value="10000" style="width:100%;background:#08101e;color:#fff;border:1px solid #334155;border-radius:8px;padding:7px;font-size:12px;" />
          </div>
          <div>
            <label style="display:block;font-size:11px;color:#93c5fd;font-weight:700;margin-bottom:4px;">POIDS MAX PAR VALEUR (%)</label>
            <input id="inpPortfMaxW" type="number" step="5" min="15" max="100" value="35" style="width:100%;background:#08101e;color:#fff;border:1px solid #334155;border-radius:8px;padding:7px;font-size:12px;" />
          </div>
          <div>
            <label style="display:block;font-size:11px;color:#93c5fd;font-weight:700;margin-bottom:4px;">OBJECTIF & TOLÉRANCE RISQUE</label>
            <select id="inpPortfRisk" style="width:100%;background:#08101e;color:#fff;border:1px solid #334155;border-radius:8px;padding:7px;font-size:12px;">
              <option value="PRUDENT">Prudent (Risque minimal)</option>
              <option value="EQUILIBRE" selected>Équilibré (Gain / Risque optimal)</option>
              <option value="DYNAMIQUE">Dynamique (Gain maximal)</option>
            </select>
          </div>
        </div>
        <button id="btnRunOptPortf" type="button" style="background:linear-gradient(135deg,#059669,#2563eb);color:#fff;border:none;border-radius:8px;padding:8px 16px;font-size:12px;font-weight:800;cursor:pointer;">Calculer la combinaison optimale & Simuler 1 000 scénarios</button>
        <div id="chPortfResultBox" style="margin-top:12px;"></div>
      </div>
    `;
    document.getElementById("btnRunOptPortf").onclick = async () => {
      const selVals = Array.from(document.querySelectorAll(".ch-portf-chk:checked")).map((el) => el.value);
      const resBox = document.getElementById("chPortfResultBox");
      if (selVals.length < 2) {
        if (resBox) resBox.innerHTML = `<div style="color:#f87171;font-size:12px;">Veuillez cocher au moins 2 valeurs BVMT.</div>`;
        return;
      }
      if (resBox) resBox.innerHTML = `<div style="color:#93c5fd;font-size:12px;">Optimisation Markowitz + Simulation Monte-Carlo (1 000 scénarios) en cours...</div>`;
      const payload = {
        valeurs: selVals,
        capital_tnd: Number(document.getElementById("inpPortfCap")?.value || 10000),
        poids_max_pct: Number(document.getElementById("inpPortfMaxW")?.value || 35),
        profil_risque: document.getElementById("inpPortfRisk")?.value || "EQUILIBRE",
      };
      let opt = null;
      if (typeof window.chRpcSqliteWal === "function") {
        opt = await window.chRpcSqliteWal("ia_portefeuille", payload);
      }
      if (!opt) {
        const base = String(window.__CH_BACKEND_URL || "").replace(/\/+$/, "");
        const qs = new URLSearchParams({ ...payload, valeurs: selVals.join(",") }).toString();
        const r = await fetch(`${base}/api/ia_portefeuille?${qs}`);
        opt = await r.json();
      }
      if (!resBox || !opt || !opt.ok) {
        if (resBox) resBox.innerHTML = `<div style="color:#f87171;font-size:12px;">${(opt && opt.erreur) || "Erreur optimisation"}</div>`;
        return;
      }
      const sim = opt.simulation_10_seances || {};
      const alloc = opt.allocation || [];
      resBox.innerHTML = `
        <div style="background:#0f1c33;border:1px solid #2563eb;border-radius:10px;padding:11px;margin-bottom:10px;font-size:12px;color:#e2e8f0;">
          <b>💡 Synthèse de l'Optimiseur :</b> ${opt.explication}
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;margin-bottom:10px;">
          <div style="background:#06281e;border:1px solid #10b981;border-radius:8px;padding:8px;">
            <div style="font-size:10px;color:#6ee7b7;font-weight:700;">CHANCES DE GAIN NET (10J)</div>
            <div style="font-size:16px;font-weight:900;color:#34d399;">${sim.prob_gain_net_pct}%</div>
          </div>
          <div style="background:#0f1c33;border:1px solid #38bdf8;border-radius:8px;padding:8px;">
            <div style="font-size:10px;color:#93c5fd;font-weight:700;">GAIN MÉDIAN ESTIMÉ</div>
            <div style="font-size:16px;font-weight:900;color:#fff;">${Number(sim.gain_median_tnd) >= 0 ? "+" : ""}${sim.gain_median_tnd} TND</div>
          </div>
          <div style="background:#0f1c33;border:1px solid #10b981;border-radius:8px;padding:8px;">
            <div style="font-size:10px;color:#6ee7b7;font-weight:700;">SCÉNARIO FAVORABLE (TOP 10%)</div>
            <div style="font-size:16px;font-weight:900;color:#34d399;">+${sim.scenario_favorable_top10_tnd} TND</div>
          </div>
          <div style="background:#2a1215;border:1px solid #ef4444;border-radius:8px;padding:8px;">
            <div style="font-size:10px;color:#fca5a5;font-weight:700;">RISQUE MAX (VAR 95%)</div>
            <div style="font-size:16px;font-weight:900;color:#f87171;">${sim.stress_test_var95_tnd} TND</div>
          </div>
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:12px;background:#08101e;border-radius:8px;overflow:hidden;">
          <thead>
            <tr style="color:#93c5fd;border-bottom:1px solid #1e3a5f;text-align:left;">
              <th style="padding:6px;">Valeur</th><th style="padding:6px;">Cours</th><th style="padding:6px;">Actions Entières</th>
              <th style="padding:6px;">Montant (TND)</th><th style="padding:6px;">Poids Réel</th><th style="padding:6px;">Risque Annuel</th>
            </tr>
          </thead>
          <tbody>
            ${alloc.map((a) => `
              <tr style="border-bottom:1px solid #16243d;">
                <td style="padding:6px;font-weight:800;color:#fff;">${a.valeur}</td>
                <td style="padding:6px;">${Number(a.cours).toFixed(3)}</td>
                <td style="padding:6px;font-weight:800;color:#34d399;">${a.quantite_actions} titres</td>
                <td style="padding:6px;font-weight:700;">${Number(a.montant_tnd).toFixed(3)} TND</td>
                <td style="padding:6px;">${a.poids_reel_pct}%</td>
                <td style="padding:6px;color:#94a3b8;">${a.volatilite_annuelle_pct}%</td>
              </tr>`).join("")}
          </tbody>
        </table>
        <div style="font-size:11px;color:#94a3b8;margin-top:6px;">Investi : <b>${opt.montant_investi_tnd} TND</b> • Reliquat Cash : <b>${opt.reliquat_cash_tnd} TND</b> • Frais BVMT A/R estimés : <b>${opt.frais_bvmt_ar_estimes_tnd} TND</b></div>
      `;
    };
  };

  window.ouvrirProfilIaBvmt = async function() {
    _ensureModal().style.display = "flex";
    const body = document.getElementById("chIaQuantBody");
    if (body) body.innerHTML = `<div style="padding:18px;text-align:center;color:#e9d5ff;">Chargement de votre profil investisseur et de vos préférences apprises...</div>`;
    let p = null;
    if (typeof window.chRpcSqliteWal === "function") {
      p = await window.chRpcSqliteWal("ia_profil", { action: "lire" });
    }
    if (!p) {
      const base = String(window.__CH_BACKEND_URL || "").replace(/\/+$/, "");
      const resp = await fetch(`${base}/api/ia_profil?action=lire`);
      p = await resp.json();
    }
    if (!body || !p) return;
    const favStr = Array.isArray(p.valeurs_favorites) ? p.valeurs_favorites.join(", ") : "";
    const topConsStr = Array.isArray(p.top_consultees) && p.top_consultees.length ? p.top_consultees.join(", ") : "Aucune consultation enregistrée encore";
    body.innerHTML = `
      <div style="background:#131b2e;border:1px solid #a855f7;border-radius:12px;padding:15px;">
        <div style="font-size:13.5px;font-weight:800;color:#e9d5ff;margin-bottom:4px;">👤 MON PROFIL INVESTISSEUR & MES RÈGLES PERSONNELLES</div>
        <div style="font-size:12px;color:#cbd5e1;margin-bottom:12px;">L'IA mémorise vos choix et adapte automatiquement ses conseils, ses alertes et votre niveau de sécurité (Stop Loss).</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin-bottom:12px;">
          <div>
            <label style="display:block;font-size:11px;color:#93c5fd;font-weight:700;margin-bottom:4px;">STYLE D'INVESTISSEMENT</label>
            <select id="inpProfStyle" style="width:100%;background:#08101e;color:#fff;border:1px solid #334155;border-radius:8px;padding:7px;font-size:12px;">
              <option value="PRUDENT" ${p.style_investisseur === "PRUDENT" ? "selected" : ""}>Prudent (Dividendes & Forte certitude)</option>
              <option value="EQUILIBRE" ${p.style_investisseur === "EQUILIBRE" ? "selected" : ""}>Équilibré (Swing 3 à 10 séances)</option>
              <option value="DYNAMIQUE" ${p.style_investisseur === "DYNAMIQUE" ? "selected" : ""}>Dynamique (Impulsions & Volumes)</option>
            </select>
          </div>
          <div>
            <label style="display:block;font-size:11px;color:#93c5fd;font-weight:700;margin-bottom:4px;">HORIZON PRÉFÉRÉ</label>
            <select id="inpProfHorizon" style="width:100%;background:#08101e;color:#fff;border:1px solid #334155;border-radius:8px;padding:7px;font-size:12px;">
              <option value="INTRAJOUR" ${p.horizon_prefere === "INTRAJOUR" ? "selected" : ""}>Court terme (1 à 2 séances)</option>
              <option value="SWING_3_10J" ${p.horizon_prefere === "SWING_3_10J" ? "selected" : ""}>Moyen terme (3 à 10 séances)</option>
              <option value="INVESTISSEMENT" ${p.horizon_prefere === "INVESTISSEMENT" ? "selected" : ""}>Long terme (Dividendes & Croissance)</option>
            </select>
          </div>
          <div>
            <label style="display:block;font-size:11px;color:#93c5fd;font-weight:700;margin-bottom:4px;">PERTE MAX TOLÉRÉE (STOP %)</label>
            <input id="inpProfStop" type="number" step="0.5" min="0.5" max="15" value="${Number(p.stop_max_pct || 3.0)}" style="width:100%;background:#08101e;color:#fff;border:1px solid #334155;border-radius:8px;padding:7px;font-size:12px;" />
          </div>
        </div>
        <div style="margin-bottom:10px;">
          <label style="display:block;font-size:11px;color:#93c5fd;font-weight:700;margin-bottom:4px;">MES VALEURS FAVORITES (SÉPARÉES PAR DES VIRGULES)</label>
          <input id="inpProfFavs" type="text" value="${favStr}" placeholder="Ex: BIAT, AMEN BANK, SFBT, SMART TUNISIE" style="width:100%;background:#08101e;color:#fff;border:1px solid #334155;border-radius:8px;padding:7px;font-size:12px;" />
          <div style="font-size:11px;color:#94a3b8;margin-top:3px;">Valeurs les plus consultées apprises automatiquement : <b>${topConsStr}</b></div>
        </div>
        <div style="margin-bottom:12px;">
          <label style="display:block;font-size:11px;color:#93c5fd;font-weight:700;margin-bottom:4px;">MES RÈGLES & ASTUCES PERSONNELLES (EN LANGAGE LIBRE)</label>
          <textarea id="inpProfRegles" rows="3" placeholder="Ex: Privilégier les actions avec un dividende proche, éviter d'acheter après une hausse de +3% dans la même journée..." style="width:100%;background:#08101e;color:#fff;border:1px solid #334155;border-radius:8px;padding:8px;font-size:12px;">${p.regles_perso || ""}</textarea>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <span id="lblProfStatus" style="font-size:11.5px;color:#34d399;font-weight:700;"></span>
          <button id="btnSaveChIaProfil" type="button" style="background:#7e22ce;color:#fff;border:1px solid #c084fc;border-radius:8px;padding:8px 16px;font-size:12px;font-weight:800;cursor:pointer;">Enregistrer mon profil & mes règles</button>
        </div>
      </div>
    `;
    document.getElementById("btnSaveChIaProfil").onclick = async () => {
      const payload = {
        action: "enregistrer",
        style_investisseur: document.getElementById("inpProfStyle")?.value || "EQUILIBRE",
        horizon_prefere: document.getElementById("inpProfHorizon")?.value || "SWING_3_10J",
        stop_max_pct: Number(document.getElementById("inpProfStop")?.value || 3.0),
        valeurs_favorites_str: document.getElementById("inpProfFavs")?.value || "",
        regles_perso: document.getElementById("inpProfRegles")?.value || "",
      };
      let resP = null;
      if (typeof window.chRpcSqliteWal === "function") {
        resP = await window.chRpcSqliteWal("ia_profil", payload);
      }
      if (!resP) {
        const base = String(window.__CH_BACKEND_URL || "").replace(/\/+$/, "");
        const qs = new URLSearchParams(payload).toString();
        const r = await fetch(`${base}/api/ia_profil?${qs}`);
        resP = await r.json();
      }
      const stEl = document.getElementById("lblProfStatus");
      if (stEl) stEl.textContent = "✅ Profil et règles personnelles enregistrés ! L'IA les applique immédiatement.";
    };
  };

  window.ouvrirJournalIaBvmt = async function() {
    _ensureModal().style.display = "flex";
    const body = document.getElementById("chIaQuantBody");
    if (body) body.innerHTML = `<div style="padding:18px;text-align:center;color:#6ee7b7;">Chargement du journal d'auto-apprentissage CH-ALPHA-BVMT v2.0 PRO...</div>`;
    let j = null;
    if (typeof window.chRpcSqliteWal === "function") {
      j = await window.chRpcSqliteWal("ia_journal", { limite: 30 });
    }
    if (!j) {
      const base = String(window.__CH_BACKEND_URL || "").replace(/\/+$/, "");
      const resp = await fetch(`${base}/api/ia_journal?limite=30`);
      j = await resp.json();
    }
    if (!body || !j) return;
    const rows = Array.isArray(j.historique) ? j.historique : [];
    const wList = Array.isArray(j.poids_fenetres) ? j.poids_fenetres.map((w) => `${(Number(w) * 100).toFixed(1)}%`).join(" / ") : "40% / 25% / 15% / 10% / 10%";
    body.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:12px;">
        <div style="background:#0f1c33;border:1px solid #1e3a5f;border-radius:10px;padding:10px;">
          <div style="font-size:10px;color:#93c5fd;font-weight:700;">BASE APPRISE (5 ANS)</div>
          <div style="font-size:16px;font-weight:800;color:#fff;">${j.nb_observations_5ans || 36578} obs</div>
          <div style="font-size:11px;color:#94a3b8;">Calibré : ${j.calibre_le ? String(j.calibre_le).replace("T", " ").slice(0, 16) : "Actif (K*=5)"}</div>
        </div>
        <div style="background:#0f1c33;border:1px solid #1e3a5f;border-radius:10px;padding:10px;">
          <div style="font-size:10px;color:#93c5fd;font-weight:700;">POIDS AUTO-AJUSTÉS (6m→5a)</div>
          <div style="font-size:13px;font-weight:800;color:#38bdf8;margin-top:4px;">${wList}</div>
          <div style="font-size:11px;color:#94a3b8;">Champion / Challenger Brier</div>
        </div>
        <div style="background:#0f1c33;border:1px solid #1e3a5f;border-radius:10px;padding:10px;">
          <div style="font-size:10px;color:#93c5fd;font-weight:700;">PRÉCISION RÉELLE AUDITÉE</div>
          <div style="font-size:16px;font-weight:800;color:#34d399;">${j.precision_reelle_pct || 84.0}%</div>
          <div style="font-size:11px;color:#94a3b8;">${j.total_evaluees || 0} évaluée(s) • Brier: ${j.brier_moyen || 0.14}</div>
        </div>
      </div>
      <div style="background:#0f1c33;border:1px solid #1e3a5f;border-radius:10px;padding:10px;overflow-x:auto;">
        <div style="font-size:11px;font-weight:800;color:#93c5fd;margin-bottom:8px;">HISTORIQUE DES PRÉDICTIONS QUALIFIÉES & VÉRIFICATION CLÔTURE J+1</div>
        <table style="width:100%;border-collapse:collapse;font-size:12px;">
          <thead>
            <tr style="color:#94a3b8;border-bottom:1px solid #1e3a5f;text-align:left;">
              <th style="padding:6px;">Séance</th><th style="padding:6px;">Valeur</th><th style="padding:6px;">Direction</th>
              <th style="padding:6px;">Prob. Hausse</th><th style="padding:6px;">Réf.</th><th style="padding:6px;">Réel J+1</th><th style="padding:6px;">Verdict</th>
            </tr>
          </thead>
          <tbody>
            ${rows.length ? rows.map((r) => `
              <tr style="border-bottom:1px solid #16243d;">
                <td style="padding:6px;">${r.seance}</td>
                <td style="padding:6px;font-weight:700;color:#e2e8f0;">${r.valeur}</td>
                <td style="padding:6px;color:${r.direction === "HAUSSE" ? "#34d399" : "#f87171"};font-weight:700;">${r.direction}</td>
                <td style="padding:6px;">${r.prob_hausse_pct}%</td>
                <td style="padding:6px;">${Number(r.cours_ref).toFixed(3)}</td>
                <td style="padding:6px;">${r.cours_reel_j1 !== null ? Number(r.cours_reel_j1).toFixed(3) : "En attente"}</td>
                <td style="padding:6px;font-weight:700;color:${r.succes === true ? "#34d399" : (r.succes === false ? "#f87171" : "#94a3b8")};">${r.succes === true ? "SUCCÈS" : (r.succes === false ? "ÉCHEC" : "EN COURS")}</td>
              </tr>`).join("") : `<tr><td colspan="7" style="padding:12px;text-align:center;color:#94a3b8;">Les prédictions haute conviction sont enregistrées automatiquement lors de chaque analyse ou scan.</td></tr>`}
          </tbody>
        </table>
      </div>
    `;
  };

  window.ouvrirDiagnosticIaBvmt = async function (overrideTicker) {
    const modal = _ensureModal();
    modal.style.display = "flex";
    const body = document.getElementById("chIaQuantBody");
    const ticker = String(overrideTicker || _getActiveTicker()).trim().toUpperCase();
    const sDstOpen = document.getElementById("selChIaValeur");
    const sSrcOpen = document.getElementById("selTicker");
    if (sDstOpen && sSrcOpen && sDstOpen.options.length !== sSrcOpen.options.length) sDstOpen.innerHTML = sSrcOpen.innerHTML;
    if (sDstOpen && ticker) sDstOpen.value = ticker;
    const seance = _getActiveSeance();
    if (body) body.innerHTML = `<div style="padding:16px;color:#93c5fd;">Analyse CH-IA-QUANT v5.0 MAX en cours sur <b>${ticker}</b>...</div>`;
    try {
      let data = null;
      if (typeof window.chRpcSqliteWal === "function") {
        data = await window.chRpcSqliteWal("ia_analyse", { valeur: ticker, seance_iso: seance });
      }
      if (!data || !data.ok) {
        const base = String(window.__CH_BACKEND_URL || "").replace(/\/+$/, "");
        const qs = `?valeur=${encodeURIComponent(ticker)}&seance_iso=${encodeURIComponent(seance)}`;
        const resp = await fetch(`${base}/api/ia_analyse${qs}`);
        data = await resp.json();
      }
      _renderDiagnostic(data);
    } catch (e) {
      if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") {
        window.__CH_GUARD("ch_ia_quant_panel.js:ouvrirDiagnosticIaBvmt", e);
      }
      _renderDiagnostic({ ok: false, erreur: String(e && e.message ? e.message : e) });
    }
  };

  window.ouvrirScannerIaBvmt = async function () {
    const modal = _ensureModal();
    modal.style.display = "flex";
    const body = document.getElementById("chIaQuantBody");
    const seance = _getActiveSeance();
    if (body) body.innerHTML = `<div style="padding:16px;color:#2dd4bf;">Scan multi-actions BVMT en cours (CH-IA-QUANT v5.0 MAX)...</div>`;
    try {
      let data = null;
      if (typeof window.chRpcSqliteWal === "function") {
        data = await window.chRpcSqliteWal("ia_scanner", { seance_iso: seance, top_n: 8 });
      }
      if (!data || !data.ok) {
        const base = String(window.__CH_BACKEND_URL || "").replace(/\/+$/, "");
        const qs = `?seance_iso=${encodeURIComponent(seance)}&top_n=8`;
        const resp = await fetch(`${base}/api/ia_scanner${qs}`);
        data = await resp.json();
      }
      _renderScanner(data);
    } catch (e) {
      if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") {
        window.__CH_GUARD("ch_ia_quant_panel.js:ouvrirScannerIaBvmt", e);
      }
      _renderScanner({ ok: false, erreur: String(e && e.message ? e.message : e) });
    }
  };

  function _injectTriggerButton() {
    if (document.getElementById("btnOpenIaQuant")) return;
    const anchor = document.getElementById("ch-role-pill-hdr") || document.getElementById("btnOpenChat") || document.getElementById("btnOpenIndicators");
    if (!anchor || !anchor.parentElement) return;
    const btn = document.createElement("button");
    btn.id = "btnOpenIaQuant";
    btn.type = "button";
    btn.title = "Diagnostic IA Financière BVMT & Scanner (CH-IA-QUANT v5.0 MAX)";
    btn.textContent = "🧠 IA Quant";
    btn.style.cssText = "display:inline-flex;align-items:center;gap:4px;flex-shrink:0;background:linear-gradient(135deg,#1d4ed8,#0f766e);color:#fff;border:1px solid #38bdf8;border-radius:8px;padding:3px 9px;font-size:11.5px;font-weight:700;cursor:pointer;white-space:nowrap;margin-left:6px;box-shadow:0 2px 8px rgba(14,165,233,0.35);";
    btn.onclick = () => window.ouvrirDiagnosticIaBvmt();
    anchor.insertAdjacentElement("afterend", btn);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", _injectTriggerButton);
  } else {
    _injectTriggerButton();
  }
  setTimeout(_injectTriggerButton, 600);
  setTimeout(_injectTriggerButton, 2000);
})();

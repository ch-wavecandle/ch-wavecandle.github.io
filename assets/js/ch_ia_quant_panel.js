/* ch_ia_quant_panel.js — Panneau Decisionnel IA Financiere BVMT (CH-IA-QUANT v4.0) */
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
      <div style="width:min(760px,96vw);max-height:88vh;overflow-y:auto;background:#0b1322;border:1px solid #233554;border-radius:14px;padding:18px;color:#e6eef8;box-shadow:0 20px 50px rgba(0,0,0,0.65);font-family:inherit;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:1px solid #1c2c47;padding-bottom:10px;margin-bottom:14px;">
          <div>
            <div style="font-size:15px;font-weight:800;letter-spacing:0.3px;color:#60a5fa;">🧠 IA QUANT BVMT — CH-IA-QUANT v4.0</div>
            <div style="font-size:11px;color:#8fa6c9;">Méthode Chemsi Hafedh · Vagues Polygonales + Lee-Ready T-1 + Carnet 5L + Markov + Hawkes</div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;">
            <button id="btnChIaRefresh" type="button" style="background:#16253f;color:#93c5fd;border:1px solid #2b4570;border-radius:8px;padding:6px 10px;font-size:12px;font-weight:700;cursor:pointer;">↻ Actualiser</button>
            <button id="btnChIaClose" type="button" style="background:#1e293b;color:#cbd5e1;border:1px solid #334155;border-radius:8px;padding:6px 10px;font-size:12px;font-weight:700;cursor:pointer;">✕ Fermer</button>
          </div>
        </div>
        <div id="chIaQuantBody" style="font-size:13px;line-height:1.5;">Chargement de l'analyse quantitative...</div>
      </div>`;
    document.body.appendChild(modal);
    modal.addEventListener("click", (ev) => { if (ev.target === modal) modal.style.display = "none"; });
    document.getElementById("btnChIaClose").onclick = () => { modal.style.display = "none"; };
    document.getElementById("btnChIaRefresh").onclick = () => { window.ouvrirDiagnosticIaBvmt(); };
    return modal;
  }

  function _renderDiagnostic(d) {
    const body = document.getElementById("chIaQuantBody");
    if (!body) return;
    if (!d || !d.ok) {
      body.innerHTML = `<div style="padding:14px;background:#2a1215;border:1px solid #7f1d1d;border-radius:10px;color:#fca5a5;">Analyse indisponible : ${String((d && d.erreur) || "réponse vide")}</div>`;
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
          <div style="font-size:16px;font-weight:800;color:#f8fafc;">${d.valeur} <span style="font-size:11px;color:#93c5fd;">(${d.seance_iso || "LIVE"})</span></div>
        </div>
        <div style="background:#101c33;border:1px solid ${col};border-radius:10px;padding:11px;">
          <div style="font-size:11px;color:#94a3b8;">VERDICT IA</div>
          <div style="font-size:14px;font-weight:800;color:${col};">${v.replace(/_/g, " ")}</div>
        </div>
        <div style="background:#101c33;border:1px solid #1e3358;border-radius:10px;padding:11px;">
          <div style="font-size:11px;color:#94a3b8;">SCORE & CONFIANCE</div>
          <div style="font-size:16px;font-weight:800;color:#f8fafc;">${d.score_directionnel > 0 ? "+" : ""}${d.score_directionnel} <span style="font-size:12px;color:#38bdf8;">(${d.confiance_pct}%)</span></div>
        </div>
        <div style="background:#101c33;border:1px solid #1e3358;border-radius:10px;padding:11px;">
          <div style="font-size:11px;color:#94a3b8;">LATENCE MOTEUR</div>
          <div style="font-size:16px;font-weight:800;color:#34d399;">${d.latence_ms} ms</div>
        </div>
      </div>

      <div style="background:#0f1b30;border:1px solid #1e3358;border-radius:10px;padding:12px;margin-bottom:12px;">
        <div style="font-size:11px;font-weight:700;color:#93c5fd;margin-bottom:4px;">1. RÉGIME DE MARKOV BVMT DOMINANT</div>
        <div style="font-size:14px;font-weight:700;color:#f8fafc;">${regNom} <span style="color:#60a5fa;">(${Math.round((reg.probabilite_regime || 0) * 100)}%)</span></div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin-bottom:12px;">
        <div style="background:#0f1b30;border:1px solid #1e3358;border-radius:10px;padding:12px;">
          <div style="font-size:11px;font-weight:700;color:#93c5fd;margin-bottom:4px;">2. CARNET 5 LIMITES (OFI / WOBI)</div>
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
      </div>
      <div style="font-size:11px;color:#64748b;text-align:right;">Diagnostic quantitatif basé sur l'historique réel BVMT — Ne constitue pas un conseil d'investissement.</div>`;
  }

  window.ouvrirDiagnosticIaBvmt = async function () {
    const modal = _ensureModal();
    modal.style.display = "flex";
    const body = document.getElementById("chIaQuantBody");
    const ticker = _getActiveTicker();
    const seance = _getActiveSeance();
    if (body) body.innerHTML = `<div style="padding:16px;color:#93c5fd;">Analyse CH-IA-QUANT v4.0 en cours sur <b>${ticker}</b>...</div>`;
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

  function _injectTriggerButton() {
    if (document.getElementById("btnOpenIaQuant")) return;
    const anchor = document.getElementById("ch-role-pill-hdr") || document.getElementById("btnOpenChat") || document.getElementById("btnOpenIndicators");
    if (!anchor || !anchor.parentElement) return;
    const btn = document.createElement("button");
    btn.id = "btnOpenIaQuant";
    btn.type = "button";
    btn.title = "Diagnostic IA Financière BVMT (CH-IA-QUANT v4.0)";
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

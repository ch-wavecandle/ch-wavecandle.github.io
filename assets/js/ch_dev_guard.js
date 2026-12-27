// === MODULE EXTERNE : assets/js/ch_dev_guard.js (Charge uniquement en mode CONSTRUCTION) ===

// --- ch-spy-local-draggable ---
(function(){
  if (window.__chSpyDragInit) return;
  window.__chSpyDragInit = true;
  function activerDragSpy() {
    const el = Array.from(document.querySelectorAll("div")).find(d => (d.textContent || "").includes("SPY LOCAL ACTIF") && d.offsetWidth > 120 && d.offsetWidth < 600);
    if (!el || el.dataset.chSpyDraggable === "1") return;
    el.dataset.chSpyDraggable = "1";
    el.style.cursor = "grab";
    el.style.userSelect = "none";
    try {
      const saved = JSON.parse(localStorage.getItem("ch_spy_pos") || "null");
      if (saved && typeof saved.left === "number" && typeof saved.top === "number") {
        el.style.left = Math.max(4, Math.min(window.innerWidth - 120, saved.left)) + "px";
        el.style.top = Math.max(4, Math.min(window.innerHeight - 36, saved.top)) + "px";
        el.style.right = "auto";
        el.style.bottom = "auto";
        el.style.transform = "none";
      }
    } catch (_) { window.__CH_GUARD("HTML:L17943", _); }

    let dragging = false, sx = 0, sy = 0, sl = 0, st = 0;
    el.addEventListener("pointerdown", (e) => {
      if (e.target && e.target.closest("button")) return;
      dragging = true;
      el.style.cursor = "grabbing";
      const r = el.getBoundingClientRect();
      sx = e.clientX; sy = e.clientY; sl = r.left; st = r.top;
      el.style.left = sl + "px"; el.style.top = st + "px";
      el.style.right = "auto"; el.style.bottom = "auto"; el.style.transform = "none";
      try { el.setPointerCapture(e.pointerId); } catch (_) { window.__CH_GUARD("HTML:L17954", _); }
    });
    el.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const nl = Math.max(4, Math.min(window.innerWidth - el.offsetWidth - 4, sl + (e.clientX - sx)));
      const nt = Math.max(4, Math.min(window.innerHeight - el.offsetHeight - 4, st + (e.clientY - sy)));
      el.style.left = nl + "px";
      el.style.top = nt + "px";
    });
    const stopDrag = () => {
      if (!dragging) return;
      dragging = false;
      el.style.cursor = "grab";
      try { localStorage.setItem("ch_spy_pos", JSON.stringify({ left: parseInt(el.style.left, 10), top: parseInt(el.style.top, 10) })); } catch (_) { window.__CH_GUARD("HTML:L17967", _); }
    };
    el.addEventListener("pointerup", stopDrag);
    el.addEventListener("pointercancel", stopDrag);
  }
  setInterval(activerDragSpy, 800);
})();


// --- ch-benchmark-user-vs-dev ---
(function() {
  if (window.__CH_BENCH_UVD_INIT) return;
  window.__CH_BENCH_UVD_INIT = true;

  function estClair() {
    return document.body.classList.contains("theme-clair") || document.documentElement.classList.contains("theme-clair");
  }

  function mesurerPhaseMode(modeLabel, modeCode, dureeMs) {
    return new Promise((resolve) => {
      if (window.CH_STATION_MODE && typeof window.CH_STATION_MODE.appliquerModeStation === "function") {
        window.CH_STATION_MODE.appliquerModeStation(modeCode);
      }
      const canvas = document.querySelector("canvas");
      const rect = canvas ? canvas.getBoundingClientRect() : { left: 300, top: 300, width: 600, height: 350 };
      const frameTimes = [];
      let lastT = performance.now();
      const startT = lastT;
      let stepIdx = 0;
      let stopped = false;

      function simulerInteraction() {
        if (stopped || !canvas) return;
        stepIdx++;
        const cx = rect.left + rect.width * (0.3 + (stepIdx % 5) * 0.1);
        const cy = rect.top + rect.height * 0.5;
        canvas.dispatchEvent(new MouseEvent("mousemove", { clientX: cx, clientY: cy, bubbles: true }));
        if (stepIdx % 4 === 0) {
          canvas.dispatchEvent(new WheelEvent("wheel", {
            clientX: cx, clientY: cy,
            deltaY: (stepIdx % 8 === 0) ? -120 : 120,
            bubbles: true, cancelable: true
          }));
        }
      }

      const simTimer = setInterval(simulerInteraction, 45);

      function boucleRaf(now) {
        const dt = now - lastT;
        lastT = now;
        if (dt > 0 && dt < 500) frameTimes.push(dt);
        if (now - startT < dureeMs) {
          requestAnimationFrame(boucleRaf);
        } else {
          stopped = true;
          clearInterval(simTimer);
          const avgMs = frameTimes.length ? (frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length) : 16.6;
          const maxMs = frameTimes.length ? Math.max(...frameTimes) : 16.6;
          const fpsAvg = Math.min(240, Math.round(1000 / Math.max(1, avgMs)));
          const domVisibles = Array.from(document.querySelectorAll("div, section, footer, aside, button")).filter(el => el.offsetParent !== null).length;
          const ramMo = (performance.memory && performance.memory.usedJSHeapSize)
            ? Number((performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(1))
            : null;
          resolve({ modeLabel, modeCode, fpsAvg, avgMs: Number(avgMs.toFixed(2)), maxMs: Number(maxMs.toFixed(2)), domVisibles, ramMo });
        }
      }
      requestAnimationFrame(boucleRaf);
    });
  }

  async function lancerBenchmarkComparatif() {
    let mod = document.getElementById("chBenchUvdModal");
    if (mod) mod.remove();

    const clair = document.body.classList.contains("theme-clair") ||
                  document.documentElement.classList.contains("theme-clair") ||
                  localStorage.getItem("ch_theme") === "clair";
    const bg = clair ? "#ffffff" : "#0b1120";
    const cardBg = clair ? "#f8fafc" : "#0f172a";
    const fg = clair ? "#0f172a" : "#e2e8f0";
    const muted = clair ? "#64748b" : "#94a3b8";
    const bd = clair ? "#cbd5e1" : "#1e293b";

    mod = document.createElement("div");
    mod.id = "chBenchUvdModal";
    mod.style.cssText = "position:fixed;inset:0;background:rgba(2,6,23,0.72);z-index:2147483646;display:flex;align-items:center;justify-content:center;font-family:Segoe UI,system-ui,sans-serif;";
    mod.innerHTML = `
      <div style="background:${bg};color:${fg};border:1px solid ${bd};border-radius:14px;width:760px;max-width:95vw;padding:18px 20px;box-shadow:0 24px 60px rgba(0,0,0,0.55);">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid ${bd};padding-bottom:10px;margin-bottom:14px;">
          <div>
            <div style="font-size:16px;font-weight:800;">\u2696\ufe0f Benchmark Comparatif Silencieux &mdash; Mode Utilisateur vs D\u00e9veloppeur</div>
            <div id="chBenchStatus" style="font-size:12px;color:#38bdf8;font-weight:700;margin-top:2px;">\u23f3 Phase 1/2 : Mesure en Mode Utilisateur (2,5 sec)...</div>
          </div>
          <button id="chCloseBenchBtn" type="button" style="background:rgba(239,68,68,0.16);color:#ef4444;border:1px solid rgba(239,68,68,0.4);border-radius:8px;padding:5px 11px;font-weight:800;cursor:pointer;">\u2715 Fermer</button>
        </div>
        <div id="chBenchBody" style="min-height:170px;display:flex;align-items:center;justify-content:center;font-size:13px;color:${muted};">
          Simulation de zooms et d\u00e9placements sur le graphique en cours...
        </div>
      </div>
    `;
    document.body.appendChild(mod);
    document.getElementById("chCloseBenchBtn").onclick = () => mod.remove();

    const modeInitial = window.__CH_IS_DEV_MODE ? "dev" : "user";
    await mesurerPhaseMode("Echauffement JIT", "user", 600);
    const rUser = await mesurerPhaseMode("Mode Utilisateur", "user", 2500);

    const stEl = document.getElementById("chBenchStatus");
    if (stEl) stEl.textContent = "\u23f3 Phase 2/2 : Mesure en Mode D\u00e9veloppeur (2,5 sec)...";
    const rDev = await mesurerPhaseMode("Mode D\u00e9veloppeur", "dev", 2500);

    if (window.CH_STATION_MODE && typeof window.CH_STATION_MODE.appliquerModeStation === "function") {
      window.CH_STATION_MODE.appliquerModeStation(modeInitial);
    }

    if (stEl) stEl.textContent = "\u2705 Benchmark termin\u00e9 \u2014 Comparaison objective sur sc\u00e9nario identique (5,0 sec)";
    const gainMs = rDev.avgMs > 0 ? Math.round(((rDev.avgMs - rUser.avgMs) / rDev.avgMs) * 100) : 0;
    const gainDom = rDev.domVisibles > 0 ? Math.round(((rDev.domVisibles - rUser.domVisibles) / rDev.domVisibles) * 100) : 0;
    const ramU = rUser.ramMo !== null ? `${rUser.ramMo} Mo` : "N/A";
    const ramD = rDev.ramMo !== null ? `${rDev.ramMo} Mo` : "N/A";

    const bodyEl = document.getElementById("chBenchBody");
    if (!bodyEl) return;
    bodyEl.style.display = "block";
    bodyEl.innerHTML = `
      <table style="width:100%;border-collapse:collapse;font-size:12.5px;margin-bottom:14px;">
        <thead>
          <tr style="background:${cardBg};border-bottom:1px solid ${bd};">
            <th style="text-align:left;padding:9px 10px;">Indicateur Mesur\u00e9</th>
            <th style="text-align:center;padding:9px 10px;color:#10b981;">\ud83d\udc64 Mode Utilisateur</th>
            <th style="text-align:center;padding:9px 10px;color:#38bdf8;">\ud83d\udee0\ufe0f Mode D\u00e9veloppeur</th>
            <th style="text-align:center;padding:9px 10px;">Gain Utilisateur</th>
          </tr>
        </thead>
        <tbody>
          <tr style="border-bottom:1px solid ${bd};">
            <td style="padding:8px 10px;font-weight:700;">Fluidit\u00e9 moyenne (FPS)</td>
            <td style="padding:8px 10px;text-align:center;font-weight:800;color:#10b981;">${rUser.fpsAvg} FPS</td>
            <td style="padding:8px 10px;text-align:center;font-weight:700;">${rDev.fpsAvg} FPS</td>
            <td style="padding:8px 10px;text-align:center;font-weight:800;color:#10b981;">${rUser.fpsAvg >= rDev.fpsAvg ? "+" + (rUser.fpsAvg - rDev.fpsAvg) + " FPS" : (rUser.fpsAvg - rDev.fpsAvg) + " FPS"}</td>
          </tr>
          <tr style="border-bottom:1px solid ${bd};background:${cardBg};">
            <td style="padding:8px 10px;font-weight:700;">Temps moyen / image (cible &lt; 16,6 ms)</td>
            <td style="padding:8px 10px;text-align:center;font-weight:800;color:#10b981;">${rUser.avgMs} ms</td>
            <td style="padding:8px 10px;text-align:center;font-weight:700;">${rDev.avgMs} ms</td>
            <td style="padding:8px 10px;text-align:center;font-weight:800;color:#10b981;">${gainMs >= 0 ? "-" + gainMs + "% charge" : "+" + Math.abs(gainMs) + "%"}</td>
          </tr>
          <tr style="border-bottom:1px solid ${bd};">
            <td style="padding:8px 10px;font-weight:700;">Pic latence max (micro-saccade)</td>
            <td style="padding:8px 10px;text-align:center;font-weight:800;">${rUser.maxMs} ms</td>
            <td style="padding:8px 10px;text-align:center;font-weight:700;">${rDev.maxMs} ms</td>
            <td style="padding:8px 10px;text-align:center;font-weight:700;">${rUser.maxMs <= rDev.maxMs ? "Plus stable" : "Similaire"}</td>
          </tr>
          <tr style="border-bottom:1px solid ${bd};background:${cardBg};">
            <td style="padding:8px 10px;font-weight:700;">Blocs DOM visibles (impact Mobile/CPU)</td>
            <td style="padding:8px 10px;text-align:center;font-weight:800;color:#10b981;">${rUser.domVisibles} blocs</td>
            <td style="padding:8px 10px;text-align:center;font-weight:700;">${rDev.domVisibles} blocs</td>
            <td style="padding:8px 10px;text-align:center;font-weight:800;color:#10b981;">-${gainDom}% DOM actif</td>
          </tr>
          <tr>
            <td style="padding:8px 10px;font-weight:700;">M\u00e9moire JS Heap</td>
            <td style="padding:8px 10px;text-align:center;font-weight:800;">${ramU}</td>
            <td style="padding:8px 10px;text-align:center;font-weight:700;">${ramD}</td>
            <td style="padding:8px 10px;text-align:center;color:${muted};">Mesure Chrome/Edge</td>
          </tr>
        </tbody>
      </table>
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span style="font-size:11.5px;color:${muted};">Sur PC modeste ou mobile, -${gainDom}% de blocs DOM actifs am\u00e9liore directement la r\u00e9activit\u00e9 tactile.</span>
        <button id="chExportBenchTxtBtn" type="button" style="padding:6px 12px;border-radius:8px;background:#0284c7;color:#fff;border:none;font-size:12px;font-weight:700;cursor:pointer;">\u2b07\ufe0f Exporter Rapport (.txt)</button>
      </div>
    `;

    document.getElementById("chExportBenchTxtBtn").onclick = () => {
      const lignes = [
        "=== RAPPORT BENCHMARK CH-WAVECANDLE (MODE UTILISATEUR VS DEVELOPPEUR) ===",
        `Date : ${new Date().toLocaleString("fr-FR")}`,
        `1. Mode Utilisateur : ${rUser.fpsAvg} FPS moy | Rendu ${rUser.avgMs} ms (max ${rUser.maxMs} ms) | DOM visible: ${rUser.domVisibles} | RAM: ${ramU}`,
        `2. Mode Developpeur : ${rDev.fpsAvg} FPS moy | Rendu ${rDev.avgMs} ms (max ${rDev.maxMs} ms) | DOM visible: ${rDev.domVisibles} | RAM: ${ramD}`,
        `3. Gain Mode Utilisateur : ${gainMs}% temps image | -${gainDom}% blocs DOM actifs`
      ];
      const blob = new Blob([lignes.join("\n")], { type: "text/plain;charset=utf-8;" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `Benchmark_User_vs_Dev_${new Date().toISOString().slice(0,10)}.txt`;
      a.click();
    };
  }

  function injecterBoutonBenchDansAutres() {
    const menu = Array.from(document.querySelectorAll(".ch-pop-panel")).find(el =>
      /Position & Mode Camembert/i.test(el.textContent || "")
    );
    if (!menu || document.getElementById("menuItemBenchUvd")) return;

    const btn = document.createElement("button");
    btn.id = "menuItemBenchUvd";
    btn.type = "button";
    btn.className = "ch-dev-only";
    btn.textContent = "\u2696\ufe0f Benchmark User vs Dev (FPS/DOM)";
    btn.style.cssText = "display:flex;align-items:center;gap:8px;width:100%;text-align:left;padding:8px 12px;margin:4px 0;font-size:12px;font-weight:700;border:1px solid rgba(148,163,184,0.35);border-radius:8px;cursor:pointer;";
    const lancer = (ev) => { ev.preventDefault(); ev.stopPropagation(); lancerBenchmarkComparatif(); };
    btn.addEventListener("pointerdown", lancer, true);
    btn.addEventListener("click", lancer, true);
    menu.appendChild(btn);
  }

  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(injecterBoutonBenchDansAutres, 700);
    setTimeout(injecterBoutonBenchDansAutres, 1700);
  });

  window.CH_BENCHMARK_UVD = { lancerBenchmarkComparatif };
})();


// --- ch-dev-reconcile-tool ---
(function() {
  if (window.__CH_DEV_RECONCILE_INIT) return;
  window.__CH_DEV_RECONCILE_INIT = true;

  function fileToB64Obj(file) {
    return new Promise((resolve, reject) => {
      const rd = new FileReader();
      rd.onload = () => resolve({ name: file.name, b64: String(rd.result || "") });
      rd.onerror = () => reject(new Error("Erreur lecture " + file.name));
      rd.readAsDataURL(file);
    });
  }

  window.ouvrirOutilReconciliationDev = function() {
    let modal = document.getElementById("ch-dev-reconcile-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "ch-dev-reconcile-modal";
      modal.style.cssText = "position:fixed;inset:0;background:rgba(2,6,23,0.82);z-index:2147483640;display:flex;align-items:center;justify-content:center;font-family:Consolas,monospace;";
      modal.innerHTML = `
        <div style="width:min(860px,96vw);max-height:92vh;overflow:auto;background:#0b1220;border:1px solid #38bdf8;border-radius:10px;padding:16px;color:#e2e8f0;box-shadow:0 20px 50px rgba(0,0,0,0.75);">
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #1e293b;padding-bottom:8px;margin-bottom:12px;">
            <strong style="color:#38bdf8;font-size:14px;">⚖️ OUTIL DÉVELOPPEUR — CROISEMENT & RÉCONCILIATION MULTI-SOURCES BVMT</strong>
            <button id="chDevRecClose" style="background:#ef4444;color:#fff;border:none;border-radius:5px;padding:4px 10px;cursor:pointer;font-weight:bold;">✕</button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:10px;margin-bottom:12px;font-size:12px;">
            <div style="background:#0f172a;padding:8px;border:1px solid #1e293b;border-radius:6px;">
              <label style="display:block;color:#38bdf8;font-weight:bold;margin-bottom:4px;">1. Date de la séance (DD/MM/YYYY) :</label>
              <input id="chDevRecDate" type="text" value="11/12/2026" style="background:#060b14;color:#f8fafc;border:1px solid #334155;border-radius:5px;padding:5px 8px;width:100%;font-family:inherit;" />
            </div>
            <div style="background:#0f172a;padding:8px;border:1px solid #1e293b;border-radius:6px;">
              <label style="display:block;color:#34d399;font-weight:bold;margin-bottom:4px;">2. Exécutions (bourse_historique_reel_*.csv) :</label>
              <input id="chDevRecFilesExec" type="file" accept=".csv" multiple style="color:#cbd5e1;font-size:11px;width:100%;" />
            </div>
            <div style="background:#0f172a;padding:8px;border:1px solid #1e293b;border-radius:6px;">
              <label style="display:block;color:#fbbf24;font-weight:bold;margin-bottom:4px;">3. Synthèses Clôture (synthese_cloture_reel_*.csv) :</label>
              <input id="chDevRecFilesSyn" type="file" accept=".csv" multiple style="color:#cbd5e1;font-size:11px;width:100%;" />
            </div>
            <div style="background:#0f172a;padding:8px;border:1px solid #1e293b;border-radius:6px;">
              <label style="display:block;color:#a78bfa;font-weight:bold;margin-bottom:4px;">4. Carnet d'ordres (carnet_ordres_*.csv) :</label>
              <input id="chDevRecFilesCar" type="file" accept=".csv" multiple style="color:#cbd5e1;font-size:11px;width:100%;" />
            </div>
            <div style="background:#0f172a;padding:8px;border:1px solid #1e293b;border-radius:6px;grid-column:1/-1;">
              <label style="display:block;color:#f472b6;font-weight:bold;margin-bottom:4px;">5. Autres sources / MAC SA (macsa_live_*.xlsx ou .csv) :</label>
              <input id="chDevRecFilesOth" type="file" accept=".xlsx,.csv" multiple style="color:#cbd5e1;font-size:11px;width:100%;" />
            </div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(185px,1fr));gap:8px;margin-bottom:10px;">
            <button id="chDevRecBtnVerif" style="background:#334155;color:#f8fafc;border:1px solid #64748b;border-radius:6px;padding:8px 10px;cursor:pointer;font-weight:bold;">🔍 1. Vérifier</button>
            <button id="chDevRecBtnCrois" style="background:#0284c7;color:#fff;border:none;border-radius:6px;padding:8px 10px;cursor:pointer;font-weight:bold;">⚖️ 2. Croiser (Simulation)</button>
            <button id="chDevRecBtnCsv"   style="background:#d97706;color:#fff;border:none;border-radius:6px;padding:8px 10px;cursor:pointer;font-weight:bold;">💾 3. Produire CSV Validés</button>
            <button id="chDevRecBtnSql"   style="background:#16a34a;color:#fff;border:none;border-radius:6px;padding:8px 10px;cursor:pointer;font-weight:bold;">🗄️ 4. Synchroniser SQLite</button>
          </div>
          <div id="chDevRecOut" style="background:#060b14;border:1px solid #1e293b;border-radius:8px;padding:10px;font-size:12px;line-height:1.5;white-space:pre-wrap;min-height:140px;">Sélectionnez vos fichiers (CBF, HuggingFace, Carnet, MAC SA) pour une date donnée puis lancez la vérification ou la réconciliation.</div>
        </div>`;
      document.body.appendChild(modal);
      document.getElementById("chDevRecClose").onclick = () => { modal.style.display = "none"; };

      const runMultiRec = async (modeName) => {
        const dt = (document.getElementById("chDevRecDate")?.value || "").trim();
        const out = document.getElementById("chDevRecOut");
        const fExec = Array.from(document.getElementById("chDevRecFilesExec")?.files || []);
        const fSyn  = Array.from(document.getElementById("chDevRecFilesSyn")?.files || []);
        const fCar  = Array.from(document.getElementById("chDevRecFilesCar")?.files || []);
        const fOth  = Array.from(document.getElementById("chDevRecFilesOth")?.files || []);

        const totalFiles = fExec.length + fSyn.length + fCar.length + fOth.length;
        if (modeName !== "sync_sqlite" && totalFiles === 0) {
          out.textContent = "⚠️ Veuillez sélectionner au moins un fichier pour exécuter l'étape : " + modeName;
          return;
        }
        out.textContent = `⏳ Exécution de l'étape [${modeName.toUpperCase()}] en cours...`;
        try {
          const payload = {
            date: dt,
            mode: modeName,
            executions: await Promise.all(fExec.map(fileToB64Obj)),
            syntheses:  await Promise.all(fSyn.map(fileToB64Obj)),
            carnets:    await Promise.all(fCar.map(fileToB64Obj)),
            autres:     await Promise.all(fOth.map(fileToB64Obj))
          };
          const r = await fetch("/api/dev/reconcilier_seance", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
          const d = await r.json();
          if (!d.ok) { out.textContent = "❌ Erreur : " + (d.erreur || "Inconnue"); return; }

          if (d.mode === "verifier") {
            const lines = [`🔍 ÉTAPE 1 — VÉRIFICATION INDIVIDUELLE DES FICHIERS (${d.date_fr}) :`, `--------------------------------------------------------------------------------`];
            (d.audit_fichiers || []).forEach(l => lines.push("  " + l));
            out.textContent = lines.join("\n");
            return;
          }

          const titres = {
            "croiser": "⚖️ ÉTAPE 2 — CROISEMENT & SIMULATION (0 écriture)",
            "produire_csv": "💾 ÉTAPE 3 — PRODUCTION DES CSV VALIDÉS (Historique\\)",
            "sync_sqlite": "🗄️ ÉTAPE 4 — SYNCHRONISATION BASE SQLITE WAL (bvmt_live.db)"
          };
          const lines = [
            `${titres[d.mode] || d.mode} | Séance : ${d.date_fr} (${d.date_iso})`,
            `📂 Fichiers traités : Exécutions=${d.nb_fichiers.executions} | Synthèses=${d.nb_fichiers.syntheses} | Carnets=${d.nb_fichiers.carnets} | Autres/MAC=${d.nb_fichiers.autres}`,
            `📊 Transactions uniques : ${d.transactions_uniques} | Doublons éliminés : ${d.doublons_elimines} | Volume total : ${d.volume_actions_total.toLocaleString("fr-FR")} actions`
          ];
          if (d.fichiers_generes && d.fichiers_generes.length) {
            lines.push(`💾 Fichiers produits sur disque : ${d.fichiers_generes.join("  |  ")}`);
          }
          if (d.db_synced) {
            lines.push(`✅ Base SQLite WAL (Historique\\bvmt_live.db) mise à jour et checkpointée.`);
          }
          if (d.ecarts_synthese && d.ecarts_synthese.length) {
            lines.push(`⚠️ Écarts corrigés vs Synthèse brute (${d.ecarts_synthese.length}) : ` + d.ecarts_synthese.map(e => `${e.valeur} (${e.synthese_brute} -> ${e.reconcilie})`).join(", "));
          }
          lines.push(`--------------------------------------------------------------------------------`);
          lines.push(`🏆 Top Valeurs réconciliées (Lexique Officiel + Lee-Ready Carnet) :`);
          (d.top_valeurs || []).forEach(v => {
            lines.push(`  • ${v.valeur.padEnd(22)} | Qte=${String(v.qte).padStart(7)} | ACHAT=${String(v.achat).padStart(7)} | VENTE=${String(v.vente).padStart(7)} | Ticks=${v.ticks}`);
          });
          out.textContent = lines.join("\n");
        } catch (e) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("HTML_GUARD", e);
          out.textContent = "❌ Erreur : " + e.message;
        }
      };

      document.getElementById("chDevRecBtnVerif").onclick = () => runMultiRec("verifier");
      document.getElementById("chDevRecBtnCrois").onclick = () => runMultiRec("croiser");
      document.getElementById("chDevRecBtnCsv").onclick   = () => runMultiRec("produire_csv");
      document.getElementById("chDevRecBtnSql").onclick   = () => runMultiRec("sync_sqlite");
    }
    modal.style.display = "flex";
  };

  function injectRowIntoControllerModal() {
    const tables = Array.from(document.querySelectorAll("table"));
    const diagTbl = tables.find(t => /Arbitrage cohérence Local vs Hébergement|Moteur WAL/i.test(t.textContent || ""));
    if (!diagTbl || diagTbl.querySelector("#ch-row-dev-reconcile")) return;

    const tbody = diagTbl.querySelector("tbody") || diagTbl;
    const tr = document.createElement("tr");
    tr.id = "ch-row-dev-reconcile";
    tr.innerHTML = `
      <td style="padding:7px 10px;"><span style="background:#065f46;color:#34d399;padding:2px 8px;border-radius:4px;font-weight:bold;font-size:11px;">OK</span></td>
      <td style="padding:7px 10px;color:#cbd5e1;font-weight:bold;">Croisement Multi-Sources</td>
      <td style="padding:7px 10px;color:#f8fafc;">Réconciliation Multi-Fichiers (Exécutions, Synthèses, Carnet, MAC)</td>
      <td style="padding:7px 10px;color:#94a3b8;">Sélection multiple libre par séance | Lexique unifié &amp; Lee-Ready</td>
      <td style="padding:7px 10px;text-align:right;">
        <button id="btnTableReconcileLaunch" style="background:#0284c7;color:#fff;border:none;border-radius:5px;padding:5px 11px;font-size:11px;font-weight:bold;cursor:pointer;">⚖️ Croiser &amp; Réconcilier</button>
      </td>
    `;
    tbody.appendChild(tr);
    const b = tr.querySelector("#btnTableReconcileLaunch");
    if (b) b.onclick = (e) => { e.stopPropagation(); window.ouvrirOutilReconciliationDev(); };
  }
  setInterval(injectRowIntoControllerModal, 800);
  window.addEventListener("keydown", function(e) {
    if (e.altKey && (e.key === "r" || e.key === "R")) {
      e.preventDefault();
      window.ouvrirOutilReconciliationDev();
    }
  });
})();


// --- ch-spy-local-controller ---
(function(){
  function rendreSpyDeplacable(spy) {
    if (!spy || spy.dataset.draggableBound === "1") return;
    spy.dataset.draggableBound = "1";
    const hdr = spy.firstElementChild;
    if (!hdr) return;
    hdr.style.cursor = "move";
    hdr.style.userSelect = "none";
    hdr.title = "Glisser pour déplacer le ruban Spy Audit & Contrôle";

    // Restaurer position sauvegardee si disponible
    try {
      const savedPos = JSON.parse(localStorage.getItem("ch_spy_box_pos") || "null");
      if (savedPos && Number.isFinite(savedPos.left) && Number.isFinite(savedPos.top)) {
        spy.style.left = Math.max(0, Math.min(window.innerWidth - 120, savedPos.left)) + "px";
        spy.style.top = Math.max(0, Math.min(window.innerHeight - 60, savedPos.top)) + "px";
        spy.style.bottom = "auto";
        spy.style.right = "auto";
      }
    } catch (_) { window.__CH_GUARD("HTML:L24799", _); }

    let dragging = false, startX = 0, startY = 0, origLeft = 0, origTop = 0;

    const onStart = (cx, cy) => {
      const rect = spy.getBoundingClientRect();
      dragging = true;
      startX = cx;
      startY = cy;
      origLeft = rect.left;
      origTop = rect.top;
      spy.style.left = origLeft + "px";
      spy.style.top = origTop + "px";
      spy.style.bottom = "auto";
      spy.style.right = "auto";
    };

    const onMove = (cx, cy) => {
      if (!dragging) return;
      const nx = Math.max(0, Math.min(window.innerWidth - 80, origLeft + (cx - startX)));
      const ny = Math.max(0, Math.min(window.innerHeight - 40, origTop + (cy - startY)));
      spy.style.left = nx + "px";
      spy.style.top = ny + "px";
    };

    const onEnd = () => {
      if (!dragging) return;
      dragging = false;
      try {
        localStorage.setItem("ch_spy_box_pos", JSON.stringify({
          left: parseFloat(spy.style.left) || 12,
          top: parseFloat(spy.style.top) || 100
        }));
      } catch (_) { window.__CH_GUARD("HTML:L24832", _); }
    };

    hdr.addEventListener("mousedown", (e) => {
      if (e.target && e.target.tagName === "BUTTON") return;
      e.preventDefault();
      onStart(e.clientX, e.clientY);
    });
    window.addEventListener("mousemove", (e) => onMove(e.clientX, e.clientY));
    window.addEventListener("mouseup", onEnd);

    hdr.addEventListener("touchstart", (e) => {
      if (e.target && e.target.tagName === "BUTTON") return;
      const t = e.touches && e.touches[0];
      if (t) onStart(t.clientX, t.clientY);
    }, { passive: true });
    window.addEventListener("touchmove", (e) => {
      const t = e.touches && e.touches[0];
      if (t) onMove(t.clientX, t.clientY);
    }, { passive: true });
    window.addEventListener("touchend", onEnd);
  }

  window.creerOuBasculerSpyLocal = function(forceShow) {
    let spy = document.getElementById("spyStationBox") || document.getElementById("spyBox");
    if (!spy) {
      spy = document.createElement("div");
      spy.id = "spyStationBox";
      spy.style.cssText = "position:fixed;bottom:38px;left:12px;width:470px;min-width:280px;max-width:92vw;height:185px;min-height:95px;max-height:70vh;resize:both;background:#0b1220;color:#e2e8f0;border:1px solid #f59e0b;border-radius:8px;z-index:999998;font:11px/1.4 Consolas,monospace;display:none;flex-direction:column;box-shadow:0 8px 24px rgba(0,0,0,.65);overflow:hidden;";
      spy.innerHTML = '<div style="padding:5px 10px;background:#1e293b;color:#fbbf24;font-weight:700;display:flex;justify-content:space-between;align-items:center;cursor:move;user-select:none;"><span>🕵️ SPY LOCAL (Glisser pour déplacer)</span><div style="display:flex;align-items:center;gap:8px;"><span id="spyBadgeStat" style="color:#34d399;">ACTIF</span><button type="button" id="btnCloseSpyBox" style="background:#dc2626;color:#fff;border:none;border-radius:4px;padding:1px 6px;cursor:pointer;font-weight:700;">✕</button></div></div><div id="spyLocalLogBody" style="padding:6px 10px;overflow-y:auto;flex:1;white-space:pre-wrap;">[SPY] Surveillance réseau & cache prête.</div>';
      document.body.appendChild(spy);
      const closeB = document.getElementById("btnCloseSpyBox");
      if (closeB) closeB.onclick = () => window.creerOuBasculerSpyLocal(false);
    }
    if (spy.parentElement !== document.body) document.body.appendChild(spy);
    if (!spy.dataset.chMoved) { spy.style.bottom = 'auto'; spy.style.right = 'auto'; }
    if (!spy.dataset.chSpyDragBound) { spy.dataset.chSpyDragBound = '1'; rendreSpyDeplacable(spy); }
    const curHidden = (spy.style.display === "none" || window.getComputedStyle(spy).display === "none");
    const nextShow = (typeof forceShow === "boolean") ? forceShow : curHidden;
    spy.style.setProperty("display", nextShow ? "flex" : "none", "important");
    const btn = document.getElementById("menuItemSpyStation");
    if (btn) btn.textContent = nextShow ? "🕵️ Masquer Spy Audit & Contrôle" : "🕵️ Afficher Spy Audit & Contrôle";
  };

  window.addEventListener("load", () => {
    setTimeout(() => {
      const existingSpy = document.getElementById("spyStationBox") || document.getElementById("spyBox");
      if (existingSpy) rendreSpyDeplacable(existingSpy);
      const btnSpy = document.getElementById("menuItemSpyStation");
      if (btnSpy) {
        const cloneBtn = btnSpy.cloneNode(true);
        btnSpy.parentNode.replaceChild(cloneBtn, btnSpy);
        cloneBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          window.creerOuBasculerSpyLocal();
        }, true);
      }
      const chkDev = document.getElementById("chkModeDev");
      if (chkDev) {
        if (chkDev.checked) window.creerOuBasculerSpyLocal(true);
        chkDev.addEventListener("change", () => {
          window.creerOuBasculerSpyLocal(!!chkDev.checked);
          const _bSd = document.getElementById("menuItemSondeDirecte");
          if (_bSd) _bSd.style.display = chkDev.checked ? "flex" : "none";
        });
      }
    }, 900);
  });
})();


// --- ch-dev-chrono-profiler ---
(function() {
  const MAX_LOGS = 20;
  const state = { logs: [], activeAction: null, fetchCountInAction: 0, fetchMsInAction: 0, lastSource: "COFFRE AES / RAM" };

  const origFetch = window.fetch ? window.fetch.bind(window) : null;
  if (origFetch && !window.__CH_CHRONO_FETCH_HOOKED) {
    window.__CH_CHRONO_FETCH_HOOKED = true;
    window.fetch = async function(...args) {
      const urlStr = String(args[0] && args[0].url ? args[0].url : args[0] || "");
      const isApi = urlStr.includes("/api/") || urlStr.includes("/gradio_api/");
      const t0 = performance.now();
      try {
        return await origFetch(...args);
      } finally {
        if (isApi && state.activeAction) {
          state.fetchCountInAction += 1;
          state.fetchMsInAction += (performance.now() - t0);
          state.lastSource = "RÉSEAU HTTP";
        }
      }
    };
  }

  function ensurePanel() {
    let box = document.getElementById("ch-dev-chrono-panel");
    if (box) return box;
    box = document.createElement("div");
    box.id = "ch-dev-chrono-panel";
    box.style.cssText = "position:fixed;bottom:34px;right:14px;width:430px;max-width:94vw;background:rgba(15,23,42,0.96);color:#e2e8f0;border:1px solid #38bdf8;border-radius:10px;padding:10px 12px;z-index:2147483640;font-family:Consolas,monospace;font-size:11px;box-shadow:0 12px 32px rgba(0,0,0,0.55);display:none;";
    box.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(56,189,248,0.3);padding-bottom:6px;margin-bottom:6px;">' +
      '<strong style="color:#38bdf8;">⏱️ CHRONOMÈTRE & LATENCE DEV (v3.93-HF)</strong>' +
      '<div style="display:flex;gap:6px;">' +
      '<button type="button" id="chChronoCopyBtn" style="background:#1e293b;color:#38bdf8;border:1px solid #38bdf8;border-radius:4px;padding:2px 6px;cursor:pointer;">📋 Copier</button>' +
      '<button type="button" id="chChronoClearBtn" style="background:#1e293b;color:#f87171;border:1px solid #f87171;border-radius:4px;padding:2px 6px;cursor:pointer;">🗑</button>' +
      '<button type="button" id="chChronoCloseBtn" style="background:#1e293b;color:#cbd5e1;border:1px solid #64748b;border-radius:4px;padding:2px 6px;cursor:pointer;">✕</button>' +
      '</div></div>' +
      '<div id="chChronoSummary" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:8px;text-align:center;"></div>' +
      '<div id="chChronoList" style="max-height:190px;overflow-y:auto;line-height:1.45;background:rgba(2,6,23,0.65);padding:6px;border-radius:6px;"></div>';
    document.body.appendChild(box);
    box.querySelector("#chChronoCloseBtn").onclick = () => { box.style.display = "none"; };
    box.querySelector("#chChronoClearBtn").onclick = () => { state.logs = []; renderPanel(); };
    box.querySelector("#chChronoCopyBtn").onclick = () => {
      const txt = state.logs.map(l => `${l.ts} | ${l.label} | Total=${l.totalMs}ms | HTTP=${l.fetchCount} (${l.fetchMs}ms) | ${l.src}`).join("\n");
      if (navigator.clipboard) navigator.clipboard.writeText(txt);
    };
    return box;
  }

  function renderPanel() {
    const box = document.getElementById("ch-dev-chrono-panel");
    if (!box || box.style.display === "none") return;
    const sumEl = box.querySelector("#chChronoSummary");
    const listEl = box.querySelector("#chChronoList");
    const last = state.logs[0];
    const avgMs = state.logs.length ? (state.logs.reduce((a, b) => a + b.totalMs, 0) / state.logs.length) : 0;
    sumEl.innerHTML =
      `<div style="background:#1e293b;padding:4px;border-radius:5px;"><div style="color:#94a3b8;font-size:9px;">DERNIER</div><strong style="color:#34d399;font-size:13px;">${last ? last.totalMs + " ms" : "--"}</strong></div>` +
      `<div style="background:#1e293b;padding:4px;border-radius:5px;"><div style="color:#94a3b8;font-size:9px;">MOYENNE</div><strong style="color:#38bdf8;font-size:13px;">${state.logs.length ? avgMs.toFixed(1) + " ms" : "--"}</strong></div>` +
      `<div style="background:#1e293b;padding:4px;border-radius:5px;"><div style="color:#94a3b8;font-size:9px;">REQUÊTES HTTP</div><strong style="color:#fbbf24;font-size:13px;">${last ? last.fetchCount : 0}</strong></div>`;
    listEl.innerHTML = state.logs.length
      ? state.logs.map(l => `<div><span style="color:#64748b;">[${l.ts}]</span> <strong>${l.label}</strong> → <span style="color:${l.totalMs < 40 ? '#34d399' : (l.totalMs < 250 ? '#fbbf24' : '#f87171')};">${l.totalMs} ms</span> <span style="color:#94a3b8;">(HTTP:${l.fetchCount}/${l.fetchMs}ms • ${l.src})</span></div>`).join("")
      : "Cliquez sur une valeur ou changez d’horizon pour mesurer...";
  }

  window.__CH_DEV_CHRONO = {
    startAction(label) {
      state.activeAction = { label, t0: performance.now() };
      state.fetchCountInAction = 0;
      state.fetchMsInAction = 0;
      state.lastSource = "COFFRE AES / RAM";
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (state.activeAction && state.activeAction.label === label && state.fetchCountInAction === 0) {
            this.finishAction();
          }
        });
      });
      setTimeout(() => { if (state.activeAction && state.activeAction.label === label) this.finishAction(); }, 15000);
    },
    finishAction() {
      if (!state.activeAction) return;
      const total = performance.now() - state.activeAction.t0;
      this.record(state.activeAction.label, total, state.fetchCountInAction, state.lastSource, state.fetchMsInAction);
      state.activeAction = null;
    },
    record(label, totalMs, fetchCount = 0, src = "RAM/IDB", fetchMs = 0) {
      const ts = new Date().toLocaleTimeString("fr-FR");
      state.logs.unshift({ ts, label, totalMs: +Number(totalMs || 0).toFixed(1), fetchCount: Number(fetchCount || 0), fetchMs: +Number(fetchMs || 0).toFixed(1), src });
      if (state.logs.length > MAX_LOGS) state.logs.length = MAX_LOGS;
      renderPanel();
    },
    getLogs() { return state.logs.slice(); },
    togglePanel() { const box = ensurePanel(); box.style.display = (box.style.display === "none") ? "block" : "none"; renderPanel(); }
  };
})();


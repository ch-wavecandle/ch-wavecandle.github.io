(function() {
  const origFetch = window.fetch;
  window.fetch = async function(input, init) {
    const urlStr = typeof input === "string" ? input : (input && input.url ? input.url : "");
    if (urlStr.includes("/gradio_api/call/bvmt_data") && init && init.body) {
      try {
        const bodyObj = JSON.parse(init.body);
        let rawArg = (bodyObj.data || [""])[0];
        if (typeof rawArg === "string" && rawArg.trim().startsWith("{")) {
          try { rawArg = JSON.parse(rawArg); } catch (_) {}
        }
        const cheminBrut = (rawArg && typeof rawArg === "object") ? (rawArg.path || rawArg.chemin || "") : String(rawArg || "");
        const relPath = "/" + cheminBrut.replace(/^\/+/, "");
        const rCsv = cheminBrut ? await origFetch(relPath + "?t=" + Date.now(), { cache: "no-store" }) : null;
        const txt = (rCsv && rCsv.ok) ? await rCsv.text() : "";
        window.__CH_BVMT_DATA_MEM = window.__CH_BVMT_DATA_MEM || {};
        const evId = "local_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
        window.__CH_BVMT_DATA_MEM[evId] = txt;
        return new Response(JSON.stringify({ event_id: evId }), { status: 200, headers: { "Content-Type": "application/json" } });
      } catch (_) {}
    }
    if (urlStr.includes("/gradio_api/call/bvmt_data/local_")) {
      const evId = urlStr.split("/gradio_api/call/bvmt_data/").pop().split("?")[0];
      const txt = (window.__CH_BVMT_DATA_MEM || {})[evId] || "";
      const payloadJson = JSON.stringify({ ok: !!txt, csv: txt, content: txt }); const sse = "event: complete\ndata: " + JSON.stringify([payloadJson]) + "\n\n";
      return new Response(sse, { status: 200, headers: { "Content-Type": "text/event-stream" } });
    }
    return origFetch.apply(this, arguments);
  };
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
  async function rafraichirIndexDisqueLocal() {
    try {
      const idx = await lireIndexUniversel('/api/index?live=1&t=' + Date.now());
      if (!idx) return null;
      if (typeof construireSeancesDepuisListe === 'function') {
        const nouvelles = construireSeancesDepuisListe(normaliserListeIndex(idx.hist));
        const lives = construireSeancesDepuisListe((Array.isArray(idx.live) ? idx.live : []).map(f => ({
          ...f, Name: 'Cache_Live/' + String(f.Name || '').replace(/^Cache_Live\//, '')
        })));
        lives.forEach(ls => {
          ls.est_live = true;
          const iEx = nouvelles.findIndex(s => s.date_iso === ls.date_iso);
          if (iEx !== -1) nouvelles[iEx] = ls; else nouvelles.unshift(ls);
        });
        nouvelles.sort((a, b) => b.date_iso.localeCompare(a.date_iso));
        seancesLocales = nouvelles;
      }
      if (window.CH_DisqueLocal && typeof window.CH_DisqueLocal.verifierConcordanceArrierePlan === 'function') {
        window.CH_DisqueLocal.verifierConcordanceArrierePlan(idx, (modifies) => {
          if (modifies && modifies.length > 0) {
            const hAct = document.getElementById('selHorizon')?.value || 'SEANCE';
            const dTxt = document.getElementById('txtDateSeance')?.value || '';
            const isoAct = (typeof validerEtConvertirDateFr === 'function' && dTxt) ? validerEtConvertirDateFr(dTxt) : '';
            if (hAct === 'MULTI' && typeof chargerMultiSeances === 'function') chargerMultiSeances();
            else if (hAct !== 'LIVE' && typeof chargerDonnees === 'function' && seancesLocales.length > 0) {
              const cible = isoAct || seancesLocales[0].date_iso; const inpD = document.getElementById("txtDateSeance"); if (inpD && cible) { const p = cible.split("-"); inpD.value = `${p[2]}/${p[1]}/${p[0]}`; } chargerDonnees(cible, document.getElementById('selTicker')?.value || 'DELICE HOLDING', false);
            }
          }
        });
      }
      return idx;
    } catch (_) { return null; }
  }

  window.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('btnChargerDate');
    if (btn) {
      btn.onclick = async () => {
        await rafraichirIndexDisqueLocal();
        const iso = typeof validerEtConvertirDateFr === 'function' ? validerEtConvertirDateFr(document.getElementById('txtDateSeance').value) : '';
        if (iso && typeof chargerDonnees === 'function') {
          chargerDonnees(iso, document.getElementById('selTicker').value, true);
        }
      };
    }
    setTimeout(() => { rafraichirIndexDisqueLocal(); }, 250);
  });
})();
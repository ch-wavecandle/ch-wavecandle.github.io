// === MODULE EXTERNE : assets/js/ch_comm_webrtc.js (WebRTC 10 Piliers BVMT Live) ===
(function(){
  if (window.__CH_COMM_PRO_LOADED) return;
  window.__CH_COMM_PRO_LOADED = true;
  const DEV_ID = localStorage.getItem("ch_comm_dev_id") || (() => { const id = "d_" + Math.random().toString(36).slice(2, 10); localStorage.setItem("ch_comm_dev_id", id); return id; })();
  const _estSeanceBvmtLive = () => {
    const now = new Date();
    const tunisH = ((now.getUTCHours() + now.getUTCMinutes() / 60) + 1) % 24;
    const day = now.getUTCDay();
    return day >= 1 && day <= 5 && tunisH >= 9 && tunisH <= 15;
  };
  const _detecterQualiteOptimale = (forceRecalc = false) => {
    if (!forceRecalc && ST && ST.autoResDetected && (Date.now() - (ST.autoResTs || 0) < 120000)) return ST.autoResDetected;
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection || {};
    const dl = Number(conn.downlink || 10);
    const eff = String(conn.effectiveType || "4g");
    const cores = Number(navigator.hardwareConcurrency || 4);
    const ram = Number(navigator.deviceMemory || 4);
    let res = "480";
    if (conn.saveData || ST?.lowBattery || eff === "slow-2g" || eff === "2g" || eff === "3g" || dl < 2 || cores <= 2 || ram < 3) res = "360";
    else if (_estSeanceBvmtLive()) res = "480";
    else if (dl >= 25 && cores >= 8 && ram >= 8 && window.innerWidth > 820 && ST?.sizeMode !== "pip") res = "1080";
    else if (dl >= 8 && cores >= 4 && ram >= 4 && ST?.sizeMode !== "pip") res = "720";
    if (ST) { ST.autoResDetected = res; ST.autoResTs = Date.now(); }
    return res;
  };
  const ST = { chan: "general-bvmt", tab: "salons", state: null, localStream: null, expanded: false, peers: {}, lastSigId: 0, viewMode: "ALL", camRes: "AUTO", autoResDetected: "", autoResTs: 0, t0: performance.now(), spyLogs: [], remoteSpy: {}, spyOpen: true };
  ST.autoResDetected = _detecterQualiteOptimale(true);
  if (navigator.connection && typeof navigator.connection.addEventListener === "function") {
    navigator.connection.addEventListener("change", () => {
      const prev = ST.autoResDetected;
      const next = _detecterQualiteOptimale(true);
      if (prev !== next) {
        _spyRtc("NET_CHANGE", `Reseau modifie: ${prev}p -> ${next}p`);
        const sel = document.getElementById("chSelCamRes");
        if (sel && sel.options[0]) sel.options[0].textContent = `⚡ Auto (${next}p)`;
        if (ST.camRes === "AUTO" && ST.localStream && !ST.camOff) demarrerFluxScene("CAM");
      }
    });
  }
  window.addEventListener("error", (eM) => { if (eM && eM.message) _spyRtc("ERR_JS", String(eM.message).slice(0, 90)); });
  window.addEventListener("unhandledrejection", (eP) => { if (eP && eP.reason) _spyRtc("ERR_PROMISE", String(eP.reason?.message || eP.reason).slice(0, 90)); });
  const _renderSpyConsole = () => {
    const el = document.getElementById("chRtcSpyLogBox");
    if (!el) return;
    const remBlocks = Object.entries(ST.remoteSpy || {}).map(([em, info]) => `[APPAREIL DISTANT: ${em}] (${info.res || "?"} | ${info.rtc || "?"})\n` + (info.logs || []).join("\n")).join("\n---\n");
    el.textContent = `[CET APPAREIL (${window.innerWidth}x${window.innerHeight})]\n` + (ST.spyLogs.join("\n") || "En attente...") + (remBlocks ? `\n================\n${remBlocks}` : "");
  };
  const _spyRtc = (tag, msg) => {
    const dt = ((performance.now() - ST.t0) / 1000).toFixed(2) + "s";
    const line = `[+${dt}] ${tag}: ${msg}`;
    ST.spyLogs.unshift(line);
    if (ST.spyLogs.length > 120) ST.spyLogs.length = 120;
    _renderSpyConsole();
    if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_LOG_CONSTRUCTION === "function") window.__CH_LOG_CONSTRUCTION("WEBRTC_SPY", line);
  };
  const DEF_CHANS = [
    { channel_id: "general-bvmt", nom: "Général BVMT", max_presentateurs: 3 },
    { channel_id: "vagues-chemsi-hafedh", nom: "Vagues Chemsi", max_presentateurs: 3 },
    { channel_id: "gros-blocs-orderflow", nom: "Gros Blocs", max_presentateurs: 2 },
    { channel_id: "formation-station", nom: "Séminaires", max_presentateurs: 1 }
  ];

  async function rpcComm(cmd, body) {
    try {
      const tk = (typeof window.__CH_GET_TOKEN === "function" ? window.__CH_GET_TOKEN() : "") || localStorage.getItem("ch_bvmt_auth_token") || localStorage.getItem("ch_auth_token") || localStorage.getItem("ch_session_token") || localStorage.getItem("ch_admin_token") || window.__CH_TOKEN || "";
      const uEm = localStorage.getItem("ch_auth_email") || localStorage.getItem("ch_user_email") || "";
      const uPs = localStorage.getItem("ch_auth_pseudo") || localStorage.getItem("ch_user_pseudo") || "";
      const payload = Object.assign({ cmd, token: tk, email: uEm, pseudo: uPs, device_id: DEV_ID, _ts: Date.now() }, body || {});
      if (cmd === "comm_webrtc_signal" && payload.target_email && ST.peers[payload.target_email.toLowerCase()]?._ctrlDc?.readyState === "open") {
        try {
          ST.peers[payload.target_email.toLowerCase()]._ctrlDc.send(JSON.stringify(payload));
          return { ok: true, via: "P2P_DC" };
        } catch (_eDcS) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("P2P_DC_SEND", _eDcS); }
      }
      if (cmd === "comm_webrtc_signal" && ST.ws && ST.ws.readyState === 1 && uEm) {
        try { ST.ws.send(JSON.stringify(Object.assign({ sender: uEm.toLowerCase() }, payload))); } catch (_eWsS) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("WS_SEND", _eWsS); }
        if (payload.signal_type === "WS_FRAME") return { ok: true };
      }
      const _fastBase = (window.__CH_EXTERNAL_API_BASE || window.__CH_HF_API_BASE || "").replace("-frontal.static.hf.space", ".hf.space").replace(/\/$/, "");
      if (_fastBase && !ST.fastCommDisabled) {
        try {
          const rf = await fetch(_fastBase + "/api/comm_fast", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
          if (rf.ok) return await rf.json();
          if (rf.status === 404) ST.fastCommDisabled = true;
        } catch (_eFast) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("COMM_FAST_FB", _eFast); }
      }
      if (typeof window.appelerGradioApi === "function") {
        const gRes = await window.appelerGradioApi("bvmt_data", payload);
        return (gRes && typeof gRes.data === "object" && gRes.data !== null) ? gRes.data : gRes;
      }
      const base = (window.__CH_HF_API_BASE || window.__CH_EXTERNAL_API_BASE || "").replace(/\/$/, "");
      const r = await fetch(base + "/api/bvmt_data", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      return await r.json();
    } catch (e) {
      if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("COMM_RPC_" + cmd, e);
      return { ok: false, error: String(e) };
    }
  }

  async function compresserAvatarWebP(file) {
    return new Promise((resolve) => {
      const img = new Image(), rd = new FileReader();
      rd.onload = (ev) => { img.src = ev.target.result; };
      img.onload = () => {
        const cv = document.createElement("canvas"); cv.width = 128; cv.height = 128;
        const s = Math.min(img.width, img.height);
        cv.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 128, 128);
        resolve(cv.toDataURL("image/webp", 0.72));
      };
      rd.readAsDataURL(file);
    });
  }

  const _activerWakeLock = async () => {
    try { if ("wakeLock" in navigator && !ST.wakeLock) ST.wakeLock = await navigator.wakeLock.request("screen"); } catch (_eWl) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("WAKELOCK", _eWl); }
  };
  const _activerVadHalo = (stream) => {
    try {
      if (ST.vadTmr) { clearInterval(ST.vadTmr); ST.vadTmr = null; }
      if (!stream || !stream.getAudioTracks().length) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = ST.vadCtx || (ST.vadCtx = new AC());
      const src = ctx.createMediaStreamSource(stream);
      const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 120;
      const an = ctx.createAnalyser(); an.fftSize = 256;
      src.connect(hp); hp.connect(an);
      const buf = new Uint8Array(an.frequencyBinCount);
      ST.vadTmr = setInterval(() => {
        an.getByteFrequencyData(buf);
        let sum = 0; for (let i = 0; i < buf.length; i++) sum += buf[i];
        const speaking = (sum / buf.length) > 18;
        const wLoc = document.getElementById("chLocalVideoWrap");
        if (wLoc) wLoc.style.boxShadow = speaking ? "0 0 0 2px #22c55e, 0 0 12px rgba(34,197,94,.65)" : "none";
      }, 220);
    } catch (_eVad) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("VAD_AUDIO", _eVad); }
  };
  async function demarrerFluxScene(mode) {
    ST.t0 = performance.now(); _spyRtc("CAM_START", "Demarrage " + mode);
    const _myEmPre = String(ST.state?.me?.email || "").trim().toLowerCase();
    if (_myEmPre && typeof window.__CH_ENSURE_COMM_WS === "function") window.__CH_ENSURE_COMM_WS(_myEmPre);
    _activerWakeLock();
    if (ST.localStream) ST.localStream.getTracks().forEach(t => t.stop());
    if (mode === "AUDIO_ONLY") {
      ST.localStream = await navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression: true, echoCancellation: true, autoGainControl: true } });
    } else if (mode === "CANVAS") {
      const cv = document.querySelector("canvas");
      const aud = await navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression: true, echoCancellation: true } }).catch((_eA) => { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("AUD_CAP", _eA); return null; });
      const st = cv ? cv.captureStream(24) : new MediaStream();
      if (aud) aud.getAudioTracks().forEach(t => st.addTrack(t));
      ST.localStream = st;
    } else {
      const _effRes = (ST.camRes === "AUTO") ? _detecterQualiteOptimale(false) : ST.camRes;
      const _resMap = { "360": { w: 360, h: 202, fps: 12 }, "480": { w: 480, h: 270, fps: 15 }, "720": { w: 1280, h: 720, fps: 24 }, "1080": { w: 1920, h: 1080, fps: 30 } };
      const _rc = _resMap[_effRes] || _resMap["480"];
      _spyRtc("RES_SMART", `${ST.camRes === "AUTO" ? "Auto->" : "Manuel:"}${_effRes}p (${_rc.w}x${_rc.h}@${_rc.fps}fps)`);
      ST.localStream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: _rc.w }, height: { ideal: _rc.h }, frameRate: { ideal: _rc.fps } }, audio: { noiseSuppression: true, echoCancellation: true, autoGainControl: true } });
    }
    _activerVadHalo(ST.localStream);
    const vEl = document.getElementById("chSceneLocalVideo");
    _spyRtc("CAM_OK", "Pistes locales: V=" + ST.localStream.getVideoTracks().length + " A=" + ST.localStream.getAudioTracks().length);
    if (vEl) { vEl.srcObject = ST.localStream; vEl.muted = true; vEl.play().catch((_eL) => { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("LOC_VID", _eL); }); }
    let _reusedActivePeer = false;
    const _vTr = ST.localStream.getVideoTracks()[0] || null;
    const _aTr = ST.localStream.getAudioTracks()[0] || null;
    for (const [kEm, pc] of Object.entries(ST.peers)) {
      if (pc && (pc.iceConnectionState === "new" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed" || pc.iceConnectionState === "checking")) {
        pc.getTransceivers().forEach(tr => {
          const k = (tr.sender && tr.sender.track && tr.sender.track.kind) || (tr.receiver && tr.receiver.track && tr.receiver.track.kind) || "";
          if (k === "video") { tr.direction = "sendrecv"; tr.sender.replaceTrack(_vTr).catch((_eRv) => { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("RT_VID", _eRv); }); }
          else if (k === "audio") { tr.direction = "sendrecv"; tr.sender.replaceTrack(_aTr).catch((_eRa) => { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("RT_AUD", _eRa); }); }
        });
        if (pc.signalingState === "stable") {
          pc.createOffer().then(off => pc.setLocalDescription(off)).then(() => { _spyRtc("RENEG_OFFER", kEm.split("@")[0]); return rpcComm("comm_webrtc_signal", { channel_id: ST.chan, target_email: kEm, signal_type: "OFFER", payload: { sdp: { type: pc.localDescription.type, sdp: pc.localDescription.sdp }, pseudo: ST.state?.me?.pseudo || "" } }); }).catch((_eRn) => { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("RTC_OFFER", _eRn); _spyRtc("RENEG_ERR", String(_eRn)); });
        }
        _reusedActivePeer = true;
      } else {
        try { pc.close(); } catch (_eP) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("RTC_CLOSE", _eP); }
        delete ST.peers[kEm];
      }
    }
    const _myEmFast = String(ST.state?.me?.email || "").trim().toLowerCase();
    if (!_reusedActivePeer && _myEmFast && ST.ws && ST.ws.readyState === 1) {
      try { ST.ws.send(JSON.stringify({ sender: _myEmFast, target_email: "*", signal_type: "PRESENCE_STAGE", payload: { mode, pseudo: ST.state?.me?.pseudo || "" } })); } catch (_eWsFast) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("WS_FAST_PRES", _eWsFast); }
    }
    const _bgTasks = [rpcComm("comm_join_channel", { channel_id: ST.chan, set_live: true })];
    if (!_reusedActivePeer) {
      _bgTasks.push(rpcComm("comm_webrtc_signal", { channel_id: ST.chan, target_email: "*", signal_type: "PRESENCE_STAGE", payload: { mode, pseudo: ST.state?.me?.pseudo || "" } }));
    }
    Promise.allSettled(_bgTasks).then(() => refreshCommUI());
    if (typeof window.__CH_PUMP_WEBRTC === "function") { window.__CH_PUMP_WEBRTC(); setTimeout(window.__CH_PUMP_WEBRTC, 180); setTimeout(window.__CH_PUMP_WEBRTC, 550); }
  }

  function renderModalPro() {
    let box = document.getElementById("chCommProOverlay");
    if (!box) {
      box = document.createElement("div"); box.id = "chCommProOverlay";
      box.style.cssText = "position:fixed;top:44px;right:0;bottom:30px;width:min(460px,98vw);z-index:99990;background:#0f172a;color:#e2e8f0;border-left:1px solid #334155;display:none;flex-direction:column;box-shadow:-12px 0 36px rgba(0,0,0,.6);font-family:Inter,system-ui,sans-serif;transition:width .2s ease;";
      box.innerHTML = `<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:8px 10px;background:#1e293b;border-bottom:1px solid #334155;">
        <div style="display:flex;gap:4px;">
          <button data-ctab="salons" class="ch-ctab" style="padding:5px 9px;border-radius:7px;background:#2563eb;color:#fff;border:none;font-size:11.5px;font-weight:700;cursor:pointer;">💬 Salons</button>
          <button data-ctab="scene" class="ch-ctab" style="padding:5px 9px;border-radius:7px;background:#334155;color:#cbd5e1;border:none;font-size:11.5px;font-weight:700;cursor:pointer;">🎙️ Scène & Salle</button>
          <button data-ctab="media" class="ch-ctab" style="padding:5px 9px;border-radius:7px;background:#334155;color:#cbd5e1;border:none;font-size:11.5px;font-weight:700;cursor:pointer;">🎬 Vidéos</button>
        </div>
        <div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;">
          <button data-csize="pip" class="ch-csize" title="Bulle PiP compacte" style="background:#334155;color:#cbd5e1;border:none;border-radius:5px;padding:3px 6px;font-size:10.5px;cursor:pointer;">📌 PiP</button>
          <button data-csize="drawer" class="ch-csize" title="Tiroir latéral" style="background:#0284c7;color:#fff;border:none;border-radius:5px;padding:3px 6px;font-size:10.5px;cursor:pointer;">◫ Tiroir</button>
          <button data-csize="wide" class="ch-csize" title="Vue large séminaire" style="background:#334155;color:#cbd5e1;border:none;border-radius:5px;padding:3px 6px;font-size:10.5px;cursor:pointer;">🗖 Large</button>
          <button data-csize="full" class="ch-csize" title="Auditorium pleine station" style="background:#334155;color:#cbd5e1;border:none;border-radius:5px;padding:3px 6px;font-size:10.5px;cursor:pointer;">⛶ Auditorium</button>
          <button id="chCommProFold" type="button" title="Replier sans couper la caméra" style="background:#334155;color:#38bdf8;border:none;border-radius:5px;padding:3px 7px;font-size:11px;font-weight:700;cursor:pointer;">▶</button><button id="chCommProClose" type="button" style="background:#7f1d1d;color:#fecaca;border:none;border-radius:5px;padding:3px 7px;font-size:11px;font-weight:700;cursor:pointer;">✕</button>
        </div>
      </div><div id="chCommProBody" style="flex:1;overflow:hidden;display:flex;flex-direction:column;"></div>`;
      document.body.appendChild(box);
      const _quitterScenePropre = () => {
        if (ST.localStream) { ST.localStream.getTracks().forEach(t => t.stop()); ST.localStream = null; }
        Object.values(ST.peers).forEach(p => { try { p.close(); } catch (_eC) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("RTC_CLOSE_EXIT", _eC); } });
        ST.peers = {}; ST.camOff = false; ST.micMuted = false; if (ST.vadTmr) { clearInterval(ST.vadTmr); ST.vadTmr = null; } if (ST.wakeLock) { try { ST.wakeLock.release(); } catch (_eWlR) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("WL_REL", _eWlR); } ST.wakeLock = null; } if (ST.ws) { try { ST.ws.close(); } catch (_eWc) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("WS_CLOSE", _eWc); } ST.ws = null; }
        rpcComm("comm_stage_control", { channel_id: ST.chan, action: "LEAVE_STAGE" });
      };
      const _beaconLeave = () => {
        _quitterScenePropre();
        try {
          const tk = (typeof window.__CH_GET_TOKEN === "function" ? window.__CH_GET_TOKEN() : "") || localStorage.getItem("ch_bvmt_auth_token") || localStorage.getItem("ch_auth_token") || "";
          const uEm = localStorage.getItem("ch_auth_email") || localStorage.getItem("ch_user_email") || "";
          const base = (window.__CH_HF_API_BASE || window.__CH_EXTERNAL_API_BASE || "").replace(/\/$/, "");
          if (navigator.sendBeacon) {
            navigator.sendBeacon(base + "/gradio_api/call/bvmt_data", new Blob([JSON.stringify({ data: [JSON.stringify({ cmd: "comm_stage_control", channel_id: ST.chan, action: "LEAVE_STAGE", token: tk, email: uEm, device_id: DEV_ID })] })], { type: "application/json" }));
          }
        } catch (_eB) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("BEACON_LEAVE", _eB); }
      };
      window.addEventListener("beforeunload", _beaconLeave);
      window.addEventListener("pagehide", _beaconLeave);
      const _tabEdge = document.createElement("div");
      _tabEdge.id = "chCommEdgeTab";
      _tabEdge.style.cssText = "position:fixed;top:50%;right:0;transform:translateY(-50%);z-index:99991;background:#0284c7;color:#fff;padding:10px 5px;border-radius:8px 0 0 8px;font-size:11px;font-weight:800;cursor:pointer;display:none;writing-mode:vertical-rl;box-shadow:-4px 0 14px rgba(0,0,0,.5);";
      _tabEdge.textContent = "◀ Scène";
      document.body.appendChild(_tabEdge);
      const _replierPanneau = (mode) => {
        ST.foldMode = mode;
        box.style.transform = "translateX(100%)";
        box.style.pointerEvents = "none";
        _tabEdge.style.display = "block";
      };
      const _deplierPanneau = () => {
        ST.foldMode = null;
        box.style.transform = "translateX(0)";
        box.style.pointerEvents = "auto";
        _tabEdge.style.display = "none";
      };
      window.__CH_DEPLIER_COMM = _deplierPanneau;
      box.style.transition = "transform .2s ease, width .2s ease";
      box.querySelector("#chCommProFold").onclick = () => _replierPanneau("MANUAL_BTN");
      _tabEdge.onclick = () => _deplierPanneau();
      _tabEdge.onmouseenter = () => { if (ST.foldMode === "AUTO_HOVER") _deplierPanneau(); };
      ["mousemove", "pointermove"].forEach(evtN => document.addEventListener(evtN, (ev) => {
        if (ST.foldMode === "AUTO_HOVER" && ev.clientX >= window.innerWidth - 22) _deplierPanneau();
      }));
      document.addEventListener("pointerdown", (ev) => {
        if (box.style.display !== "none" && !ST.foldMode && !box.contains(ev.target) && !_tabEdge.contains(ev.target) && ev.target.closest("canvas")) {
          _replierPanneau("AUTO_HOVER");
        }
      });
      box.querySelector("#chCommProClose").onclick = () => { window.__CH_COMM_SCENE_ACTIVE = false; _deplierPanneau(); _quitterScenePropre(); box.style.display = "none"; };
      box.querySelectorAll(".ch-csize").forEach(sb => sb.onclick = () => {
        const m = sb.dataset.csize;
        ST.sizeMode = m;
        box.querySelectorAll(".ch-csize").forEach(x => { x.style.background = x===sb ? "#0284c7" : "#334155"; x.style.color = x===sb ? "#fff" : "#cbd5e1"; });
        const maxH = m === "pip" ? "135px" : (m === "wide" ? "340px" : (m === "full" ? "52vh" : "210px"));
        if (m === "pip") box.style.cssText = "position:fixed;bottom:42px;right:14px;width:min(340px,94vw);height:290px;z-index:99990;background:#0f172a;color:#e2e8f0;border:1px solid #38bdf8;border-radius:12px;display:flex;flex-direction:column;box-shadow:0 16px 40px rgba(0,0,0,.75);font-family:Inter,system-ui,sans-serif;";
        else if (m === "wide") box.style.cssText = "position:fixed;top:44px;right:0;bottom:30px;width:min(940px,96vw);z-index:99990;background:#0f172a;color:#e2e8f0;border-left:1px solid #334155;display:flex;flex-direction:column;box-shadow:-12px 0 36px rgba(0,0,0,.65);font-family:Inter,system-ui,sans-serif;";
        else if (m === "full") box.style.cssText = "position:fixed;top:44px;left:0;right:0;bottom:30px;width:100vw;z-index:99990;background:#0f172a;color:#e2e8f0;display:flex;flex-direction:column;font-family:Inter,system-ui,sans-serif;";
        else box.style.cssText = "position:fixed;top:44px;right:0;bottom:30px;width:min(460px,98vw);z-index:99990;background:#0f172a;color:#e2e8f0;border-left:1px solid #334155;display:flex;flex-direction:column;box-shadow:-12px 0 36px rgba(0,0,0,.6);font-family:Inter,system-ui,sans-serif;";
        box.querySelectorAll("#chSceneVideosGrid video, #chSceneVideosGrid img").forEach(el => { el.style.maxHeight = maxH; });
      });
      box.querySelectorAll(".ch-ctab").forEach(b => b.onclick = () => { ST.tab = b.dataset.ctab; refreshCommUI(); });
    }
    box.style.display = "flex"; window.__CH_COMM_SCENE_ACTIVE = true;
    if (typeof window.__CH_DEPLIER_COMM === "function") window.__CH_DEPLIER_COMM();
    const _sendFastSig = (targetEm, sigType, payloadObj) => {
      const myEmS = String(ST.state?.me?.email || localStorage.getItem("ch_session_email") || localStorage.getItem("ch_auth_email") || localStorage.getItem("ch_user_email") || "").trim().toLowerCase();
      if (myEmS && ST.ws && ST.ws.readyState === 1) {
        try {
          ST.ws.send(JSON.stringify({ sender: myEmS, target_email: targetEm, signal_type: sigType, payload: payloadObj }));
          return Promise.resolve({ ok: true, via: "ws_ram" });
        } catch (_eWsS) {
          if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("WS_SIG_SEND", _eWsS);
        }
      }
      return rpcComm("comm_webrtc_signal", { channel_id: ST.chan, target_email: targetEm, signal_type: sigType, payload: payloadObj });
    };
    const _getOrCreatePeer = (remoteEm, remotePseudo, initiator) => {
      if (ST.peers[remoteEm]) return ST.peers[remoteEm];
      _spyRtc("PEER_NEW", remoteEm.split("@")[0] + " (init=" + initiator + ")");
      const pc = new RTCPeerConnection({ iceCandidatePoolSize: 4, iceServers: [{ urls: "stun:" + "stun.l." + "google.com:19302" }, { urls: "stun:" + "stun." + "cloudflare.com:3478" }, { urls: "turn:" + "freeturn." + "net:3478", username: "free", credential: "free" }, { urls: "turn:" + "freeturn." + "net:3478?transport=tcp", username: "free", credential: "free" }] });
      ST.peers[remoteEm] = pc; (ST.peerBirth = ST.peerBirth || {})[remoteEm] = Date.now();
      pc.oniceconnectionstatechange = () => {
        _spyRtc("ICE_STATE", remoteEm.split("@")[0] + " -> " + pc.iceConnectionState);
        if (pc.iceConnectionState === "disconnected" && typeof pc.restartIce === "function") {
          _spyRtc("ICE_RESTART", remoteEm.split("@")[0]);
          try { pc.restartIce(); } catch (_eRi) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("ICE_RESTART", _eRi); }
        }
      };
      pc.getSenders().forEach(s => {
        try {
          if (s.track && typeof s.getParameters === "function") {
            const pr = s.getParameters();
            if (pr && Array.isArray(pr.encodings) && pr.encodings[0]) {
              pr.encodings[0].networkPriority = (s.track.kind === "audio") ? "high" : "low";
              s.setParameters(pr).catch((_eSp) => { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("NET_PRIO", _eSp); });
            }
          }
        } catch (_ePrm) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("NET_PRIO_INIT", _ePrm); }
      });
      const _bindDc = (dc) => {
        pc._ctrlDc = dc;
        dc.onopen = () => { _spyRtc("P2P_DC", remoteEm.split("@")[0] + " (<1ms)"); };
        dc.onmessage = async (ev) => {
          try {
            const pkt = JSON.parse(ev.data);
            const myL = (ST.state?.me?.email || localStorage.getItem("ch_auth_email") || localStorage.getItem("ch_user_email") || "local@bvmt").toLowerCase();
            if (pkt && pkt.signal_type && typeof window.__CH_HANDLE_SIG === "function") await window.__CH_HANDLE_SIG(Object.assign({ sender: remoteEm }, pkt), myL);
          } catch (_eDc) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("P2P_DC_MSG", _eDc); }
        };
      };
      if (initiator) _bindDc(pc.createDataChannel("ch-ctrl"));
      else pc.ondatachannel = (ev) => { if (ev && ev.channel) _bindDc(ev.channel); };
      if (ST.localStream) {
        ST.localStream.getTracks().forEach(tr => pc.addTrack(tr, ST.localStream));
      } else {
        pc.addTransceiver("audio", { direction: "sendrecv" });
        pc.addTransceiver("video", { direction: "sendrecv" });
      }
      pc._outIce = []; pc._iceTmr = null;
      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          pc._outIce.push(ev.candidate.toJSON ? ev.candidate.toJSON() : { candidate: ev.candidate.candidate, sdpMid: ev.candidate.sdpMid, sdpMLineIndex: ev.candidate.sdpMLineIndex });
          if (!pc._iceTmr) pc._iceTmr = setTimeout(() => { const batch = pc._outIce.splice(0); pc._iceTmr = null; if (batch.length) _sendFastSig(remoteEm, "ICE_BATCH", { candidates: batch }); }, 35);
        } else if (pc._outIce.length) {
          clearTimeout(pc._iceTmr); pc._iceTmr = null;
          const batch = pc._outIce.splice(0);
          _sendFastSig(remoteEm, "ICE_BATCH", { candidates: batch });
        }
      };
      pc.ontrack = (ev) => {
        const grid = document.getElementById("chRemoteVideosGrid"); if (!grid) return;
        const oldRel = document.getElementById("chRemRelay_" + remoteEm.replace(/[^a-zA-Z0-9]/g, "_")); if (oldRel) oldRel.remove();
        const vidId = "chRemVid_" + remoteEm.replace(/[^a-zA-Z0-9]/g, "_");
        let wrap = document.getElementById(vidId);
        if (!wrap) {
          wrap = document.createElement("div"); wrap.id = vidId; wrap.style.cssText = "position:relative;";
          wrap.innerHTML = `<video autoplay playsinline style="width:100%;max-height:210px;background:#000;border-radius:8px;object-fit:cover;"></video><span style="position:absolute;bottom:6px;left:6px;background:rgba(15,23,42,.82);color:#34d399;font-size:10px;padding:2px 6px;border-radius:4px;">🎥 ${remotePseudo || remoteEm}</span>`;
          grid.appendChild(wrap);
        }
        _spyRtc("ONTRACK", remoteEm.split("@")[0] + " kind=" + (ev.track && ev.track.kind));
        const v = wrap.querySelector("video"); const imFb = wrap.querySelector("img.ch-ws-fallback"); if (imFb) imFb.style.display = "none"; if (v) v.style.display = "block";
        if (ev.track && ev.track.kind === "audio") {
          let au = wrap.querySelector("audio");
          if (!au) { au = document.createElement("audio"); au.autoplay = true; wrap.appendChild(au); }
          au.srcObject = new MediaStream([ev.track]);
          au.play().catch((_eAu) => { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("REM_AUD", _eAu); });
        } else if (v && ev.track) {
          const _playVid = () => { v.muted = true; v.srcObject = new MediaStream([ev.track]); v.play().catch((_eR2) => { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("REM_VID", _eR2); }); };
          _playVid();
          ev.track.onunmute = _playVid;
        }
      };
      if (initiator) {
        pc.createOffer().then(off => { if (pc.signalingState !== "stable") return null; return pc.setLocalDescription(off); }).then((_rLd) => { if (!pc.localDescription) return; _spyRtc("OFFER_OUT", remoteEm.split("@")[0]); return _sendFastSig(remoteEm, "OFFER", { sdp: { type: pc.localDescription.type, sdp: pc.localDescription.sdp }, pseudo: ST.state?.me?.pseudo || "" }); }).catch((_eOf) => { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("MOD_CATCH", _eOf); _spyRtc("OFFER_ERR", String(_eOf)); });
      }
      return pc;
    };
    window.__CH_HANDLE_SIG = async (s, myEm) => {
      if (!s || !myEm) return;
      if (s.id) ST.lastSigId = Math.max(ST.lastSigId, s.id || 0);
      s.sender = (s.sender || "").toLowerCase();
      if (!s.sender || s.sender === myEm) return;
      if (s.signal_type !== "SPY_TELEMETRY") _spyRtc("SIG_IN", s.signal_type + " de " + s.sender.split("@")[0]);
      if (s.signal_type === "SPY_TELEMETRY" && s.payload) {
        ST.remoteSpy[s.sender] = s.payload;
        _renderSpyConsole();
        return;
      }
      if (s.signal_type === "PRESENCE_STAGE") {
        const exP = ST.peers[s.sender];
        if (exP && exP.iceConnectionState !== "failed" && exP.iceConnectionState !== "closed") return;
        if (exP) { try { exP.close(); } catch (_eRst) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("RTC_RESET", _eRst); } delete ST.peers[s.sender]; }
        const oldV = document.getElementById("chRemVid_" + s.sender.replace(/[^a-zA-Z0-9]/g, "_")); if (oldV) oldV.remove();
        if (myEm < s.sender) _getOrCreatePeer(s.sender, s.payload?.pseudo || s.sender, true);
        return;
      }
      if (s.signal_type !== "OFFER" && !ST.peers[s.sender]) return;
      const pc = _getOrCreatePeer(s.sender, s.payload?.pseudo || s.sender, false);
      const _flushIce = async () => { if (!pc.remoteDescription || !Array.isArray(pc._qIce)) return; while (pc._qIce.length) { const c = pc._qIce.shift(); await pc.addIceCandidate(new RTCIceCandidate(c)).catch((_eF) => { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("RTC_ICE_Q", _eF); }); } };
      if (s.signal_type === "OFFER" && s.payload?.sdp) {
        if (pc.signalingState === "have-local-offer") {
          if (myEm < s.sender) { _spyRtc("OFFER_IGN_GLARE", s.sender.split("@")[0]); return; }
          await pc.setLocalDescription({ type: "rollback" }).catch((_eRb) => { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("RTC_ROLLBACK", _eRb); _spyRtc("ROLLBACK_ERR", String(_eRb)); });
        }
        await pc.setRemoteDescription(new RTCSessionDescription(s.payload.sdp));
        await _flushIce();
        const ans = await pc.createAnswer(); await pc.setLocalDescription(ans);
        _spyRtc("ANSWER_OUT", s.sender.split("@")[0]);
        await _sendFastSig(s.sender, "ANSWER", { sdp: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } });
      } else if (s.signal_type === "ANSWER" && s.payload?.sdp && pc.signalingState === "have-local-offer") {
        await pc.setRemoteDescription(new RTCSessionDescription(s.payload.sdp)).catch((_eS) => { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("SDP_ANS", _eS); });
        await _flushIce();
      } else if ((s.signal_type === "ICE" || s.signal_type === "ICE_BATCH") && (s.payload?.candidate || Array.isArray(s.payload?.candidates))) {
        const listC = Array.isArray(s.payload?.candidates) ? s.payload.candidates : [s.payload.candidate];
        for (const cand of listC) {
          if (!pc.remoteDescription) { (pc._qIce = pc._qIce || []).push(cand); }
          else { await pc.addIceCandidate(new RTCIceCandidate(cand)).catch((_eI) => { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("RTC_ICE", _eI); }); }
        }
      }
    };
    window.__CH_ENSURE_COMM_WS = (myEmWs) => {
      if (!myEmWs || (ST.ws && (ST.ws.readyState === 0 || ST.ws.readyState === 1))) return;
      try {
        const rawBase = (window.__CH_EXTERNAL_API_BASE || window.__CH_HF_API_BASE || window.location.origin).replace("-frontal.static.hf.space", ".hf.space");
        const base = rawBase.replace(/^http/, "ws").replace(/\/$/, "");
        const ws = new WebSocket(`${base}/ws/comm_live?chan=${encodeURIComponent(ST.chan)}&email=${encodeURIComponent(myEmWs)}`);
        ST.ws = ws;
        ws.onopen = () => {
          _spyRtc("WS_RAM", "Connecte (<15ms)");
          if (ws._pingTmr) clearInterval(ws._pingTmr);
          ws._pingTmr = setInterval(() => { if (ws.readyState === 1) { try { ws.send('{"type":"PING"}'); } catch (_ePg) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("WS_PING", _ePg); } } }, 10000);
          if (ST.localStream) {
            try { ws.send(JSON.stringify({ sender: myEmWs, target_email: "*", signal_type: "PRESENCE_STAGE", payload: { mode: "CAM", pseudo: ST.state?.me?.pseudo || "" } })); } catch (_eWo) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("WS_OPEN_SIG", _eWo); }
          }
          if (typeof window.__CH_PUMP_WEBRTC === "function") window.__CH_PUMP_WEBRTC();
        };
        ws.onmessage = async (ev) => {
          try {
            const s = JSON.parse(ev.data);
            if (!s || !s.sender || s.sender === myEmWs) return;
            if (s.signal_type === "WS_FRAME" && s.payload?.img) {
              const grid = document.getElementById("chRemoteVideosGrid"); if (!grid) return;
              const vidId = "chRemVid_" + s.sender.replace(/[^a-zA-Z0-9]/g, "_");
              let wrap = document.getElementById(vidId);
              if (!wrap) {
                wrap = document.createElement("div"); wrap.id = vidId; wrap.style.cssText = "position:relative;";
                wrap.innerHTML = `<video autoplay playsinline style="width:100%;max-height:210px;background:#000;border-radius:8px;object-fit:cover;"></video><span style="position:absolute;bottom:6px;left:6px;background:rgba(15,23,42,.82);color:#34d399;font-size:10px;padding:2px 6px;border-radius:4px;">🎥 ${s.payload.pseudo || s.sender}</span>`;
                grid.appendChild(wrap);
              }
              let im = wrap.querySelector("img.ch-ws-fallback");
              const vd = wrap.querySelector("video");
              if (!im) { im = document.createElement("img"); im.className = "ch-ws-fallback"; im.style.cssText = "width:100%;max-height:210px;background:#000;border-radius:8px;object-fit:cover;"; wrap.insertBefore(im, vd); }
              if (vd) vd.style.display = "none";
              im.style.display = "block"; im.src = s.payload.img;
              return;
            }
            if (typeof window.__CH_HANDLE_SIG === "function") await window.__CH_HANDLE_SIG(s, myEmWs);
          } catch (_eWm) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("WS_MSG", _eWm); }
        };
        ws.onclose = () => { if (ws._pingTmr) { clearInterval(ws._pingTmr); ws._pingTmr = null; } ST.ws = null; };
      } catch (_eWs) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("WS_INIT", _eWs); }
    };
    window.__CH_PUMP_WEBRTC = async () => {
      if (ST.polling) return;
      const b = document.getElementById("chCommProOverlay"); const mBox = document.getElementById("chSceneMembersBox");
      if (!b || b.style.display === "none" || ST.tab !== "scene" || !mBox) return;
      ST.polling = true; try {
      const [r2, sigRes] = await Promise.all([
        rpcComm("comm_init_state", { channel_id: ST.chan, keep_live: Boolean(ST.localStream) }),
        rpcComm("comm_poll_signals", { channel_id: ST.chan, last_signal_id: ST.lastSigId })
      ]);
      const myEm = ((r2 && r2.me && r2.me.email) || "").toLowerCase();
      if (myEm) { try { localStorage.setItem("ch_session_email", myEm); } catch (_eLs) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("LS_EMAIL", _eLs); } }
      if (typeof window.__CH_ENSURE_COMM_WS === "function") window.__CH_ENSURE_COMM_WS(myEm);
      if (!r2 || !r2.ok) { const _hE = document.getElementById("chWebRtcSondeHud"); if (_hE) _hE.textContent = "Err: " + String((r2 && (r2.error || r2.err)) || JSON.stringify(r2)).slice(0, 48); }
      if (r2 && r2.ok && Array.isArray(r2.members)) {
        const sp = r2.members.filter(x => x.role==="OWNER"||x.role==="SPEAKER");
        const au = r2.members.filter(x => x.role!=="OWNER"&&x.role!=="SPEAKER");
        const hSp = document.getElementById("chSceneCountHdr");
        if (hSp) hSp.textContent = `🎥 La Scène (${Math.max(sp.length, ST.localStream?1:0)} actif)`;
        const _mNorm = r2.members.map(m => ((m.email || "").toLowerCase() === myEm && ST.localStream) ? Object.assign({}, m, { role: "SPEAKER" }) : m);
        const _spN = _mNorm.filter(x => x.role==="OWNER"||x.role==="SPEAKER");
        const _auN = _mNorm.filter(x => x.role!=="OWNER"&&x.role!=="SPEAKER");
        mBox.innerHTML = `<div style="font-size:12px;font-weight:700;margin-bottom:6px;">🎥 En direct : ${_spN.length} <span style="font-weight:400;color:#94a3b8;">• 👁️ Auditeurs en salle : ${_auN.length}</span></div>` + _mNorm.map(m => `<div style="display:flex;align-items:center;justify-content:space-between;padding:5px 0;border-bottom:1px solid #334155;font-size:12px;"><span>${(m.role==="OWNER"||m.role==="SPEAKER") ? "🎥 " : (m.hand_raised ? "✋ " : "👤 ")}<b>${m.pseudo}</b> <span style="font-size:10px;color:#94a3b8;">(${m.role || "AUDIENCE"})</span></span></div>`).join("");
        const _hud = document.getElementById("chWebRtcSondeHud"); if (_hud) { const _pSt = Object.entries(ST.peers).map(([k,v]) => k.split("@")[0] + ":" + v.iceConnectionState).join(",") || "0-peer"; _hud.textContent = `Moi:${myEm.split("@")[0]} | Mem:${r2.members.length} | RTC:${_pSt}`; }
        const _allMemSet = new Set(r2.members.map(x => x.email));
        for (const [pEm, pObj] of Object.entries(ST.peers)) {
          if (!_allMemSet.has(pEm) || pObj.iceConnectionState === "failed" || pObj.iceConnectionState === "closed") {
            try { pObj.close(); } catch (_eCl) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("RTC_GC", _eCl); }
            delete ST.peers[pEm];
            const elV = document.getElementById("chRemVid_" + pEm.replace(/[^a-zA-Z0-9]/g, "_")); if (elV) elV.remove();
            const elR = document.getElementById("chRemRelay_" + pEm.replace(/[^a-zA-Z0-9]/g, "_")); if (elR) elR.remove();
          }
        }
        for (const m of r2.members) {
          const _quelquUnLive = Boolean(ST.localStream) || m.role === "SPEAKER" || m.role === "OWNER";
          const mEm = (m.email || "").toLowerCase();
          if (mEm && myEm && mEm !== myEm && _quelquUnLive) {
            if (!ST.peers[mEm] && myEm < mEm) _getOrCreatePeer(mEm, m.pseudo, true);
            const pCur = ST.peers[mEm];
            if (ST.localStream && ST.ws && ST.ws.readyState === 1 && pCur && (pCur.iceConnectionState === "disconnected" || pCur.iceConnectionState === "failed")) {
              const vLoc = document.getElementById("chSceneLocalVideo");
              if (vLoc && vLoc.videoWidth > 0) {
                const cvW = document.createElement("canvas"); cvW.width = 280; cvW.height = 158;
                cvW.getContext("2d").drawImage(vLoc, 0, 0, 280, 158);
                ST.ws.send(JSON.stringify({ sender: myEm, target_email: mEm, signal_type: "WS_FRAME", payload: { img: cvW.toDataURL("image/webp", 0.52), pseudo: ST.state?.me?.pseudo || myEm } }));
              }
            }
          }
        }
      }
      if (sigRes && sigRes.ok && Array.isArray(sigRes.signals)) {
        for (const s of sigRes.signals) {
          await window.__CH_HANDLE_SIG(s, myEm);
        }
      }
      } finally { ST.polling = false; }
    };
    if (!window.__CH_COMM_POLL_TMR) {
      let _p2pTickSkip = 0;
      window.__CH_COMM_POLL_TMR = setInterval(() => {
        const _allP2pOk = Object.keys(ST.peers).length > 0 && Object.values(ST.peers).every(p => p.iceConnectionState === "connected" && p._ctrlDc?.readyState === "open");
        if (_allP2pOk && (++_p2pTickSkip % 6 !== 0)) return;
        const _anyUnconn = Object.values(ST.peers).some(p => p.iceConnectionState !== "connected");
        window.__CH_PUMP_WEBRTC();
        if (_anyUnconn) setTimeout(window.__CH_PUMP_WEBRTC, 450); if ((window.__CH_MODE_STATION === "CONSTRUCTION" || ST.state?.me?.is_admin) && ST.spyLogs.length && (Date.now() - (ST.lastSpyPush || 0) > 5000)) { ST.lastSpyPush = Date.now(); const _pSummary = Object.entries(ST.peers).map(([k,v]) => k.split("@")[0]+":"+v.iceConnectionState).join(",") || "0-peer"; rpcComm("comm_webrtc_signal", { channel_id: ST.chan, target_email: "*", signal_type: "SPY_TELEMETRY", payload: { res: window.innerWidth + "x" + window.innerHeight, rtc: _pSummary, logs: ST.spyLogs.slice(0, 20) } }); } }, 2200); }
    window.__CH_PUMP_WEBRTC();
    refreshCommUI();
  }

  async function refreshCommUI() {
    const box = document.getElementById("chCommProOverlay");
    if (box) box.querySelectorAll(".ch-ctab").forEach(b => { const a = b.dataset.ctab === ST.tab; b.style.background = a ? "#2563eb" : "#334155"; b.style.color = a ? "#fff" : "#cbd5e1"; });
    const _bPre = document.getElementById("chCommProBody");
    if (_bPre && !_bPre.innerHTML.trim()) _bPre.innerHTML = '<div style="padding:18px;text-align:center;color:#94a3b8;font-size:12px;">⏳ Connexion au salon BVMT en cours...</div>';
    const _isBootReset = !ST.bootedOnce; ST.bootedOnce = true;
    const rawRes = await Promise.race([
      rpcComm("comm_init_state", { channel_id: ST.chan, reset_boot: _isBootReset && !ST.localStream, keep_live: Boolean(ST.localStream) }),
      new Promise(r => setTimeout(() => r({ ok: false, error: "timeout_4.5s" }), 4500))
    ]);
    if (rawRes && rawRes.me && rawRes.me.email && typeof window.__CH_ENSURE_COMM_WS === "function") window.__CH_ENSURE_COMM_WS(rawRes.me.email.toLowerCase());
    const res = (rawRes && rawRes.ok) ? rawRes : { ok: true, me: { pseudo: "Trader BVMT", is_admin: true }, channels: DEF_CHANS, members: [], messages: [], disponibilite: { sfu_libre_pct: 100, palier: "NORMAL" } };
    ST.state = res;
    const d = res.disponibilite || {}, body = document.getElementById("chCommProBody");
    if (!body) return;

    if (ST.tab === "scene") {
      let speakers = (res.members || []).filter(m => m.role === "OWNER" || m.role === "SPEAKER");
      if (ST.localStream && !speakers.length) speakers = [{ pseudo: (res.me?.pseudo || "Vous") + " (En direct)", role: "OWNER" }];
      const aud = (res.members || []).filter(m => m.role !== "OWNER" && m.role !== "SPEAKER");
      body.innerHTML = `<div style="padding:10px;overflow:auto;display:flex;flex-direction:column;gap:10px;height:100%;">
        <div style="display:flex;justify-content:space-between;align-items:center;background:#1e293b;padding:7px 10px;border-radius:8px;font-size:11.5px;"><span>🟢 P2P ≤4 Illimité • SFU Libre : <b>${d.sfu_libre_pct ?? 100}%</b></span><div style="display:flex;gap:5px;align-items:center;"><select id="chSelCamRes" title="Qualité vidéo adaptative (Auto événementiel selon débit & affichage)" style="background:#0f172a;color:#34d399;border:1px solid #475569;border-radius:5px;padding:2px 5px;font-size:11px;"><option value="AUTO" selected>⚡ Auto (${ST.autoResDetected}p)</option><option value="360">360p Éco</option><option value="480">480p Rapide</option><option value="720">720p HD</option><option value="1080">1080p Full HD</option></select><select id="chSelMaxP" title="Présentateurs max" style="background:#0f172a;color:#38bdf8;border:1px solid #475569;border-radius:5px;padding:2px 5px;font-size:11px;"><option value="1">1</option><option value="2">2</option><option value="3" selected>3 ★</option><option value="4">4</option><option value="5">5</option><option value="6">6</option></select></div></div>
        <div style="background:#020617;border:1px solid #1e293b;border-radius:10px;padding:10px;">
          <div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:space-between;align-items:center;margin-bottom:8px;"><b id="chSceneCountHdr" style="font-size:12px;">🎥 La Scène (${speakers.length} actif)</b><span id="chWebRtcSondeHud" style="font-size:10px;color:#fbbf24;background:#0f172a;padding:2px 6px;border-radius:4px;border:1px solid #334155;">Sonde: init...</span><div style="display:flex;gap:5px;"><button id="btnScCam" style="padding:4px 8px;border-radius:6px;background:#2563eb;color:#fff;border:none;font-size:11px;cursor:pointer;">📹 Caméra</button><button id="btnScAudioOnly" style="padding:4px 8px;border-radius:6px;background:#0d9488;color:#fff;border:none;font-size:11px;cursor:pointer;">🎙️ Audio</button><button id="btnScCanvas" style="padding:4px 8px;border-radius:6px;background:#059669;color:#fff;border:none;font-size:11px;cursor:pointer;">📊 Graphique</button><button id="btnScHand" type="button" style="padding:4px 8px;border-radius:6px;background:#d97706;color:#fff;border:none;font-size:11px;cursor:pointer;">✋ Parole</button></div></div>
          <div id="chSceneVideosGrid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:6px;"><div id="chLocalVideoWrap" style="position:relative;"><video id="chSceneLocalVideo" autoplay playsinline muted style="width:100%;max-height:210px;background:#000;border-radius:8px;object-fit:cover;"></video><span style="position:absolute;bottom:6px;left:6px;background:rgba(15,23,42,.82);color:#38bdf8;font-size:10px;padding:2px 6px;border-radius:4px;">📹 Vous (Local)</span></div><div id="chRemoteVideosGrid" style="display:contents;"></div></div><div id="chSceneThumbsBar" style="display:flex;gap:5px;margin-top:6px;padding-top:5px;border-top:1px solid #1e293b;"><button data-vmode="ALL" class="ch-vmode-btn" type="button" style="flex:1;padding:4px 5px;border-radius:5px;background:#0284c7;color:#fff;border:none;font-size:10.5px;font-weight:700;cursor:pointer;">👥 Tous</button><button data-vmode="REMOTE" class="ch-vmode-btn" type="button" style="flex:1;padding:4px 5px;border-radius:5px;background:#334155;color:#cbd5e1;border:none;font-size:10.5px;font-weight:700;cursor:pointer;">📡 Distant</button><button data-vmode="LOCAL" class="ch-vmode-btn" type="button" style="flex:1;padding:4px 5px;border-radius:5px;background:#334155;color:#cbd5e1;border:none;font-size:10.5px;font-weight:700;cursor:pointer;">📹 Moi</button><button id="btnToggleMic" type="button" style="padding:4px 7px;border-radius:5px;background:#16a34a;color:#fff;border:none;font-size:10.5px;font-weight:700;cursor:pointer;">🎤 Micro</button><button id="btnToggleCam" type="button" style="padding:4px 7px;border-radius:5px;background:#16a34a;color:#fff;border:none;font-size:10.5px;font-weight:700;cursor:pointer;">📷 Cam</button></div>
        </div>
        <div id="chRtcSpyDevPanel" style="display:${(window.__CH_MODE_STATION === 'CONSTRUCTION' && window.innerWidth > 820) ? 'block' : 'none'};background:#090d16;border:1px solid #334155;border-radius:8px;padding:6px 8px;"><div style="display:flex;justify-content:space-between;align-items:center;gap:4px;margin-bottom:4px;"><span style="font-size:10.5px;font-weight:700;color:#fbbf24;">🔍 Spy Multi-Appareils [PC + Mobile • DEV]</span><div style="display:flex;gap:4px;"><button id="btnCopyRtcSpy" type="button" style="padding:2px 7px;border-radius:4px;background:#16a34a;color:#fff;border:none;font-size:10px;font-weight:700;cursor:pointer;">📋 Copier Tout</button><button id="btnForceRtcSync" type="button" style="padding:2px 7px;border-radius:4px;background:#0284c7;color:#fff;border:none;font-size:10px;font-weight:700;cursor:pointer;">🔄 Synchro</button><button id="btnClearRtcSpy" type="button" title="Vider le journal Spy" style="padding:2px 6px;border-radius:4px;background:#334155;color:#cbd5e1;border:none;font-size:10px;font-weight:700;cursor:pointer;">🗑️</button></div></div><pre id="chRtcSpyLogBox" style="margin:0;font-size:10px;line-height:1.35;color:#94a3b8;max-height:92px;overflow:auto;white-space:pre-wrap;">En attente des appareils connectés...</pre></div>
        <div id="chSceneMembersBox" style="background:#1e293b;border-radius:10px;padding:10px;flex:1;overflow:auto;"><div style="font-size:12px;font-weight:700;margin-bottom:6px;">👥 Total Salle : ${speakers.length + aud.length} connecté(s) <span style="font-weight:400;color:#94a3b8;">(${speakers.length} sur Scène • ${aud.length} auditeur(s))</span></div>${(res.members || []).length ? (res.members || []).map(m => `<div style="display:flex;align-items:center;justify-content:space-between;padding:5px 0;border-bottom:1px solid #334155;font-size:12px;"><span>${(m.role==="OWNER"||m.role==="SPEAKER") ? "🎥 " : (m.hand_raised ? "✋ " : "👤 ")}<b>${m.pseudo}</b> <span style="font-size:10px;color:#94a3b8;">(${m.role || "AUDIENCE"})</span></span>${(res.me?.is_admin && m.role!=="OWNER" && m.role!=="SPEAKER") ? `<button data-prom="${m.email}" style="font-size:10.5px;padding:2px 6px;border-radius:5px;background:#2563eb;color:#fff;border:none;cursor:pointer;">+ Scène</button>` : ""}</div>`).join("") : `<div style="font-size:11.5px;color:#34d399;">${speakers.length ? "✅ Vous êtes actif sur la Scène. Les prochains membres connectés apparaîtront ici." : "Cliquez sur Caméra ou Graphique pour démarrer la scène."}</div>`}</div></div>`;
      const _vRe = body.querySelector("#chSceneLocalVideo");
      if (_vRe && ST.localStream) { _vRe.srcObject = ST.localStream; _vRe.muted = true; _vRe.play().catch((_eVr) => { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("RE_LOC", _eVr); }); }
      const _remGridRe = body.querySelector("#chRemoteVideosGrid");
      if (_remGridRe) {
        for (const [pEm, pObj] of Object.entries(ST.peers)) {
          const vRec = pObj.getReceivers().find(r => r.track && r.track.kind === "video");
          if (vRec && vRec.track) {
            const vidId = "chRemVid_" + pEm.replace(/[^a-zA-Z0-9]/g, "_");
            let wrap = document.getElementById(vidId);
            if (!wrap) {
              wrap = document.createElement("div"); wrap.id = vidId; wrap.style.cssText = "position:relative;";
              wrap.innerHTML = `<video autoplay playsinline muted style="width:100%;max-height:210px;background:#000;border-radius:8px;object-fit:cover;"></video><span style="position:absolute;bottom:6px;left:6px;background:rgba(15,23,42,.82);color:#34d399;font-size:10px;padding:2px 6px;border-radius:4px;">🎥 ${pEm.split("@")[0]}</span>`;
              _remGridRe.appendChild(wrap);
            }
            const vd = wrap.querySelector("video");
            if (vd) { vd.srcObject = new MediaStream([vRec.track]); vd.play().catch((_eRv2) => { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("RE_REM", _eRv2); }); }
          }
        }
      }
      body.querySelector("#btnScCam").onclick = () => demarrerFluxScene("CAM");
      const bAuO = body.querySelector("#btnScAudioOnly"); if (bAuO) bAuO.onclick = () => demarrerFluxScene("AUDIO_ONLY");
      body.querySelector("#btnScCanvas").onclick = () => demarrerFluxScene("CANVAS");
      body.querySelector("#btnScHand").onclick = () => rpcComm("comm_raise_hand", { channel_id: ST.chan, hand_raised: true }).then(refreshCommUI);
      const bCopySpy = body.querySelector("#btnCopyRtcSpy");
      if (bCopySpy) bCopySpy.onclick = async () => {
        _renderSpyConsole();
        const boxTxt = document.getElementById("chRtcSpyLogBox")?.textContent || "";
        const peersDump = Object.entries(ST.peers).map(([k, p]) => `${k}: ice=${p.iceConnectionState} sig=${p.signalingState} gather=${p.iceGatheringState}`).join(" | ") || "aucun-peer";
        const fullRep = `=== RAPPORT SPY WEBRTC MULTI-APPAREILS [DEV ${window.__CH_MODE_STATION || ""}] ===\nCanal: ${ST.chan} | Peers PC: ${peersDump}\n${boxTxt}`;
        try { await navigator.clipboard.writeText(fullRep); bCopySpy.textContent = "✅ Copié !"; setTimeout(() => { bCopySpy.textContent = "📋 Copier Tout"; }, 1800); } catch (_eCp) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("SPY_COPY", _eCp); }
      };
      _renderSpyConsole();
      const bClrSpy = body.querySelector("#btnClearRtcSpy"); if (bClrSpy) bClrSpy.onclick = () => { ST.spyLogs = []; ST.remoteSpy = {}; _renderSpyConsole(); };
      _renderSpyConsole();
      const bSync = body.querySelector("#btnForceRtcSync"); if (bSync) bSync.onclick = async () => {
        _spyRtc("FORCE_SYNC", "Verification & relance peers non connectes");
        for (const [kEm, p] of Object.entries(ST.peers)) {
          if (p.iceConnectionState !== "connected" && p.iceConnectionState !== "completed") {
            try { p.close(); } catch (_eF) { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("RTC_FS", _eF); }
            delete ST.peers[kEm];
          }
        }
        await rpcComm("comm_webrtc_signal", { channel_id: ST.chan, target_email: "*", signal_type: "PRESENCE_STAGE", payload: { mode: "CAM", pseudo: ST.state?.me?.pseudo || "" } });
        if (typeof window.__CH_PUMP_WEBRTC === "function") { window.__CH_PUMP_WEBRTC(); setTimeout(window.__CH_PUMP_WEBRTC, 350); }
      };
      body.querySelectorAll(".ch-vmode-btn").forEach(vb => vb.onclick = () => { ST.viewMode = vb.dataset.vmode; body.querySelectorAll(".ch-vmode-btn").forEach(x => { x.style.background = x===vb ? "#0284c7" : "#334155"; x.style.color = x===vb ? "#fff" : "#cbd5e1"; }); const lw = document.getElementById("chLocalVideoWrap"); const rg = document.getElementById("chRemoteVideosGrid"); if (lw) lw.style.display = (ST.viewMode === "REMOTE") ? "none" : "block"; if (rg) rg.style.display = (ST.viewMode === "LOCAL") ? "none" : "contents"; });
      const bMic = body.querySelector("#btnToggleMic"), bCam = body.querySelector("#btnToggleCam");
      if (bMic && ST.micMuted) { bMic.style.background = "#dc2626"; bMic.textContent = "🔇 Muet"; }
      if (bCam && ST.camOff) { bCam.style.background = "#dc2626"; bCam.textContent = "🚫 Cam"; }
      if (bMic) bMic.onclick = async () => {
        if (!ST.localStream) return;
        const aTracks = ST.localStream.getAudioTracks();
        if (aTracks.length > 0) {
          aTracks.forEach(t => { t.stop(); ST.localStream.removeTrack(t); });
          Object.values(ST.peers).forEach(pc => pc.getSenders().forEach(s => { if (s.track && s.track.kind === "audio") s.replaceTrack(null); }));
          ST.micMuted = true; bMic.style.background = "#dc2626"; bMic.textContent = "🔇 Muet";
        } else {
          const ns = await navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression: true, echoCancellation: true } });
          const nt = ns.getAudioTracks()[0];
          if (nt) { ST.localStream.addTrack(nt); Object.values(ST.peers).forEach(pc => pc.getSenders().forEach(s => { if (!s.track || s.track.kind === "audio") s.replaceTrack(nt); })); }
          ST.micMuted = false; bMic.style.background = "#16a34a"; bMic.textContent = "🎤 Micro";
        }
      };
      if (bCam) bCam.onclick = async () => {
        if (!ST.localStream) return;
        const vTracks = ST.localStream.getVideoTracks();
        if (vTracks.length > 0) {
          vTracks.forEach(t => { t.stop(); ST.localStream.removeTrack(t); });
          Object.values(ST.peers).forEach(pc => pc.getSenders().forEach(s => { if (s.track && s.track.kind === "video") s.replaceTrack(null); }));
          ST.camOff = true; bCam.style.background = "#dc2626"; bCam.textContent = "🚫 Cam";
        } else {
          const _isMob = window.innerWidth <= 820;
          const ns = await navigator.mediaDevices.getUserMedia({ video: { width: _isMob ? 480 : 640, height: _isMob ? 270 : 360, frameRate: _isMob ? 12 : 15 } });
          const nt = ns.getVideoTracks()[0];
          if (nt) {
            ST.localStream.addTrack(nt);
            const vEl = document.getElementById("chSceneLocalVideo"); if (vEl) { vEl.srcObject = ST.localStream; vEl.play().catch((_eV) => { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("VID_PLAY", _eV); }); }
            Object.values(ST.peers).forEach(pc => pc.getSenders().forEach(s => { if (!s.track || s.track.kind === "video") s.replaceTrack(nt); }));
          }
          ST.camOff = false; bCam.style.background = "#16a34a"; bCam.textContent = "📷 Cam";
        }
      };
      const selRes = body.querySelector("#chSelCamRes");
      if (selRes) {
        selRes.value = ST.camRes || "AUTO";
        selRes.onchange = (e) => { ST.camRes = e.target.value; if (ST.localStream && !ST.camOff) demarrerFluxScene("CAM"); };
      }
      body.querySelector("#chSelMaxP").onchange = (e) => rpcComm("comm_stage_control", { channel_id: ST.chan, action: "SET_MAX_PRESENTATEURS", max_presentateurs: Number(e.target.value) });
      body.querySelectorAll("[data-prom]").forEach(btn => btn.onclick = () => rpcComm("comm_stage_control", { channel_id: ST.chan, target_email: btn.dataset.prom, action: "PROMOTE_STAGE" }).then(refreshCommUI));
    } else if (ST.tab === "media") {
      const mres = await rpcComm("comm_list_media", {});
      body.innerHTML = `<div style="padding:10px;overflow:auto;display:flex;flex-direction:column;gap:10px;height:100%;"><div style="display:flex;justify-content:space-between;align-items:center;background:#1e293b;padding:8px 10px;border-radius:8px;"><b style="font-size:12px;">🎬 Médiathèque BVMT</b><label style="background:#2563eb;color:#fff;padding:4px 9px;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;">+ Publier Vidéo/Audio<input id="chUpVidIn" type="file" accept="video/*,audio/*" style="display:none;"></label></div><div style="display:grid;grid-template-columns:1fr;gap:8px;">${(mres.items || []).map(it => `<div style="background:#1e293b;border:1px solid #334155;border-radius:8px;padding:8px;"><div style="font-weight:700;font-size:12px;">${it.titre}</div><div style="font-size:11px;color:#94a3b8;margin-top:3px;">${it.author_pseudo} • ${it.ticker_ref || "BVMT"} • ${it.taille_ko} Ko</div></div>`).join("") || "<div style='font-size:12px;color:#94a3b8;'>Aucune capsule publiée.</div>"}</div></div>`;
      const upIn = body.querySelector("#chUpVidIn");
      if (upIn) upIn.onchange = async (e) => { const f = e.target.files && e.target.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = async (ev) => { const selTk = (document.querySelector(".ticker-title,#selectedTickerName")?.textContent || "").trim().split(" ")[0]; await rpcComm("comm_upload_media", { channel_id: ST.chan, filename: f.name, titre: f.name, content_type: f.type || "video/webm", ticker_ref: selTk, data_b64: ev.target.result }); refreshCommUI(); }; rd.readAsDataURL(f); };
    } else {
      const chansHtml = (res.channels || DEF_CHANS).map(c => `<button data-cid="${c.channel_id}" style="padding:4px 8px;border-radius:99px;border:1px solid ${c.channel_id===ST.chan?"#38bdf8":"#334155"};background:${c.channel_id===ST.chan?"rgba(37,99,235,0.3)":"#1e293b"};color:${c.channel_id===ST.chan?"#fff":"#cbd5e1"};font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap;"># ${c.nom}</button>`).join("");
      body.innerHTML = `<div style="display:flex;flex-direction:column;height:100%;padding:8px 10px;gap:8px;overflow:hidden;">
        <div style="display:flex;justify-content:space-between;align-items:center;background:#1e293b;padding:5px 8px;border-radius:8px;font-size:11.5px;"><span>👤 <b>${res.me?.pseudo || "Trader"}</b></span><div style="display:flex;gap:5px;"><label style="background:#334155;color:#e2e8f0;padding:3px 7px;border-radius:6px;font-size:11px;cursor:pointer;">📷 Avatar<input id="chAvFile" type="file" accept="image/*" style="display:none;"></label><button id="btnNewChan" type="button" style="background:#2563eb;color:#fff;border:none;border-radius:6px;padding:3px 7px;font-size:11px;font-weight:700;cursor:pointer;">+ Groupe</button></div></div>
        <div style="display:flex;gap:5px;overflow-x:auto;padding-bottom:2px;flex-shrink:0;">${chansHtml}</div>
        <div style="flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:6px;padding-right:2px;">${(res.messages || []).length ? (res.messages || []).map(m => `<div style="padding:7px 9px;background:#1e293b;border-radius:8px;font-size:12px;line-height:1.35;"><div style="display:flex;justify-content:space-between;font-size:10.5px;color:#94a3b8;margin-bottom:2px;"><b style="color:#38bdf8;">${m.author_pseudo}</b><span>${m.ticker_ref ? "📌 $" + m.ticker_ref : ""}</span></div><div>${m.contenu}</div></div>`).join("") : "<div style='font-size:12px;color:#94a3b8;padding:10px;'>Aucun message dans ce salon. Publiez une analyse ou citez une valeur BVMT !</div>"}</div>
        <div style="background:#1e293b;border:1px solid #334155;border-radius:9px;padding:7px;display:flex;flex-direction:column;gap:6px;flex-shrink:0;">
          <div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;"><button id="btnCiteTk" type="button" style="background:#334155;color:#38bdf8;border:none;border-radius:5px;padding:3px 6px;font-size:10.5px;font-weight:700;cursor:pointer;">📌 Citer</button><button id="btnSnapChart" type="button" style="background:#334155;color:#34d399;border:none;border-radius:5px;padding:3px 6px;font-size:10.5px;font-weight:700;cursor:pointer;">📸 Graphique</button><button id="btnGoVoice" type="button" style="background:#334155;color:#fbbf24;border:none;border-radius:5px;padding:3px 6px;font-size:10.5px;font-weight:700;cursor:pointer;">🎙️ Direct</button><select id="chSentSel" style="margin-left:auto;background:#0f172a;color:#e2e8f0;border:1px solid #475569;border-radius:5px;padding:2px 5px;font-size:10.5px;"><option value="NEUTRE">🟡 Neutre</option><option value="HAUSSIER">🟢 Haussier</option><option value="BAISSIER">🔴 Baissier</option></select></div>
          <div style="display:flex;gap:6px;"><input id="chProMsgIn" placeholder="Message ou $VALEUR BVMT..." style="flex:1;min-width:0;padding:6px 8px;border-radius:7px;background:#020617;color:#fff;border:1px solid #475569;font-size:12px;"/><button id="chProMsgSend" type="button" style="padding:6px 11px;border-radius:7px;background:#2563eb;color:#fff;border:none;font-size:12px;font-weight:700;cursor:pointer;flex-shrink:0;">Envoyer</button></div>
        </div></div>`;
      body.querySelectorAll("[data-cid]").forEach(el => el.onclick = () => { ST.chan = el.dataset.cid; rpcComm("comm_join_channel", { channel_id: ST.chan }).then(refreshCommUI); });
      body.querySelector("#btnNewChan").onclick = () => { const nom = prompt("Nom du nouveau groupe/salon :"); const p = prompt("Présentateurs max (1 à 6, optimum=3) :", "3"); if (nom) rpcComm("comm_create_channel", { nom, max_presentateurs: Number(p || 3) }).then(r => { if (r.channel_id) ST.chan = r.channel_id; refreshCommUI(); }); };
      body.querySelector("#chAvFile").onchange = async (e) => { const f = e.target.files && e.target.files[0]; if (!f) return; const w = await compresserAvatarWebP(f); await rpcComm("comm_save_profile", { avatar_webp_b64: w }); refreshCommUI(); };
      body.querySelector("#btnCiteTk").onclick = () => { const inp = body.querySelector("#chProMsgIn"); const tk = (document.querySelector("#selectedTickerName,.ticker-title")?.textContent || "AMEN_BANK").trim().replace(/\s+/g, "_"); inp.value = (inp.value + " $" + tk + " ").trimStart(); inp.focus(); };
      body.querySelector("#btnSnapChart").onclick = async () => { const cv = document.querySelector("canvas"); if (!cv) return; const up = await rpcComm("comm_upload_media", { channel_id: ST.chan, filename: "graphique_bvmt.webp", titre: "Capture Graphique CH-WaveCandle", content_type: "image/webp", data_b64: cv.toDataURL("image/webp", 0.75) }); if (up && up.media_id) { await rpcComm("comm_post_message", { channel_id: ST.chan, contenu: "📸 Capture du graphique CH-WaveCandle partagée", media_id: up.media_id }); refreshCommUI(); } };
      body.querySelector("#btnGoVoice").onclick = () => { ST.tab = "scene"; refreshCommUI(); };
      const sendFn = () => { const inp = body.querySelector("#chProMsgIn"); const v = inp.value.trim(); if (!v) return; const sTag = body.querySelector("#chSentSel").value; const pref = sTag === "HAUSSIER" ? "🟢 " : (sTag === "BAISSIER" ? "🔴 " : ""); const mTk = v.match(/\$([A-Z0-9_-]{2,15})/i); rpcComm("comm_post_message", { channel_id: ST.chan, contenu: pref + v, ticker_ref: mTk ? mTk[1].toUpperCase() : "" }).then(() => { inp.value = ""; refreshCommUI(); }); };
      body.querySelector("#chProMsgSend").onclick = sendFn;
      body.querySelector("#chProMsgIn").onkeydown = (e) => { if (e.key === "Enter") sendFn(); };
    }
  }
  if (navigator.getBattery) { navigator.getBattery().then(bat => { const _updB = () => { ST.lowBattery = (bat.level < 0.20 && !bat.charging); }; _updB(); bat.addEventListener("levelchange", _updB); bat.addEventListener("chargingchange", _updB); }).catch((_eBt) => { if (window.__CH_MODE_STATION === "CONSTRUCTION" && typeof window.__CH_GUARD === "function") window.__CH_GUARD("BAT_API", _eBt); }); }
  const _prewarmCommWs = () => { const emPre = String(ST.state?.me?.email || localStorage.getItem("ch_session_email") || localStorage.getItem("ch_auth_email") || localStorage.getItem("ch_user_email") || "").trim().toLowerCase(); if (emPre && (!ST.ws || ST.ws.readyState > 1) && typeof window.__CH_ENSURE_COMM_WS === "function") window.__CH_ENSURE_COMM_WS(emPre); }; setTimeout(_prewarmCommWs, 400); setInterval(_prewarmCommWs, 4000);
  window.__CH_OPEN_COMM_PRO = renderModalPro;
  document.addEventListener("keydown", (e) => { if (e.altKey && (e.key === "v" || e.key === "V")) { e.preventDefault(); renderModalPro(); } });
})();

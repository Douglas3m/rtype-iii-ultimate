// Motor de Áudio Cinematográfico HD + Amplificador 300% para R-TYPE III Ultimate
// Inclui Compressor Dinâmico anti-clipping (ideal para PCs baixos), ruído pré-gerado, saturação analógica e trilha custom (MP3/WAV/OGG).
window.RTypeAudio = (() => {
  const AUDIO_PREFS_KEY = 'rtype3_audio_prefs_v2';

  let ctx = null;
  let masterGain = null;
  let sfxGain = null;
  let spaceDelay = null;
  let spaceFeedback = null;
  let spaceWetGain = null;
  let musicGain = null;
  let compressor = null;
  let whiteNoiseBuf = null;
  let brownNoiseBuf = null;
  let warmDriveCurve = null;

  let muted = false;
  let musicMuted = false;
  let bgmTimer = null;
  let bgmStep = 0;
  let currentTrack = 'none'; // 'stage' | 'boss' | 'none'

  let customAudio = null;
  let customAudioUrl = null;
  let customSourceNode = null;
  let customAudioGain = null;

  function clampVol(v) {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(0, Math.min(3.0, n)) : 1.0;
  }

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(AUDIO_PREFS_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        return { master: clampVol(p.master ?? 1.5), sfx: clampVol(p.sfx ?? 1.25), music: clampVol(p.music ?? 0.9) };
      }
    } catch {}
    return { master: 1.5, sfx: 1.25, music: 0.9 };
  }

  const prefs = loadPrefs();
  let masterVolume = prefs.master;
  let sfxVolume = prefs.sfx;
  let musicVolume = prefs.music;

  function savePrefs() {
    try {
      localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify({ master: masterVolume, sfx: sfxVolume, music: musicVolume }));
    } catch {}
  }

  function applyGainValues() {
    if (!ctx) return;
    const now = ctx.currentTime;
    if (masterGain) masterGain.gain.setTargetAtTime(muted ? 0 : masterVolume, now, 0.015);
    if (sfxGain) sfxGain.gain.setTargetAtTime(sfxVolume, now, 0.015);
    if (musicGain) musicGain.gain.setTargetAtTime(musicMuted ? 0 : musicVolume, now, 0.015);
    if (customAudio && !customSourceNode) {
      customAudio.volume = Math.min(1, musicVolume * masterVolume);
    }
  }

  function initSharedResources(ac) {
    const len = Math.floor(ac.sampleRate * 1.2);
    whiteNoiseBuf = ac.createBuffer(1, len, ac.sampleRate);
    const wData = whiteNoiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) wData[i] = Math.random() * 2 - 1;

    brownNoiseBuf = ac.createBuffer(1, len, ac.sampleRate);
    const bData = brownNoiseBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = (last + 0.045 * (Math.random() * 2 - 1)) / 1.045;
      bData[i] = Math.max(-1, Math.min(1, last * 3.8));
    }

    warmDriveCurve = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i * 2) / 256 - 1;
      warmDriveCurve[i] = Math.tanh(x * 2.4);
    }
  }

  function attachCustomAudio() {
    if (!ctx || !customAudio || customSourceNode) return;
    try {
      customSourceNode = ctx.createMediaElementSource(customAudio);
      customAudioGain = ctx.createGain();
      customAudioGain.gain.setValueAtTime(1.2, ctx.currentTime);
      customSourceNode.connect(customAudioGain);
      customAudioGain.connect(musicGain);
      customAudio.volume = 1.0;
    } catch {
      customAudio.volume = Math.min(1, musicVolume * masterVolume);
    }
  }

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-10, ctx.currentTime);
      compressor.knee.setValueAtTime(14, ctx.currentTime);
      compressor.ratio.setValueAtTime(8, ctx.currentTime);
      compressor.attack.setValueAtTime(0.003, ctx.currentTime);
      compressor.release.setValueAtTime(0.12, ctx.currentTime);

      masterGain = ctx.createGain();
      sfxGain = ctx.createGain();
      musicGain = ctx.createGain();

      // Eco Espacial Cinematográfico (DelayNode + Feedback filtrado em passa-baixa -> profundidade cósmica real!)
      spaceDelay = ctx.createDelay(0.5);
      spaceDelay.delayTime.setValueAtTime(0.16, ctx.currentTime);
      spaceFeedback = ctx.createGain();
      spaceFeedback.gain.setValueAtTime(0.28, ctx.currentTime);
      const spaceFilter = ctx.createBiquadFilter();
      spaceFilter.type = 'lowpass';
      spaceFilter.frequency.setValueAtTime(1900, ctx.currentTime);
      spaceWetGain = ctx.createGain();
      spaceWetGain.gain.setValueAtTime(0.26, ctx.currentTime);

      sfxGain.connect(masterGain);
      sfxGain.connect(spaceDelay);
      spaceDelay.connect(spaceFilter);
      spaceFilter.connect(spaceFeedback);
      spaceFeedback.connect(spaceDelay);
      spaceFilter.connect(spaceWetGain);
      spaceWetGain.connect(masterGain);

      musicGain.connect(masterGain);
      masterGain.connect(compressor);
      compressor.connect(ctx.destination);

      initSharedResources(ctx);
      applyGainValues();
      attachCustomAudio();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function getSfxOut(ac, pan = 0) {
    if (pan !== 0 && typeof ac.createStereoPanner === 'function') {
      const p = ac.createStereoPanner();
      p.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, pan)), ac.currentTime);
      p.connect(sfxGain);
      return p;
    }
    return sfxGain;
  }

  function toggleMute() {
    muted = !muted;
    applyGainValues();
    if (muted) {
      stopBGM();
      if (customAudio) customAudio.pause();
    } else if (currentTrack !== 'none') {
      startBGM(currentTrack);
    }
    return muted;
  }

  function isMuted() { return muted; }

  function toggleMusic() {
    musicMuted = !musicMuted;
    applyGainValues();
    if (musicMuted) {
      stopBGM();
      if (customAudio) customAudio.pause();
    } else if (!muted && currentTrack !== 'none') {
      startBGM(currentTrack);
    }
    return musicMuted;
  }

  function isMusicMuted() { return musicMuted; }

  function setMasterVolume(v) { masterVolume = clampVol(v); savePrefs(); applyGainValues(); }
  function getMasterVolume() { return masterVolume; }
  function setSfxVolume(v) { sfxVolume = clampVol(v); savePrefs(); applyGainValues(); }
  function getSfxVolume() { return sfxVolume; }
  function setMusicVolume(v) { musicVolume = clampVol(v); savePrefs(); applyGainValues(); }
  function getMusicVolume() { return musicVolume; }

  function loadCustomAudioFile(file) {
    if (!file) return false;
    if (customAudio) { customAudio.pause(); customAudio = null; }
    if (customSourceNode) { try { customSourceNode.disconnect(); } catch {} customSourceNode = null; }
    if (customAudioGain) { try { customAudioGain.disconnect(); } catch {} customAudioGain = null; }
    if (customAudioUrl) URL.revokeObjectURL(customAudioUrl);
    customAudioUrl = URL.createObjectURL(file);
    customAudio = new Audio(customAudioUrl);
    customAudio.loop = true;
    musicMuted = false;
    stopBGM();
    ensureContext();
    attachCustomAudio();
    if (!muted) customAudio.play().catch(() => {});
    return true;
  }

  function clearCustomAudio() {
    if (customAudio) { customAudio.pause(); customAudio = null; }
    if (customSourceNode) { try { customSourceNode.disconnect(); } catch {} customSourceNode = null; }
    if (customAudioGain) { try { customAudioGain.disconnect(); } catch {} customAudioGain = null; }
    if (customAudioUrl) { URL.revokeObjectURL(customAudioUrl); customAudioUrl = null; }
    if (!muted && !musicMuted && currentTrack !== 'none') startBGM(currentTrack);
  }

  // Trilha cinematográfica 16-bit HD estilo R-Type III
  const STAGE_BASS = [110, 110, 130.81, 146.83, 110, 110, 164.81, 146.83, 98, 98, 110, 130.81, 87.31, 98, 110, 130.81];
  const STAGE_LEAD = [440, 0, 523.25, 587.33, 659.25, 0, 587.33, 523.25, 493.88, 0, 440, 392, 440, 523.25, 659.25, 0];
  const BOSS_BASS = [92.5, 92.5, 110, 92.5, 123.47, 92.5, 138.59, 123.47];
  const BOSS_LEAD = [369.99, 440, 493.88, 554.37, 493.88, 440, 369.99, 329.63];

  function startBGM(track = 'stage') {
    currentTrack = track;
    if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
    if (muted || musicMuted || track === 'none') {
      if (customAudio) customAudio.pause();
      return;
    }
    if (customAudio) {
      if (customAudio.paused) customAudio.play().catch(() => {});
      return;
    }

    const tempoMs = track === 'boss' ? 124 : 150;
    bgmTimer = setInterval(() => {
      if (muted || musicMuted || customAudio) return;
      const ac = ensureContext();
      if (!ac || ac.state !== 'running') return;
      const now = ac.currentTime;
      const step = bgmStep;

      const bassArr = track === 'boss' ? BOSS_BASS : STAGE_BASS;
      const leadArr = track === 'boss' ? BOSS_LEAD : STAGE_LEAD;
      const bassFreq = bassArr[step % bassArr.length];
      const leadFreq = leadArr[step % leadArr.length];

      // Baixo analógico filtrado
      const bOsc = ac.createOscillator();
      const bFilter = ac.createBiquadFilter();
      const bGain = ac.createGain();
      bOsc.type = 'sawtooth';
      bOsc.frequency.setValueAtTime(bassFreq * 0.5, now);
      bFilter.type = 'lowpass';
      bFilter.Q.setValueAtTime(2.5, now);
      bFilter.frequency.setValueAtTime(track === 'boss' ? 580 : 440, now);
      bFilter.frequency.exponentialRampToValueAtTime(140, now + 0.13);
      bGain.gain.setValueAtTime(0.06, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      bOsc.connect(bFilter);
      bFilter.connect(bGain);
      bGain.connect(musicGain);
      bOsc.start(now);
      bOsc.stop(now + 0.15);

      // Lead filtrado
      if (leadFreq > 0) {
        const lOsc = ac.createOscillator();
        const lFilter = ac.createBiquadFilter();
        const lGain = ac.createGain();
        lOsc.type = track === 'boss' ? 'sawtooth' : 'triangle';
        lOsc.frequency.setValueAtTime(leadFreq, now);
        lFilter.type = 'lowpass';
        lFilter.frequency.setValueAtTime(2100, now);
        lGain.gain.setValueAtTime(0.032, now);
        lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        lOsc.connect(lFilter);
        lFilter.connect(lGain);
        lGain.connect(musicGain);
        lOsc.start(now);
        lOsc.stop(now + 0.14);
      }

      // Bumbo nos tempos fortes
      if (step % 4 === 0) {
        const kick = ac.createOscillator();
        const kGain = ac.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(150, now);
        kick.frequency.exponentialRampToValueAtTime(34, now + 0.1);
        kGain.gain.setValueAtTime(0.115, now);
        kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        kick.connect(kGain);
        kGain.connect(musicGain);
        kick.start(now);
        kick.stop(now + 0.12);
      }

      // Caixa acústica nos tempos 4 e 12
      if (step % 8 === 4 && whiteNoiseBuf) {
        const snare = ac.createBufferSource();
        snare.buffer = whiteNoiseBuf;
        const sf = ac.createBiquadFilter();
        sf.type = 'bandpass';
        sf.frequency.setValueAtTime(1600, now);
        const sg = ac.createGain();
        sg.gain.setValueAtTime(0.05, now);
        sg.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
        snare.connect(sf);
        sf.connect(sg);
        sg.connect(musicGain);
        snare.start(now, Math.random() * 0.4, 0.08);
      }

      bgmStep++;
    }, tempoMs);
  }

  function stopBGM() {
    if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
  }

  let lastShotTime = 0;
  let lastHitTime = 0;
  let lastExplTime = 0;
  let lastTeslaTime = 0;
  let lastRailTime = 0;

  function playShot(heavy = false, weaponMode = 'standard', pan = 0) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    // Anti-saturação de áudio: evita sobrecarregar o WebAudio com Aliada Espelho + 3 Pods!
    if (now - lastShotTime < 0.068) return;
    lastShotTime = now;
    const out = getSfxOut(ac, pan);

    if (weaponMode === 'tesla') { playTeslaArc(pan); return; }
    if (weaponMode === 'railgun') { playRailgun(pan); return; }

    // 1. PANCADA SUB-GRAVE DE CANHÃO .50 / ARTILHARIA ESPACIAL (145Hz -> 34Hz)
    const sub = ac.createOscillator();
    const subGain = ac.createGain();
    sub.type = 'sine';
    const subStart = heavy ? 165 : (weaponMode === 'vortex' ? 130 : 148);
    const subDur = heavy ? 0.17 : 0.13;
    sub.frequency.setValueAtTime(subStart, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + subDur);
    subGain.gain.setValueAtTime(heavy ? 0.34 : 0.27, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + subDur + 0.01);
    sub.connect(subGain);
    subGain.connect(out);
    sub.start(now);
    sub.stop(now + subDur + 0.02);

    // 2. ESTRONDO BALÍSTICO PESADO (.50-cal Muzzle Blast com saturação quente)
    if (brownNoiseBuf) {
      const blast = ac.createBufferSource();
      blast.buffer = brownNoiseBuf;
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.Q.setValueAtTime(2.6, now);
      lp.frequency.setValueAtTime(heavy ? 1450 : 1180, now);
      lp.frequency.exponentialRampToValueAtTime(150, now + (heavy ? 0.16 : 0.12));
      const bg = ac.createGain();
      bg.gain.setValueAtTime(heavy ? 0.28 : 0.21, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.17 : 0.13));
      blast.connect(lp);
      lp.connect(bg);
      bg.connect(out);
      blast.start(now, Math.random() * 0.5, 0.16);
    }

    // 3. ESTALO METÁLICO DE FERROLHO / CULATRA DA NAVE
    if (whiteNoiseBuf) {
      const snap = ac.createBufferSource();
      snap.buffer = whiteNoiseBuf;
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(1.8, now);
      bp.frequency.setValueAtTime(heavy ? 1350 : 1750, now);
      const sg = ac.createGain();
      sg.gain.setValueAtTime(heavy ? 0.13 : 0.095, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
      snap.connect(bp);
      bp.connect(sg);
      sg.connect(out);
      snap.start(now, Math.random() * 0.4, 0.045);
    }

    // 4. ASSINATURA ESPACIAL DE PLASMA / CANHÃO ORBITAL (varia conforme o modo de arma!)
    const osc = ac.createOscillator();
    const filter = ac.createBiquadFilter();
    const gain = ac.createGain();
    osc.type = 'sawtooth';
    const f0 = weaponMode === 'homing_laser' ? 760 : weaponMode === 'swarm' ? 420 : weaponMode === 'vortex' ? 260 : (heavy ? 320 : 380);
    const f1 = weaponMode === 'homing_laser' ? 180 : 62;
    const dur = heavy ? 0.15 : 0.11;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(f1, now + dur);
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(3.2, now);
    filter.frequency.setValueAtTime(weaponMode === 'homing_laser' ? 2200 : 1350, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + dur);
    gain.gain.setValueAtTime(heavy ? 0.14 : 0.105, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  function playTeslaArc(pan = 0) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    if (now - lastTeslaTime < 0.085) return;
    lastTeslaTime = now;
    const out = getSfxOut(ac, pan);
    [0, 0.03].forEach((off, idx) => {
      if (whiteNoiseBuf) {
        const s = ac.createBufferSource();
        s.buffer = whiteNoiseBuf;
        const bp = ac.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2800 + idx * 1000, now + off);
        bp.Q.setValueAtTime(3.2, now + off);
        const g = ac.createGain();
        g.gain.setValueAtTime(0.095, now + off);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.035);
        s.connect(bp);
        bp.connect(g);
        g.connect(out);
        s.start(now + off, Math.random() * 0.4, 0.04);
      }
    });
  }

  function playRailgun(pan = 0) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    if (now - lastRailTime < 0.095) return;
    lastRailTime = now;
    const out = getSfxOut(ac, pan);
    const shaper = ac.createWaveShaper();
    shaper.curve = warmDriveCurve;
    shaper.connect(out);
    const sub = ac.createOscillator();
    const sg = ac.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(230, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 0.18);
    sg.gain.setValueAtTime(0.2, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    sub.connect(sg);
    sg.connect(shaper);
    sub.start(now);
    sub.stop(now + 0.21);
  }

  function playWaveBeam(isHyper = false) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    const dur = isHyper ? 0.44 : 0.3;
    const shaper = ac.createWaveShaper();
    shaper.curve = warmDriveCurve;
    shaper.connect(sfxGain);
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(isHyper ? 1240 : 860, now);
    osc.frequency.exponentialRampToValueAtTime(isHyper ? 95 : 140, now + dur);
    gain.gain.setValueAtTime(isHyper ? 0.22 : 0.17, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(shaper);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playForceToggle() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.09);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  function playPowerUp() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const t = now + idx * 0.05;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(sfxGain);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  function playExplosion(big = false) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    if (!big && now - lastExplTime < 0.065) return;
    lastExplTime = now;
    const dur = big ? 0.55 : 0.24;
    const shaper = sfxGain;

    if (whiteNoiseBuf) {
      const crack = ac.createBufferSource();
      crack.buffer = whiteNoiseBuf;
      const cf = ac.createBiquadFilter();
      cf.type = 'bandpass';
      cf.frequency.setValueAtTime(big ? 1900 : 2400, now);
      const cg = ac.createGain();
      cg.gain.setValueAtTime(big ? 0.22 : 0.13, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      crack.connect(cf);
      cf.connect(cg);
      cg.connect(shaper);
      crack.start(now, Math.random() * 0.4, 0.06);
    }

    if (brownNoiseBuf) {
      const rumble = ac.createBufferSource();
      rumble.buffer = brownNoiseBuf;
      const rf = ac.createBiquadFilter();
      rf.type = 'lowpass';
      rf.frequency.setValueAtTime(big ? 1100 : 1350, now);
      rf.frequency.exponentialRampToValueAtTime(85, now + dur);
      const rg = ac.createGain();
      rg.gain.setValueAtTime(big ? 0.32 : 0.18, now);
      rg.gain.exponentialRampToValueAtTime(0.001, now + dur);
      rumble.connect(rf);
      rf.connect(rg);
      rg.connect(shaper);
      rumble.start(now, Math.random() * 0.3, dur + 0.02);
    }

    const sub = ac.createOscillator();
    const sg = ac.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(big ? 132 : 165, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + dur);
    sg.gain.setValueAtTime(big ? 0.28 : 0.16, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + dur);
    sub.connect(sg);
    sg.connect(sfxGain);
    sub.start(now);
    sub.stop(now + dur + 0.02);
  }

  function playBossAlert() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    [0, 0.28, 0.56].forEach((offset) => {
      const osc = ac.createOscillator();
      const f = ac.createBiquadFilter();
      const gain = ac.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(210, now + offset);
      osc.frequency.linearRampToValueAtTime(98, now + offset + 0.24);
      f.type = 'lowpass';
      f.frequency.setValueAtTime(760, now + offset);
      gain.gain.setValueAtTime(0.16, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.26);
      osc.connect(f);
      f.connect(gain);
      gain.connect(sfxGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.27);
    });
  }

  function playHit() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    if (now - lastHitTime < 0.055) return;
    lastHitTime = now;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(115, now + 0.05);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  function playTestTone() {
    playShot(true, 'standard', 0);
    setTimeout(() => playExplosion(false), 140);
  }

  return {
    startBGM,
    stopBGM,
    toggleMute,
    isMuted,
    toggleMusic,
    isMusicMuted,
    setMasterVolume,
    getMasterVolume,
    setSfxVolume,
    getSfxVolume,
    setMusicVolume,
    getMusicVolume,
    loadCustomAudioFile,
    clearCustomAudio,
    playShot,
    playTeslaArc,
    playRailgun,
    playWaveBeam,
    playForceToggle,
    playPowerUp,
    playExplosion,
    playBossAlert,
    playHit,
    playTestTone
  };
})();

(() => {
  const AudioFX = window.RTypeAudio;
  const { FORCE_TYPES, STAGES, getStage, getInitialWorlds, rerollWorlds } = window.RTypeStages;
  const Renderer = window.RTypeRenderer;
  const SpaceBG = window.RTypeSpaceBG;
  const Ship3D = window.RTypeShip3D;

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d', { alpha: false }) || canvas.getContext('2d');
  const W = 960;
  const H = 540;

  // Viewport Responsivo Sem Distorção + Resolução Dinâmica Adaptativa (60 FPS em qualquer tela!)
  const isMobDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  let canvasW = W;
  let canvasH = H;
  let viewScale = 1;
  let viewOffX = 0;
  let viewOffY = 0;
  let dynScale = 1.0;
  let avgFrameMs = 16.6;
  let slowFrameStreak = 0;
  let fastFrameStreak = 0;

  function hapticPulse(ms = 22) {
    if (isMobDevice && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try { navigator.vibrate(ms); } catch { /* sem suporte */ }
    }
  }

  // Trava de FPS para PC fraco / celular (padrão 30 FPS cravados; alternável: 30 -> 24 -> 60 FPS)
  const FPS_MODES = [30, 24, 60];
  let targetFps = Number(localStorage.getItem('rtype3_fps') || 30);
  if (!FPS_MODES.includes(targetFps)) targetFps = 30;
  let lastFrameRendered = 0;

  function resizeViewport() {
    const vw = Math.max(320, window.innerWidth || W);
    const vh = Math.max(240, window.innerHeight || H);
    // Resolução interna leve conforme o modo de FPS (360p em 24 FPS, 450p em 30 FPS, 540p em 60 FPS)
    const targetH = targetFps <= 24 ? 360 : (isMobDevice || targetFps <= 30) ? 450 : 540;
    const aspect = vw / vh;
    canvasH = targetH;
    canvasW = Math.max(480, Math.round(targetH * aspect));
    if (canvas.width !== canvasW || canvas.height !== canvasH) {
      canvas.width = canvasW;
      canvas.height = canvasH;
    }
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'low';
    viewScale = Math.min(canvasW / W, canvasH / H);
    viewOffX = (canvasW - W * viewScale) * 0.5;
    viewOffY = (canvasH - H * viewScale) * 0.5;
  }
  resizeViewport();
  window.addEventListener('resize', resizeViewport);
  window.addEventListener('orientationchange', () => setTimeout(resizeViewport, 120));

  // Elementos do HUD e Menu
  const menuOverlay = document.getElementById('menu-overlay');
  const menuHighscore = document.getElementById('menu-highscore');
  const forceCards = document.querySelectorAll('.force-card');
  const shipCards = document.querySelectorAll('.ship-card');
  const modeButtons = document.querySelectorAll('.mode-btn');
  const stageSelect = document.getElementById('stage-select');
  const btnRerollWorlds = document.getElementById('btn-reroll-worlds');
  let selectedStartStage = 0;
  const btnStart = document.getElementById('btn-start');
  const btnStartBotHuman = document.getElementById('btn-start-bot-human');
  const btnStartBot = document.getElementById('btn-start-bot');
  const btnBot = document.getElementById('btn-bot');
  const btnContinueSaved = document.getElementById('btn-continue-saved');
  const btnOpenColors = document.getElementById('btn-open-colors');
  const btnMusicDialog = document.getElementById('btn-music-dialog');
  const btnOpenHall = document.getElementById('btn-open-hall');
  const btnHelp = document.getElementById('btn-help');
  const hallDialog = document.getElementById('hall-dialog');
  const menuHallList = document.getElementById('menu-hall-list');
  const menuAchBadges = document.getElementById('menu-ach-badges');
  const endKills = document.getElementById('end-kills');
  const endCombo = document.getElementById('end-combo');
  const endDamage = document.getElementById('end-damage');
  const endHallList = document.getElementById('end-hall-list');
  const endAchBadges = document.getElementById('end-ach-badges');

  const hudScore = document.getElementById('hud-score');
  const hudLives = document.getElementById('hud-lives');
  const hudLifeFill = document.getElementById('hud-life-fill');
  const hudLifeHp = document.getElementById('hud-life-hp');
  const hudStage = document.getElementById('hud-stage');
  const hudShield = document.getElementById('hud-shield');
  const hudAtoms = document.getElementById('hud-atoms');
  const hudForce = document.getElementById('hud-force');
  const hudWeapon = document.getElementById('hud-weapon');
  const hudSpeed = document.getElementById('hud-speed');
  const hudBits = document.getElementById('hud-bits');
  const hudOverdrive = document.getElementById('hud-overdrive');
  const hudMissiles = document.getElementById('hud-missiles');
  const hudForceState = document.getElementById('hud-force-state');

  const btnToggleHud = document.getElementById('btn-toggle-hud');
  const btnFullscreen = document.getElementById('btn-fullscreen');
  const btnToggleTouch = document.getElementById('btn-toggle-touch');
  const btnFpsCap = document.getElementById('btn-fps-cap');
  if (btnFpsCap) {
    btnFpsCap.textContent = `⚡ ${targetFps} FPS`;
    btnFpsCap.addEventListener('click', () => {
      const idx = (FPS_MODES.indexOf(targetFps) + 1) % FPS_MODES.length;
      targetFps = FPS_MODES[idx];
      localStorage.setItem('rtype3_fps', String(targetFps));
      btnFpsCap.textContent = `⚡ ${targetFps} FPS`;
      resizeViewport();
      spawnPopup(W * 0.5, 90, `⚡ MODO ${targetFps} FPS ATIVO`, '#38bdf8');
    });
  }
  const touchControls = document.getElementById('touch-controls');
  const touchMoveZone = document.getElementById('touch-move-zone');
  const touchStickBase = document.getElementById('touch-stick-base');
  const touchStickKnob = document.getElementById('touch-stick-knob');
  const tbtnFire = document.getElementById('tbtn-fire');
  const tbtnBeam = document.getElementById('tbtn-beam');
  const tbtnForce = document.getElementById('tbtn-force');
  const tbtnRecall = document.getElementById('tbtn-recall');
  const tbtnOverdrive = document.getElementById('tbtn-overdrive');
  const tbtnAtomic = document.getElementById('tbtn-atomic');
  const tbtnWeapon = document.getElementById('tbtn-weapon');
  const tbtnWingman = document.getElementById('tbtn-wingman');
  const tbtnBot = document.getElementById('tbtn-bot');
  const hudDrawer = document.getElementById('hud-drawer');
  const btnWingman = document.getElementById('btn-wingman');
  const btnWeaponMode = document.getElementById('btn-weapon-mode');
  const btnSaveGame = document.getElementById('btn-save-game');
  const btnToggle3D = document.getElementById('btn-toggle-3d');
  const btnColorsHud = document.getElementById('btn-colors-hud');
  const btnMusicDialogHud = document.getElementById('btn-music-dialog-hud');
  const btnMusic = document.getElementById('btn-music');

  const beamModeLabel = document.getElementById('beam-mode-label');
  const beamFill = document.getElementById('beam-fill');
  const beamStatus = document.getElementById('beam-status');
  const btnModeBeam = document.getElementById('btn-mode-beam');
  const btnMute = document.getElementById('btn-mute');
  const btnPause = document.getElementById('btn-pause');

  const colorsDialog = document.getElementById('colors-dialog');
  const colorsPresetGrid = document.getElementById('colors-preset-grid');
  const colorHullInput = document.getElementById('color-hull');
  const colorAccentInput = document.getElementById('color-accent');
  const colorCanopyInput = document.getElementById('color-canopy');
  const toggle3DCheck = document.getElementById('toggle-3d-check');
  const btnApplyCustomColors = document.getElementById('btn-apply-custom-colors');

  const musicDialog = document.getElementById('music-dialog');
  const masterVolumeInput = document.getElementById('master-volume');
  const masterVolumeVal = document.getElementById('master-volume-val');
  const sfxVolumeInput = document.getElementById('sfx-volume');
  const sfxVolumeVal = document.getElementById('sfx-volume-val');
  const musicVolumeInput = document.getElementById('music-volume');
  const musicVolumeVal = document.getElementById('music-volume-val');
  const btnTestSound = document.getElementById('btn-test-sound');
  const btnBoostMax = document.getElementById('btn-boost-max');
  const musicFileInput = document.getElementById('music-file-input');
  const musicFileStatus = document.getElementById('music-file-status');
  const btnResetSynth = document.getElementById('btn-reset-synth');

  const upgradeDialog = document.getElementById('upgrade-dialog');
  const upgradeCardsGrid = document.getElementById('upgrade-cards-grid');
  const pauseSaveStatus = document.getElementById('pause-save-status');
  const btnPauseSave = document.getElementById('btn-pause-save');

  const stageBanner = document.getElementById('stage-banner');
  const stageBannerSub = document.getElementById('stage-banner-sub');
  const stageBannerTitle = document.getElementById('stage-banner-title');

  const bossBarWrap = document.getElementById('boss-bar-wrap');
  const bossNameEl = document.getElementById('boss-name');
  const bossHpPct = document.getElementById('boss-hp-pct');
  const bossFill = document.getElementById('boss-fill');

  const helpDialog = document.getElementById('help-dialog');
  const pauseDialog = document.getElementById('pause-dialog');
  const endDialog = document.getElementById('end-dialog');
  const endTitle = document.getElementById('end-title');
  const endCopy = document.getElementById('end-copy');
  const endScore = document.getElementById('end-score');
  const endStage = document.getElementById('end-stage');
  const endForce = document.getElementById('end-force');
  const endHighscore = document.getElementById('end-highscore');
  const btnEndContinue = document.getElementById('btn-end-continue');

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let prefersReducedMotion = reducedMotionQuery.matches;
  reducedMotionQuery.addEventListener('change', (e) => {
    prefersReducedMotion = e.matches;
  });

  // Fallback light-dismiss para <dialog closedby="any">
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, dialog); });
      dialog.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e, dialog)) dialog.close(); });
    }
  }

  const HIGHSCORE_KEY = 'rtype3_highscore_v1';
  const SAVE_KEY = 'rtype3_save_v1';
  const VISUAL_KEY = 'rtype3_visual_v1';
  let highScore = Number(localStorage.getItem(HIGHSCORE_KEY) || 0);
  menuHighscore.textContent = highScore.toLocaleString('pt-BR');

  function loadVisual() {
    try { return JSON.parse(localStorage.getItem(VISUAL_KEY) || '{}'); } catch { return {}; }
  }
  const savedVis = loadVisual();
  let render3D = savedVis.render3D !== undefined ? Boolean(savedVis.render3D) : true;
  let selectedSkin = savedVis.skin || 'cyan';
  let customColors = {
    useCustom: Boolean(savedVis.customColors?.useCustom),
    hull: savedVis.customColors?.hull || '#cbd5e1',
    accent: savedVis.customColors?.accent || '#38bdf8',
    canopy: savedVis.customColors?.canopy || '#0284c7'
  };
  function saveVisual() {
    try { localStorage.setItem(VISUAL_KEY, JSON.stringify({ render3D, skin: selectedSkin, customColors })); } catch {}
  }

  // Estado Global
  let state = 'menu'; // 'menu' | 'playing' | 'paused' | 'gameover' | 'victory'
  let selectedForce = 'round';
  let selectedShip = 'r90'; // 'r90' | 'shadow' | 'titan'
  const SHIP_CLASSES = {
    r90:      { name: 'R-90 RAGNAROK',     speedMult: 1.0,  dmgMult: 1.0,  fireRateMult: 1.0,  startArmor: 0, startShield: 1, startBits: 0, startPods: 1, startMissiles: false, maxLifeHp: 6 },
    shadow:   { name: 'R-99 SHADOW',       speedMult: 1.22, dmgMult: 0.96, fireRateMult: 1.14, startArmor: 0, startShield: 1, startBits: 0, startPods: 1, startMissiles: false, maxLifeHp: 5 },
    titan:    { name: 'R-100 TITAN',       speedMult: 0.92, dmgMult: 1.16, fireRateMult: 0.96, startArmor: 1, startShield: 2, startBits: 1, startPods: 1, startMissiles: false, maxLifeHp: 7 },
    valkyrie: { name: 'RX-200 VALKYRIE',   speedMult: 1.12, dmgMult: 1.08, fireRateMult: 1.08, startArmor: 1, startShield: 2, startBits: 1, startPods: 1, startMissiles: true,  maxLifeHp: 6 },
    nova:     { name: 'RX-300 HYPERION',   speedMult: 1.04, dmgMult: 1.24, fireRateMult: 1.02, startArmor: 1, startShield: 2, startBits: 1, startPods: 2, startMissiles: false, maxLifeHp: 7 },
    phantom:  { name: 'RX-999 PHANTOM',    speedMult: 1.28, dmgMult: 1.18, fireRateMult: 1.18, startArmor: 1, startShield: 2, startBits: 2, startPods: 1, startMissiles: true,  maxLifeHp: 6 }
  };
  const SYNERGIES = {
    'nova+cyclone':    { id: 'solar_cyclone',  name: '⚡ TEMPESTADE SOLAR CYCLONE', desc: 'Pods Cyclone encadeiam raios Tesla + +30% dano orbital!' },
    'valkyrie+shadow': { id: 'phantom_swarm',  name: '🚀 CHUVA DE MÍSSEIS FANTASMA', desc: 'Force Pods disparam +2 mísseis teleguiados extras!' },
    'phantom+cyclone': { id: 'quantum_vortex', name: '🌀 SINGULARIDADE QUÂNTICA', desc: 'Pods disparam lanças perfurantes + raio de bloqueio +45%!' },
    'titan+round':     { id: 'aegis_fortress', name: '🔥 FORTALEZA AEGIS SUPREMA', desc: 'Pods disparam tiros perfurantes gigantes + regenera Escudo!' },
    'shadow+shadow':   { id: 'twin_lightning', name: '⚡ RELÂMPAGO DUPLO STEALTH', desc: '+20% cadência extra + rajada crítica 2x a cada 3 tiros!' },
    'r90+round':       { id: 'ragnarok_legacy',name: '👑 LEGADO RAGNAROK', desc: '+20% dano geral + Wave Cannon carrega +45% mais rápido!' }
  };
  function getActiveSynergy() {
    return SYNERGIES[`${selectedShip}+${force.type}`] || null;
  }
  let synergyRegenTimer = 0;
  let cachedForcePods = [];
  let hudDirtyTimer = 0;
  let shotCounter = 0; // Contador de disparos para armas acumulativas exclusivas das naves!
  let maxLifeHp = 6; // Cada vida possui 5 a 7 pontos de casco antes de cair!
  let lifeHp = 6;
  let bitsCount = 0; // Até 2 Bits Orbitais Clássicos (bloqueiam tiros + atiram lasers!)
  let ecoDrones = 0; // Ecossistema vivo exclusivo de cada nave (0 -> 3 drones autônomos evolutivos!)
  let ecoXp = 0;
  let ecoFireCd = 0;
  let comboCount = 0;
  let comboTimer = 0;
  let maxCombo = 0;
  let overdriveMeter = 0; // 0..100
  let overdriveTimer = 0; // >0: modo Overdrive ativo (invulnerável + cadência turbo!)
  let runStats = { kills: 0, bosses: 0, subbosses: 0, damageDealt: 0, overdrives: 0, invaders: 0 };
  let gameMode = 'endless'; // 'normal' | 'endless' | 'advanced'
  let stageIndex = 0;
  let score = 0;
  let stageStartScore = 0;
  let lives = 3;
  let outerShield = 1;
  let shieldIntegrity = 100;
  let atoms = 3;
  let atomReserve = 0;
  let atomLives = 0;
  let atomAngle = 0;
  const MAX_ORBIT_ATOMS = 12;

  // Arsenal 10 Modos (Atalho F4)
  const WEAPON_MODES = {
    standard:     { label: '⚔️ Padrão', color: '#38bdf8' },
    tesla:        { label: '⚡ Arco Tesla', color: '#7dd3fc' },
    railgun:      { label: '🔫 Railgun', color: '#f43f5e' },
    swarm:        { label: '🚀 Enxame', color: '#facc15' },
    vortex:       { label: '🌀 Vórtice', color: '#c084fc' },
    spread:       { label: '🌟 Leque 5x', color: '#34d399' },
    homing_laser: { label: '🎯 Auto-Mira', color: '#fde047' },
    plasma_wave:  { label: '🌊 Onda Plasma', color: '#22d3ee' },
    nova_flak:    { label: '💥 Canhão Flak', color: '#fb923c' },
    bio_beam:     { label: '🧬 Bio-Laser', color: '#a3e635' }
  };
  const WEAPON_MODE_ORDER = ['standard', 'tesla', 'railgun', 'swarm', 'vortex', 'spread', 'homing_laser', 'plasma_wave', 'nova_flak', 'bio_beam'];
  let activeWeaponMode = 'standard';
  let bossReachedInStage = false; // Checkpoint do Chefão: se morrer no chefe, recomeça direto nele!

  // Obstáculos Sobe/Desce, Flashes de Luz Dinâmicos, Revestimentos da Nave e Mira Precisa
  let obstacles = [];
  let obstacleTimer = 4.2;
  let subbossSpawned = false;
  let invaderSpawned = false;
  let lightFlashes = [];
  let dayNightTime = 0; // Ciclo contínuo Ambiente Claro <-> Ambiente Escuro
  let scrollY = 0; // Deslocamento vertical (fases que sobem e descem!)
  let verticalMode = 'level'; // 'level' | 'up' | 'down'
  let verticalTimer = 11;
  let currentElement = 'none'; // 'none' | 'fire' | 'ice'
  let elementTimer = 14;
  // Eventos de Clima Espacial (Chuva de Meteoros, Tempestade Solar EMP, Poço Gravitacional)
  let spaceEvent = { type: 'none', timer: 16, activeTimer: 0, gx: W * 0.62, gy: H * 0.5, meteorCd: 0 };
  // Fase Bônus de Hiperespaço (a cada 3 fases)
  let isBonusStage = false;
  let bonusTimer = 0;
  let bonusDropCd = 0;
  let bonusReturnStage = 0;
  let currentAimAngle = 0;
  let currentAimTarget = null;

  // Segunda Nave Aliada Bot (Atalho F3) + Dois Modos de Bot ('off' | 'human' | 'pro', Atalho F2)
  const wingman = { active: false, x: 95, y: H * 0.35, vy: 0, fireCd: 0 };
  let botMode = 'off'; // 'off' | 'human' (teclado humano 8-direções + reflexo) | 'pro' (IA avançada)
  const humanBot = {
    reactTimer: 0,
    kUp: false, kDown: false, kLeft: false, kRight: false,
    kFire: true, kCharge: false,
    aimJitter: 0,
    chargeCycle: 3.5,
    chargeHold: 0,
    weaponSwapCd: 11,
    odDelay: 0.45
  };

  // Cartas Roguelike acumuláveis
  let perks = { dmgMult: 1.0, fireRateMult: 1.0, wingmanTurbo: 0, scoreMult: 1.0 };
  let pendingCards = [];
  let pendingNextStage = 0;
  let teslaBeams = [];
  let scrollX = 0;
  let stageTimer = 0;
  let bannerTimer = 0;
  let spawnTimer = 0;
  let carrierTimer = 11;
  let shakeTime = 0;
  let boss = null;
  let stageClearTimer = 0;

  // Controles Touch de Alta Precisão (Android APK / Tablet / Tela de Toque)
  const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  let touchUiMode = isTouchDevice ? 'on' : 'off'; // 'on' | 'off'
  let touchAutoFire = isTouchDevice;
  const touchDrag = { active: false, pointerId: null, originX: 0, originY: 0, lastX: 0, lastY: 0 };

  function syncTouchUI() {
    if (!touchControls) return;
    const show = touchUiMode === 'on' && state === 'playing';
    touchControls.hidden = !show;
    if (btnToggleTouch) {
      btnToggleTouch.textContent = touchUiMode === 'on' ? '📱 Touch: ON' : '📱 Touch: OFF';
      btnToggleTouch.classList.toggle('active', touchUiMode === 'on');
    }
    if (tbtnFire) tbtnFire.classList.toggle('active', touchAutoFire);
  }

  function toggleFullscreenMode() {
    const docEl = document.documentElement;
    if (!document.fullscreenElement) {
      docEl.requestFullscreen?.().then(() => {
        screen.orientation?.lock?.('landscape').catch(() => {});
      }).catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  // Entradas
  const keys = {
    up: false,
    down: false,
    left: false,
    right: false,
    fire: false,   // Z: tiro contínuo sem acumular
    charge: false  // Espaço: acumula e dispara o Wave Cannon
  };

  function resetKeys() {
    keys.up = keys.down = keys.left = keys.right = keys.fire = keys.charge = false;
  }

  // Nave do Jogador: R-90 Ragnarok
  const player = {
    x: 130,
    y: H / 2,
    vy: 0,
    speedLevel: 2,
    armorTier: 0, // Revestimento da nave (0..4): Titânio, Aço Plasma, Carbono Quântico, Aegis
    invuln: 0,
    fireCooldown: 0,
    missileCooldown: 0,
    hasMissiles: false,
    beamMode: 'mega', // 'mega' | 'hyper'
    charge: 0, // 0..1
    hyperTimer: 0,
    overheatTimer: 0
  };

  // Force Pods Autônomos (Frente + Trás + Extra): C/Shift lança à frente para caçar por toda a tela; P chama de volta!
  const force = {
    active: true,
    type: 'round',
    attached: 'front', // 'front' (acoplados Frente + Trás) | 'free' (Caçadores Autônomos por toda a tela!)
    x: 170,
    y: H / 2,
    vx: 0,
    vy: 0,
    spin: 0,
    orbitAngle: 0,
    weapon: 'none', // 'none' | 'red' | 'blue' | 'yellow'
    level: 1,
    podLevel: 1,
    podXp: 0,
    podCount: 3, // 3 Armas Force Caçadoras à frente + 3 Clones Orbitais ao redor da nave!
    fireCooldown: 0
  };
  // Posições independentes dos 3 Pods Caçadores Autônomos (voam por toda a tela!)
  const hunterPods = [
    { x: 170, y: H / 2 },
    { x: 90,  y: H / 2 },
    { x: 130, y: H / 2 - 44 }
  ];

  function getAllForcePods() {
    const pods = [];
    // 1. Os 3 Pods Principais (Acoplados Frente/Trás/Topo ou Caçando à frente por toda a tela!)
    for (let p = 0; p < 3; p++) {
      const hp = hunterPods[p] || { x: force.x, y: force.y };
      pods.push({
        x: p === 0 ? force.x : hp.x,
        y: p === 0 ? force.y : hp.y,
        type: force.type,
        spin: force.spin + p * 1.4,
        podIndex: p,
        podLevel: force.podLevel || 1,
        isClone: false
      });
    }
    // 2. Quando os 3 Pods estão à frente caçando, 3 CLONES HOLOGRÁFICOS orbitam 360° ao redor da sua nave!
    if (force.attached === 'free') {
      const orbitRx = 62 + (force.podLevel || 1) * 2.5;
      const orbitRy = 48 + (force.podLevel || 1) * 2;
      for (let c = 0; c < 3; c++) {
        const ang = (force.orbitAngle || 0) * 1.15 + (c * Math.PI * 2) / 3;
        pods.push({
          x: Math.max(24, Math.min(W - 24, player.x + Math.cos(ang) * orbitRx)),
          y: Math.max(ceilingY() + 14, Math.min(floorY() - 14, player.y + Math.sin(ang) * orbitRy)),
          type: force.type,
          spin: -force.spin + c * 1.2,
          podIndex: c,
          podLevel: force.podLevel || 1,
          isClone: true
        });
      }
    }
    return pods;
  }

  function getShipForm() {
    const powerRank = stageIndex + 1 + Math.floor(score / 3200) + (player.armorTier || 0) + Math.floor((force.podLevel || 1) / 2);
    return Math.max(1, Math.min(8, Math.ceil(powerRank / 2)));
  }

  // Índice dinâmico de Poder de Fogo do Jogador (1.0 no início -> ~12x+ no endgame)
  function getPlayerPowerIndex() {
    const sForm = getShipForm();
    const beamCount = sForm >= 7 ? 5 : sForm >= 5 ? 4 : sForm >= 3 ? 3 : sForm >= 2 ? 2 : 1;
    const baseDmgRatio = (10 + (sForm - 1) * 2.5) / 10;
    const armorMult = 1 + (player.armorTier || 0) * 0.15;
    const perkMult = (perks.dmgMult || 1.0) * (perks.fireRateMult || 1.0);
    const podBonus = sForm >= 4 ? 0.42 : sForm >= 2 ? 0.2 : 0;
    const forceBonus = force.active ? (0.22 + ((force.podLevel || 1) - 1) * 0.12 + ((force.podCount || 1) - 1) * 0.25) : 0;
    const wingmanBonus = wingman.active ? (0.4 + (perks.wingmanTurbo || 0) * 0.12) : 0;
    const missileBonus = player.hasMissiles ? 0.15 : 0;
    const rawPower = (beamCount * 0.62 + 0.38) * baseDmgRatio * armorMult * perkMult * (1 + podBonus + forceBonus + wingmanBonus + missileBonus);
    return Math.max(1.0, rawPower);
  }

  // Escala a resistência dos inimigos + Evolução por Era a cada 10 fases!
  function scaleEnemyHp(baseHp, tier = 'medium') {
    const pwr = getPlayerPowerIndex();
    const expMap = { small: 0.45, medium: 0.60, heavy: 0.68, subboss: 0.72, boss: 0.76 };
    const exp = expMap[tier] || 0.60;
    const tier10 = Math.floor(stageIndex / 10); // Nova Era de criaturas/chefes mais fortes a cada 10 fases!
    const eraMult = 1 + tier10 * (tier === 'boss' ? 0.42 : 0.35);
    const stageMult = 1 + (stageIndex % 10) * 0.06;
    const enemyBoost = tier === 'boss' ? 1.0 : 1.42; // Inimigos à frente mais resistentes contra Pods Caçadores!
    return Math.max(6, Math.round(baseHp * enemyBoost * Math.pow(pwr, exp) * stageMult * eraMult));
  }

  function addLightFlash(x, y, radius, color) {
    if (lightFlashes.length > 8) lightFlashes.shift();
    lightFlashes.push({ x, y, r: radius, color, life: 0.22, maxLife: 0.22 });
  }

  function spawnObstaclePattern() {
    const top = ceilingY();
    const bot = floorY();
    const playable = bot - top;
    const roll = Math.random();
    const w = 52 + Math.floor(Math.random() * 26);

    if (roll < 0.17) {
      // 1. CAVERNA COMPRIDA SINUOSA (10 a 14 módulos contínuos com passagem 100% garantida!)
      const segs = 10 + Math.min(4, stageIndex);
      const segW = 66;
      const gap = Math.max(158, 192 - stageIndex * 3);
      const climbDir = verticalMode === 'up' ? -1 : verticalMode === 'down' ? 1 : (Math.random() < 0.5 ? -1 : 1);
      let centerY = climbDir < 0 ? bot - gap * 0.62 - 22 : top + gap * 0.62 + 22;
      for (let s = 0; s < segs; s++) {
        const rawStep = climbDir * 14 + Math.sin(s * 0.65 + stageIndex) * 18;
        const step = Math.max(-26, Math.min(26, rawStep));
        centerY += step;
        centerY = Math.max(top + gap * 0.55 + 14, Math.min(bot - gap * 0.55 - 14, centerY));
        const topH = Math.max(18, centerY - gap * 0.5 - top);
        const botY = centerY + gap * 0.5;
        const botH = Math.max(18, bot - botY);
        const ox = W + 40 + s * segW;
        obstacles.push({ x: ox, y: top, w: segW + 2, h: topH, fromTop: true, kind: 'cave', destructible: false, hp: 9999, hitFlash: 0 });
        obstacles.push({ x: ox, y: botY, w: segW + 2, h: botH, fromTop: false, kind: 'cave', destructible: false, hp: 9999, hitFlash: 0 });
      }
      return (segs * segW + 240) / 145;
    } else if (roll < 0.32) {
      // 2. LABIRINTO DUPLO BIFURCADO (ilha central cria 2 rotas: superior e inferior, com bônus dentro!)
      const segs = 8;
      const segW = 74;
      const laneGap = Math.max(128, Math.round((playable - 120) * 0.5));
      const islandH = Math.max(58, Math.min(96, playable - laneGap * 2 - 36));
      const islandY = top + (playable - islandH) * 0.5;
      for (let s = 0; s < segs; s++) {
        const ox = W + 40 + s * segW;
        const borderH = s === 0 || s === segs - 1 ? 26 : 36;
        obstacles.push({ x: ox, y: top, w: segW + 2, h: borderH, fromTop: true, kind: 'tech_tunnel', destructible: false, hp: 9999, hitFlash: 0 });
        obstacles.push({ x: ox, y: bot - borderH, w: segW + 2, h: borderH, fromTop: false, kind: 'tech_tunnel', destructible: false, hp: 9999, hitFlash: 0 });
        if (s >= 1 && s <= segs - 2) {
          const shift = Math.sin(s * 0.9) * 18;
          obstacles.push({ x: ox, y: islandY + shift, w: segW + 2, h: islandH, fromTop: false, kind: 'labyrinth_wall', destructible: false, hp: 9999, hitFlash: 0 });
        }
        // Barreira destrutível com recompensa em uma das rotas no meio do labirinto!
        if (s === 4) {
          const upper = Math.random() < 0.5;
          const by = upper ? top + borderH + 6 : islandY + islandH + 14;
          const bh = Math.max(46, Math.min(95, upper ? (islandY - top - borderH - 18) : (bot - borderH - (islandY + islandH) - 22)));
          obstacles.push({ x: ox + 16, y: by, w: 36, h: bh, fromTop: false, kind: 'destructible', destructible: true, hp: scaleEnemyHp(65, 'medium'), hitFlash: 0 });
        }
      }
      return (segs * segW + 240) / 145;
    } else if (roll < 0.46) {
      // 3. TÚNEL METÁLICO ORBITAL PRESSURIZADO (com porta blindada automática na saída!)
      const segs = 9;
      const segW = 68;
      const gap = Math.max(156, 186 - stageIndex * 3);
      let centerY = top + playable * (0.36 + Math.random() * 0.28);
      for (let s = 0; s < segs; s++) {
        centerY += Math.max(-22, Math.min(22, Math.sin(s * 0.55) * 24));
        centerY = Math.max(top + gap * 0.55 + 16, Math.min(bot - gap * 0.55 - 16, centerY));
        const ox = W + 40 + s * segW;
        obstacles.push({ x: ox, y: top, w: segW + 2, h: Math.max(20, centerY - gap * 0.5 - top), fromTop: true, kind: 'tech_tunnel', destructible: false, hp: 9999, hitFlash: 0 });
        obstacles.push({ x: ox, y: centerY + gap * 0.5, w: segW + 2, h: Math.max(20, bot - (centerY + gap * 0.5)), fromTop: false, kind: 'tech_tunnel', destructible: false, hp: 9999, hitFlash: 0 });
      }
      // Porta blindada que abre e fecha na saída do túnel
      const exitX = W + 40 + segs * segW + 18;
      const half = playable * 0.5;
      const phase = Math.random() * Math.PI * 2;
      obstacles.push({ x: exitX, y: top, w: 32, h: half, maxH: half, topEdge: top, botEdge: bot, fromTop: true, kind: 'blast_door', doorPhase: phase, openRatio: 0.6, destructible: false, hp: 9999, hitFlash: 0 });
      obstacles.push({ x: exitX, y: top + half, w: 32, h: half, maxH: half, topEdge: top, botEdge: bot, fromTop: false, kind: 'blast_door', doorPhase: phase, openRatio: 0.6, destructible: false, hp: 9999, hitFlash: 0 });
      return ((segs + 1) * segW + 260) / 145;
    } else if (roll < 0.58) {
      // 4. DESFILADEIRO EM ESCADA ZIGUE-ZAGUE (sobe -> platô -> desce radicalmente!)
      const segs = 12;
      const segW = 64;
      const gap = Math.max(162, 194 - stageIndex * 3);
      let centerY = bot - gap * 0.62 - 18;
      for (let s = 0; s < segs; s++) {
        const step = s < 4 ? -24 : s < 7 ? 0 : 24;
        centerY = Math.max(top + gap * 0.55 + 16, Math.min(bot - gap * 0.55 - 16, centerY + step));
        const ox = W + 40 + s * segW;
        obstacles.push({ x: ox, y: top, w: segW + 2, h: Math.max(18, centerY - gap * 0.5 - top), fromTop: true, kind: 'cave', destructible: false, hp: 9999, hitFlash: 0 });
        obstacles.push({ x: ox, y: centerY + gap * 0.5, w: segW + 2, h: Math.max(18, bot - (centerY + gap * 0.5)), fromTop: false, kind: 'cave', destructible: false, hp: 9999, hitFlash: 0 });
      }
      return (segs * segW + 240) / 145;
    } else if (roll < 0.68) {
      // 5. CAMPO DE ASTEROIDES ROCHOSOS SÓLIDOS (5 a 7 asteroides grandes destrutíveis!)
      const count = 5 + Math.min(2, Math.floor(stageIndex / 2));
      for (let a = 0; a < count; a++) {
        const sz = 44 + Math.floor(Math.random() * 20);
        const ay = top + 28 + Math.random() * Math.max(40, playable - sz - 56);
        obstacles.push({
          x: W + 40 + a * 86, y: ay, w: sz, h: sz,
          fromTop: false, kind: 'asteroid', destructible: true,
          hp: scaleEnemyHp(58, 'medium'), hitFlash: 0
        });
      }
      return (count * 86 + 220) / 145;
    } else if (roll < 0.75) {
      // 6. PORTAS BLINDADAS QUE ABREM E FECHAM (duas folhas sincronizadas!)
      const half = playable * 0.5;
      const phase = Math.random() * Math.PI * 2;
      obstacles.push({
        x: W + 40, y: top, w: 34, h: half, maxH: half, topEdge: top, botEdge: bot,
        fromTop: true, kind: 'blast_door', doorPhase: phase, openRatio: 0.5, destructible: false, hp: 9999, hitFlash: 0
      });
      obstacles.push({
        x: W + 40, y: top + half, w: 34, h: half, maxH: half, topEdge: top, botEdge: bot,
        fromTop: false, kind: 'blast_door', doorPhase: phase, openRatio: 0.5, destructible: false, hp: 9999, hitFlash: 0
      });
    } else if (roll < 0.81) {
      // 7. CANHÃO DE LASER FIXO (destrutível! Carrega mira amarela e dispara feixe contínuo!)
      const fromTop = Math.random() < 0.5;
      obstacles.push({
        x: W + 40, y: fromTop ? top : bot - 34, w: 42, h: 34,
        fromTop, kind: 'laser_cannon', cannonTimer: Math.random() * 1.4,
        charging: false, firing: false, beamLen: Math.round((playable - 34) * 0.82),
        destructible: true, hp: scaleEnemyHp(80, 'heavy'), hitFlash: 0
      });
    } else if (roll < 0.86) {
      // 8. SERRA CIRCULAR ORBITAL (gira e oscila na vertical!)
      const baseY = top + playable * 0.5 - 24;
      obstacles.push({
        x: W + 40, y: baseY, baseY, w: 48, h: 48,
        fromTop: false, kind: 'saw_blade', sawPhase: Math.random() * Math.PI * 2,
        sawAmp: Math.round(playable * 0.32), destructible: false, hp: 9999, hitFlash: 0
      });
    } else if (roll < 0.91) {
      // 9. CAMPO DE MINAS ESPINHOSAS FLUTUANTES (2 a 3 minas destrutíveis — letais se colidir!)
      const count = 2 + (stageIndex >= 2 ? 1 : 0);
      for (let m = 0; m < count; m++) {
        const my = top + 44 + ((playable - 88) * (m + 0.5)) / count + (Math.random() - 0.5) * 26;
        obstacles.push({
          x: W + 40 + m * 58, y: my - 18, w: 36, h: 36,
          fromTop: false, kind: 'spike_mine', destructible: true,
          hp: scaleEnemyHp(45, 'medium'), hitFlash: 0
        });
      }
      return 3.4;
    } else if (roll < 0.95) {
      // 10. PISTÃO / PRENSA MÓVEL (sobe e desce ritmicamente!)
      const fromTop = Math.random() < 0.5;
      const baseH = Math.round(playable * 0.36);
      obstacles.push({
        x: W + 40,
        y: fromTop ? top : bot - baseH,
        baseY: fromTop ? top : bot - baseH,
        w: 48,
        h: baseH,
        fromTop,
        kind: 'piston',
        pistonPhase: Math.random() * Math.PI * 2,
        pistonAmp: Math.round(playable * 0.16),
        destructible: false,
        hp: 9999,
        hitFlash: 0
      });
    } else if (roll < 0.98 && stageIndex >= 1) {
      // 11. BARREIRA LASER PULSANTE (liga e desliga em ciclos com aviso!)
      obstacles.push({
        x: W + 40,
        y: top,
        w: 26,
        h: playable,
        fromTop: true,
        kind: 'laser_gate',
        laserTimer: Math.random() * 2.5,
        laserOn: false,
        laserWarn: false,
        destructible: false,
        hp: 9999,
        hitFlash: 0
      });
    } else {
      // 12. Pilar clássico de Teto ou Chão (obriga a subir ou descer)
      const fromTop = Math.random() < 0.5;
      const h = Math.round(playable * (0.42 + Math.random() * 0.16));
      obstacles.push({ x: W + 40, y: fromTop ? top : bot - h, w, h, fromTop, kind: 'pillar', destructible: false, hp: 9999, hitFlash: 0 });
    }
  }

  function spawnSnakeEnemy(segCount = 7) {
    const minY = ceilingY() + 65;
    const maxY = floorY() - 65;
    const startY = minY + Math.random() * (maxY - minY);
    const segs = [];
    for (let s = 0; s < segCount; s++) {
      segs.push({ x: W + 45 + s * 19, y: startY });
    }
    const hp = scaleEnemyHp(110, 'heavy');
    enemies.push({
      type: 'snake',
      x: W + 45,
      y: startY,
      baseY: startY,
      vx: -(148 + stageIndex * 10),
      phase: Math.random() * 6,
      segments: segs,
      hp,
      maxHp: hp,
      radius: 18,
      r: 18,
      color: '#38bdf8',
      score: 540,
      fireCd: 1.35
    });
  }

  function spawnMidBoss() {
    const SUBBOSS_NAMES = [
      'SENTINELA MECÂNICA', 'SERPENTE ORBITAL ALFA', 'TORRE CRIOGÊNICA',
      'ESMAGADOR DE MAGMA', 'GUARDIÃO DIMENSIONAL', 'PRETORIANO BYDO'
    ];
    const name = SUBBOSS_NAMES[stageIndex % SUBBOSS_NAMES.length];
    const hp = scaleEnemyHp(320, 'subboss');
    enemies.push({
      type: 'subboss',
      name,
      x: W + 65,
      targetX: W - 165,
      y: H * 0.5,
      vx: -90,
      phase: 0,
      hp,
      maxHp: hp,
      radius: 36,
      r: 36,
      color: '#f97316',
      score: 1800 + stageIndex * 350,
      fireCd: 1.1,
      drop: 'armor'
    });
    AudioFX.playBossAlert();
    showBanner('⚠️ ALERTA DE SUBCHEFE!', name, true);
  }

  function spawnSecretInvader() {
    const hp = scaleEnemyHp(210, 'heavy');
    enemies.push({
      type: 'invader',
      name: 'CAÇADOR SECRETO X-09',
      x: W + 55,
      targetX: W - 190,
      y: H * 0.5,
      vx: -140,
      phase: 0,
      hp,
      maxHp: hp,
      escapeTimer: 18,
      maxEscape: 18,
      radius: 26,
      r: 26,
      color: '#fde047',
      score: 3000,
      fireCd: 1.15
    });
    AudioFX.playBossAlert();
    showBanner('⚡ INVASOR ESPACIAL SECRETO!', 'CAÇADOR X-09 • ABATA ANTES QUE FUJA!', true);
  }

  function addAtoms(amount) {
    if (amount <= 0) return;
    let rem = amount;
    if (atoms < MAX_ORBIT_ATOMS) {
      const add = Math.min(MAX_ORBIT_ATOMS - atoms, rem);
      atoms += add;
      rem -= add;
    }
    if (rem > 0) {
      atomReserve += rem;
      while (atomReserve >= MAX_ORBIT_ATOMS) {
        atomReserve -= MAX_ORBIT_ATOMS;
        atomLives++;
        AudioFX.playPowerUp();
        spawnPopup(player.x, player.y - 36, `☢️ +1 VIDA ATÔMICA! (${atomLives})`, '#bef264');
      }
    }
  }

  // Explosão de Escudo: quando 1 escudo é quebrado, limpa TODOS os tiros inimigos e explode inimigos da tela!
  function triggerShieldNova() {
    shockwaves.push({ x: player.x, y: player.y, r: 18, maxR: 980, color: '#38f2ff', alpha: 1 });
    addLightFlash(player.x, player.y, 320, '#38f2ff');
    AudioFX.playExplosion(true);
    if (!prefersReducedMotion) shakeTime = 0.32;
    for (const eb of enemyBullets) {
      if (Math.random() < 0.35) spawnExplosion(eb.x, eb.y, '#38f2ff', 3);
    }
    enemyBullets = [];
    for (const e of enemies) {
      e.hp -= 55 + stageIndex * 18;
      e.hitFlash = 0.25;
    }
    if (boss) {
      boss.hp = Math.max(1, boss.hp - 75);
      boss.hitFlash = 0.2;
    }
    spawnPopup(player.x, player.y - 36, '🛡️💥 EXPLOSÃO DE ESCUDO! TELA LIMPA!', '#38f2ff');
  }

  // Onda / Explosão Atômica: limpa tiros, causa dano massivo e VAPORIZA ATÉ AS BARREIRAS/OBSTÁCULOS!
  function emitRadioactiveWave(vaporizeBarriers = false) {
    const power = atoms + atomLives * 12 + atomReserve;
    if (power <= 0 && !vaporizeBarriers) return;
    const isAtomic = vaporizeBarriers || power >= 12;
    const rad = isAtomic ? 1050 : Math.min(540, 200 + power * 8);
    shockwaves.push({ x: player.x, y: player.y, r: 20, maxR: rad, color: isAtomic ? '#a3e635' : '#38f2ff', alpha: 1 });
    addLightFlash(player.x, player.y, isAtomic ? 360 : 180, isAtomic ? '#a3e635' : '#38f2ff');

    enemyBullets = isAtomic ? [] : enemyBullets.filter((eb) => Math.hypot(eb.x - player.x, eb.y - player.y) > rad);
    for (const e of enemies) {
      if (isAtomic || Math.hypot(e.x - player.x, e.y - player.y) <= rad) {
        e.hp -= isAtomic ? (135 + Math.min(180, power * 5)) : (18 + Math.min(45, power));
        e.hitFlash = 0.25;
      }
    }
    if (isAtomic && boss) {
      boss.hp = Math.max(1, boss.hp - (120 + Math.min(140, power * 4)));
      boss.hitFlash = 0.22;
    }
    // Atômico limpa ATÉ AS BARREIRAS E OBSTÁCULOS DA TELA!
    if (isAtomic && obstacles.length > 0) {
      let cleared = 0;
      for (let i = obstacles.length - 1; i >= 0; i--) {
        const ob = obstacles[i];
        const cx = ob.x + ob.w * 0.5;
        const cy = ob.y + ob.h * 0.5;
        if (ob.kind !== 'cave' || Math.hypot(cx - player.x, cy - player.y) < 520) {
          spawnExplosion(cx, cy, '#bef264', 14);
          obstacles.splice(i, 1);
          cleared++;
        }
      }
      if (cleared > 0) {
        spawnPopup(player.x, player.y - 52, `☢️💥 ATÔMICO VAPORIZOU ${cleared} BARREIRAS!`, '#bef264');
      }
    }
  }

  function triggerManualAtomicBomb() {
    if (state !== 'playing') return;
    if (atomLives > 0) {
      atomLives--;
    } else if (atoms >= 6) {
      atoms -= 6;
    } else {
      spawnPopup(player.x, player.y - 30, '☢️ PRECISA 6 ÁTOMOS OU 1 VIDA ATÔMICA (Q)', '#94a3b8');
      return;
    }
    AudioFX.playExplosion(true);
    if (!prefersReducedMotion) shakeTime = 0.45;
    emitRadioactiveWave(true);
    updateHUD();
  }

  function addForcePodXP(amount) {
    force.podXp = (force.podXp || 0) + amount;
    if (force.podLevel < 8 && force.podXp >= force.podLevel * 16) {
      force.podXp -= force.podLevel * 16;
      force.podLevel++;
      AudioFX.playPowerUp();
      spawnPopup(force.x, force.y - 24, `⚡ FORCE POD NV ${force.podLevel}!`, FORCE_TYPES[force.type].color);
      updateHUD();
    }
  }

  function saveGameState(silent = false) {
    if (state !== 'playing' && state !== 'paused') return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        stageIndex, score, lives, gameMode, selectedForce, activeWeaponMode,
        outerShield, shieldIntegrity, atoms, atomReserve, atomLives,
        speedLevel: player.speedLevel, hasMissiles: player.hasMissiles, beamMode: player.beamMode,
        forceWeapon: force.weapon, forceLevel: force.level, podLevel: force.podLevel, podXp: force.podXp, podCount: force.podCount,
        wingmanActive: wingman.active, perks
      }));
      refreshSavedButton();
      if (!silent) {
        AudioFX.playPowerUp();
        spawnPopup(player.x, player.y - 40, `💾 SALVO — FASE ${String(stageIndex + 1).padStart(2, '0')}!`, '#34d399');
        if (pauseSaveStatus) pauseSaveStatus.textContent = `Jogo salvo na Fase ${String(stageIndex + 1).padStart(2, '0')} (${score.toLocaleString('pt-BR')} pts).`;
      }
    } catch {}
  }

  function loadSavedMeta() {
    try { return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch { return null; }
  }

  function refreshSavedButton() {
    if (!btnContinueSaved) return;
    const sv = loadSavedMeta();
    if (sv && typeof sv.stageIndex === 'number') {
      btnContinueSaved.hidden = false;
      btnContinueSaved.textContent = `▶ Continuar Salvo (Fase ${String(sv.stageIndex + 1).padStart(2, '0')} • ${Number(sv.score || 0).toLocaleString('pt-BR')} pts)`;
    } else {
      btnContinueSaved.hidden = true;
    }
  }

  function resumeSavedGame() {
    const sv = loadSavedMeta();
    if (!sv) { startCampaign(0); return; }
    gameMode = sv.gameMode || 'endless';
    selectedForce = sv.selectedForce || 'round';
    activeWeaponMode = WEAPON_MODES[sv.activeWeaponMode] ? sv.activeWeaponMode : 'standard';
    score = Number(sv.score || 0);
    stageStartScore = score;
    lives = Math.max(1, Number(sv.lives || 3));
    const scRes = SHIP_CLASSES[selectedShip] || SHIP_CLASSES.r90;
    maxLifeHp = scRes.maxLifeHp || 6;
    lifeHp = maxLifeHp;
    outerShield = Number(sv.outerShield ?? 1);
    shieldIntegrity = Number(sv.shieldIntegrity ?? 100);
    atoms = Math.min(MAX_ORBIT_ATOMS, Number(sv.atoms ?? 3));
    atomReserve = Number(sv.atomReserve || 0);
    atomLives = Number(sv.atomLives || 0);
    player.speedLevel = Number(sv.speedLevel || 2);
    player.hasMissiles = Boolean(sv.hasMissiles);
    player.beamMode = sv.beamMode || 'mega';
    force.type = selectedForce;
    force.weapon = sv.forceWeapon || 'none';
    force.level = Number(sv.forceLevel || 1);
    force.podLevel = Number(sv.podLevel || 1);
    force.podXp = Number(sv.podXp || 0);
    force.podCount = Math.max(1, Math.min(3, Number(sv.podCount || 1)));
    wingman.active = Boolean(sv.wingmanActive);
    perks = { dmgMult: 1, fireRateMult: 1, wingmanTurbo: 0, scoreMult: 1, ...(sv.perks || {}) };
    menuOverlay.hidden = true;
    state = 'playing';
    loadStage(Number(sv.stageIndex || 0));
  }

  const ROGUELIKE_CARDS = [
    { icon: '🔥', title: 'Canhões Overdrive', desc: '+25% de dano em todos os tiros da R-90.', apply: () => { perks.dmgMult += 0.25; } },
    { icon: '⚡', title: 'Cadência Turbo', desc: '+20% velocidade de disparo contínuo.', apply: () => { perks.fireRateMult += 0.2; } },
    { icon: '🤖', title: 'Bot Aliada Turbo', desc: 'Ativa/turbina a Nave Aliada Bot (+30% cadência).', apply: () => { wingman.active = true; perks.wingmanTurbo++; } },
    { icon: '🛡️', title: 'Blindagem Extra', desc: '+2 Escudos de Proteção e integridade 100%.', apply: () => { outerShield += 2; shieldIntegrity = 100; } },
    { icon: '☢️', title: 'Forja Atômica', desc: '+4 Átomos 360° (acumula Vidas Atômicas!).', apply: () => { addAtoms(4); } },
    { icon: '💎', title: 'Multiplicador Cósmico', desc: '+25% em todos os pontos ganhos.', apply: () => { perks.scoreMult += 0.25; } },
    { icon: '🟠', title: 'Evolução Force Pod', desc: '+1 Force Pod Orbital (até 3) ou +1 Nível do Pod!', apply: () => { if ((force.podCount || 1) < 3) force.podCount++; else if (force.podLevel < 8) force.podLevel++; } },
    { icon: '▲', title: 'Vida Extra R-90', desc: '+1 Vida extra imediata para a campanha.', apply: () => { lives++; } }
  ];

  function openUpgradeDialog(nextIdx) {
    if (!upgradeDialog || !upgradeCardsGrid) { loadStage(nextIdx); return; }
    resetKeys();
    state = 'paused';
    pendingNextStage = nextIdx;
    pendingCards = ROGUELIKE_CARDS.slice().sort(() => Math.random() - 0.5).slice(0, 3);
    upgradeCardsGrid.innerHTML = '';
    pendingCards.forEach((c, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'upgrade-card';
      btn.innerHTML = `<div class="upgrade-card-title">[${idx + 1}] ${c.icon} ${c.title}</div><div class="upgrade-card-desc">${c.desc}</div>`;
      btn.addEventListener('click', () => pickUpgradeCard(idx));
      upgradeCardsGrid.appendChild(btn);
    });
    upgradeDialog.showModal();
    if (botMode !== 'off') {
      setTimeout(() => {
        if (botMode !== 'off' && state === 'paused' && pendingCards.length > 0 && upgradeDialog.open) {
          pickUpgradeCard(0);
        }
      }, botMode === 'human' ? 2800 : 1800);
    }
  }

  function pickUpgradeCard(idx) {
    const c = pendingCards[idx];
    if (!c) return;
    c.apply();
    if (upgradeDialog.open) upgradeDialog.close();
    state = 'playing';
    AudioFX.playPowerUp();
    spawnPopup(player.x, player.y - 44, `${c.icon} ${c.title.toUpperCase()}!`, '#fde047');
    const nxt = pendingNextStage;
    pendingCards = [];
    // A cada 3 fases concluídas, entra na Fase Bônus de Hiperespaço antes da próxima fase!
    if (nxt > 0 && nxt % 3 === 0) {
      startBonusStage(nxt);
    } else {
      loadStage(nxt);
    }
  }

  let bullets = [];
  let enemyBullets = [];
  let enemies = [];
  let powerups = [];
  let particles = [];
  let shockwaves = [];
  let popups = [];
  let stars = [];
  let animTime = 0;

  function initStars() {
    SpaceBG?.init(W, H);
    stars = [];
    for (let i = 0; i < 95; i++) {
      const depth = Math.random();
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        size: depth < 0.6 ? 1.5 : 2.5,
        speed: 35 + depth * 130,
        alpha: 0.3 + depth * 0.65
      });
    }
  }

  function currentStage() {
    return typeof getStage === 'function' ? getStage(stageIndex) : (STAGES[stageIndex] || STAGES[0]);
  }

  function ceilingY() {
    return currentStage().hasCeiling ? 34 : 10;
  }

  function floorY() {
    return currentStage().hasCeiling ? H - 34 : H - 10;
  }

  function startCampaign(startStage = 0) {
    const sc = SHIP_CLASSES[selectedShip] || SHIP_CLASSES.r90;
    stageIndex = startStage;
    score = startStage === 0 ? 0 : score;
    stageStartScore = score;
    lives = 3;
    maxLifeHp = sc.maxLifeHp || 6;
    lifeHp = maxLifeHp;
    outerShield = sc.startShield;
    shieldIntegrity = 100;
    atoms = 3;
    atomReserve = 0;
    atomLives = 0;
    bitsCount = sc.startBits;
    ecoDrones = 0;
    ecoXp = 0;
    ecoFireCd = 0;
    comboCount = 0;
    comboTimer = 0;
    maxCombo = 0;
    overdriveMeter = 0;
    overdriveTimer = 0;
    runStats = { kills: 0, bosses: 0, subbosses: 0, damageDealt: 0, overdrives: 0, invaders: 0 };
    perks = { dmgMult: 1, fireRateMult: 1, wingmanTurbo: 0, scoreMult: 1 };
    wingman.active = false;
    player.speedLevel = 2;
    player.armorTier = sc.startArmor;
    player.hasMissiles = Boolean(sc.startMissiles);
    player.beamMode = 'mega';
    player.charge = 0;
    player.hyperTimer = 0;
    player.overheatTimer = 0;
    shotCounter = 0;

    force.type = selectedForce;
    force.weapon = 'none';
    force.level = 1;
    force.podLevel = 1;
    force.podXp = 0;
    force.podCount = 3;
    bossReachedInStage = false;

    menuOverlay.hidden = true;
    state = 'playing';
    syncTouchUI();
    loadStage(stageIndex, false);
  }

  function loadStage(idx, startAtBoss = false) {
    if (idx !== stageIndex) bossReachedInStage = false;
    // Retorno de pontos em Átomos + Escudo ao avançar de fase!
    if (idx > 0 && score > stageStartScore) {
      const earned = score - stageStartScore;
      const bAtoms = Math.max(1, Math.min(8, Math.floor(earned / 1200)));
      const bShield = earned >= 3000 ? 2 : 1;
      addAtoms(bAtoms);
      outerShield += bShield;
      shieldIntegrity = 100;
      lifeHp = Math.min(maxLifeHp, lifeHp + 2);
    }
    // Ganha os 2 Force Pods orbitais extras um por um no decorrer das fases (Fase 2 e Fase 4)!
    if (idx >= 1 && (force.podCount || 1) < 2) {
      force.podCount = 2;
      spawnPopup(player.x, player.y - 44, '🟠 +1 FORCE POD ORBITAL DESBLOQUEADO! (2/3)', '#facc15');
    } else if (idx >= 3 && (force.podCount || 1) < 3) {
      force.podCount = 3;
      spawnPopup(player.x, player.y - 44, '🟠 +1 FORCE POD ORBITAL DESBLOQUEADO! (3/3 MÁX)', '#facc15');
    }
    stageStartScore = score;
    stageIndex = idx;
    const st = currentStage();
    scrollX = 0;
    scrollY = 0;
    verticalMode = 'level';
    verticalTimer = 11;
    stageTimer = 0;
    spawnTimer = 1.1;
    carrierTimer = 9;
    stageClearTimer = 0;
    boss = null;

    obstacles = [];
    obstacleTimer = 3.8;
    subbossSpawned = false;
    invaderSpawned = false;
    isBonusStage = false;
    spaceEvent = { type: 'none', timer: 16, activeTimer: 0, gx: W * 0.62, gy: H * 0.5, meteorCd: 0 };
    lightFlashes = [];
    currentElement = st.theme === 'magma' ? 'fire' : st.theme === 'cryo' ? 'ice' : (idx % 2 === 0 ? 'ice' : 'fire');
    elementTimer = 15;
    bullets = [];
    enemyBullets = [];
    enemies = [];
    powerups = [];
    particles = [];
    shockwaves = [];
    popups = [];
    teslaBeams = [];

    player.x = 120;
    player.y = H / 2;
    player.invuln = 2.0;
    player.charge = 0;
    player.hyperTimer = 0;
    player.overheatTimer = 0;

    force.attached = 'front';
    force.x = player.x + 36;
    force.y = player.y;
    force.vx = 0;
    force.vy = 0;
    hunterPods[0].x = player.x + 36; hunterPods[0].y = player.y;
    hunterPods[1].x = player.x - 36; hunterPods[1].y = player.y;
    hunterPods[2].x = player.x;      hunterPods[2].y = player.y - 44;

    bossBarWrap.hidden = true;
    const eraNum = Math.floor(idx / 10) + 1;
    const eraLabel = eraNum > 1 ? ` • ERA ${eraNum} (CRIATURAS EVOLUÍDAS)` : '';
    if (startAtBoss) {
      subbossSpawned = true;
      invaderSpawned = true;
      stageTimer = st.duration;
      spawnStageBoss();
      showBanner('🔥 CHECKPOINT DO CHEFÃO!', `${st.boss.name} • REVANCHE DIRETA!`, true);
    } else {
      showBanner(`${(SHIP_CLASSES[selectedShip] || SHIP_CLASSES.r90).name} • ${FORCE_TYPES[force.type].name}${eraLabel}`, st.name, false);
      AudioFX.startBGM('stage');
    }
    const syn = getActiveSynergy();
    if (syn) {
      spawnPopup(W * 0.5, 86, `✨ SINERGIA ATIVA: ${syn.name}`, '#fde047');
    }
    saveGameState(true);
    updateHUD();
  }

  function startBonusStage(returnStageIdx) {
    isBonusStage = true;
    bonusReturnStage = returnStageIdx;
    bonusTimer = 13.0;
    bonusDropCd = 0.35;
    boss = null;
    obstacles = [];
    enemies = [];
    enemyBullets = [];
    powerups = [];
    spaceEvent = { type: 'none', timer: 99, activeTimer: 0, gx: W * 0.62, gy: H * 0.5, meteorCd: 0 };
    bossBarWrap.hidden = true;
    player.invuln = 1.5;
    AudioFX.startBGM('stage');
    showBanner('⚡ FASE BÔNUS • HIPERESPAÇO', 'COLETE CÁPSULAS, ÁTOMOS E BLINDAGEM!', false);
    updateHUD();
  }

  function showBanner(sub, title, isBoss) {
    stageBanner.classList.toggle('boss', Boolean(isBoss));
    stageBannerSub.textContent = sub;
    stageBannerTitle.textContent = title;
    stageBanner.hidden = false;
    bannerTimer = isBoss ? 2.5 : 2.2;
  }

  let lastHudSyncMs = 0;
  function updateHUD(forceSync = false) {
    const nowMs = performance.now();
    if (!forceSync && state === 'playing' && (nowMs - lastHudSyncMs) < 95) return;
    lastHudSyncMs = nowMs;
    hudScore.textContent = String(score).padStart(6, '0');
    hudLives.textContent = lives > 0 ? '▲'.repeat(Math.min(lives, 5)) : '—';
    if (hudLifeFill && hudLifeHp) {
      const lPct = Math.max(0, Math.min(100, (lifeHp / Math.max(1, maxLifeHp)) * 100));
      hudLifeFill.style.width = `${lPct}%`;
      hudLifeFill.style.background = lPct <= 34
        ? 'linear-gradient(90deg, #ef4444, #f97316)'
        : lPct <= 67
          ? 'linear-gradient(90deg, #f59e0b, #facc15)'
          : 'linear-gradient(90deg, #22c55e, #38bdf8)';
      hudLifeHp.textContent = `${lifeHp}/${maxLifeHp}`;
    }
    hudStage.textContent = gameMode === 'endless' ? `${String(stageIndex + 1).padStart(2, '0')} / ∞` : `${String(stageIndex + 1).padStart(2, '0')} / 20`;
    if (hudShield) {
      hudShield.textContent = outerShield > 0 ? `🛡️ ${outerShield} (${Math.round(shieldIntegrity)}%)` : '🛡️ 0';
    }
    if (hudAtoms) {
      const pwr = atoms + atomLives * 12 + atomReserve;
      const ic = pwr >= 12 ? '☢️' : '⚛️';
      hudAtoms.textContent = `${ic} ${atoms}${atomLives > 0 ? ` (+${atomLives})` : ''}`;
    }
    hudForce.textContent = `${FORCE_TYPES[force.type].name.replace(' FORCE', '')} NV${force.podLevel || 1}${(force.podCount || 1) > 1 ? ` (x${force.podCount})` : ''}`;
    if (btnWingman) {
      btnWingman.textContent = wingman.active ? '🤖 Aliada: ON (F3)' : '🤖 Aliada: OFF (F3)';
      btnWingman.classList.toggle('active', wingman.active);
    }
    if (btnWeaponMode) btnWeaponMode.textContent = WEAPON_MODES[activeWeaponMode].label;
    if (btnToggle3D) btnToggle3D.textContent = render3D ? '🧊 3D: ON' : '📐 2D: ON';
    if (btnBot) {
      btnBot.textContent = botMode === 'pro' ? 'Bot: AVANÇADO 🤖' : botMode === 'human' ? 'Bot: HUMANO ⌨️' : 'Bot: OFF';
      btnBot.classList.toggle('active', botMode !== 'off');
    }
    if (hudBits) hudBits.textContent = `${bitsCount}/2`;
    if (hudOverdrive) {
      hudOverdrive.textContent = overdriveTimer > 0 ? `ATIVO ${Math.ceil(overdriveTimer)}s` : (overdriveMeter >= 100 ? 'PRONTO!' : `${Math.floor(overdriveMeter)}%`);
      hudOverdrive.classList.toggle('overdrive-ready', overdriveMeter >= 100 || overdriveTimer > 0);
    }

    const weaponNames = {
      none: 'PADRÃO',
      red: `VERMELHO N${force.level}`,
      blue: `AZUL N${force.level}`,
      yellow: `AMARELO N${force.level}`
    };
    hudWeapon.textContent = weaponNames[force.weapon] || 'PADRÃO';
    hudSpeed.textContent = String(player.speedLevel);
    hudMissiles.textContent = player.hasMissiles ? 'ON' : 'OFF';
    hudForceState.textContent =
      force.attached === 'front' ? 'FRENTE' : force.attached === 'back' ? 'TRASEIRA' : 'SOLTO';

    btnModeBeam.textContent = player.beamMode === 'hyper' ? 'Modo: HYPER' : 'Modo: MEGA';

    // Barra BEAM
    beamModeLabel.className = 'beam-label';
    beamFill.className = 'beam-fill';
    if (player.overheatTimer > 0) {
      beamModeLabel.textContent = 'OVERHEAT';
      beamModeLabel.classList.add('overheat');
      beamFill.classList.add('overheat');
      beamFill.style.width = `${Math.round((player.overheatTimer / 2.6) * 100)}%`;
      beamStatus.textContent = 'RESFRIANDO';
    } else if (player.hyperTimer > 0) {
      beamModeLabel.textContent = 'HYPER ON!';
      beamModeLabel.classList.add('hyper');
      beamFill.classList.add('hyper');
      beamFill.style.width = `${Math.round((player.hyperTimer / 6.0) * 100)}%`;
      beamStatus.textContent = 'SOBRECARGA';
    } else {
      beamModeLabel.textContent = player.beamMode === 'hyper' ? 'HYPER BEAM' : 'MEGA BEAM';
      if (player.beamMode === 'hyper') {
        beamModeLabel.classList.add('hyper');
        beamFill.classList.add('hyper');
      }
      beamFill.style.width = `${Math.round(player.charge * 100)}%`;
      beamStatus.textContent =
        player.charge >= 0.98 ? 'MÁXIMO!' : player.charge >= 0.45 ? 'NV 1' : 'PRONTO';
    }

    if (boss) {
      bossBarWrap.hidden = false;
      bossNameEl.textContent = boss.name;
      const pct = Math.max(0, Math.round((boss.hp / boss.maxHp) * 100));
      bossHpPct.textContent = `${pct}%`;
      bossFill.style.width = `${pct}%`;
    } else {
      bossBarWrap.hidden = true;
    }
  }

  function spawnExplosion(x, y, color, count = 18) {
    const maxParticles = isMobDevice ? 75 : 120;
    if (particles.length >= maxParticles) return;
    const room = maxParticles - particles.length;
    const n = Math.min(room, prefersReducedMotion ? Math.ceil(count * 0.4) : Math.min(count, isMobDevice ? 11 : 16));
    if (count >= 30) hapticPulse(28);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 210;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.28 + Math.random() * 0.35,
        maxLife: 0.63,
        size: 2 + Math.random() * 3,
        color
      });
    }
    if (count >= 14) {
      shockwaves.push({
        x,
        y,
        r: 8,
        maxR: count >= 40 ? 96 : count >= 24 ? 58 : 34,
        color,
        alpha: 0.85
      });
    }
  }

  function spawnPopup(x, y, text, color = '#fde047') {
    if (popups.length >= 16) popups.shift();
    popups.push({ x, y, text, color, life: 0.85, maxLife: 0.85 });
  }

  function toggleForcePod() {
    if (state !== 'playing') return;
    AudioFX.playForceToggle();
    addForcePodXP(4);
    if (force.attached !== 'free') {
      force.attached = 'free';
      force.orbitAngle = 0;
      hunterPods[0].x = player.x + 56; hunterPods[0].y = player.y - 26;
      hunterPods[1].x = player.x + 56; hunterPods[1].y = player.y + 26;
      hunterPods[2].x = player.x + 76; hunterPods[2].y = player.y;
      spawnPopup(player.x, player.y - 28, '🚀 3 ARMAS À FRENTE + 3 CLONES EM ÓRBITA! [R] VOLTAR', FORCE_TYPES[force.type].color);
    } else {
      recallForcePods();
    }
    updateHUD();
  }

  function recallForcePods() {
    if (state !== 'playing') return;
    if (force.attached !== 'front') {
      force.attached = 'front';
      AudioFX.playForceToggle();
      spawnPopup(player.x, player.y - 28, '↩️ ARMAS ACOPLADAS (FRENTE + TRÁS)!', '#38bdf8');
      updateHUD();
    }
  }

  function firePrimaryShot() {
    if (player.fireCooldown > 0) return;

    // Durante Hyper Wave ativo, cada tiro dispara uma rajada Hyper Wave perfurante!
    if (player.hyperTimer > 0) {
      player.fireCooldown = 0.22;
      AudioFX.playWaveBeam(true);
      bullets.push({
        x: player.x + 28,
        y: player.y,
        vx: 760,
        vy: 0,
        w: 58,
        h: 18,
        damage: 34,
        pierce: true,
        color: '#f97316',
        core: '#fef08a'
      });
      fireForceWeapon();
      return;
    }

    const sc = SHIP_CLASSES[selectedShip] || SHIP_CLASSES.r90;
    const syn = getActiveSynergy();
    const synRate = syn?.id === 'twin_lightning' ? 1.2 : 1.0;
    const odFireMult = overdriveTimer > 0 ? 1.65 : 1.0;
    player.fireCooldown = 0.14 / (sc.fireRateMult * (perks.fireRateMult || 1) * odFireMult * synRate);
    AudioFX.playShot(false, activeWeaponMode, 0);
    const sForm = getShipForm();
    const odDmgMult = overdriveTimer > 0 ? 1.42 : 1.0;
    const synDmg = syn?.id === 'ragnarok_legacy' ? 1.2 : (syn?.id === 'twin_lightning' && shotCounter % 3 === 0 ? 1.85 : 1.0);
    const baseDmg = Math.round((10 + (sForm - 1) * 2.5) * perks.dmgMult * sc.dmgMult * odDmgMult * synDmg * (1 + (player.armorTier || 0) * 0.15));

    // Armas EVOLUEM JUNTO COM A NAVE (1 -> 2 -> 3 -> 4 -> 5 feixes conforme a Forma 3D 1..8!)
    const mainOffsets =
      sForm >= 7 ? [-14, -7, 0, 7, 14] :
      sForm >= 5 ? [-11, -4, 4, 11] :
      sForm >= 3 ? [-9, 0, 9] :
      sForm >= 2 ? [-5, 5] : [0];

    for (const offY of mainOffsets) {
      bullets.push({
        x: player.x + 26,
        y: player.y + offY,
        vx: 760 + sForm * 15,
        vy: 0,
        w: activeWeaponMode === 'railgun' ? 40 + sForm * 3 : 18 + sForm,
        h: activeWeaponMode === 'railgun' ? 6 + sForm * 0.4 : 4,
        damage: activeWeaponMode === 'railgun' ? Math.round(baseDmg * 1.9) : baseDmg,
        pierce: activeWeaponMode === 'railgun',
        color: WEAPON_MODES[activeWeaponMode].color,
        core: '#ffffff'
      });
    }
    addLightFlash(player.x + 28, player.y, 44 + sForm * 4, WEAPON_MODES[activeWeaponMode].color);

    // Pods giratórios acoplados na nave (Forma 2+) VIRAM e atiram com precisão no inimigo mais próximo!
    if (sForm >= 2 && currentAimTarget) {
      const podYs = sForm >= 4 ? [-22, 22] : [-18];
      const cosA = Math.cos(currentAimAngle);
      const sinA = Math.sin(currentAimAngle);
      for (const py of podYs) {
        bullets.push({
          x: player.x + 4,
          y: player.y + py,
          vx: cosA * 720,
          vy: sinA * 720,
          w: 14,
          h: 3.5,
          damage: Math.round(baseDmg * 0.75),
          pierce: false,
          color: '#fde047',
          core: '#ffffff'
        });
      }
    }

    // Efeitos especiais dos 7 Modos de Arma (Atalho F4)
    if (activeWeaponMode === 'tesla' && enemies.length > 0) {
      const chain = enemies.filter((e) => e.x > player.x && e.x < W).sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y)).slice(0, 2);
      let px = player.x + 24, py = player.y;
      for (const ct of chain) {
        if (Math.hypot(ct.x - px, ct.y - py) < 280) {
          teslaBeams.push({ x1: px, y1: py, x2: ct.x, y2: ct.y, life: 0.14, color: '#7dd3fc' });
          ct.hp -= Math.round(baseDmg * 0.85);
          ct.hitFlash = 0.15;
          px = ct.x; py = ct.y;
        }
      }
    } else if (activeWeaponMode === 'railgun') {
      teslaBeams.push({ x1: player.x + 24, y1: player.y, x2: W, y2: player.y, life: 0.16, color: '#f43f5e' });
      addLightFlash(player.x + 60, player.y, 110, '#f43f5e');
    } else if (activeWeaponMode === 'swarm') {
      for (const sy of [-12, 12]) {
        bullets.push({
          x: player.x + 10, y: player.y + sy, vx: 320, vy: sy * 7, w: 12, h: 4,
          damage: Math.round(baseDmg * 0.85), pierce: false, homing: true, color: '#facc15', core: '#ffffff'
        });
      }
    } else if (activeWeaponMode === 'vortex') {
      const near = enemies.filter((e) => e.x > player.x && Math.hypot(e.x - (player.x + 220), e.y - player.y) < 160);
      for (const ne of near) {
        ne.hp -= Math.round(baseDmg * 0.45);
        ne.x += 6;
        ne.hitFlash = 0.12;
      }
    } else if (activeWeaponMode === 'spread') {
      // Leque 5x: cobre cima e baixo entre obstáculos!
      const angles = [-0.32, -0.16, 0.16, 0.32];
      for (const a of angles) {
        bullets.push({
          x: player.x + 22, y: player.y, vx: Math.cos(a) * 690, vy: Math.sin(a) * 690,
          w: 14, h: 4, damage: Math.round(baseDmg * 0.72), pierce: false, color: '#34d399', core: '#ffffff'
        });
      }
    } else if (activeWeaponMode === 'homing_laser') {
      // Laser Auto-Mira Preciso: vira e trava no inimigo mais próximo!
      const tgt = currentAimTarget;
      const ang = tgt ? currentAimAngle : 0;
      for (const off of [-8, 8]) {
        bullets.push({
          x: player.x + 22, y: player.y + off, vx: Math.cos(ang) * 740, vy: Math.sin(ang) * 740,
          w: 16, h: 4, damage: Math.round(baseDmg * 0.9), pierce: false, homing: true, color: '#fde047', core: '#ffffff'
        });
      }
    } else if (activeWeaponMode === 'plasma_wave') {
      // Onda Plasma Crescente Perfurante (varre verticalmente!)
      bullets.push({
        x: player.x + 26, y: player.y, vx: 680, vy: 0,
        w: 22, h: 38 + sForm * 4, damage: Math.round(baseDmg * 1.45), pierce: true,
        color: '#22d3ee', core: '#ffffff'
      });
    } else if (activeWeaponMode === 'nova_flak') {
      // Canhão Flak Explosivo (projéteis pesados em leque fechado!)
      for (const ang of [-0.14, 0, 0.14]) {
        bullets.push({
          x: player.x + 24, y: player.y, vx: Math.cos(ang) * 790, vy: Math.sin(ang) * 790,
          w: 20, h: 7, damage: Math.round(baseDmg * 1.25), pierce: false,
          color: '#fb923c', core: '#fef08a'
        });
      }
    } else if (activeWeaponMode === 'bio_beam') {
      // Bio-Laser Duplo em Hélice DNA (alto DPS orgânico!)
      for (const dir of [-1, 1]) {
        bullets.push({
          x: player.x + 22, y: player.y + dir * 10, vx: 720, vy: Math.sin(animTime * 20) * 140 * dir,
          w: 22, h: 5, damage: Math.round(baseDmg * 1.18), pierce: true,
          color: '#a3e635', core: '#ffffff'
        });
      }
    }

    // Mísseis teleguiados se coletou power-up M
    if (player.hasMissiles && player.missileCooldown <= 0) {
      player.missileCooldown = 0.65;
      bullets.push({
        x: player.x + 6,
        y: player.y + 12,
        vx: 260,
        vy: 90,
        w: 12,
        h: 5,
        damage: 16,
        pierce: false,
        homing: true,
        color: '#fb923c',
        core: '#fef08a'
      });
    }

    // Bits Orbitais Clássicos (acima e abaixo da nave) disparam lasers sincronizados!
    if (bitsCount > 0) {
      const bitOffsets = bitsCount >= 2 ? [-36, 36] : [-36];
      for (const by of bitOffsets) {
        bullets.push({
          x: player.x + 8,
          y: player.y + by,
          vx: 780,
          vy: 0,
          w: 16,
          h: 3.5,
          damage: Math.round(baseDmg * 0.72),
          pierce: false,
          color: '#38f2ff',
          core: '#ffffff'
        });
      }
    }

    // PODERES ACUMULATIVOS & TELEGUIADOS EXCLUSIVOS DAS 3 NOVAS NAVES ELITE!
    shotCounter++;
    if (selectedShip === 'valkyrie') {
      // RX-200 VALKYRIE: Salva acumulativa de 2 -> 4 -> 6 mísseis teleguiados prismáticos!
      if (shotCounter % 2 === 0) {
        const mCount = sForm >= 5 ? 6 : sForm >= 3 ? 4 : 2;
        for (let k = 0; k < mCount; k++) {
          const spreadY = ((k / Math.max(1, mCount - 1)) - 0.5) * 44;
          bullets.push({
            x: player.x + 12,
            y: player.y + spreadY * 0.45,
            vx: 310,
            vy: spreadY * 5.2,
            w: 14,
            h: 4.5,
            damage: Math.round(baseDmg * 0.85),
            pierce: false,
            homing: true,
            color: '#facc15',
            core: '#ffffff'
          });
        }
      }
    } else if (selectedShip === 'nova') {
      // RX-300 HYPERION NOVA: Arco Tesla automático cumulativo + Feixe Solar Perfurante a cada 5 tiros!
      if (enemies.length > 0) {
        const maxChain = 2 + Math.floor(sForm / 2);
        const chain = enemies
          .filter((e) => e.x > player.x - 20 && e.x < W)
          .sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))
          .slice(0, maxChain);
        let px = player.x + 26, py = player.y;
        for (const ct of chain) {
          if (Math.hypot(ct.x - px, ct.y - py) < 340) {
            teslaBeams.push({ x1: px, y1: py, x2: ct.x, y2: ct.y, life: 0.14, color: '#fde047' });
            ct.hp -= Math.round(baseDmg * 0.72);
            ct.hitFlash = 0.14;
            px = ct.x; py = ct.y;
          }
        }
      }
      if (shotCounter % 5 === 0) {
        bullets.push({
          x: player.x + 30,
          y: player.y,
          vx: 880,
          vy: 0,
          w: 64 + sForm * 6,
          h: 14 + sForm,
          damage: Math.round(baseDmg * 2.4),
          pierce: true,
          color: '#fb923c',
          core: '#fef08a'
        });
        addLightFlash(player.x + 48, player.y, 120, '#fb923c');
      }
    } else if (selectedShip === 'phantom') {
      // RX-999 PHANTOM OMEGA: Feixes Laser Quânticos Teleguiados acumulativos (2 -> 3 -> 4 feixes)!
      const qCount = sForm >= 5 ? 4 : sForm >= 3 ? 3 : 2;
      for (let q = 0; q < qCount; q++) {
        const ang = (currentAimTarget ? currentAimAngle : 0) + ((q / Math.max(1, qCount - 1)) - 0.5) * 0.42;
        bullets.push({
          x: player.x + 18,
          y: player.y,
          vx: Math.cos(ang) * 760,
          vy: Math.sin(ang) * 760,
          w: 18,
          h: 4,
          damage: Math.round(baseDmg * 0.88),
          pierce: false,
          homing: true,
          color: '#c084fc',
          core: '#38f2ff'
        });
      }
    }

    fireForceWeapon();
  }

  function activateOverdrive() {
    if (overdriveMeter < 100 || overdriveTimer > 0 || state !== 'playing') return;
    overdriveMeter = 0;
    overdriveTimer = 6.5;
    player.invuln = Math.max(player.invuln, 6.5);
    runStats.overdrives++;
    shockwaves.push({ x: player.x, y: player.y, r: 16, maxR: 280, alpha: 1, color: '#fde047' });
    addLightFlash(player.x, player.y, 240, '#fde047');
    AudioFX.playPowerUp();
    spawnPopup(player.x, player.y - 40, '⚡ OVERDRIVE ATIVADO!', '#fde047');
    // Limpa projéteis inimigos próximos na explosão de ativação
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      if (Math.hypot(enemyBullets[i].x - player.x, enemyBullets[i].y - player.y) < 260) {
        spawnExplosion(enemyBullets[i].x, enemyBullets[i].y, '#fde047', 4);
        enemyBullets.splice(i, 1);
      }
    }
    updateHUD();
  }

  function registerEnemyKill(baseScore) {
    comboCount++;
    comboTimer = 4.6;
    if (comboCount > maxCombo) maxCombo = comboCount;
    runStats.kills++;
    const comboMult = Math.min(4.0, 1 + Math.floor(comboCount / 4) * 0.25);
    score += Math.round(baseScore * (perks.scoreMult || 1) * comboMult);
    if (overdriveTimer <= 0) {
      const odGain = selectedShip === 'valkyrie' ? 10.5 : 7.5;
      overdriveMeter = Math.min(100, overdriveMeter + odGain);
    }
  }

  function releaseChargedBeam() {
    if (player.overheatTimer > 0 || player.hyperTimer > 0) {
      player.charge = 0;
      return;
    }

    if (player.beamMode === 'hyper' && player.charge >= 0.92) {
      // Ativa sobrecarga Hyper Wave por 6 segundos!
      player.hyperTimer = 6.0;
      player.charge = 0;
      AudioFX.playWaveBeam(true);
      if (!prefersReducedMotion) shakeTime = 0.25;
      spawnExplosion(player.x + 20, player.y, '#fb923c', 16);
      updateHUD();
      return;
    }

    if (player.charge >= 0.42) {
      const full = player.charge >= 0.92;
      AudioFX.playWaveBeam(full);
      bullets.push({
        x: player.x + 30,
        y: player.y,
        vx: full ? 820 : 760,
        vy: 0,
        w: full ? 72 : 42,
        h: full ? 22 : 12,
        damage: full ? 62 : 30,
        pierce: true,
        color: full ? '#38bdf8' : '#0ea5e9',
        core: '#ffffff'
      });
      if (full && !prefersReducedMotion) shakeTime = 0.16;
    }
    player.charge = 0;
    updateHUD();
  }

  function fireForceWeapon() {
    if (force.fireCooldown > 0) return;
    force.fireCooldown = 0.22;

    const dir = force.attached === 'back' ? -1 : 1;
    const fx = force.x + dir * 14;
    const fy = force.y;

    if (force.weapon === 'none') {
      bullets.push({
        x: fx,
        y: fy,
        vx: dir * 640,
        vy: 0,
        w: 14,
        h: 4,
        damage: 8,
        color: FORCE_TYPES[force.type].color,
        core: '#ffffff'
      });
      return;
    }

    const dmgBonus = (force.level - 1) * 4;

    if (force.weapon === 'red') {
      // Counter-Air / Shadow / Cyclone Wave
      const spread = force.type === 'cyclone' ? [-140, 0, 140] : [-45, 45];
      for (const vy of spread) {
        bullets.push({
          x: fx,
          y: fy + (vy === 0 ? 0 : vy > 0 ? 6 : -6),
          vx: dir * 700,
          vy,
          w: 28,
          h: 6,
          damage: 14 + dmgBonus,
          pierce: force.level >= 2,
          color: '#f43f5e',
          core: '#fda4af'
        });
      }
    } else if (force.weapon === 'blue') {
      // Rebound Laser (ricocheteia no teto e chão!)
      const angles = [-260, 260];
      for (const vy of angles) {
        bullets.push({
          x: fx,
          y: fy,
          vx: dir * 560,
          vy,
          w: 18,
          h: 5,
          damage: 13 + dmgBonus,
          bounces: 2,
          color: '#38bdf8',
          core: '#e0f2fe'
        });
      }
    } else if (force.weapon === 'yellow') {
      // Ground / Homing / Plasma Rings
      if (force.type === 'shadow') {
        bullets.push({
          x: fx,
          y: fy - 12,
          vx: dir * 440,
          vy: -120,
          w: 14,
          h: 6,
          damage: 14 + dmgBonus,
          homing: true,
          color: '#fde047',
          core: '#ffffff'
        });
        bullets.push({
          x: fx,
          y: fy + 12,
          vx: dir * 440,
          vy: 120,
          w: 14,
          h: 6,
          damage: 14 + dmgBonus,
          homing: true,
          color: '#fde047',
          core: '#ffffff'
        });
      } else {
        bullets.push({
          x: fx,
          y: fy,
          vx: dir * 540,
          vy: -220,
          w: 20,
          h: 8,
          damage: 15 + dmgBonus,
          groundSlide: true,
          color: '#facc15',
          core: '#fef9c3'
        });
        bullets.push({
          x: fx,
          y: fy,
          vx: dir * 540,
          vy: 220,
          w: 20,
          h: 8,
          damage: 15 + dmgBonus,
          groundSlide: true,
          color: '#facc15',
          core: '#fef9c3'
        });
      }
    }
  }

  function spawnEnemyWave() {
    const advMult = (gameMode === 'advanced' ? 1.25 : 1.0) * (1 + Math.min(0.6, stageIndex * 0.05));
    const r = Math.random();
    const minY = ceilingY() + 36;
    const maxY = floorY() - 36;

    if (r < 0.14) {
      // 1. SERPENTE MECÂNICA ESPACIAL ARTICULADA
      spawnSnakeEnemy(7 + Math.min(5, Math.floor(stageIndex / 2)));
    } else if (r < 0.28) {
      // 2. ENXAME DE INIMIGOS PEQUENOS E MAIS FRACOS (micro_drone: rápidos e frágeis!)
      const baseY = minY + Math.random() * (maxY - minY);
      const count = 4 + Math.min(3, Math.floor(stageIndex / 2));
      const hp = scaleEnemyHp(10, 'small');
      for (let i = 0; i < count; i++) {
        enemies.push({
          type: 'micro_drone', x: W + 24 + i * 28, y: baseY + (i % 2 === 0 ? -16 : 16), baseY,
          vx: -235 * advMult, phase: i * 0.9, hp, maxHp: hp,
          radius: 9, r: 9, color: '#7dd3fc', score: 65, fireCd: 2.6 + Math.random()
        });
      }
    } else if (r < 0.40) {
      // 3. INIMIGO GRANDE E FORTE (Couraçado Titã — lento, resistente e fica furioso perto da morte!)
      const hp = scaleEnemyHp(145, 'heavy');
      enemies.push({
        type: 'titan_heavy', x: W + 52, y: minY + Math.random() * (maxY - minY),
        vx: -72 * advMult, vy: (Math.random() - 0.5) * 36,
        hp, maxHp: hp, radius: 33, r: 33, color: '#f97316', score: 720, fireCd: 1.25
      });
    } else if (r < 0.52) {
      // 4. PORTADOR QUE SOLTA OUTROS INIMIGOS MENORES (spawner_carrier!)
      const hp = scaleEnemyHp(115, 'heavy');
      enemies.push({
        type: 'spawner_carrier', x: W + 48, y: minY + Math.random() * (maxY - minY),
        vx: -68 * advMult, vy: (Math.random() - 0.5) * 40,
        hp, maxHp: hp, radius: 29, r: 29, color: '#a855f7', score: 640, fireCd: 1.8, spawnCd: 2.0
      });
    } else if (r < 0.64) {
      // 5. Blindado Frontal
      const hp = scaleEnemyHp(72, 'medium');
      enemies.push({
        type: 'shielded', x: W + 40, y: minY + Math.random() * (maxY - minY),
        vx: -100 * advMult, vy: (Math.random() - 0.5) * 45,
        hp, maxHp: hp, radius: 21, r: 21, color: '#38f2ff', score: 360, fireCd: 1.5
      });
    } else if (r < 0.74) {
      // 6. Divisor / Mitose Bydo (solta 2 drones ao morrer!)
      const hp = scaleEnemyHp(52, 'medium');
      enemies.push({
        type: 'splitter', x: W + 40, y: minY + Math.random() * (maxY - minY),
        vx: -125 * advMult, vy: (Math.random() - 0.5) * 55,
        hp, maxHp: hp, radius: 20, r: 20, color: '#c084fc', score: 280, fireCd: 1.6
      });
    } else if (r < 0.84) {
      // 7. Kamikaze Veloz Agressivo (trio perseguindo sua altura!)
      const hp = scaleEnemyHp(22, 'small');
      for (let k = 0; k < 3; k++) {
        enemies.push({
          type: 'kamikaze', x: W + 35 + k * 46, y: Math.max(minY, Math.min(maxY, player.y + (k - 1) * 28)),
          vx: -340 * advMult, vy: 0, hp, maxHp: hp,
          radius: 14, r: 14, color: '#ef4444', score: 200, fireCd: 1.4
        });
      }
    } else if (r < 0.90) {
      // 8. Atirador de Anéis de Plasma (Fogo ou Gelo!)
      const hp = scaleEnemyHp(66, 'medium');
      enemies.push({
        type: 'ring_shooter', x: W + 40, y: minY + Math.random() * (maxY - minY),
        vx: -110 * advMult, vy: (Math.random() - 0.5) * 60,
        hp, maxHp: hp, radius: 23, r: 23, color: currentElement === 'ice' ? '#38bdf8' : '#f97316', score: 340, fireCd: 1.35
      });
    } else if (r < 0.94) {
      // 9. ARRAIA FURTIVA (Stealth Manta — asas largas + rajada dupla!)
      const hp = scaleEnemyHp(58, 'medium');
      const by = minY + Math.random() * (maxY - minY);
      enemies.push({
        type: 'stealth_manta', x: W + 44, y: by, baseY: by,
        vx: -155 * advMult, phase: Math.random() * 6, hp, maxHp: hp,
        radius: 22, r: 22, color: '#22d3ee', score: 380, fireCd: 1.3
      });
    } else if (r < 0.97) {
      // 10. DISCO GIRATÓRIO BLADE (Orbital Spinner — atira em cruz 4 direções!)
      const hp = scaleEnemyHp(64, 'medium');
      enemies.push({
        type: 'orbital_spinner', x: W + 40, y: minY + Math.random() * (maxY - minY),
        vx: -120 * advMult, vy: (Math.random() - 0.5) * 75, phase: 0,
        hp, maxHp: hp, radius: 21, r: 21, color: '#facc15', score: 410, fireCd: 1.25
      });
    } else if (r < 0.96) {
      // 11. MEDUSA BIO-ESPACIAL (Plasma Jelly — tentáculos pulsantes!)
      const hp = scaleEnemyHp(74, 'medium');
      const by = minY + Math.random() * (maxY - minY);
      enemies.push({
        type: 'plasma_jelly', x: W + 40, y: by, baseY: by,
        vx: -95 * advMult, phase: Math.random() * 6, hp, maxHp: hp,
        radius: 22, r: 22, color: '#f472b6', score: 420, fireCd: 1.45
      });
    } else if (r < 0.975) {
      // 12. SANGUESSUGA ESPACIAL BYDO (criatura orgânica pulsante que dá botes!)
      const hp = scaleEnemyHp(52, 'medium');
      const by = minY + Math.random() * (maxY - minY);
      enemies.push({
        type: 'bio_leech', x: W + 40, y: by, baseY: by,
        vx: -170 * advMult, phase: Math.random() * 6, hp, maxHp: hp,
        radius: 19, r: 19, color: '#e11d48', score: 340, fireCd: 1.6
      });
    } else if (r < 0.985) {
      // 13. COLMEIA VIVA DE ESPOROS (respirando e liberando esporos bioluminescentes!)
      const hp = scaleEnemyHp(92, 'heavy');
      const by = minY + Math.random() * (maxY - minY);
      enemies.push({
        type: 'spore_hive', x: W + 46, y: by, baseY: by,
        vx: -74 * advMult, phase: Math.random() * 6, hp, maxHp: hp,
        radius: 26, r: 26, color: '#a3e635', score: 490, fireCd: 1.35
      });
    } else if (r < 0.992) {
      // 14. CRIATURAS ALIENÍGENAS ORGÂNICAS (Dragão Ósseo, Rainha Colmeia, Ouriço Crio, Raia Nebulosa, Cria de Hidra, Louva-a-Deus Xeno!)
      const by = minY + Math.random() * (maxY - minY);
      const pick = Math.random();
      if (pick < 0.17) {
        const hp = scaleEnemyHp(96, 'heavy');
        enemies.push({ type: 'bone_dragon', x: W + 48, y: by, baseY: by, vx: -112 * advMult, phase: Math.random() * 6, hp, maxHp: hp, radius: 27, r: 27, color: '#e2e8f0', score: 540, fireCd: 1.15 });
      } else if (pick < 0.34) {
        const hp = scaleEnemyHp(118, 'heavy');
        enemies.push({ type: 'hive_queen', x: W + 52, y: by, baseY: by, vx: -68 * advMult, vy: (Math.random() - 0.5) * 48, phase: Math.random() * 6, hp, maxHp: hp, radius: 30, r: 30, color: '#e879f9', score: 660, fireCd: 1.4, spawnCd: 2.3 });
      } else if (pick < 0.51) {
        const hp = scaleEnemyHp(78, 'medium');
        enemies.push({ type: 'cryo_urchin', x: W + 42, y: by, baseY: by, vx: -105 * advMult, vy: (Math.random() - 0.5) * 65, phase: Math.random() * 6, hp, maxHp: hp, radius: 22, r: 22, color: '#38bdf8', score: 440, fireCd: 1.3 });
      } else if (pick < 0.68) {
        const hp = scaleEnemyHp(84, 'medium');
        enemies.push({ type: 'nebula_ray', x: W + 46, y: by, baseY: by, vx: -138 * advMult, phase: Math.random() * 6, hp, maxHp: hp, radius: 25, r: 25, color: '#22d3ee', score: 470, fireCd: 1.25 });
      } else if (pick < 0.85) {
        const hp = scaleEnemyHp(88, 'medium');
        enemies.push({ type: 'void_hydra_spawn', x: W + 44, y: by, baseY: by, vx: -148 * advMult, phase: Math.random() * 6, hp, maxHp: hp, radius: 23, r: 23, color: '#a855f7', score: 510, fireCd: 1.1 });
      } else {
        const hp = scaleEnemyHp(68, 'medium');
        enemies.push({ type: 'xeno_mantis', x: W + 44, y: by, baseY: by, vx: -150 * advMult, phase: Math.random() * 6, hp, maxHp: hp, radius: 22, r: 22, color: '#34d399', score: 430, fireCd: 1.2 });
      }
    } else if (r < 0.998) {
      // 15. CRIATURAS EVOLUÍDAS POR ERA (a cada 10 fases surgem novas feras mais fortes!)
      const tier10 = Math.floor(stageIndex / 10);
      const by = minY + Math.random() * (maxY - minY);
      if (tier10 >= 2 && Math.random() < 0.5) {
        // Era 3+ (Fase 21+): PRISMA ÔMEGA MULTIDIMENSIONAL
        const hp = scaleEnemyHp(135, 'heavy');
        enemies.push({ type: 'omega_prism', x: W + 48, y: by, baseY: by, vx: -85 * advMult, phase: Math.random() * 6, hp, maxHp: hp, radius: 28, r: 28, color: '#e879f9', score: 880, fireCd: 1.05 });
      } else if (tier10 >= 1 && Math.random() < 0.55) {
        // Era 2+ (Fase 11+): SERAFIM DO VAZIO ou FERA CARMESIM
        const isSeraph = Math.random() < 0.5;
        const hp = scaleEnemyHp(isSeraph ? 115 : 128, 'heavy');
        enemies.push({ type: isSeraph ? 'void_seraph' : 'crimson_leviathan', x: W + 48, y: by, baseY: by, vx: (isSeraph ? -125 : -165) * advMult, phase: Math.random() * 6, hp, maxHp: hp, radius: 26, r: 26, color: isSeraph ? '#38bdf8' : '#f43f5e', score: 720, fireCd: 1.1 });
      } else {
        // LULA CÓSMICA BYDO ou OLHO ABISSAL
        const isSquid = Math.random() < 0.5;
        const hp = scaleEnemyHp(82, 'heavy');
        enemies.push({ type: isSquid ? 'dread_squid' : 'abyss_eye', x: W + 44, y: by, baseY: by, vx: -92 * advMult, phase: Math.random() * 6, hp, maxHp: hp, radius: 24, r: 24, color: isSquid ? '#f472b6' : '#c084fc', score: 490, fireCd: 1.2 });
      }
    } else if (currentStage().hasCeiling) {
      // 9. Torre fixa
      const onTop = Math.random() < 0.5;
      const hp = scaleEnemyHp(48, 'medium');
      enemies.push({
        type: 'turret', x: W + 30, y: onTop ? ceilingY() + 14 : floorY() - 14,
        vx: -105, hp, maxHp: hp, radius: 17, r: 17, color: '#c084fc', score: 220, fireCd: 1.05
      });
    } else {
      const hp = scaleEnemyHp(32, 'small');
      enemies.push({
        type: 'charger', x: W + 35, y: minY + Math.random() * (maxY - minY),
        vx: -260 * advMult, hp, maxHp: hp, radius: 16, r: 16, color: '#f43f5e', score: 180, fireCd: 2.0
      });
    }
  }

  function spawnPowerupCarrier() {
    const minY = ceilingY() + 60;
    const maxY = floorY() - 60;
    const pool = ['red', 'blue', 'yellow', 'missile', 'speed', 'armor', 'bit'];
    const drop = pool[Math.floor(Math.random() * pool.length)];
    enemies.push({
      type: 'carrier',
      x: W + 36,
      y: minY + Math.random() * (maxY - minY),
      vx: -130,
      hp: 22,
      radius: 18,
      color: '#fde047',
      score: 250,
      drop,
      fireCd: 99
    });
  }

  const BOSS_SHAPES = ['dreadnought', 'hydra', 'citadel', 'leviathan', 'starforge', 'emperor'];

  function spawnStageBoss() {
    bossReachedInStage = true; // Checkpoint do Chefão ativado!
    const st = currentStage();
    const advMult = gameMode === 'advanced' ? 1.3 : 1.0;
    // +25% mais resistência adicional nos chefões (1.495 * 1.25 = 1.87) + formas 3D distintas por fase!
    const scaledBossHp = scaleEnemyHp(st.boss.hp * 1.87 * advMult, 'boss');
    const partHp = Math.max(100, Math.round(scaledBossHp * 0.24));
    boss = {
      name: st.boss.name,
      shape: BOSS_SHAPES[stageIndex % BOSS_SHAPES.length],
      x: W + 110,
      targetX: W - 155,
      y: H / 2,
      hp: scaledBossHp,
      maxHp: scaledBossHp,
      radius: 58,
      color: st.boss.color,
      accent: st.boss.accent,
      pattern: st.boss.pattern,
      phase: 0,
      fireCd: 1.4,
      hitFlash: 0,
      parts: [
        { id: 'top', label: 'CANHÃO SUP', ox: -22, oy: -58, r: 20, hp: partHp, maxHp: partHp, alive: true, fireCd: 1.7, hitFlash: 0 },
        { id: 'bot', label: 'CANHÃO INF', ox: -22, oy: 58,  r: 20, hp: partHp, maxHp: partHp, alive: true, fireCd: 2.1, hitFlash: 0 }
      ]
    };
    AudioFX.playBossAlert();
    AudioFX.startBGM('boss');
    showBanner('ALERTA DE CHEFE • IMPÉRIO BYDO', boss.name, true);
    updateHUD();
  }

  function damagePlayer(isLethal = false) {
    if (player.invuln > 0 || overdriveTimer > 0) return;
    hapticPulse(isLethal ? 55 : 24);
    comboCount = 0;
    comboTimer = 0;

    // DANO NÃO LETAL (tiros, lasers, inimigos comuns, subchefes):
    // Diminui primeiro o Escudo Externo e depois os 5 a 7 pontos da barra de casco (lifeHp) antes de perder 1 vida!
    if (!isLethal) {
      // RX-999 PHANTOM OMEGA: 22% de chance de Fase Quântica (desvia sem sofrer dano!)
      if (selectedShip === 'phantom' && Math.random() < 0.22) {
        player.invuln = 0.55;
        spawnPopup(player.x, player.y - 30, '👻 FASE QUÂNTICA! DESVIOU!', '#c084fc');
        addLightFlash(player.x, player.y, 90, '#c084fc');
        return;
      }
      if (outerShield > 0) {
        shieldIntegrity -= 55;
        if (shieldIntegrity <= 0) {
          outerShield = Math.max(0, outerShield - 1);
          shieldIntegrity = outerShield > 0 ? 100 : 0;
          triggerShieldNova();
        } else {
          spawnPopup(player.x, player.y - 30, `🛡️ ESCUDO (${Math.round(shieldIntegrity)}%)`, '#38f2ff');
          AudioFX.playHit();
          if (!prefersReducedMotion) shakeTime = 0.22;
        }
        player.invuln = 1.55;
        updateHUD();
        return;
      }

      // Barra de vida (5 a 7 toques por vida): só perde a vida quando chegar a 0!
      lifeHp = Math.max(0, lifeHp - 1);
      if (lifeHp > 0) {
        player.invuln = 1.25;
        AudioFX.playHit();
        spawnExplosion(player.x, player.y, '#fb923c', 16);
        if (!prefersReducedMotion) shakeTime = 0.22;
        spawnPopup(player.x, player.y - 30, `❤️ VIDA ${lifeHp}/${maxLifeHp}`, lifeHp <= 2 ? '#ff3b6b' : '#facc15');
        updateHUD();
        return;
      }

      // Casco zerou por dano não letal -> Vida Atômica pode salvar!
      if (atomLives > 0) {
        atomLives--;
        atoms = MAX_ORBIT_ATOMS;
        lifeHp = maxLifeHp;
        player.invuln = 2.4;
        emitRadioactiveWave(true);
        spawnPopup(player.x, player.y - 34, `☢️ VIDA ATÔMICA SALVOU! (${atomLives})`, '#bef264');
        updateHUD();
        return;
      }
    } else {
      // DANO LETAL (Obstáculos, Cavernas, Objetos sólidos ou Colisão direta com o Chefão):
      // Perde 1 vida direto e reposiciona com segurança SEM destruir os obstáculos nem a tela!
      spawnPopup(player.x, player.y - 34, '💀 IMPACTO LETAL! -1 VIDA', '#ff3b6b');
    }

    AudioFX.playExplosion(true);
    spawnExplosion(player.x, player.y, '#38bdf8', 36);
    if (!prefersReducedMotion) shakeTime = 0.35;

    lives--;
    lifeHp = maxLifeHp;
    player.charge = 0;
    player.hyperTimer = 0;
    player.overheatTimer = 0;
    player.hasMissiles = false;
    force.weapon = 'none';
    force.level = 1;

    if (lives <= 0) {
      triggerEndScreen(false);
      return;
    }

    player.x = 120;
    player.y = H / 2;
    player.invuln = 2.6;
    force.attached = 'front';
    force.x = player.x + 36;
    force.y = player.y;
    enemyBullets = [];
    updateHUD();
  }

  const HALL_KEY = 'rtype3_hall_v1';
  const ACH_KEY = 'rtype3_ach_v1';
  const ACH_DEFS = {
    first_boss:       '🏆 Caçador de Chefes',
    combo_15:         '🔥 Combo 15x+',
    invader_hunter:   '👑 Caçador Secreto X-09',
    overdrive_master: '⚡ Mestre Overdrive',
    stage_5:          '🚀 Veterano Fase 5+',
    score_25k:        '💎 Elite 25.000+ PTS',
    bits_max:         '🛸 2 Bits Orbitais'
  };

  function getHallOfFame() {
    try { return JSON.parse(localStorage.getItem(HALL_KEY) || '[]'); } catch { return []; }
  }
  function getAchievements() {
    try { return JSON.parse(localStorage.getItem(ACH_KEY) || '[]'); } catch { return []; }
  }
  function recordHallAndAchievements() {
    const sc = SHIP_CLASSES[selectedShip] || SHIP_CLASSES.r90;
    const hall = getHallOfFame();
    if (score > 0) {
      hall.push({
        score,
        stage: stageIndex + 1,
        ship: sc.name,
        combo: maxCombo,
        date: new Date().toLocaleDateString('pt-BR')
      });
      hall.sort((a, b) => b.score - a.score);
      localStorage.setItem(HALL_KEY, JSON.stringify(hall.slice(0, 5)));
    }
    const achs = new Set(getAchievements());
    if (runStats.bosses >= 1) achs.add('first_boss');
    if (maxCombo >= 15) achs.add('combo_15');
    if (runStats.invaders >= 1) achs.add('invader_hunter');
    if (runStats.overdrives >= 1) achs.add('overdrive_master');
    if (stageIndex + 1 >= 5) achs.add('stage_5');
    if (score >= 25000) achs.add('score_25k');
    if (bitsCount >= 2) achs.add('bits_max');
    const arr = Array.from(achs);
    localStorage.setItem(ACH_KEY, JSON.stringify(arr));
    return { hall: getHallOfFame(), achs: arr };
  }
  function renderHallUI(listEl, badgesEl) {
    const hall = getHallOfFame();
    const achs = getAchievements();
    if (listEl) {
      listEl.innerHTML = hall.length === 0
        ? '<li>Nenhuma missão registrada ainda.</li>'
        : hall.map((h, idx) => `<li>#${idx + 1} • <strong>${Number(h.score).toLocaleString('pt-BR')} pts</strong> • Fase ${String(h.stage).padStart(2, '0')} • ${h.ship} • Combo ${h.combo}x</li>`).join('');
    }
    if (badgesEl) {
      badgesEl.innerHTML = achs.length === 0
        ? '<span class="ach-badge">Jogue para desbloquear medalhas!</span>'
        : achs.map((id) => `<span class="ach-badge">${ACH_DEFS[id] || id}</span>`).join('');
    }
  }

  function triggerEndScreen(victory) {
    state = victory ? 'victory' : 'gameover';
    resetKeys();
    AudioFX.stopBGM();

    if (score > highScore) {
      highScore = score;
      localStorage.setItem(HIGHSCORE_KEY, String(highScore));
    }
    recordHallAndAchievements();

    const sc = SHIP_CLASSES[selectedShip] || SHIP_CLASSES.r90;
    endTitle.textContent = victory ? 'IMPÉRIO BYDO DERROTADO!' : `${sc.name} DESTRUÍDA`;
    endCopy.textContent = victory
      ? 'Parabéns, piloto! Você concluiu a campanha de R-Type III Ultimate!'
      : 'Suas vidas acabaram. Você pode continuar da fase atual ou iniciar uma nova campanha.';
    endScore.textContent = score.toLocaleString('pt-BR');
    endStage.textContent = gameMode === 'endless' ? `Fase ${String(stageIndex + 1).padStart(2, '0')} (∞)` : `${String(stageIndex + 1).padStart(2, '0')} / 06`;
    if (endForce) endForce.textContent = FORCE_TYPES[force.type].name;
    if (endKills) endKills.textContent = `${runStats.kills} / ${runStats.bosses}`;
    if (endCombo) endCombo.textContent = `${maxCombo}x`;
    if (endDamage) endDamage.textContent = Math.round(runStats.damageDealt).toLocaleString('pt-BR');
    endHighscore.textContent = highScore.toLocaleString('pt-BR');
    renderHallUI(endHallList, endAchBadges);
    btnEndContinue.hidden = victory;

    if (!endDialog.open) endDialog.showModal();
  }

  function update(dt) {
    // Espaço Profundo Realista (iGPU) + estrelas fallback
    SpaceBG?.update(dt, prefersReducedMotion);
    const starMult = prefersReducedMotion ? 0.3 : 1;
    for (const s of stars) {
      s.x -= s.speed * starMult * dt;
      if (s.x < -4) {
        s.x = W + 4;
        s.y = Math.random() * H;
      }
    }

    if (state !== 'playing') {
      animTime += dt;
      return;
    }

    const st = currentStage();
    scrollX += (boss ? 55 : 140) * dt;
    stageTimer += dt;
    dayNightTime += dt * 0.16; // Ciclo contínuo Ambiente Claro <-> Ambiente Escuro!
    // Navegação vertical dinâmica: a fase alterna entre avançar reto, SUBIR e DESCER!
    if (!boss && !isBonusStage) {
      verticalTimer -= dt;
      if (verticalTimer <= 0) {
        const modes = ['up', 'down', 'level'];
        verticalMode = modes[Math.floor(Math.random() * modes.length)];
        verticalTimer = 11 + Math.random() * 6;
        if (verticalMode === 'up') spawnPopup(W * 0.5, 48, '⬆️ SUBIDA VERTICAL NA CAVERNA!', '#38bdf8');
        else if (verticalMode === 'down') spawnPopup(W * 0.5, 48, '⬇️ MERGULHO PROFUNDO NO ABISMO!', '#c084fc');
      }
      const vDrift = verticalMode === 'up' ? -95 : verticalMode === 'down' ? 95 : 0;
      scrollY += vDrift * dt;
      if (vDrift !== 0) {
        for (const s of stars) {
          s.y = ((s.y - vDrift * dt * 0.38) % H + H) % H;
        }
      }
    } else {
      verticalMode = 'level';
    }
    elementTimer -= dt;
    if (elementTimer <= 0) {
      elementTimer = 16;
      currentElement = currentElement === 'fire' ? 'ice' : 'fire';
      spawnPopup(W * 0.5, 68, currentElement === 'fire' ? '🔥 ZONA DE FOGO ATIVA!' : '❄️ ZONA DE GELO ATIVA!', currentElement === 'fire' ? '#fb923c' : '#7dd3fc');
    }

    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) stageBanner.hidden = true;
    }
    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
    if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
    if (player.fireCooldown > 0) player.fireCooldown = Math.max(0, player.fireCooldown - dt);
    if (player.missileCooldown > 0) player.missileCooldown = Math.max(0, player.missileCooldown - dt);
    if (force.fireCooldown > 0) force.fireCooldown = Math.max(0, force.fireCooldown - dt);

    // Hyper Wave & Overheat
    if (player.hyperTimer > 0) {
      player.hyperTimer -= dt;
      if (player.hyperTimer <= 0) {
        player.hyperTimer = 0;
        player.overheatTimer = 2.6;
      }
      updateHUD();
    } else if (player.overheatTimer > 0) {
      player.overheatTimer = Math.max(0, player.overheatTimer - dt);
      updateHUD();
    }

    // Atualiza temporizadores de Combo e Overdrive
    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) comboCount = 0;
    }
    if (overdriveTimer > 0) {
      overdriveTimer = Math.max(0, overdriveTimer - dt);
    }

    // Movimento da R-90 Ragnarok (Manual ou Modo Bot com desvio de obstáculos e tiros!)
    const scMove = SHIP_CLASSES[selectedShip] || SHIP_CLASSES.r90;
    const speedTable = [195, 265, 340, 420];
    const spd = (speedTable[player.speedLevel - 1] || 265) * scMove.speedMult;
    let mx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    let my = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);

    if (botMode === 'human') {
      // BOT HUMANO ⌨️: simula um jogador real no teclado!
      // - Tempo de reação humano (~115–165ms)
      // - Entradas digitais puras de 8 direções (↑ ↓ ← →), sem velocidade extra!
      // - Carrega e solta Wave Cannon (Espaço), troca arma (F4), usa Force (C) e Overdrive (E) como um humano!
      humanBot.reactTimer -= dt;
      if (humanBot.reactTimer <= 0) {
        humanBot.reactTimer = 0.115 + Math.random() * 0.05;
        humanBot.aimJitter = (Math.random() - 0.5) * 24;

        const topLim = ceilingY() + 26;
        const botLim = floorY() - 26;
        const obSpd = boss ? 60 : 145;
        const xCands = [95, 165, 240];
        const ySteps = 9;
        let atkT = boss || enemies.find((e) => e.type === 'subboss') || currentAimTarget;
        const nearC = obstacles.find((o) => o.kind === 'laser_cannon' && o.x > player.x - 10 && o.x < W - 40);
        if (nearC && !boss) atkT = { x: nearC.x + nearC.w * 0.5, y: nearC.y + nearC.h * 0.5 };

        let bestX = player.x;
        let bestY = player.y;
        let bestScore = Infinity;

        for (const cx of xCands) {
          for (let yi = 0; yi < ySteps; yi++) {
            const cy = topLim + ((botLim - topLim) * yi) / (ySteps - 1);
            let danger = 0;
            for (const ob of obstacles) {
              for (const lookT of [0, 0.3, 0.65]) {
                const ox = ob.x - obSpd * lookT;
                const nearX = cx + 26 > ox && cx - 26 < ox + ob.w;
                if (ob.kind === 'laser_gate') {
                  if (((ob.laserTimer + lookT) % 3.3) >= 1.5 && cx + 30 > ox && cx - 30 < ox + ob.w) danger += 5500;
                  continue;
                }
                if (ob.kind === 'laser_cannon') {
                  const beamX = ox + ob.w * 0.5;
                  const cyEdge = ob.fromTop ? ob.y + ob.h : ob.y;
                  const bTop = ob.fromTop ? cyEdge : cyEdge - ob.beamLen;
                  const bBot = ob.fromTop ? cyEdge + ob.beamLen : cyEdge;
                  if (((ob.cannonTimer + lookT) % 3.2) >= 1.35 && Math.abs(cx - beamX) < 36 && cy + 18 > bTop && cy - 18 < bBot) danger += 6000;
                }
                if (ob.kind === 'blast_door') {
                  const fOpen = Math.max(0, Math.min(1, (Math.sin(ob.doorPhase + lookT * (1.7 + stageIndex * 0.08)) + 1.15) * 0.48));
                  const leafH = Math.max(14, ob.maxH * (1 - fOpen * 0.84));
                  const oy = ob.fromTop ? ob.topEdge : ob.botEdge - leafH;
                  if (nearX && cy + 22 > oy && cy - 22 < oy + leafH) danger += 6000;
                  continue;
                }
                let oy = ob.y;
                if (ob.kind === 'piston') {
                  const offset = Math.sin(ob.pistonPhase + lookT * (2.2 + stageIndex * 0.12)) * ob.pistonAmp;
                  oy = ob.fromTop ? ob.baseY + Math.max(0, offset) : ob.baseY - Math.max(0, offset);
                }
                if (nearX && cy + 24 > oy && cy - 24 < oy + ob.h) danger += 6500;
              }
            }
            for (const eb of enemyBullets) {
              const d = Math.hypot(cx - (eb.x + eb.vx * 0.18), cy - (eb.y + eb.vy * 0.18));
              if (d < 42) danger += (42 - d) * 65;
            }
            for (const e of enemies) {
              const safeR = (e.radius || e.r || 18) + 34;
              const d = Math.hypot(cx - (e.x + (e.vx || 0) * 0.18), cy - (e.y + (e.vy || 0) * 0.18));
              if (d < safeR) danger += (safeR - d) * 60;
            }
            if (atkT) danger += Math.abs(cy - (atkT.y + humanBot.aimJitter)) * 0.45;
            else danger += Math.abs(cy - H * 0.5) * 0.25;
            for (const p of powerups) {
              if (p.x > 40 && p.x < 300) {
                const dp = Math.hypot(cx - p.x, cy - p.y);
                if (dp < 120) danger -= (120 - dp) * 1.4;
              }
            }
            danger += Math.abs(cx - 145) * 0.2 + Math.hypot(cx - player.x, cy - player.y) * 0.18;
            if (danger < bestScore) { bestScore = danger; bestX = cx; bestY = cy; }
          }
        }

        // Converte decisão em TECLAS DIGITAIS (↑ ↓ ← →) com zona morta humana!
        humanBot.kLeft  = bestX < player.x - 16;
        humanBot.kRight = bestX > player.x + 16;
        humanBot.kUp    = bestY < player.y - 12;
        humanBot.kDown  = bestY > player.y + 12;
      }

      mx = (humanBot.kRight ? 1 : 0) - (humanBot.kLeft ? 1 : 0);
      my = (humanBot.kDown ? 1 : 0) - (humanBot.kUp ? 1 : 0);

      // Comportamento humano de tiro Z e carregamento de Wave Cannon (Espaço)
      humanBot.chargeCycle -= dt;
      if (humanBot.chargeHold > 0) {
        humanBot.kCharge = true;
        humanBot.kFire = false;
        humanBot.chargeHold -= dt;
        const rate = player.beamMode === 'mega' ? 0.55 : 0.42;
        player.charge = Math.min(1, player.charge + rate * dt);
        if (humanBot.chargeHold <= 0) {
          humanBot.kCharge = false;
          releaseChargedBeam();
          humanBot.chargeCycle = 3.2 + Math.random() * 2.5;
        }
      } else {
        humanBot.kCharge = false;
        humanBot.kFire = true;
        firePrimaryShot();
        if (humanBot.chargeCycle <= 0 && (boss || enemies.length >= 2) && player.overheatTimer <= 0 && player.hyperTimer <= 0) {
          humanBot.chargeHold = 0.85 + Math.random() * 0.55;
        }
      }

      // Ações de teclado humanas (Force Pod C, Aliada F3, Overdrive E, Troca de Arma F4)
      if (force.attached !== 'free' && (enemies.length >= 3 || boss)) toggleForcePod();
      if (!wingman.active && (boss || stageIndex >= 1)) {
        wingman.active = true;
        spawnPopup(player.x, player.y - 36, '⌨️ BOT HUMANO ATIVOU ALIADA (F3)', '#38bdf8');
      }
      if (overdriveMeter >= 100 && overdriveTimer <= 0) {
        humanBot.odDelay -= dt;
        if (humanBot.odDelay <= 0) {
          activateOverdrive();
          humanBot.odDelay = 0.4 + Math.random() * 0.4;
        }
      }
      humanBot.weaponSwapCd -= dt;
      if (humanBot.weaponSwapCd <= 0 && (boss || enemies.length >= 5)) {
        humanBot.weaponSwapCd = 14 + Math.random() * 8;
        cycleWeaponMode();
      }
    } else if (botMode === 'pro') {
      // IA Tática Avançada do Modo Bot: avalia grade 2D de segurança contra túneis, portas blindadas,
      // canhões laser, portões laser, pistões, enxames, chefes e projéteis!
      const topLim = ceilingY() + 24;
      const botLim = floorY() - 24;
      const obSpd = boss ? 60 : 145;
      const xCandidates = [75, 130, 195, 265];
      const ySteps = 11;

      // Alvo prioritário de ataque (canhão laser destrutível > subchefe > chefe > alvo mais próximo)
      let atkTarget = boss || enemies.find((e) => e.type === 'subboss') || currentAimTarget;
      const nearCannon = obstacles.find((o) => o.kind === 'laser_cannon' && o.x > player.x - 10 && o.x < W - 40);
      if (nearCannon && !boss) atkTarget = { x: nearCannon.x + nearCannon.w * 0.5, y: nearCannon.y + nearCannon.h * 0.5 };

      let bestX = player.x;
      let bestY = player.y;
      let bestScore = Infinity;

      for (const cx of xCandidates) {
        for (let yi = 0; yi < ySteps; yi++) {
          const cy = topLim + ((botLim - topLim) * yi) / (ySteps - 1);
          let danger = 0;

          // 1. Obstáculos (atuais e projetados 0.25s, 0.55s e 0.9s à frente)
          for (const ob of obstacles) {
            for (const lookT of [0, 0.25, 0.55, 0.9]) {
              const ox = ob.x - obSpd * lookT;
              const oxEnd = ox + ob.w;
              const nearX = cx + 26 > ox && cx - 26 < oxEnd;

              if (ob.kind === 'laser_gate') {
                const fTimer = (ob.laserTimer + lookT) % 3.3;
                const activeSoon = fTimer >= 1.45;
                if (activeSoon && cx + 32 > ox && cx - 32 < oxEnd) {
                  danger += lookT === 0 ? 9000 : 3200;
                }
                continue;
              }

              if (ob.kind === 'laser_cannon') {
                const fTimer = (ob.cannonTimer + lookT) % 3.2;
                const beamDanger = fTimer >= 1.25;
                const beamX = ox + ob.w * 0.5;
                const cyEdge = ob.fromTop ? ob.y + ob.h : ob.y;
                const bTop = ob.fromTop ? cyEdge : cyEdge - ob.beamLen;
                const bBot = ob.fromTop ? cyEdge + ob.beamLen : cyEdge;
                if (beamDanger && Math.abs(cx - beamX) < 38 && cy + 18 > bTop && cy - 18 < bBot) {
                  danger += lookT === 0 ? 9500 : 3600;
                }
              }

              if (ob.kind === 'blast_door') {
                const fPhase = ob.doorPhase + lookT * (1.7 + stageIndex * 0.08);
                const fOpen = Math.max(0, Math.min(1, (Math.sin(fPhase) + 1.15) * 0.48));
                const leafH = Math.max(14, ob.maxH * (1 - fOpen * 0.84));
                const oy = ob.fromTop ? ob.topEdge : ob.botEdge - leafH;
                if (nearX && cy + 22 > oy && cy - 22 < oy + leafH) {
                  danger += lookT === 0 ? 9500 : 3800;
                }
                continue;
              }

              let oy = ob.y;
              if (ob.kind === 'piston') {
                const fPhase = ob.pistonPhase + lookT * (2.2 + stageIndex * 0.12);
                const offset = Math.sin(fPhase) * ob.pistonAmp;
                oy = ob.fromTop ? ob.baseY + Math.max(0, offset) : ob.baseY - Math.max(0, offset);
              }
              if (nearX && cy + 24 > oy && cy - 24 < oy + ob.h) {
                danger += lookT === 0 ? 9500 : 4200 / (1 + lookT);
              }
            }
          }

          // 2. Projéteis inimigos (posição atual e projeção futura)
          for (const eb of enemyBullets) {
            for (const lt of [0.06, 0.22, 0.4]) {
              const bx = eb.x + eb.vx * lt;
              const by = eb.y + eb.vy * lt;
              const d = Math.hypot(cx - bx, cy - by);
              if (d < 44) danger += (44 - d) * (lt < 0.15 ? 85 : 42);
            }
          }

          // 3. Corpos de inimigos e Chefe (evita colisões frontais com kamikazes e cobras!)
          for (const e of enemies) {
            const ex = e.x + (e.vx || 0) * 0.22;
            const ey = e.y + (e.vy || 0) * 0.22;
            const safeR = (e.radius || e.r || 18) + 38;
            const d = Math.hypot(cx - ex, cy - ey);
            if (d < safeR) danger += (safeR - d) * 75;
          }
          if (boss) {
            const dBoss = Math.hypot(cx - boss.x, cy - boss.y);
            if (dBoss < boss.radius + 75) danger += (boss.radius + 75 - dBoss) * 90;
          }

          // 4. Recompensas táticas (alinhamento de tiro + coleta segura de power-ups + suavidade)
          if (atkTarget) {
            danger += Math.abs(cy - atkTarget.y) * 0.42;
          } else {
            danger += Math.abs(cy - H * 0.5) * 0.22;
          }
          for (const p of powerups) {
            if (p.x > 40 && p.x < 340) {
              const dp = Math.hypot(cx - p.x, cy - p.y);
              if (dp < 140) danger -= (140 - dp) * (p.type === 'armor' ? 1.8 : 1.1);
            }
          }
          danger += Math.abs(cx - 140) * 0.18 + Math.hypot(cx - player.x, cy - player.y) * 0.14;

          if (danger < bestScore) {
            bestScore = danger;
            bestX = cx;
            bestY = cy;
          }
        }
      }

      const dx = bestX - player.x;
      const dy = bestY - player.y;
      mx = Math.abs(dx) > 6 ? Math.max(-1, Math.min(1, dx / 26)) : 0;
      my = Math.abs(dy) > 5 ? Math.max(-1, Math.min(1, dy / 22)) : 0;

      firePrimaryShot();
      if (force.attached !== 'free' && (enemies.length >= 2 || boss)) {
        toggleForcePod();
      }
      // Ativa automaticamente Overdrive quando cheio em perigo, subchefe ou chefão!
      if (overdriveMeter >= 100 && overdriveTimer <= 0 && (boss || enemies.length >= 4 || outerShield === 0)) {
        activateOverdrive();
      }
      // Ativa automaticamente a Nave Aliada em chefes/subchefes ou aperto se ainda não estiver ativa
      if (!wingman.active && (boss || enemies.some((e) => e.type === 'subboss') || stageIndex >= 1)) {
        wingman.active = true;
        spawnPopup(player.x, player.y - 36, '🛸 NAVE ALIADA BOT ATIVADA!', '#38bdf8');
      }
    }

    if (mx && my) {
      const mag = Math.hypot(mx, my);
      if (mag > 1) { mx /= mag; my /= mag; }
    }
    const moveSpd = botMode === 'pro' ? spd * 1.15 : spd;
    player.vy = my * moveSpd;
    player.x = Math.max(30, Math.min(W - 40, player.x + mx * moveSpd * dt));
    player.y = Math.max(ceilingY() + 16, Math.min(floorY() - 16, player.y + my * moveSpd * dt));

    // Desgaste progressivo da Proteção Externa (mais justo para manter a jogabilidade equilibrada!)
    if (outerShield > 0) {
      shieldIntegrity -= (1.45 + Math.min(2.4, stageIndex * 0.2)) * dt;
      if (shieldIntegrity <= 0) {
        outerShield = Math.max(0, outerShield - 1);
        shieldIntegrity = outerShield > 0 ? 80 : 0;
        spawnPopup(player.x, player.y - 32, '🛡️ ESCUDO DISSIPOU!', '#ff9f1c');
        updateHUD();
      }
    }

    // ECOSSISTEMA VIVO DE DRONES EXCLUSIVO DA NAVE (0 -> 3 drones evoluídos pelo abate!)
    if (ecoDrones > 0) {
      ecoFireCd -= dt;
      const scEco = SHIP_CLASSES[selectedShip] || SHIP_CLASSES.r90;
      const ecoColor =
        selectedShip === 'valkyrie' ? '#facc15' :
        selectedShip === 'nova'     ? '#fb923c' :
        selectedShip === 'phantom'  ? '#c084fc' :
        selectedShip === 'titan'    ? '#34d399' :
        selectedShip === 'shadow'   ? '#22d3ee' : '#38bdf8';

      for (let d = 0; d < ecoDrones; d++) {
        const angD = animTime * 2.1 + (d * Math.PI * 2) / ecoDrones;
        const dx = player.x + Math.cos(angD) * 58;
        const dy = player.y + Math.sin(angD) * 46;
        // Cada drone do ecossistema intercepta tiros inimigos!
        for (let i = enemyBullets.length - 1; i >= 0; i--) {
          if (Math.hypot(enemyBullets[i].x - dx, enemyBullets[i].y - dy) < 15) {
            spawnExplosion(enemyBullets[i].x, enemyBullets[i].y, ecoColor, 4);
            enemyBullets.splice(i, 1);
            if (selectedShip === 'titan' && outerShield > 0) {
              shieldIntegrity = Math.min(100, shieldIntegrity + 4);
            }
          }
        }
        // Disparo autônomo com o poder característico de cada nave!
        if (ecoFireCd <= 0 && (enemies.length > 0 || boss)) {
          const tgt = currentAimTarget || boss || enemies[0];
          const aShot = tgt ? Math.atan2(tgt.y - dy, tgt.x - dx) : 0;
          const dDmg = Math.round(9 * perks.dmgMult * scEco.dmgMult);
          if (selectedShip === 'nova' && tgt && Math.hypot(tgt.x - dx, tgt.y - dy) < 290) {
            teslaBeams.push({ x1: dx, y1: dy, x2: tgt.x, y2: tgt.y, life: 0.12, color: '#fde047' });
            tgt.hp -= dDmg;
          } else {
            bullets.push({
              x: dx + Math.cos(aShot) * 8,
              y: dy + Math.sin(aShot) * 8,
              vx: Math.cos(aShot) * 720,
              vy: Math.sin(aShot) * 720,
              w: 13, h: 3.5, damage: dDmg,
              pierce: false,
              homing: selectedShip === 'valkyrie' || selectedShip === 'phantom',
              color: ecoColor, core: '#ffffff'
            });
          }
        }
      }
      if (ecoFireCd <= 0 && (enemies.length > 0 || boss)) {
        ecoFireCd = Math.max(0.24, 0.42 / (perks.fireRateMult || 1));
      }
    }

    // Bits Orbitais Clássicos bloqueiam projéteis inimigos (acima e abaixo da nave)!
    if (bitsCount > 0) {
      const bitOffsets = bitsCount >= 2 ? [-36, 36] : [-36];
      for (const by of bitOffsets) {
        const bx = player.x - 4;
        const bby = player.y + by + Math.sin(animTime * 6 + by) * 3;
        for (let i = enemyBullets.length - 1; i >= 0; i--) {
          if (Math.hypot(enemyBullets[i].x - bx, enemyBullets[i].y - bby) < 17) {
            spawnExplosion(enemyBullets[i].x, enemyBullets[i].y, '#38f2ff', 5);
            enemyBullets.splice(i, 1);
          }
        }
      }
    }

    // Átomos 360° interceptam projéteis inimigos ao redor da R-90!
    atomAngle += (prefersReducedMotion ? 1.2 : 3.6) * dt;
    if (atoms > 0) {
      const orbitR = 46 + Math.min(26, (atoms + atomLives * 12) * 0.6);
      for (let i = enemyBullets.length - 1; i >= 0; i--) {
        const eb = enemyBullets[i];
        if (Math.hypot(eb.x - player.x, eb.y - player.y) <= orbitR) {
          spawnExplosion(eb.x, eb.y, '#a3e635', 5);
          enemyBullets.splice(i, 1);
        }
      }
    }

    // Segunda Nave Aliada Bot (Atalho F3): ESPELHO DE PODER DO JOGADOR em outra área da tela!
    if (wingman.active) {
      const topL = ceilingY() + 34;
      const botL = floorY() - 34;
      // Posiciona-se no hemisfério oposto ao jogador (nunca grudada!) e caça inimigos da outra faixa
      let targetX = Math.max(90, Math.min(W * 0.44, (player.x < W * 0.28 ? player.x + 125 : player.x - 95) + Math.sin(animTime * 1.6) * 42));
      let targetY = H - player.y;

      // Escolhe um inimigo na outra área da tela para cobrir o campo inteiro!
      const farEnemy = enemies.find((e) => e.x > wingman.x - 20 && Math.abs(e.y - player.y) > 95);
      if (farEnemy) {
        targetY = farEnemy.y;
      } else if (boss) {
        targetY = boss.y + (player.y > boss.y ? -90 : 90);
      }

      // Desvia de obstáculos e tiros inimigos na própria faixa
      for (const ob of obstacles) {
        if (ob.x + ob.w > wingman.x - 20 && ob.x < wingman.x + 180) {
          if (ob.fromTop) targetY = Math.max(targetY, ob.y + ob.h + 36);
          else if (ob.y + ob.h >= floorY() - 12) targetY = Math.min(targetY, ob.y - 36);
        }
      }
      for (const eb of enemyBullets) {
        if (Math.hypot(eb.x - wingman.x, eb.y - wingman.y) < 68) {
          targetY += wingman.y >= eb.y ? 56 : -56;
          break;
        }
      }
      targetY = Math.max(topL, Math.min(botL, targetY));

      const nextY = wingman.y + (targetY - wingman.y) * Math.min(1, dt * 6.5);
      wingman.vy = (nextY - wingman.y) / Math.max(0.001, dt);
      wingman.x += (targetX - wingman.x) * Math.min(1, dt * 5.5);
      wingman.y = Math.max(ceilingY() + 18, Math.min(floorY() - 18, nextY));

      wingman.fireCd -= dt;
      if (wingman.fireCd <= 0 && (enemies.length > 0 || boss) && bullets.length < 110) {
        const scW = SHIP_CLASSES[selectedShip] || SHIP_CLASSES.r90;
        const odFireW = overdriveTimer > 0 ? 1.55 : 1.0;
        wingman.fireCd = Math.max(0.12, 0.18 / (scW.fireRateMult * (perks.fireRateMult || 1) * (1 + perks.wingmanTurbo * 0.25) * odFireW));
        const sFormW = getShipForm();
        const odDmgW = overdriveTimer > 0 ? 1.42 : 1.0;
        const wDmg = Math.round((10 + (sFormW - 1) * 2.5) * perks.dmgMult * scW.dmgMult * odDmgW * (1 + (player.armorTier || 0) * 0.15));

        // Espelho de poder do jogador (até 3 feixes concentrados com dano equivalente para zero gargalo!)
        const wOffsets = sFormW >= 5 ? [-10, 0, 10] : sFormW >= 2 ? [-6, 6] : [0];
        const beamScale = sFormW >= 7 ? 1.65 : sFormW >= 5 ? 1.35 : 1.0;
        for (const offY of wOffsets) {
          bullets.push({
            x: wingman.x + 24,
            y: wingman.y + offY,
            vx: 760 + sFormW * 15,
            vy: 0,
            w: activeWeaponMode === 'railgun' ? 38 + sFormW * 3 : 18 + sFormW,
            h: activeWeaponMode === 'railgun' ? 6 : 4,
            damage: Math.round((activeWeaponMode === 'railgun' ? wDmg * 1.9 : wDmg) * beamScale),
            pierce: activeWeaponMode === 'railgun',
            homing: activeWeaponMode === 'swarm' || activeWeaponMode === 'homing_laser' || selectedShip === 'phantom',
            color: WEAPON_MODES[activeWeaponMode].color,
            core: '#ffffff'
          });
        }
        if ((activeWeaponMode === 'tesla' || selectedShip === 'nova') && enemies.length > 0 && teslaBeams.length < 14) {
          const nearT = enemies.find((e) => e.x > wingman.x && Math.hypot(e.x - wingman.x, e.y - wingman.y) < 310);
          if (nearT) {
            teslaBeams.push({ x1: wingman.x + 22, y1: wingman.y, x2: nearT.x, y2: nearT.y, life: 0.12, color: '#7dd3fc' });
            nearT.hp -= Math.round(wDmg * 0.9);
            nearT.hitFlash = 0.12;
          }
        }
        if ((activeWeaponMode === 'swarm' || selectedShip === 'valkyrie') && bullets.length < 106) {
          for (const sy of [-10, 10]) {
            bullets.push({
              x: wingman.x + 10, y: wingman.y + sy, vx: 320, vy: sy * 6, w: 12, h: 4,
              damage: Math.round(wDmg * 0.85), pierce: false, homing: true, color: '#facc15', core: '#ffffff'
            });
          }
        } else if (activeWeaponMode === 'spread' && bullets.length < 106) {
          for (const a of [-0.26, 0.26]) {
            bullets.push({
              x: wingman.x + 20, y: wingman.y, vx: Math.cos(a) * 690, vy: Math.sin(a) * 690,
              w: 14, h: 4, damage: Math.round(wDmg * 0.72), pierce: false, color: '#34d399', core: '#ffffff'
            });
          }
        }
      }
    }

    for (let i = teslaBeams.length - 1; i >= 0; i--) {
      teslaBeams[i].life -= dt;
      if (teslaBeams[i].life <= 0) teslaBeams.splice(i, 1);
    }

    // Tiro contínuo com Z ou Auto-Fire no Touch (sem acumular) e carregamento do Wave Cannon com Espaço
    if (keys.fire || (touchUiMode === 'on' && touchAutoFire && !keys.charge)) {
      firePrimaryShot();
    }
    if (keys.charge) {
      if (player.overheatTimer <= 0 && player.hyperTimer <= 0) {
        const rate = player.beamMode === 'hyper' ? 0.52 : 0.75;
        player.charge = Math.min(1, player.charge + rate * dt);
        updateHUD();
      } else if (player.hyperTimer > 0) {
        firePrimaryShot();
      }
    }

    // Mira precisa dos pods giratórios: encontra o inimigo/chefe mais próximo na frente da nave
    currentAimTarget = null;
    let bestAimDist = 520;
    if (boss) {
      currentAimTarget = boss;
      bestAimDist = Math.hypot(boss.x - player.x, boss.y - player.y);
    }
    for (const e of enemies) {
      if (e.x < player.x - 40) continue;
      const d = Math.hypot(e.x - player.x, e.y - player.y);
      if (d < bestAimDist) {
        bestAimDist = d;
        currentAimTarget = e;
      }
    }
    if (currentAimTarget) {
      currentAimAngle = Math.atan2(currentAimTarget.y - player.y, currentAimTarget.x - player.x);
    } else {
      currentAimAngle = 0;
    }

    // Movimento dos 3 Force Pods Caçadores + 3 Clones Orbitais ao redor da nave!
    force.spin += (force.type === 'cyclone' && force.attached === 'free' ? 16 : 4.5) * dt;
    if (force.attached !== 'free') {
      // Acoplados: Pod 0 na FRENTE (+36), Pod 1 ATRÁS (-36), Pod 2 acima (-40)
      force.x += (player.x + 36 - force.x) * Math.min(1, dt * 16);
      force.y += (player.y - force.y) * Math.min(1, dt * 16);
      hunterPods[0].x = force.x; hunterPods[0].y = force.y;
      hunterPods[1].x += (player.x - 36 - hunterPods[1].x) * Math.min(1, dt * 16);
      hunterPods[1].y += (player.y - hunterPods[1].y) * Math.min(1, dt * 16);
      hunterPods[2].x += (player.x - hunterPods[2].x) * Math.min(1, dt * 16);
      hunterPods[2].y += (player.y - 40 - hunterPods[2].y) * Math.min(1, dt * 16);
      cachedForcePods = getAllForcePods();
    } else {
      // 3 PODS CAÇADORES AUTÔNOMOS À FRENTE + 3 CLONES ORBITANDO AO REDOR DA NAVE!
      force.orbitAngle = (force.orbitAngle || 0) + 2.5 * dt;
      for (let p = 0; p < 3; p++) {
        const hp = hunterPods[p];
        // Cada Pod escolhe um alvo independente na frente da tela (ou patrulha setores diferentes!)
        let tx = Math.min(W - 95, player.x + 220 + p * 110 + Math.cos(force.orbitAngle + p * 2.1) * 90);
        let ty = H * (p === 0 ? 0.3 : p === 1 ? 0.7 : 0.5) + Math.sin(force.orbitAngle * 1.3 + p * 2.1) * 110;
        if (boss) {
          tx = Math.max(player.x + 80, boss.x - 115 + Math.cos(force.orbitAngle + p * 2.1) * 50);
          ty = boss.y + (p === 0 ? -72 : p === 1 ? 72 : 0);
        } else if (enemies.length > 0) {
          const tgt = enemies[p % enemies.length];
          tx = Math.max(120, Math.min(W - 60, tgt.x - 95));
          ty = tgt.y;
        }
        ty = Math.max(ceilingY() + 20, Math.min(floorY() - 20, ty));
        hp.x += (tx - hp.x) * Math.min(1, dt * 5.2);
        hp.y += (ty - hp.y) * Math.min(1, dt * 5.8);
      }
      force.x = hunterPods[0].x;
      force.y = hunterPods[0].y;
      cachedForcePods = getAllForcePods();
    }

    // Sinergia Fortaleza Aegis (Titan + Round): regenera Escudo periodicamente!
    const actSyn = getActiveSynergy();
    if (actSyn?.id === 'aegis_fortress' && outerShield > 0) {
      synergyRegenTimer += dt;
      if (synergyRegenTimer >= 4.0) {
        synergyRegenTimer = 0;
        shieldIntegrity = Math.min(100, shieldIntegrity + 8);
      }
    }

    // TODOS os Force Pods (acoplados Frente/Trás ou Caçando Autônomos na tela!) disparam com mira precisa!
    if (force.fireCooldown <= 0 && (enemies.length > 0 || boss || keys.fire) && bullets.length < 92) {
      force.fireCooldown = Math.max(0.14, 0.21 / (perks.fireRateMult || 1));
      const fDmg = Math.round(11 * perks.dmgMult * (1 + (force.podLevel - 1) * 0.12));
      for (const pod of cachedForcePods) {
        if (bullets.length >= 96) break;
        const ang = (force.attached !== 'free' && pod.podIndex === 1 && !currentAimTarget)
          ? Math.PI
          : (currentAimTarget ? Math.atan2(currentAimTarget.y - pod.y, currentAimTarget.x - pod.x) : 0);
        const isPierceSyn = actSyn?.id === 'quantum_vortex' || actSyn?.id === 'aegis_fortress';
        bullets.push({
          x: pod.x + Math.cos(ang) * 14,
          y: pod.y + Math.sin(ang) * 14,
          vx: Math.cos(ang) * 740,
          vy: Math.sin(ang) * 740,
          w: actSyn?.id === 'aegis_fortress' ? 28 : 18,
          h: actSyn?.id === 'aegis_fortress' ? 7 : 4.5,
          damage: pod.isClone ? Math.round(fDmg * 0.78) : (actSyn?.id === 'solar_cyclone' ? Math.round(fDmg * 1.3) : fDmg),
          pierce: activeWeaponMode === 'railgun' || isPierceSyn,
          homing: activeWeaponMode === 'swarm' || activeWeaponMode === 'homing_laser' || actSyn?.id === 'phantom_swarm',
          color: pod.isClone ? '#38f2ff' : (actSyn?.id === 'quantum_vortex' ? '#c084fc' : FORCE_TYPES[force.type].color),
          core: '#ffffff'
        });
        if (actSyn?.id === 'solar_cyclone' && currentAimTarget && teslaBeams.length < 14 && Math.hypot(currentAimTarget.x - pod.x, currentAimTarget.y - pod.y) < 310) {
          teslaBeams.push({ x1: pod.x, y1: pod.y, x2: currentAimTarget.x, y2: currentAimTarget.y, life: 0.11, color: '#fde047' });
          currentAimTarget.hp -= Math.round(fDmg * 0.65);
        }
        if (actSyn?.id === 'phantom_swarm' && bullets.length < 108) {
          bullets.push({
            x: pod.x, y: pod.y, vx: 300, vy: (pod.podIndex % 2 === 0 ? -1 : 1) * 90,
            w: 12, h: 4, damage: Math.round(fDmg * 0.9), pierce: false, homing: true, color: '#38bdf8', core: '#ffffff'
          });
        }
      }
      addForcePodXP(1);
    }

    // Modo Fase Bônus de Hiperespaço (13s de velocidade warp + chuva de cápsulas/recursos!)
    if (isBonusStage) {
      scrollX += 460 * dt;
      bonusTimer -= dt;
      bonusDropCd -= dt;
      if (bonusDropCd <= 0) {
        bonusDropCd = 0.42;
        const pool = ['armor', 'bit', 'red', 'blue', 'yellow', 'speed'];
        const pick = pool[Math.floor(Math.random() * pool.length)];
        powerups.push({
          x: W + 24,
          y: ceilingY() + 36 + Math.random() * (floorY() - ceilingY() - 72),
          vx: -230,
          type: pick,
          phase: Math.random() * 6
        });
        addAtoms(1);
      }
      if (bonusTimer <= 0) {
        isBonusStage = false;
        spawnPopup(player.x, player.y - 34, '🚀 FIM DO HIPERESPAÇO!', '#38f2ff');
        loadStage(bonusReturnStage);
        return;
      }
    } else {
      // Eventos de Clima/Perigo Espacial (Chuva de Meteoros, Tempestade Solar EMP, Poço Gravitacional)
      if (spaceEvent.activeTimer > 0) {
        spaceEvent.activeTimer -= dt;
        if (spaceEvent.type === 'meteor_shower') {
          spaceEvent.meteorCd -= dt;
          if (spaceEvent.meteorCd <= 0 && enemies.length < 18) {
            spaceEvent.meteorCd = 0.55;
            const mHp = scaleEnemyHp(24, 'small');
            enemies.push({
              type: 'meteor',
              x: W + 28,
              y: ceilingY() + 26 + Math.random() * (floorY() - ceilingY() - 52),
              vx: -(310 + Math.random() * 90),
              vy: (Math.random() - 0.5) * 95,
              hp: mHp,
              maxHp: mHp,
              radius: 16,
              r: 16,
              color: '#f97316',
              score: 160,
              fireCd: 99
            });
          }
        } else if (spaceEvent.type === 'gravity_well') {
          const dxG = spaceEvent.gx - player.x;
          const dyG = spaceEvent.gy - player.y;
          const dG = Math.hypot(dxG, dyG) || 1;
          if (dG > 36 && dG < 340) {
            player.x += (dxG / dG) * 58 * dt;
            player.y += (dyG / dG) * 58 * dt;
          }
          for (const eb of enemyBullets) {
            const edx = spaceEvent.gx - eb.x;
            const edy = spaceEvent.gy - eb.y;
            const ed = Math.hypot(edx, edy) || 1;
            if (ed < 260) {
              eb.vx += (edx / ed) * 140 * dt;
              eb.vy += (edy / ed) * 140 * dt;
            }
          }
        }
        if (spaceEvent.activeTimer <= 0) {
          spaceEvent.type = 'none';
          spaceEvent.timer = 18 + Math.random() * 8;
        }
      } else if (!boss && stageClearTimer === 0) {
        spaceEvent.timer -= dt;
        if (spaceEvent.timer <= 0) {
          const evs = ['meteor_shower', 'solar_emp', 'gravity_well'];
          const chosen = evs[Math.floor(Math.random() * evs.length)];
          spaceEvent.type = chosen;
          spaceEvent.activeTimer = 9.0;
          spaceEvent.meteorCd = 0.2;
          spaceEvent.gx = W * (0.45 + Math.random() * 0.25);
          spaceEvent.gy = H * (0.32 + Math.random() * 0.36);
          const labels = {
            meteor_shower: '☄️ ALERTA: CHUVA DE METEOROS!',
            solar_emp: '☀️ TEMPESTADE SOLAR EMP!',
            gravity_well: '🕳️ POÇO GRAVITACIONAL ATIVO!'
          };
          spawnPopup(W * 0.5, 62, labels[chosen], '#fde047');
        }
      }
    }

    // Obstáculos onde SOBE e DESCE (antes do Chefe) com proteção anti-sobreposição (nunca fecha a caverna!)
    if (!boss && !isBonusStage && stageClearTimer === 0) {
      obstacleTimer -= dt;
      if (obstacleTimer <= 0) {
        const rightmostEnd = obstacles.reduce((m, o) => Math.max(m, o.x + o.w), 0);
        if (rightmostEnd < W - 110) {
          const customCd = spawnObstaclePattern();
          obstacleTimer = customCd || Math.max(2.8, 4.8 - stageIndex * 0.2);
        }
      }
    }
    const obScroll = (boss ? 60 : 145) * dt;
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const ob = obstacles[i];
      if (!ob) continue;
      ob.x -= obScroll;
      if (ob.hitFlash > 0) ob.hitFlash -= dt;

      // Pistão Móvel sobe e desce ritmicamente!
      if (ob.kind === 'piston') {
        ob.pistonPhase += dt * (2.2 + stageIndex * 0.12);
        const offset = Math.sin(ob.pistonPhase) * ob.pistonAmp;
        ob.y = ob.fromTop ? ob.baseY + Math.max(0, offset) : ob.baseY - Math.max(0, offset);
      }

      // Serra Circular Orbital gira e oscila na vertical!
      if (ob.kind === 'saw_blade') {
        ob.sawPhase += dt * (2.1 + stageIndex * 0.1);
        ob.y = ob.baseY + Math.sin(ob.sawPhase) * ob.sawAmp;
      }

      // Portas Blindadas que Abrem e Fecham suavemente em ciclo (com janela justa de passagem!)
      if (ob.kind === 'blast_door') {
        ob.doorPhase += dt * (1.7 + stageIndex * 0.08);
        ob.openRatio = Math.max(0, Math.min(1, (Math.sin(ob.doorPhase) + 1.15) * 0.48));
        const leafH = Math.max(14, ob.maxH * (1 - ob.openRatio * 0.84));
        ob.h = leafH;
        ob.y = ob.fromTop ? ob.topEdge : ob.botEdge - leafH;
      }

      // Canhão de Laser Fixo: ciclo Espera (1.5s) -> Carregando Mira (0.95s) -> Feixe Letal (0.75s)
      if (ob.kind === 'laser_cannon') {
        ob.cannonTimer = (ob.cannonTimer + dt) % 3.2;
        ob.charging = ob.cannonTimer >= 1.5 && ob.cannonTimer < 2.45;
        ob.firing = ob.cannonTimer >= 2.45;
        // Colisão da R-90 com o feixe de laser contínuo disparado pelo canhão!
        if (ob.firing) {
          const cx = ob.x + ob.w * 0.5;
          const cy = ob.fromTop ? ob.y + ob.h : ob.y;
          const beamTop = ob.fromTop ? cy : cy - ob.beamLen;
          const beamBot = ob.fromTop ? cy + ob.beamLen : cy;
          if (Math.abs(player.x - cx) < 18 && player.y + 10 > beamTop && player.y - 10 < beamBot) {
            damagePlayer(false);
            break;
          }
        }
      }

      // Barreira Laser Pulsante: ciclo Off (1.6s) -> Aviso (0.6s) -> Disparo Ativo (1.1s)
      if (ob.kind === 'laser_gate') {
        ob.laserTimer = (ob.laserTimer + dt) % 3.3;
        ob.laserWarn = ob.laserTimer >= 1.6 && ob.laserTimer < 2.2;
        ob.laserOn = ob.laserTimer >= 2.2;
      }

      // Colisão de projéteis com obstáculos (ignora laser_gate)
      if (ob.kind !== 'laser_gate') {
        for (let j = bullets.length - 1; j >= 0; j--) {
          const b = bullets[j];
          if (b.x + b.w * 0.5 > ob.x && b.x - b.w * 0.5 < ob.x + ob.w && b.y + b.h * 0.5 > ob.y && b.y - b.h * 0.5 < ob.y + ob.h) {
            if (ob.destructible) {
              ob.hp -= b.damage;
              ob.hitFlash = 0.1;
              if (!b.pierce) bullets.splice(j, 1);
              if (ob.hp <= 0) {
                AudioFX.playExplosion(false);
                spawnExplosion(ob.x + ob.w / 2, ob.y + ob.h / 2, '#facc15', 22);
                addLightFlash(ob.x + ob.w / 2, ob.y + ob.h / 2, 110, '#fde047');
                score += 500;
                powerups.push({
                  x: ob.x + ob.w / 2,
                  y: ob.y + ob.h / 2,
                  vx: -55,
                  type: Math.random() < 0.7 ? 'armor' : 'red',
                  phase: 0
                });
                obstacles.splice(i, 1);
                break;
              }
            } else if (!b.pierce) {
              spawnExplosion(b.x, b.y, '#94a3b8', 3);
              bullets.splice(j, 1);
            }
          }
        }
      }
      if (!obstacles[i]) continue;

      // Colisão da R-90 com obstáculo sólido (tira 1 vida direto!) ou barreira laser (desgasta escudo/casco)
      const isHazardous = ob.kind !== 'laser_gate' || ob.laserOn;
      if (isHazardous && player.x + 15 > ob.x && player.x - 15 < ob.x + ob.w && player.y + 10 > ob.y && player.y - 10 < ob.y + ob.h) {
        damagePlayer(ob.kind !== 'laser_gate');
        break;
      }
      if (obstacles[i] && ob.x + ob.w < -80) obstacles.splice(i, 1);
    }

    for (let i = lightFlashes.length - 1; i >= 0; i--) {
      lightFlashes[i].life -= dt;
      if (lightFlashes[i].life <= 0) lightFlashes.splice(i, 1);
    }

    // Progressão da Fase, INVASOR SECRETO, SUBCHEFE no meio da fase e CHEFÃO no final!
    if (!boss && !isBonusStage && stageClearTimer === 0) {
      if (!invaderSpawned && stageTimer >= st.duration * 0.26) {
        invaderSpawned = true;
        if (Math.random() < 0.45 || stageIndex === 1) {
          spawnSecretInvader();
        }
      }
      if (!subbossSpawned && stageTimer >= st.duration * 0.48) {
        subbossSpawned = true;
        spawnMidBoss();
      }
      if (stageTimer >= st.duration && !enemies.some((e) => e.type === 'subboss')) {
        spawnStageBoss();
      } else {
        spawnTimer -= dt;
        if (spawnTimer <= 0 && enemies.length < 15) {
          spawnEnemyWave();
          spawnTimer = Math.max(0.85, 1.55 - stageIndex * 0.09);
        }
        carrierTimer -= dt;
        if (carrierTimer <= 0) {
          spawnPowerupCarrier();
          carrierTimer = 9.0;
        }
      }
    }

    // Transição após vencer o Chefe -> Abre Cartas Roguelike + Fases Infinitas!
    if (stageClearTimer > 0) {
      stageClearTimer -= dt;
      if (stageClearTimer <= 0) {
        if (gameMode === 'endless' || stageIndex + 1 < 20) {
          openUpgradeDialog(stageIndex + 1);
        } else {
          triggerEndScreen(true);
        }
        return;
      }
    }

    // Atualiza projéteis do jogador
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      if (b.homing) {
        let target = boss;
        if (!target && enemies.length > 0) {
          target = enemies[0];
        }
        if (target) {
          const dx = target.x - b.x;
          const dy = target.y - b.y;
          const d = Math.hypot(dx, dy) || 1;
          b.vx += ((dx / d) * 520 - b.vx) * Math.min(1, dt * 6);
          b.vy += ((dy / d) * 520 - b.vy) * Math.min(1, dt * 6);
        }
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.bounces > 0) {
        if (b.y < ceilingY() + 4) {
          b.y = ceilingY() + 4;
          b.vy = Math.abs(b.vy);
          b.bounces--;
        } else if (b.y > floorY() - 4) {
          b.y = floorY() - 4;
          b.vy = -Math.abs(b.vy);
          b.bounces--;
        }
      } else if (b.groundSlide) {
        if (b.y < ceilingY() + 6) {
          b.y = ceilingY() + 6;
          b.vy = 0;
        } else if (b.y > floorY() - 6) {
          b.y = floorY() - 6;
          b.vy = 0;
        }
      }

      if (b.x > W + 90 || b.x < -90 || b.y < -40 || b.y > H + 40) {
        bullets.splice(i, 1);
      }
    }

    // Atualiza inimigos (com FÚRIA PROGRESSIVA perto da morte + Spawners soltando drones menores!)
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);

      // Fator de Fúria (0 = cheio, 1 = quase morto -> fica mais rápido e agressivo!)
      const rage = e.maxHp ? Math.max(0, Math.min(1, 1 - e.hp / e.maxHp)) : 0;
      const rageSpdMult = 1 + rage * 0.45;

      if (e.type === 'scout' || e.type === 'micro_drone' || e.type === 'stealth_manta' || e.type === 'plasma_jelly' || e.type === 'bio_leech' || e.type === 'spore_hive' || e.type === 'xeno_mantis' || e.type === 'abyss_eye' || e.type === 'dread_squid' || e.type === 'void_seraph' || e.type === 'crimson_leviathan' || e.type === 'omega_prism' || e.type === 'bone_dragon' || e.type === 'nebula_ray' || e.type === 'void_hydra_spawn') {
        e.phase += dt * (e.type === 'micro_drone' ? 5.6 : e.type === 'bio_leech' || e.type === 'void_hydra_spawn' ? 4.8 : e.type === 'stealth_manta' || e.type === 'xeno_mantis' || e.type === 'nebula_ray' ? 3.5 : 2.6);
        e.x += e.vx * rageSpdMult * dt;
        const amp = e.type === 'micro_drone' ? 32 : e.type === 'nebula_ray' ? 76 : e.type === 'stealth_manta' || e.type === 'xeno_mantis' ? 62 : e.type === 'bio_leech' || e.type === 'void_hydra_spawn' ? 52 : 44;
        e.y = Math.max(ceilingY() + 24, Math.min(floorY() - 24, (e.baseY ?? e.y) + Math.sin(e.phase) * amp));
      } else if (e.type === 'orbital_spinner' || e.type === 'cryo_urchin') {
        e.phase += dt * 5.2;
        e.x += e.vx * rageSpdMult * dt;
        e.y += (e.vy || 0) * rageSpdMult * dt;
        if (e.y < ceilingY() + 30 || e.y > floorY() - 30) e.vy = -(e.vy || 0);
      } else if (e.type === 'snake') {
        e.phase += dt * (3.8 + rage * 2.0);
        e.x += e.vx * rageSpdMult * dt;
        e.y += ((player.y - e.y) * (0.8 + rage * 0.5) + Math.sin(e.phase) * 120) * dt;
        e.y = Math.max(ceilingY() + 22, Math.min(floorY() - 22, e.y));
        let prevX = e.x, prevY = e.y;
        for (const s of (e.segments || [])) {
          const dx = prevX - s.x;
          const dy = prevY - s.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist > 16) {
            s.x = prevX - (dx / dist) * 16;
            s.y = prevY - (dy / dist) * 16;
          }
          prevX = s.x; prevY = s.y;
        }
      } else if (e.type === 'invader') {
        e.phase += dt * 3.1;
        e.escapeTimer = (e.escapeTimer ?? 18) - dt;
        if (e.escapeTimer <= 0) {
          e.x += 420 * dt;
          if (e.x > W + 90) {
            spawnPopup(W - 140, e.y, '💨 INVASOR FUGIU!', '#94a3b8');
            enemies.splice(i, 1);
            continue;
          }
        } else {
          if (e.x > e.targetX) e.x -= 130 * dt;
          else e.x = e.targetX + Math.sin(e.phase * 1.4) * 55;
          e.y = H * 0.5 + Math.sin(e.phase * 2.1) * (H * 0.3);
        }
      } else if (e.type === 'subboss') {
        e.phase += dt * (1 + rage * 0.65);
        if (e.x > e.targetX) e.x -= 95 * dt;
        else e.y = H * 0.5 + Math.sin(e.phase * 1.9) * (H * 0.25);
      } else if (e.type === 'spawner_carrier' || e.type === 'hive_queen') {
        e.x += e.vx * dt;
        e.y += (e.vy || 0) * dt;
        if (e.y < ceilingY() + 40 || e.y > floorY() - 40) e.vy = -(e.vy || 0);
        // Solta inimigos menores continuamente (mais rápido quando perto da morte!)
        e.spawnCd = (e.spawnCd ?? 2.2) - dt * (1 + rage * 0.7);
        if (e.spawnCd <= 0 && e.x < W - 30 && e.x > 160 && enemies.length < 24) {
          e.spawnCd = e.type === 'hive_queen' ? 2.1 : 2.4;
          const droneHp = scaleEnemyHp(e.type === 'hive_queen' ? 14 : 10, 'small');
          for (const dy of [-18, 18]) {
            enemies.push({
              type: 'micro_drone', x: e.x - 18, y: e.y + dy, baseY: e.y + dy,
              vx: -255, phase: Math.random() * 6, hp: droneHp, maxHp: droneHp,
              radius: 9, r: 9, color: e.type === 'hive_queen' ? '#a3e635' : '#e879f9', score: 65, fireCd: 2.5
            });
          }
        }
      } else if (e.type === 'kamikaze') {
        e.x += e.vx * rageSpdMult * dt;
        e.y += Math.sign(player.y - e.y) * 145 * dt;
      } else if (e.type === 'heavy' || e.type === 'titan_heavy' || e.type === 'shielded' || e.type === 'splitter' || e.type === 'ring_shooter') {
        e.x += e.vx * rageSpdMult * dt;
        e.y += (e.vy || 0) * rageSpdMult * dt;
        if (e.y < ceilingY() + 34 || e.y > floorY() - 34) e.vy = -(e.vy || 0);
      } else {
        e.x += e.vx * rageSpdMult * dt;
      }

      // Disparo inimigo AGRESSIVO (com limite seguro de projéteis na tela para 60 FPS!)
      e.fireCd -= dt * (1.3 + rage * 0.9);
      if (e.fireCd <= 0 && e.x < W - 15 && e.x > 70 && enemyBullets.length < 72) {
        const bSpd = ((gameMode === 'advanced' ? 320 : 265) + stageIndex * 18) * (1 + rage * 0.35);
        const elemCol = currentElement === 'ice' ? '#7dd3fc' : currentElement === 'fire' ? '#fb923c' : '#fb7185';
        if (e.type === 'ring_shooter' || (e.type === 'titan_heavy' && rage > 0.35)) {
          const shots = rage > 0.45 ? 10 : 8;
          for (let k = 0; k < shots; k++) {
            const ang = (k / shots) * Math.PI * 2 + animTime;
            enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(ang) * bSpd * 0.85, vy: Math.sin(ang) * bSpd * 0.85, r: 5.5, color: elemCol });
          }
          e.fireCd = 1.45;
        } else if (e.type === 'cryo_urchin') {
          for (let k = 0; k < 6; k++) {
            const ang = (k / 6) * Math.PI * 2 + e.phase;
            enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(ang) * bSpd * 0.88, vy: Math.sin(ang) * bSpd * 0.88, r: 5, color: '#7dd3fc' });
          }
          e.fireCd = 1.35;
        } else if (e.type === 'bone_dragon' || e.type === 'hive_queen') {
          const baseAng = Math.atan2(player.y - e.y, player.x - e.x);
          for (const sp of [-0.26, 0, 0.26]) {
            enemyBullets.push({ x: e.x - 16, y: e.y, vx: Math.cos(baseAng + sp) * bSpd * 0.96, vy: Math.sin(baseAng + sp) * bSpd * 0.96, r: 5.5, color: e.type === 'bone_dragon' ? '#38bdf8' : '#a3e635' });
          }
          e.fireCd = Math.max(0.75, 1.3 - stageIndex * 0.06);
        } else if (e.type === 'subboss' || e.type === 'titan_heavy') {
          const baseAng = Math.atan2(player.y - e.y, player.x - e.x);
          const spreads = rage > 0.4 ? [-0.5, -0.25, 0, 0.25, 0.5] : [-0.32, 0, 0.32];
          for (const sp of spreads) {
            enemyBullets.push({ x: e.x - 24, y: e.y, vx: Math.cos(baseAng + sp) * bSpd, vy: Math.sin(baseAng + sp) * bSpd, r: 6, color: elemCol });
          }
          e.fireCd = Math.max(0.55, 1.05 - stageIndex * 0.08);
        } else if (e.type === 'snake') {
          const baseAng = Math.atan2(player.y - e.y, player.x - e.x);
          const spreads = rage > 0.4 ? [-0.22, 0, 0.22] : [-0.14, 0.14];
          for (const sp of spreads) {
            enemyBullets.push({ x: e.x - 14, y: e.y, vx: Math.cos(baseAng + sp) * bSpd * 1.08, vy: Math.sin(baseAng + sp) * bSpd * 1.08, r: 5.5, color: rage > 0.4 ? '#ff3b6b' : '#38bdf8' });
          }
          e.fireCd = Math.max(0.58, 1.25 - stageIndex * 0.09);
        } else if (e.type === 'orbital_spinner') {
          for (let k = 0; k < 4; k++) {
            const ang = (k * Math.PI) / 2 + e.phase;
            enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(ang) * bSpd * 0.9, vy: Math.sin(ang) * bSpd * 0.9, r: 5, color: '#fde047' });
          }
          e.fireCd = Math.max(0.75, 1.35 - stageIndex * 0.08);
        } else if (e.type === 'spore_hive' || e.type === 'omega_prism') {
          const cnt = e.type === 'omega_prism' ? 8 : 5;
          for (let k = 0; k < cnt; k++) {
            const ang = (k / cnt) * Math.PI * 2 + animTime * 1.6;
            enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(ang) * bSpd * 0.72, vy: Math.sin(ang) * bSpd * 0.72, r: 5.5, color: e.type === 'omega_prism' ? '#e879f9' : '#a3e635' });
          }
          e.fireCd = e.type === 'omega_prism' ? 1.2 : 1.55;
        } else if (e.type === 'heavy' || e.type === 'shielded' || e.type === 'stealth_manta' || e.type === 'xeno_mantis' || e.type === 'abyss_eye' || e.type === 'dread_squid' || e.type === 'void_seraph' || e.type === 'crimson_leviathan' || e.type === 'nebula_ray' || e.type === 'void_hydra_spawn') {
          const baseAng = Math.atan2(player.y - e.y, player.x - e.x);
          for (const sp of [-0.16, 0.16]) {
            enemyBullets.push({ x: e.x - 10, y: e.y, vx: Math.cos(baseAng + sp) * bSpd, vy: Math.sin(baseAng + sp) * bSpd, r: 5.5, color: elemCol });
          }
          e.fireCd = Math.max(0.65, 1.35 - stageIndex * 0.1);
        } else {
          const dx = player.x - e.x;
          const dy = player.y - e.y;
          const d = Math.hypot(dx, dy) || 1;
          enemyBullets.push({ x: e.x - 10, y: e.y, vx: (dx / d) * bSpd, vy: (dy / d) * bSpd, r: 5, color: elemCol });
          e.fireCd = Math.max(0.62, 1.48 - stageIndex * 0.12);
        }
      }

      // Colisão com TODOS os Force Pods Orbitais (usa cache por frame — zero alocação!)
      const podsNow = cachedForcePods.length ? cachedForcePods : getAllForcePods();
      for (const pod of podsNow) {
        if (Math.hypot(e.x - pod.x, e.y - pod.y) < e.radius + 17) {
          const contactDmg = force.type === 'cyclone' ? 140 * dt : 75 * dt;
          e.hp -= contactDmg;
          if (Math.random() < 0.25) spawnExplosion(pod.x, pod.y, FORCE_TYPES[force.type].color, 2);
        }
      }

      // Colisão com tiros do jogador
      for (let j = bullets.length - 1; j >= 0; j--) {
        const b = bullets[j];
        if (Math.abs(b.x - e.x) < e.radius + b.w / 2 && Math.abs(b.y - e.y) < e.radius + b.h / 2) {
          e.hp -= b.damage;
          runStats.damageDealt += b.damage;
          AudioFX.playHit();
          spawnExplosion(b.x, b.y, b.color, 4);
          if (!b.pierce) bullets.splice(j, 1);
        }
      }

      if (e.hp <= 0) {
        registerEnemyKill(e.score);
        if (e.type === 'subboss') runStats.subbosses++;
        AudioFX.playExplosion(e.type === 'heavy' || e.type === 'subboss' || e.type === 'snake');
        spawnExplosion(e.x, e.y, e.color, e.type === 'subboss' ? 42 : e.type === 'heavy' ? 26 : 14);
        if (e.type === 'snake' && e.segments) {
          for (const s of e.segments) spawnExplosion(s.x, s.y, '#38bdf8', 9);
        }
        if (e.type === 'splitter') {
          // Divide-se em 2 drones rápidos ao morrer!
          const splitHp = scaleEnemyHp(16, 'small');
          for (const dirY of [-1, 1]) {
            enemies.push({
              type: 'kamikaze', x: e.x, y: e.y + dirY * 14, vx: -270, vy: dirY * 80,
              hp: splitHp, maxHp: splitHp, radius: 11, r: 11, color: '#e879f9', score: 90, fireCd: 99
            });
          }
        }
        if (e.type === 'invader') {
          runStats.invaders++;
          lives = Math.min(9, lives + 1);
          addAtoms(3);
          overdriveMeter = Math.min(100, overdriveMeter + 50);
          addLightFlash(e.x, e.y, 210, '#fde047');
          spawnPopup(e.x, e.y - 26, '👑 INVASOR ABATIDO! +1 VIDA +3⚛️ +50% OD', '#fde047');
          powerups.push({ x: e.x, y: e.y - 12, vx: -50, type: 'armor', phase: 0 });
          powerups.push({ x: e.x + 18, y: e.y + 12, vx: -50, type: 'bit', phase: 0 });
        } else if (e.type === 'subboss') {
          addLightFlash(e.x, e.y, 180, '#fde047');
          spawnPopup(e.x, e.y - 24, '🏆 SUBCHEFE DESTRUÍDO!', '#fde047');
          powerups.push({ x: e.x, y: e.y - 12, vx: -50, type: 'armor', phase: 0 });
          powerups.push({ x: e.x + 18, y: e.y + 12, vx: -50, type: 'red', phase: 0 });
        } else {
          spawnPopup(e.x, e.y - 10, `+${e.score}`, e.color);
          if (e.drop) {
            powerups.push({ x: e.x, y: e.y, vx: -55, type: e.drop, phase: 0 });
          } else if (powerups.length < 16) {
            // TUDO QUE VOCÊ MATAR SE TRANSFORMA EM ARMA, ESCUDO OU ESSÊNCIA EVOLUTIVA DO ECOSSISTEMA!
            const lootRoll = Math.random();
            const lootType =
              lootRoll < 0.44 ? 'evo' :
              lootRoll < 0.58 ? 'armor' :
              lootRoll < 0.68 ? 'red' :
              lootRoll < 0.76 ? 'blue' :
              lootRoll < 0.84 ? 'yellow' :
              lootRoll < 0.90 ? 'missile' :
              lootRoll < 0.95 ? 'bit' : 'speed';
            powerups.push({ x: e.x, y: e.y, vx: -62, type: lootType, phase: Math.random() * 6 });
          }
        }
        enemies.splice(i, 1);
        updateHUD();
        continue;
      }

      // Colisão com a nave do jogador
      if (Math.hypot(e.x - player.x, e.y - player.y) < e.radius + 13) {
        damagePlayer();
        return;
      }

      if (e.x < -60) enemies.splice(i, 1);
    }

    // Atualiza Chefe
    if (boss) {
      boss.phase += dt;
      if (boss.hitFlash > 0) boss.hitFlash = Math.max(0, boss.hitFlash - dt);

      if (boss.x > boss.targetX) {
        boss.x -= 95 * dt;
      } else {
        boss.y = H / 2 + Math.sin(boss.phase * 1.4) * (H * 0.27);
      }

      // Fúria Progressiva Contínua do Chefão (quanto mais perto da morte, mais forte e rápido!)
      const bossRage = Math.max(0, Math.min(1, 1 - boss.hp / Math.max(1, boss.maxHp)));
      const enraged = bossRage >= 0.5;
      boss.phase += dt * (bossRage * 0.75); // Acelera movimentação conforme HP cai!
      boss.reinforceCd = (boss.reinforceCd ?? 5.5) - dt * (1 + bossRage * 0.65);
      if (boss.reinforceCd <= 0 && boss.x <= boss.targetX + 10) {
        boss.reinforceCd = enraged ? 4.4 : 6.8;
        spawnPopup(boss.x, boss.y - 54, bossRage > 0.75 ? '🔥 FÚRIA CRÍTICA!' : enraged ? '🔥 REFORÇOS DE FÚRIA!' : '⚠️ REFORÇOS DO CHEFE!', '#ff9f1c');
        if (Math.random() < 0.45) {
          spawnSnakeEnemy(5 + Math.floor(bossRage * 3));
        } else {
          for (let k = 0; k < (bossRage > 0.7 ? 4 : enraged ? 3 : 2); k++) {
            enemies.push({
              type: 'kamikaze', x: boss.x - 20, y: boss.y + (k - 1) * 40,
              vx: -(255 + bossRage * 90), vy: 0, hp: 16 + stageIndex * 4, maxHp: 16 + stageIndex * 4,
              radius: 13, r: 13, color: '#ff4d6d', score: 150, fireCd: 99
            });
          }
        }
      }

      // Partes Destrutíveis Laterais do Chefão (atiram e podem ser destruídas para enfraquecer o chefe!)
      let aliveParts = 0;
      if (boss.parts) {
        for (const part of boss.parts) {
          if (!part.alive) continue;
          aliveParts++;
          if (part.hitFlash > 0) part.hitFlash = Math.max(0, part.hitFlash - dt);
          const px = boss.x + part.ox;
          const py = boss.y + part.oy;
          part.fireCd -= dt * (1 + bossRage * 0.6);
          if (part.fireCd <= 0 && boss.x <= boss.targetX + 10) {
            const ang = Math.atan2(player.y - py, player.x - px);
            const spdP = 285 + stageIndex * 16;
            enemyBullets.push({ x: px - 10, y: py, vx: Math.cos(ang) * spdP, vy: Math.sin(ang) * spdP, r: 5.5, color: '#fde047' });
            part.fireCd = Math.max(1.1, 2.2 - stageIndex * 0.08);
          }
          for (let j = bullets.length - 1; j >= 0; j--) {
            const b = bullets[j];
            if (Math.hypot(b.x - px, b.y - py) < part.r + b.w * 0.4) {
              part.hp -= b.damage;
              boss.hp = Math.max(1, boss.hp - Math.round(b.damage * 0.25));
              runStats.damageDealt += b.damage;
              part.hitFlash = 0.09;
              AudioFX.playHit();
              spawnExplosion(b.x, b.y, '#fde047', 4);
              if (!b.pierce) bullets.splice(j, 1);
              if (part.hp <= 0) {
                part.alive = false;
                registerEnemyKill(1200);
                AudioFX.playExplosion(true);
                spawnExplosion(px, py, '#fde047', 34);
                addLightFlash(px, py, 160, '#fde047');
                spawnPopup(px, py - 18, `💥 ${part.label} DESTRUÍDO!`, '#fde047');
                powerups.push({ x: px, y: py, vx: -55, type: part.id === 'top' ? 'armor' : 'bit', phase: 0 });
                break;
              }
            }
          }
        }
      }

      boss.fireCd -= dt * (1.25 + bossRage * 0.95);
      if (boss.fireCd <= 0 && boss.x <= boss.targetX + 10) {
        const advExtra = (gameMode === 'advanced' ? 2 : 0) + Math.floor(bossRage * 5);
        const partReduction = boss.parts ? (2 - aliveParts) : 0;
        const count = Math.max(4, (boss.pattern === 'emperor_all' ? 8 : 6) + advExtra - partReduction);
        for (let k = 0; k < count; k++) {
          const spread = ((k / (count - 1)) - 0.5) * (1.25 + bossRage * 0.35);
          const baseAng = Math.atan2(player.y - boss.y, player.x - boss.x);
          const spdB = (275 + stageIndex * 20) * (1 + bossRage * 0.45);
          enemyBullets.push({
            x: boss.x - 36,
            y: boss.y,
            vx: Math.cos(baseAng + spread) * spdB,
            vy: Math.sin(baseAng + spread) * spdB,
            r: 6,
            color: bossRage > 0.7 ? '#ff3b6b' : boss.accent
          });
        }
        boss.fireCd = Math.max(0.45, 1.2 - stageIndex * 0.09);
      }

      // Dano ao Chefe pelos tiros (sem atualizar DOM a cada tiro — elimina engasgos!)
      let bossHitThisFrame = false;
      for (let j = bullets.length - 1; j >= 0; j--) {
        const b = bullets[j];
        if (Math.abs(b.x - boss.x) < boss.radius + b.w / 2 && Math.abs(b.y - boss.y) < boss.radius + b.h / 2) {
          boss.hp -= b.damage;
          runStats.damageDealt += b.damage;
          boss.hitFlash = 0.08;
          bossHitThisFrame = true;
          AudioFX.playHit();
          spawnExplosion(b.x, b.y, boss.accent, 3);
          if (!b.pierce) bullets.splice(j, 1);
        }
      }
      hudDirtyTimer -= dt;
      if (bossHitThisFrame && hudDirtyTimer <= 0) {
        hudDirtyTimer = 0.1;
        updateHUD();
      }

      // Force Pod encostando no Chefe
      if (Math.hypot(boss.x - force.x, boss.y - force.y) < boss.radius + 16) {
        boss.hp -= (force.type === 'cyclone' ? 85 : 45) * dt;
        updateHUD();
      }

      if (Math.hypot(boss.x - player.x, boss.y - player.y) < boss.radius + 14) {
        damagePlayer(true); // Chefão é LETAL ao colidir diretamente!
        return;
      }

      if (boss.hp <= 0) {
        runStats.bosses++;
        registerEnemyKill(2500 + stageIndex * 1000);
        AudioFX.playExplosion(true);
        spawnExplosion(boss.x, boss.y, boss.color, 65);
        spawnExplosion(boss.x - 20, boss.y + 15, '#fde047', 40);
        if (!prefersReducedMotion) shakeTime = 0.55;
        boss = null;
        enemyBullets = [];
        bossBarWrap.hidden = true;
        showBanner('SETOR LIBERADO', `FASE 0${stageIndex + 1} CONCLUÍDA!`, false);
        stageClearTimer = 2.6;
        updateHUD();
      }
    }

    // Atualiza tiros inimigos (Force Pod bloqueia projéteis!)
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      const eb = enemyBullets[i];
      const empMult = spaceEvent.type === 'solar_emp' ? 1.18 : 1.0;
      eb.x += eb.vx * empMult * dt;
      eb.y += eb.vy * empMult * dt;

      // Escudo indestrutível de TODOS os Force Pods Orbitais (usa cache por frame!)
      let blockedByPod = false;
      const blockR = getActiveSynergy()?.id === 'quantum_vortex' ? 29 : 20;
      const podsBlk = cachedForcePods.length ? cachedForcePods : getAllForcePods();
      for (const pod of podsBlk) {
        if (Math.hypot(eb.x - pod.x, eb.y - pod.y) < blockR + eb.r) {
          spawnExplosion(eb.x, eb.y, FORCE_TYPES[force.type].color, 3);
          enemyBullets.splice(i, 1);
          blockedByPod = true;
          break;
        }
      }
      if (blockedByPod) continue;

      if (Math.hypot(eb.x - player.x, eb.y - player.y) < 12 + eb.r) {
        enemyBullets.splice(i, 1);
        damagePlayer();
        return;
      }

      if (eb.x < -20 || eb.x > W + 20 || eb.y < -20 || eb.y > H + 20) {
        enemyBullets.splice(i, 1);
      }
    }

    // Atualiza Power-Ups coletáveis (com atração magnética suave para coleta ágil!)
    for (let i = powerups.length - 1; i >= 0; i--) {
      const p = powerups[i];
      p.phase += dt * 5;
      p.x += p.vx * dt;
      const distP = Math.hypot(player.x - p.x, player.y - p.y);
      if (distP < 145 && distP > 4) {
        p.x += ((player.x - p.x) / distP) * 240 * dt;
        p.y += ((player.y - p.y) / distP) * 240 * dt;
      }

      if (Math.hypot(p.x - player.x, p.y - player.y) < 30) {
        AudioFX.playPowerUp();
        score += 300;
        let label = 'POWER UP!';
        if (p.type === 'evo') {
          // Essência Evolutiva: fortalece escudo, átomos, Force Pod e evolui o Ecossistema de Drones da Nave!
          addAtoms(1);
          addForcePodXP(2);
          if (outerShield === 0) { outerShield = 1; shieldIntegrity = 55; }
          else shieldIntegrity = Math.min(100, shieldIntegrity + 24);
          ecoXp++;
          if (ecoDrones < 3 && ecoXp >= (ecoDrones + 1) * 5) {
            ecoXp = 0;
            ecoDrones++;
            label = `🧬 DRONE DO ECOSSISTEMA ${ecoDrones}/3 ATIVO!`;
            addLightFlash(player.x, player.y, 150, '#a3e635');
          } else {
            label = `✦ ESSÊNCIA (+ESCUDO +⚛️)`;
          }
        } else if (p.type === 'red' || p.type === 'blue' || p.type === 'yellow') {
          if (force.weapon === p.type) force.level = Math.min(3, force.level + 1);
          else {
            force.weapon = p.type;
            force.level = 1;
          }
          label = `LASER ${p.type.toUpperCase()} N${force.level}`;
        } else if (p.type === 'missile') {
          player.hasMissiles = true;
          label = 'MÍSSEIS ATIVOS!';
        } else if (p.type === 'armor') {
          player.armorTier = Math.min(4, (player.armorTier || 0) + 1);
          outerShield++;
          shieldIntegrity = 100;
          lifeHp = Math.min(maxLifeHp, lifeHp + 1);
          const armorNames = ['', 'TITÂNIO', 'AÇO PLASMA', 'CARBONO QUÂNTICO', 'AEGIS DOURADO'];
          label = `🛡️ REVESTIMENTO ${armorNames[player.armorTier]}!`;
          addLightFlash(player.x, player.y, 130, '#fde047');
        } else if (p.type === 'bit') {
          if (bitsCount < 2) {
            bitsCount++;
            label = `🛸 BIT ORBITAL ${bitsCount}/2 ATIVO!`;
          } else {
            overdriveMeter = Math.min(100, overdriveMeter + 35);
            label = '⚡ BIT OVERCHARGE (+35% OD)';
          }
        } else if (p.type === 'speed') {
          player.speedLevel = Math.min(4, player.speedLevel + 1);
          label = `VELOCIDADE ${player.speedLevel}`;
        }
        spawnPopup(p.x, p.y - 14, label, '#38bdf8');
        powerups.splice(i, 1);
        updateHUD();
        continue;
      }
      if (p.x < -30) powerups.splice(i, 1);
    }

    // Partículas, ondas de choque e textos flutuantes
    animTime += dt;
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.95;
      pt.vy *= 0.95;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.r += 240 * dt;
      sw.alpha = Math.max(0, 1 - sw.r / sw.maxR);
      if (sw.r >= sw.maxR) shockwaves.splice(i, 1);
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.y -= 28 * dt;
      pop.life -= dt;
      if (pop.life <= 0) popups.splice(i, 1);
    }
  }

  function draw() {
    // 1. Fundo Espacial Real NASA em 100% da tela (borda a borda, sem barras pretas nem distorção!)
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (SpaceBG) {
      SpaceBG.draw(ctx, currentStage(), canvasW, canvasH);
    } else {
      ctx.fillStyle = '#03060f';
      ctx.fillRect(0, 0, canvasW, canvasH);
    }

    // 2. Arena 960x540 em escala 1:1 uniforme (nunca amassa a imagem em celular 20:9 ou tablet!)
    ctx.save();
    ctx.translate(viewOffX, viewOffY);
    ctx.scale(viewScale, viewScale);
    if (shakeTime > 0 && !prefersReducedMotion) {
      ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
    }

    const dayFactor = (Math.sin(dayNightTime) + 1) * 0.5;
    Renderer.drawBackground(ctx, currentStage(), scrollX, stars, animTime, prefersReducedMotion, {
      dayFactor,
      scrollY,
      verticalMode,
      element: currentElement,
      skipSpaceBG: Boolean(SpaceBG)
    });
    Renderer.drawObstacles?.(ctx, obstacles, currentStage(), animTime);

    // Portal Dimensional de Entrada da Fase (a nave emerge de um vórtice HD giratório!)
    if (state === 'playing' && stageTimer < 3.4 && window.RTypeSprites) {
      const pAlpha = Math.max(0, 1 - stageTimer / 3.4);
      const pIdx = ((currentStage().num || 1) - 1) % 6 + 1;
      const pSize = 135 * (0.65 + pAlpha * 0.55);
      window.RTypeSprites.draw(ctx, `portal_${pIdx}`, 78, H * 0.5, pSize, pSize, animTime * 2.4, pAlpha * 0.92);
    }

    // Efeitos visuais de Eventos de Clima Espacial & Fase Bônus Hiperespaço (com Portais HD!)
    if (isBonusStage) {
      if (window.RTypeSprites) {
        window.RTypeSprites.draw(ctx, 'portal_6', W - 70, H * 0.5, 165, 165, -animTime * 2.8, 0.85);
      }
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 242, 255, 0.35)';
      ctx.lineWidth = 2;
      for (let k = 0; k < 14; k++) {
        const yw = ((k * 41 + animTime * 60) % (H - 40)) + 20;
        const xw = W - ((animTime * 900 + k * 170) % (W + 180));
        ctx.beginPath();
        ctx.moveTo(xw, yw);
        ctx.lineTo(xw + 85, yw);
        ctx.stroke();
      }
      ctx.font = '800 15px "Cascadia Code", Consolas, monospace';
      ctx.fillStyle = '#fde047';
      ctx.textAlign = 'center';
      ctx.fillText(`⚡ HIPERESPAÇO BÔNUS • ${Math.ceil(bonusTimer)}s`, W * 0.5, 26);
      ctx.restore();
    } else if (spaceEvent.activeTimer > 0) {
      ctx.save();
      if (spaceEvent.type === 'solar_emp') {
        ctx.fillStyle = `rgba(251, 191, 36, ${(0.08 + Math.sin(animTime * 9) * 0.05).toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
      } else if (spaceEvent.type === 'gravity_well') {
        const gx = spaceEvent.gx, gy = spaceEvent.gy;
        if (!(window.RTypeSprites && window.RTypeSprites.draw(ctx, 'portal_2', gx, gy, 150, 150, animTime * 3.1, 0.92))) {
          for (let r = 1; r <= 3; r++) {
            ctx.strokeStyle = r === 1 ? '#e879f9' : '#a855f7';
            ctx.globalAlpha = 0.55 - r * 0.14;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(gx, gy, 24 * r + Math.sin(animTime * 6 + r) * 6, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.globalAlpha = 0.9;
          ctx.fillStyle = '#090214';
          ctx.beginPath();
          ctx.arc(gx, gy, 18, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Flashes de luz dinâmicos (cores vivas e realismo de iluminação sem shadowBlur!)
    for (let i = 0; i < lightFlashes.length; i++) {
      const lf = lightFlashes[i];
      const a = Math.max(0, (lf.life / lf.maxLife) * 0.24);
      ctx.save();
      ctx.fillStyle = lf.color;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(lf.x, lf.y, lf.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Ondas de choque
    for (const sw of shockwaves) {
      ctx.save();
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = sw.alpha * 0.7;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const p of powerups) {
      if (p.x < -40 || p.x > W + 40) continue;
      Renderer.drawPowerup(ctx, p);
    }

    for (const b of bullets) {
      if (b.x < -60 || b.x > W + 60 || b.y < -60 || b.y > H + 60) continue;
      Renderer.drawBullet(ctx, b, animTime);
    }

    for (const e of enemies) {
      if (e.x < -90 || e.x > W + 90) continue;
      Renderer.drawEnemy(ctx, e, player, animTime, render3D);
    }

    if (boss) {
      boss.stageNum = currentStage().num || (stageIndex + 1);
      Renderer.drawBoss(ctx, boss, animTime, render3D, player);
    }

    // Feixes Tesla / Railgun (sem shadowBlur)
    for (const tb of teslaBeams) {
      ctx.save();
      ctx.strokeStyle = tb.color;
      ctx.globalAlpha = Math.max(0, tb.life * 6);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(tb.x1, tb.y1);
      ctx.lineTo(tb.x2, tb.y2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    for (const eb of enemyBullets) {
      ctx.fillStyle = eb.color;
      ctx.beginPath();
      ctx.arc(eb.x, eb.y, eb.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(eb.x, eb.y, eb.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const pod of getAllForcePods()) {
      Renderer.drawForcePod(ctx, pod, FORCE_TYPES[force.type], animTime);
    }

    // Segunda Nave Aliada Bot HD (Espelho do jogador em quadrante oposto!)
    if (wingman.active && state !== 'gameover') {
      const Spr = window.RTypeSprites;
      const wTilt = Math.max(-0.22, Math.min(0.22, (wingman.vy || 0) * 0.00075));
      if (!(Spr && Spr.draw(ctx, 'wingman', wingman.x, wingman.y, 70, 0, wTilt, 0.94)) && Ship3D) {
        Ship3D.drawShip3D(ctx, {
          x: wingman.x, y: wingman.y, vy: wingman.vy, shipForm: getShipForm(),
          armorTier: player.armorTier || 0, shipClass: selectedShip,
          skinId: selectedSkin, customColors, isWingman: true, time: animTime
        });
      }
    }

    // Escudo + Átomos 360° em torno da R-90 (sem shadowBlur!)
    if (state !== 'gameover') {
      if (outerShield > 0) {
        ctx.save();
        ctx.strokeStyle = shieldIntegrity < 35 ? '#facc15' : 'rgba(56, 242, 255, 0.72)';
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 6]);
        ctx.beginPath();
        ctx.arc(player.x, player.y, 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (atoms > 0) {
        const orbitR = 44 + Math.min(24, (atoms + atomLives * 12) * 0.55);
        const col = (atoms + atomLives * 12) >= 12 ? '#a3e635' : '#38f2ff';
        for (let a = 0; a < atoms; a++) {
          const ang = atomAngle + (a * Math.PI * 2) / atoms;
          const ax = player.x + Math.cos(ang) * orbitR;
          const ay = player.y + Math.sin(ang) * (orbitR * 0.55);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(ax, ay, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(ax, ay, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Bits Orbitais Clássicos + Aura Dourada de Overdrive
    if (state !== 'gameover') {
      if (overdriveTimer > 0) {
        ctx.save();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(player.x, player.y, 40 + Math.sin(animTime * 18) * 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (ecoDrones > 0) {
        const ecoColor =
          selectedShip === 'valkyrie' ? '#facc15' :
          selectedShip === 'nova'     ? '#fb923c' :
          selectedShip === 'phantom'  ? '#c084fc' :
          selectedShip === 'titan'    ? '#34d399' :
          selectedShip === 'shadow'   ? '#22d3ee' : '#38bdf8';
        for (let d = 0; d < ecoDrones; d++) {
          const angD = animTime * 2.1 + (d * Math.PI * 2) / ecoDrones;
          const dx = player.x + Math.cos(angD) * 58;
          const dy = player.y + Math.sin(angD) * 46;
          const Spr = window.RTypeSprites;
          if (Spr && Spr.draw(ctx, d % 2 === 0 ? 'drone_1' : 'drone_2', dx, dy, 30, 0, 0, 1)) {
            continue;
          }
          ctx.save();
          ctx.translate(dx, dy);
          ctx.rotate(angD);
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = ecoColor;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(9, 0); ctx.lineTo(-4, -6); ctx.lineTo(-7, 0); ctx.lineTo(-4, 6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(1, 0, 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      if (bitsCount > 0) {
        const bitOffsets = bitsCount >= 2 ? [-36, 36] : [-36];
        for (const by of bitOffsets) {
          const bx = player.x - 4;
          const bby = player.y + by + Math.sin(animTime * 6 + by) * 3;
          ctx.save();
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = '#38f2ff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(bx, bby, 8.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(bx + 2, bby, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    if (state !== 'gameover' && (player.invuln <= 0 || Math.floor(player.invuln * 12) % 2 === 0)) {
      Renderer.drawPlayerR90(ctx, player, animTime, {
        render3D,
        shipForm: getShipForm(),
        armorTier: player.armorTier || 0,
        aimAngle: currentAimAngle,
        hasAimTarget: Boolean(currentAimTarget),
        skinId: selectedSkin,
        customColors,
        shipClass: selectedShip,
        overdriveActive: overdriveTimer > 0
      });
    }

    // Mini barra segmentada de casco (5-7 pontos) sob a nave quando danificada!
    if (state === 'playing' && lifeHp < maxLifeHp) {
      const bw = 40;
      const segW = (bw - (maxLifeHp - 1) * 1.5) / maxLifeHp;
      const bx = player.x - bw * 0.5;
      const by = player.y + 24;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(bx - 2, by - 2, bw + 4, 7);
      for (let s = 0; s < maxLifeHp; s++) {
        ctx.fillStyle = s < lifeHp ? (lifeHp <= 2 ? '#ef4444' : lifeHp <= 4 ? '#facc15' : '#22c55e') : 'rgba(148,163,184,0.22)';
        ctx.fillRect(bx + s * (segW + 1.5), by, segW, 3.5);
      }
      ctx.restore();
    }

    // Teclado virtual ao vivo no canto inferior esquerdo quando o BOT HUMANO ⌨️ está pilotando!
    if (state === 'playing' && botMode === 'human') {
      ctx.save();
      ctx.font = '700 10px Consolas, monospace';
      ctx.textAlign = 'center';
      const drawKey = (label, x, y, w, active) => {
        ctx.fillStyle = active ? '#38bdf8' : 'rgba(15, 23, 42, 0.72)';
        ctx.strokeStyle = active ? '#fde047' : 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.fillRect(x, y, w, 17);
        ctx.strokeRect(x, y, w, 17);
        ctx.fillStyle = active ? '#090d1a' : '#cbd5e1';
        ctx.fillText(label, x + w * 0.5, y + 12);
      };
      ctx.fillStyle = '#fde047';
      ctx.textAlign = 'left';
      ctx.fillText('⌨️ TECLADO BOT HUMANO', 12, H - 48);
      ctx.textAlign = 'center';
      drawKey('↑', 34, H - 42, 20, humanBot.kUp);
      drawKey('←', 12, H - 22, 20, humanBot.kLeft);
      drawKey('↓', 34, H - 22, 20, humanBot.kDown);
      drawKey('→', 56, H - 22, 20, humanBot.kRight);
      drawKey('Z', 84, H - 22, 22, humanBot.kFire);
      drawKey('ESP', 110, H - 22, 34, humanBot.kCharge);
      drawKey('E', 148, H - 22, 20, overdriveTimer > 0);
      ctx.restore();
    }

    // Indicador de Combo ativo no canto superior esquerdo do palco
    if (comboCount >= 3 && state === 'playing') {
      const mult = Math.min(4.0, 1 + Math.floor(comboCount / 4) * 0.25).toFixed(2);
      ctx.save();
      ctx.font = '800 14px "Cascadia Code", Consolas, monospace';
      ctx.fillStyle = overdriveTimer > 0 ? '#fde047' : '#38f2ff';
      ctx.fillText(`COMBO ${comboCount}x  (${mult}x PTS)`, 14, 24);
      ctx.restore();
    }

    for (const pt of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      ctx.restore();
    }

    ctx.save();
    ctx.font = '700 13px "Cascadia Code", Consolas, monospace';
    ctx.textAlign = 'center';
    for (const pop of popups) {
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.restore();

    // Camada de Ambiente Escuro com Farol Volumétrico da Nave + Indicador de Ambiente/Direção
    if (state === 'playing') {
      if (targetFps >= 60 && dynScale >= 0.85) Renderer.drawForegroundCave?.(ctx, currentStage(), scrollX);
      Renderer.drawDarknessOverlay?.(ctx, player, dayFactor);
      ctx.save();
      ctx.font = '700 11px Consolas, monospace';
      ctx.textAlign = 'right';
      const lightTag = dayFactor >= 0.42 ? '☀️ CLARO' : '🌑 ESCURO';
      const dirTag = verticalMode === 'up' ? '⬆️ SUBINDO' : verticalMode === 'down' ? '⬇️ DESCENDO' : '➡️ AVANÇANDO';
      ctx.fillStyle = dayFactor >= 0.42 ? '#fde047' : '#7dd3fc';
      ctx.fillText(`${lightTag}  •  ${dirTag}  •  [Q] ATÔMICO`, W - 12, 22);
      ctx.restore();
    }

    ctx.restore();
  }

  // Eventos de Menu e Controles
  shipCards.forEach((card) => {
    card.addEventListener('click', () => {
      selectedShip = card.dataset.ship;
      shipCards.forEach((c) => c.classList.toggle('active', c === card));
      const sc = SHIP_CLASSES[selectedShip] || SHIP_CLASSES.r90;
      if (btnStart) btnStart.textContent = `Lançar ${sc.name}`;
    });
  });

  forceCards.forEach((card) => {
    card.addEventListener('click', () => {
      selectedForce = card.dataset.force;
      forceCards.forEach((c) => c.classList.toggle('active', c === card));
    });
  });

  modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      gameMode = btn.dataset.mode;
      modeButtons.forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  function cycleBotMode() {
    botMode = botMode === 'off' ? 'human' : botMode === 'human' ? 'pro' : 'off';
    const msg = botMode === 'human'
      ? '⌨️ BOT HUMANO (TECLADO REAL) ATIVADO!'
      : botMode === 'pro'
        ? '🤖 BOT AVANÇADO (IA TÁTICA) ATIVADO!'
        : '🎮 CONTROLE MANUAL';
    spawnPopup(player.x, player.y - 34, msg, botMode === 'human' ? '#38bdf8' : botMode === 'pro' ? '#fde047' : '#34d399');
    updateHUD();
  }

  function populateWorldsSelector() {
    if (!stageSelect || typeof getInitialWorlds !== 'function') return;
    const worlds = getInitialWorlds(20);
    stageSelect.innerHTML = '';
    worlds.forEach((w, idx) => {
      const opt = document.createElement('option');
      opt.value = String(idx);
      opt.textContent = w.shortName || w.name;
      stageSelect.appendChild(opt);
    });
    selectedStartStage = Math.max(0, Math.min(19, selectedStartStage));
    stageSelect.value = String(selectedStartStage);
  }
  populateWorldsSelector();
  stageSelect?.addEventListener('change', () => {
    selectedStartStage = Math.max(0, Math.min(19, Number(stageSelect.value || 0)));
  });
  btnRerollWorlds?.addEventListener('click', () => {
    if (typeof rerollWorlds === 'function') rerollWorlds();
    populateWorldsSelector();
  });

  btnStart.addEventListener('click', () => { botMode = 'off'; startCampaign(selectedStartStage); });
  btnStartBotHuman?.addEventListener('click', () => { botMode = 'human'; startCampaign(selectedStartStage); });
  btnStartBot?.addEventListener('click', () => { botMode = 'pro'; startCampaign(selectedStartStage); });
  btnBot?.addEventListener('click', () => {
    cycleBotMode();
    btnBot.blur();
  });
  btnContinueSaved?.addEventListener('click', () => { botMode = 'off'; resumeSavedGame(); });
  btnOpenHall?.addEventListener('click', () => {
    renderHallUI(menuHallList, menuAchBadges);
    hallDialog?.showModal();
  });

  btnHelp.addEventListener('click', () => helpDialog.showModal());

  btnFullscreen?.addEventListener('click', () => {
    toggleFullscreenMode();
    btnFullscreen.blur();
  });

  btnToggleTouch?.addEventListener('click', () => {
    touchUiMode = touchUiMode === 'on' ? 'off' : 'on';
    if (touchUiMode === 'on') touchAutoFire = true;
    syncTouchUI();
    btnToggleTouch.blur();
  });

  // Rastreamento Touch 1:1 de Alta Precisão (arraste relativo sem atraso + joystick visual!)
  touchMoveZone?.addEventListener('pointerdown', (e) => {
    if (state !== 'playing' || touchDrag.active) return;
    e.preventDefault();
    touchDrag.active = true;
    touchDrag.pointerId = e.pointerId;
    touchDrag.originX = e.clientX;
    touchDrag.originY = e.clientY;
    touchDrag.lastX = e.clientX;
    touchDrag.lastY = e.clientY;
    touchMoveZone.setPointerCapture?.(e.pointerId);
    if (touchStickBase && touchStickKnob) {
      const zRect = touchMoveZone.getBoundingClientRect();
      touchStickBase.style.left = `${e.clientX - zRect.left}px`;
      touchStickBase.style.top = `${e.clientY - zRect.top}px`;
      touchStickKnob.style.transform = 'translate(0px, 0px)';
      touchStickBase.hidden = false;
    }
  });

  touchMoveZone?.addEventListener('pointermove', (e) => {
    if (!touchDrag.active || e.pointerId !== touchDrag.pointerId || state !== 'playing') return;
    e.preventDefault();
    const dxPx = e.clientX - touchDrag.lastX;
    const dyPx = e.clientY - touchDrag.lastY;
    touchDrag.lastX = e.clientX;
    touchDrag.lastY = e.clientY;

    const cRect = canvas.getBoundingClientRect();
    const uniformCssScale = Math.min(cRect.width / W, cRect.height / H) || 1;
    const invScale = 1.15 / uniformCssScale;
    const nextY = player.y + dyPx * invScale;
    player.vy = (nextY - player.y) * 30;
    player.x = Math.max(30, Math.min(W - 40, player.x + dxPx * invScale));
    player.y = Math.max(ceilingY() + 16, Math.min(floorY() - 16, nextY));

    if (touchStickKnob) {
      const ox = e.clientX - touchDrag.originX;
      const oy = e.clientY - touchDrag.originY;
      const d = Math.hypot(ox, oy) || 1;
      const maxR = 32;
      const kx = d > maxR ? (ox / d) * maxR : ox;
      const ky = d > maxR ? (oy / d) * maxR : oy;
      touchStickKnob.style.transform = `translate(${kx.toFixed(1)}px, ${ky.toFixed(1)}px)`;
    }
  });

  const endTouchDrag = (e) => {
    if (!touchDrag.active || (e.pointerId !== undefined && e.pointerId !== touchDrag.pointerId)) return;
    touchDrag.active = false;
    touchDrag.pointerId = null;
    player.vy = 0;
    if (touchStickBase) touchStickBase.hidden = true;
  };
  touchMoveZone?.addEventListener('pointerup', endTouchDrag);
  touchMoveZone?.addEventListener('pointercancel', endTouchDrag);

  tbtnFire?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    touchAutoFire = !touchAutoFire;
    tbtnFire.classList.toggle('active', touchAutoFire);
    if (touchAutoFire) firePrimaryShot();
  });
  tbtnBeam?.addEventListener('pointerdown', (e) => { e.preventDefault(); keys.charge = true; });
  tbtnBeam?.addEventListener('pointerup', (e) => { e.preventDefault(); keys.charge = false; releaseChargedBeam(); });
  tbtnBeam?.addEventListener('pointercancel', () => { keys.charge = false; releaseChargedBeam(); });
  tbtnForce?.addEventListener('pointerdown', (e) => { e.preventDefault(); toggleForcePod(); });
  tbtnRecall?.addEventListener('pointerdown', (e) => { e.preventDefault(); recallForcePods(); });
  tbtnOverdrive?.addEventListener('pointerdown', (e) => { e.preventDefault(); activateOverdrive(); });
  tbtnAtomic?.addEventListener('pointerdown', (e) => { e.preventDefault(); triggerManualAtomicBomb(); });
  tbtnWeapon?.addEventListener('pointerdown', (e) => { e.preventDefault(); cycleWeaponMode(); });
  tbtnWingman?.addEventListener('pointerdown', (e) => { e.preventDefault(); toggleWingman(); });
  tbtnBot?.addEventListener('pointerdown', (e) => { e.preventDefault(); cycleBotMode(); });

  btnToggleHud?.addEventListener('click', () => {
    const open = hudDrawer.hidden;
    hudDrawer.hidden = !open;
    btnToggleHud.setAttribute('aria-expanded', String(open));
    btnToggleHud.textContent = open ? '✕ Ocultar' : '☰ Mais';
    btnToggleHud.blur();
  });

  function toggleWingman() {
    if (state !== 'playing') return;
    wingman.active = !wingman.active;
    wingman.x = Math.max(40, player.x - 26);
    wingman.y = player.y - 52;
    AudioFX.playForceToggle();
    spawnPopup(player.x, player.y - 34, wingman.active ? '🤖 BOT ALIADA ATIVADA!' : '🤖 BOT ALIADA EM ESPERA', '#38f2ff');
    updateHUD();
  }

  function cycleWeaponMode() {
    if (state !== 'playing') return;
    const i = WEAPON_MODE_ORDER.indexOf(activeWeaponMode);
    activeWeaponMode = WEAPON_MODE_ORDER[(i + 1) % WEAPON_MODE_ORDER.length];
    AudioFX.playForceToggle();
    spawnPopup(player.x, player.y - 34, `ARMA: ${WEAPON_MODES[activeWeaponMode].label}`, WEAPON_MODES[activeWeaponMode].color);
    updateHUD();
  }

  btnWingman?.addEventListener('click', () => { toggleWingman(); btnWingman.blur(); });
  btnWeaponMode?.addEventListener('click', () => { cycleWeaponMode(); btnWeaponMode.blur(); });
  btnSaveGame?.addEventListener('click', () => { saveGameState(false); btnSaveGame.blur(); });
  btnPauseSave?.addEventListener('click', () => saveGameState(false));
  btnToggle3D?.addEventListener('click', () => {
    render3D = !render3D;
    saveVisual();
    if (toggle3DCheck) toggle3DCheck.checked = render3D;
    updateHUD();
    btnToggle3D.blur();
  });
  btnMusic?.addEventListener('click', () => {
    const m = AudioFX.toggleMusic();
    btnMusic.textContent = m ? 'Música: OFF' : 'Música: ON';
    btnMusic.blur();
  });

  // Sliders Boost 0-300% + Upload MP3
  function syncSlider(el, readout) {
    if (!el) return;
    el.style.setProperty('--attr-min', el.min || 0);
    el.style.setProperty('--attr-max', el.max || 300);
    el.style.setProperty('--control-value', el.value);
    el.setAttribute('aria-valuetext', `${el.value}%`);
    if (readout) readout.textContent = `${el.value}%`;
  }
  function initAudioControls() {
    if (masterVolumeInput) {
      masterVolumeInput.value = String(Math.round(AudioFX.getMasterVolume() * 100));
      syncSlider(masterVolumeInput, masterVolumeVal);
      masterVolumeInput.addEventListener('input', () => { syncSlider(masterVolumeInput, masterVolumeVal); AudioFX.setMasterVolume(Number(masterVolumeInput.value) / 100); });
    }
    if (sfxVolumeInput) {
      sfxVolumeInput.value = String(Math.round(AudioFX.getSfxVolume() * 100));
      syncSlider(sfxVolumeInput, sfxVolumeVal);
      sfxVolumeInput.addEventListener('input', () => { syncSlider(sfxVolumeInput, sfxVolumeVal); AudioFX.setSfxVolume(Number(sfxVolumeInput.value) / 100); });
    }
    if (musicVolumeInput) {
      musicVolumeInput.value = String(Math.round(AudioFX.getMusicVolume() * 100));
      syncSlider(musicVolumeInput, musicVolumeVal);
      musicVolumeInput.addEventListener('input', () => { syncSlider(musicVolumeInput, musicVolumeVal); AudioFX.setMusicVolume(Number(musicVolumeInput.value) / 100); });
    }
    btnTestSound?.addEventListener('click', () => AudioFX.playTestTone());
    btnBoostMax?.addEventListener('click', () => {
      if (masterVolumeInput) { masterVolumeInput.value = '250'; syncSlider(masterVolumeInput, masterVolumeVal); AudioFX.setMasterVolume(2.5); }
      if (sfxVolumeInput) { sfxVolumeInput.value = '220'; syncSlider(sfxVolumeInput, sfxVolumeVal); AudioFX.setSfxVolume(2.2); }
      AudioFX.playTestTone();
    });
    musicFileInput?.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (f) { AudioFX.loadCustomAudioFile(f); musicFileStatus.textContent = `Tocando: ${f.name}`; }
    });
    btnResetSynth?.addEventListener('click', () => {
      AudioFX.clearCustomAudio();
      musicFileStatus.textContent = 'Trilha ativa: Synthwave R-Type HD interna';
    });
    btnMusicDialog?.addEventListener('click', () => musicDialog?.showModal());
    btnMusicDialogHud?.addEventListener('click', () => { musicDialog?.showModal(); btnMusicDialogHud.blur(); });
  }

  function initColorsControls() {
    if (colorsPresetGrid && Ship3D) {
      colorsPresetGrid.innerHTML = '';
      for (const [id, info] of Object.entries(Ship3D.PRESET_SKINS)) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'color-preset-btn' + (!customColors.useCustom && selectedSkin === id ? ' active' : '');
        b.textContent = info.label;
        b.addEventListener('click', () => {
          selectedSkin = id;
          customColors.useCustom = false;
          saveVisual();
          colorsPresetGrid.querySelectorAll('.color-preset-btn').forEach((x) => x.classList.remove('active'));
          b.classList.add('active');
        });
        colorsPresetGrid.appendChild(b);
      }
    }
    btnApplyCustomColors?.addEventListener('click', () => {
      customColors = { useCustom: true, hull: colorHullInput.value, accent: colorAccentInput.value, canopy: colorCanopyInput.value };
      saveVisual();
    });
    toggle3DCheck?.addEventListener('change', () => { render3D = toggle3DCheck.checked; saveVisual(); updateHUD(); });
    btnOpenColors?.addEventListener('click', () => colorsDialog?.showModal());
    btnColorsHud?.addEventListener('click', () => { colorsDialog?.showModal(); btnColorsHud.blur(); });
  }

  btnModeBeam.addEventListener('click', () => {
    player.beamMode = player.beamMode === 'mega' ? 'hyper' : 'mega';
    updateHUD();
    btnModeBeam.blur();
  });

  btnMute.addEventListener('click', () => {
    const m = AudioFX.toggleMute();
    btnMute.textContent = m ? 'Som: OFF' : 'Som: ON';
    btnMute.blur();
  });

  btnPause.addEventListener('click', () => {
    if (state === 'playing') {
      state = 'paused';
      resetKeys();
      pauseDialog.showModal();
    }
    btnPause.blur();
  });

  pauseDialog.addEventListener('close', () => {
    const action = pauseDialog.returnValue;
    pauseDialog.returnValue = '';
    if (action === 'restart') {
      state = 'playing';
      loadStage(stageIndex);
    } else if (action === 'menu') {
      state = 'menu';
      AudioFX.stopBGM();
      menuHighscore.textContent = highScore.toLocaleString('pt-BR');
      menuOverlay.hidden = false;
    } else if (state === 'paused') {
      state = 'playing';
    }
  });

  endDialog.addEventListener('close', () => {
    const action = endDialog.returnValue;
    endDialog.returnValue = '';
    if (action === 'continue') {
      lives = 3;
      const scCont = SHIP_CLASSES[selectedShip] || SHIP_CLASSES.r90;
      maxLifeHp = scCont.maxLifeHp || 6;
      lifeHp = maxLifeHp;
      state = 'playing';
      syncTouchUI();
      // Se já tinha chegado no Chefão, recomeça DIRETO do Chefão!
      loadStage(stageIndex, bossReachedInStage);
    } else if (action === 'restart') {
      startCampaign(0);
    } else {
      state = 'menu';
      menuHighscore.textContent = highScore.toLocaleString('pt-BR');
      menuOverlay.hidden = false;
    }
  });

  helpDialog.addEventListener('close', () => {
    helpDialog.returnValue = '';
  });

  window.addEventListener('keydown', (e) => {
    if (upgradeDialog && upgradeDialog.open) {
      if (e.key === '1' || e.key === '2' || e.key === '3') {
        e.preventDefault();
        pickUpgradeCard(Number(e.key) - 1);
      }
      return;
    }
    if (state !== 'playing') return;

    if (e.key === 'F11') {
      e.preventDefault();
      toggleFullscreenMode();
      return;
    }
    if (e.key === 'F2') {
      e.preventDefault();
      cycleBotMode();
      return;
    }
    if (e.key === 'F3') { e.preventDefault(); toggleWingman(); return; }
    if (e.key === 'e' || e.key === 'E') { e.preventDefault(); activateOverdrive(); return; }
    if (e.key === 'q' || e.key === 'Q') { e.preventDefault(); triggerManualAtomicBomb(); return; }
    if (e.key === 'r' || e.key === 'R') { e.preventDefault(); recallForcePods(); return; }
    if (e.key === 'F4') { e.preventDefault(); cycleWeaponMode(); return; }

    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); keys.up = true; }
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); keys.down = true; }
    else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); keys.left = true; }
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); keys.right = true; }
    else if (e.key === 'z' || e.key === 'Z') {
      e.preventDefault();
      keys.fire = true;
      firePrimaryShot();
    } else if (e.key === ' ') {
      e.preventDefault();
      keys.charge = true;
    } else if (e.key === 'x' || e.key === 'X') {
      e.preventDefault();
      player.beamMode = player.beamMode === 'mega' ? 'hyper' : 'mega';
      updateHUD();
    } else if (e.key === 'c' || e.key === 'C' || e.key === 'Shift') {
      e.preventDefault();
      toggleForcePod();
    } else if (e.key === 'v' || e.key === 'V') {
      e.preventDefault();
      player.speedLevel = (player.speedLevel % 4) + 1;
      updateHUD();
    } else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
      e.preventDefault();
      state = 'paused';
      resetKeys();
      pauseDialog.showModal();
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.up = false;
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.down = false;
    else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
    else if (e.key === 'z' || e.key === 'Z') {
      keys.fire = false;
    } else if (e.key === ' ') {
      keys.charge = false;
      releaseChargedBeam();
    }
  });

  window.addEventListener('blur', resetKeys);

  let lastTime = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const frameInterval = 1000 / targetFps;
    if (now - lastFrameRendered < frameInterval - 1.5) return;
    lastFrameRendered = now;

    const rawMs = now - lastTime;
    const dt = Math.min(0.06, Math.max(0.001, rawMs / 1000));
    lastTime = now;

    if (state === 'playing' && rawMs > 0 && rawMs < 120) {
      avgFrameMs = avgFrameMs * 0.94 + rawMs * 0.06;
      dynScale = avgFrameMs > 38 ? 0.8 : 1.0;
    }

    update(dt);
    draw();
  }

  initStars();
  initAudioControls();
  initColorsControls();
  refreshSavedButton();
  updateHUD();
  requestAnimationFrame(loop);
})();

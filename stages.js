// Definição das 6 fases, paletas, efeitos estilo Mode 7 e chefes de R-Type III: The Third Lightning
window.RTypeStages = (() => {
  const FORCE_TYPES = {
    round: {
      id: 'round',
      name: 'ROUND FORCE',
      subtitle: 'Equilíbrio Clássico',
      color: '#ff9f1c',
      glow: 'rgba(255, 159, 28, 0.55)',
      desc: 'Unidade clássica versátil. Dispara lasers duplos, ricochetes nas paredes e ondas terrestres.',
      speed: 360
    },
    shadow: {
      id: 'shadow',
      name: 'SHADOW FORCE',
      subtitle: 'Tático & Teleguiado',
      color: '#38bdf8',
      glow: 'rgba(56, 189, 248, 0.55)',
      desc: 'Espelha seus movimentos quando solta e conta com feixes teleguiados de alta precisão.',
      speed: 390
    },
    cyclone: {
      id: 'cyclone',
      name: 'CYCLONE FORCE',
      subtitle: 'Vórtice Ofensivo',
      color: '#c084fc',
      glow: 'rgba(192, 132, 252, 0.55)',
      desc: 'Gira em alta rotação ao ser lançada, triturando inimigos próximos com ondas em espiral.',
      speed: 420
    }
  };

  const STAGES = [
    {
      num: 1,
      name: 'FASE 01 • CATAPULTA ORBITAL',
      theme: 'catapult',
      mode7: 'tunnel',
      bgTop: '#071329',
      bgBottom: '#0d2247',
      gridColor: 'rgba(56, 189, 248, 0.22)',
      wallColor: '#1d3557',
      wallAccent: '#38bdf8',
      hasCeiling: true,
      duration: 54,
      boss: {
        name: 'NECROSAUR CORE',
        hp: 460,
        color: '#ff595e',
        accent: '#ffca3a',
        pattern: 'spread_laser'
      }
    },
    {
      num: 2,
      name: 'FASE 02 • CINTURÃO BIOMECÂNICO',
      theme: 'bio',
      mode7: 'organic_pulse',
      bgTop: '#160b24',
      bgBottom: '#2d123b',
      gridColor: 'rgba(192, 132, 252, 0.2)',
      wallColor: '#3b1c4a',
      wallAccent: '#e879f9',
      hasCeiling: true,
      duration: 58,
      boss: {
        name: 'BIO-HYDRA BYDO',
        hp: 620,
        color: '#c084fc',
        accent: '#34d399',
        pattern: 'bio_orbs'
      }
    },
    {
      num: 3,
      name: 'FASE 03 • FORTALEZA CRIOGÊNICA',
      theme: 'cryo',
      mode7: 'grid_floor',
      bgTop: '#041b26',
      bgBottom: '#0a3347',
      gridColor: 'rgba(34, 211, 238, 0.25)',
      wallColor: '#15445c',
      wallAccent: '#67e8f9',
      hasCeiling: true,
      duration: 62,
      boss: {
        name: 'CRYO-FORTRESS MK-III',
        hp: 780,
        color: '#38bdf8',
        accent: '#f8fafc',
        pattern: 'twin_turrets'
      }
    },
    {
      num: 4,
      name: 'FASE 04 • FORNALHA DE LAVA',
      theme: 'magma',
      mode7: 'heat_wave',
      bgTop: '#240905',
      bgBottom: '#4a140a',
      gridColor: 'rgba(251, 146, 60, 0.24)',
      wallColor: '#5c1d0f',
      wallAccent: '#fb923c',
      hasCeiling: true,
      duration: 65,
      boss: {
        name: 'MAGMA CRUSHER',
        hp: 940,
        color: '#f97316',
        accent: '#fde047',
        pattern: 'magma_rain'
      }
    },
    {
      num: 5,
      name: 'FASE 05 • VÓRTICE MODE 7',
      theme: 'vortex',
      mode7: 'vortex_spin',
      bgTop: '#0a0826',
      bgBottom: '#1c124f',
      gridColor: 'rgba(129, 140, 248, 0.28)',
      wallColor: '#251c63',
      wallAccent: '#818cf8',
      hasCeiling: false,
      duration: 66,
      boss: {
        name: 'PHANTOM DIMENSION',
        hp: 1120,
        color: '#818cf8',
        accent: '#38bdf8',
        pattern: 'phantom_ring'
      }
    },
    {
      num: 6,
      name: 'FASE 06 • IMPÉRIO BYDO',
      theme: 'bydo',
      mode7: 'bydo_core',
      bgTop: '#1f0511',
      bgBottom: '#3d081e',
      gridColor: 'rgba(244, 63, 94, 0.26)',
      wallColor: '#4c0d25',
      wallAccent: '#fb7185',
      hasCeiling: true,
      duration: 70,
      boss: {
        name: 'BYDO EMPEROR CORE',
        hp: 1450,
        color: '#f43f5e',
        accent: '#fbbf24',
        pattern: 'emperor_all'
      }
    }
  ];

  const MODE7_LIST = ['tunnel', 'organic_pulse', 'grid_floor', 'heat_wave', 'vortex_spin', 'bydo_core'];
  const BOSS_PATTERNS = ['spread_laser', 'bio_orbs', 'twin_turrets', 'magma_rain', 'phantom_ring', 'emperor_all'];
  const PROC_NAMES = [
    'CATAPULTA ORBITAL', 'CINTURÃO BIOMECÂNICO', 'FORTALEZA CRIOGÊNICA', 'FORNALHA DE LAVA',
    'VÓRTICE MODE 7', 'IMPÉRIO BYDO', 'SETOR QUÂNTICO', 'NEBULOSA DE CARINA',
    'ABISMO ESTELAR', 'CINTURÃO DE PLASMA', 'FORTALEZA ÔMEGA', 'CORREDOR HIPERNOVA',
    'SANTUÁRIO SOMBRIO', 'DIMENSÃO ZERO', 'PILARES DA CRIAÇÃO', 'GALÁXIA ANDRÔMEDA',
    'NEBULOSA DO CARANGUEJO', 'REDEMOINHO CÓSMICO', 'NEBULOSA DE ÓRION', 'CAVERNA DE CRISTAL',
    'ESTAÇÃO ECLIPSE', 'HORIZONTE DE EVENTOS', 'TEMPLO SOLAR', 'DESFILADEIRO TITAN'
  ];
  const PROC_BOSSES = [
    'NECROSAUR CORE', 'BIO-HYDRA BYDO', 'CRYO-FORTRESS MK-III', 'MAGMA CRUSHER',
    'PHANTOM DIMENSION', 'BYDO EMPEROR CORE', 'DREADNOUGHT BYDO', 'LEVIATÃ QUÂNTICO',
    'TITÃ HIPERNOVA', 'ARCANJO SOMBRIO', 'COLOSSO PLASMA', 'SOBERANO ÔMEGA',
    'DEVORADOR ESTELAR', 'NÚCLEO INFINITO', 'SENTINELA DE ÓRION', 'KRAKEN ORBITAL'
  ];

  // Semente aleatória da sessão para gerar 20 mundos iniciais variados + infinitos mundos a partir da escolha!
  let worldSeed = Math.floor(Math.random() * 999999) + 1;

  function rerollWorlds() {
    worldSeed = Math.floor(Math.random() * 999999) + 1;
    return getInitialWorlds(20);
  }

  function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    const f = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
    return `#${f(r)}${f(g)}${f(b)}`;
  }

  function getStage(idx) {
    const num = Math.max(1, idx + 1);
    const seed = Math.imul(num + worldSeed, 2654435761) >>> 0;
    const hue = seed % 360;
    const accent = hslToHex((hue + 28) % 360, 90, 62);
    const nameIdx = ((seed >>> 4) + idx) % PROC_NAMES.length;
    const bossIdx = ((seed >>> 9) + idx) % PROC_BOSSES.length;
    const themes = ['catapult', 'bio', 'cryo', 'magma', 'vortex', 'bydo'];
    return {
      num,
      bgIdx: ((seed >>> 13) + idx) % 6,
      name: `MUNDO ${String(num).padStart(2, '0')} • ${PROC_NAMES[nameIdx]}`,
      shortName: `${String(num).padStart(2, '0')} • ${PROC_NAMES[nameIdx]}`,
      theme: themes[(seed >>> 6) % themes.length],
      mode7: MODE7_LIST[(seed >>> 2) % MODE7_LIST.length],
      bgTop: hslToHex(hue, 52, 8),
      bgBottom: hslToHex(hue, 58, 16),
      gridColor: `${accent}36`,
      wallColor: hslToHex(hue, 44, 22),
      wallAccent: accent,
      hasCeiling: ((seed >>> 11) % 4) !== 0,
      duration: Math.min(76, 54 + Math.floor(Math.log2(num + 1) * 4)),
      boss: {
        name: `${PROC_BOSSES[bossIdx]} MK-${num}`,
        hp: Math.round(480 + (num - 1) * 190),
        color: accent,
        accent: '#fde047',
        pattern: BOSS_PATTERNS[(seed >>> 7) % BOSS_PATTERNS.length]
      }
    };
  }

  function getInitialWorlds(count = 20) {
    const list = [];
    for (let i = 0; i < count; i++) list.push(getStage(i));
    return list;
  }

  return {
    FORCE_TYPES,
    STAGES,
    getStage,
    getInitialWorlds,
    rerollWorlds
  };
})();

export type Language = 'pt' | 'en';

export interface Translations {
  meta: {
    title: string;
  };
  nav: {
    ariaLabel: string;
    hub: string;
    converter: string;
    arena: string;
    viplab: string;
    profiles: string;
    ambientOn: string;
    ambientEnableTitle: string;
    ambientDisableTitle: string;
    ambientVolumeLabel: string;
    languageLabel: string;
  };
  brand: {
    subtitle: string;
  };
  app: {
    loadingEngine: string;
    initErrorFallback: string;
    invalidSensDpi: string;
    loadingWebgl: string;
  };
  gamesNotes: Record<string, string>;
  crosshairPresets: Record<string, string>;
  converter: {
    proSectionAria: string;
    proTitle: string;
    converterSectionAria: string;
    setupTitle: string;
    swapAria: string;
    swapTitle: string;
    swapBtn: string;
    sourceGame: string;
    targetGame: string;
    currentSens: string;
    originFallback: string;
    arenaFov: string;
    sourceDpi: string;
    targetDpi: string;
    convertedEyebrow: string;
    targetFallback: string;
    tiers: Record<
      'low' | 'medium' | 'high' | 'ultra-high',
      { label: string; desc: string }
    >;
    copied: string;
    copy: string;
    dist360: string;
    inPer360: string;
    edpiLabel: string;
    sourcePrefix: string;
    adsLabel: string;
    cmZoomed: string;
    mousepadScale: string;
    tickFast: string;
    tickMedium: string;
    tickSlow: string;
    launchArena: string;
    profilePlaceholder: string;
    profileAria: string;
    saving: string;
    save: string;
    saveSuccess: string;
    saveErrorFallback: string;
    psaAria: string;
    psaTitle: string;
    psaStart: string;
    psaRestart: string;
    psaStepOf: (step: number, total: number, gameName: string) => string;
    psaOptionA: string;
    psaOptionB: string;
    psaTest3d: string;
    psaPrefer: string;
    psaDoneEyebrow: string;
    psaDoneTitle: (gameName: string) => string;
    psaTrainNow: (val: number) => string;
  };
  arena: {
    sectionAria: string;
    modesAria: string;
    modes: Record<
      | 'gridshot'
      | 'tracking'
      | 'micro'
      | 'reflex'
      | 'sixshot'
      | 'switching'
      | 'strafetrack'
      | 'peekhold'
      | 'counterstrafe',
      { label: string; desc: string }
    >;
    weapons: Record<'silenced' | 'rifle' | 'heavy', { label: string; sub: string }>;
    targetSizes: Record<'small' | 'normal' | 'large', string>;
    themes: Record<'default' | 'cyber' | 'tactical' | 'crimson', string>;
    enterFullscreen: string;
    exitFullscreen: string;
    fullscreenTitle: string;
    fullscreenBtn: string;
    muteSfx: string;
    unmuteSfx: string;
    sfxTitle: string;
    resetAria: string;
    resetBtn: string;
    timeLabel: string;
    targetsLabel: string;
    mapLabel: string;
    touchWarningBefore: string;
    touchWarningAfter: string;
    exitFsTitle: string;
    enterFsTitle: string;
    hudScore: string;
    hudTime: string;
    hudAccuracy: string;
    hudReaction: string;
    hudTargetTime: string;
    hudStreak: string;
    hudSens: string;
    pausedEyebrow: string;
    readyEyebrow: string;
    pausedTitle: string;
    readyTitle: (modeLabel: string) => string;
    ptsSuffix: string;
    summaryAccuracy: string;
    summaryReaction: string;
    summaryTargetTime: string;
    summaryMaxStreak: string;
    summaryPace: string;
    discordCopied: string;
    discordShare: string;
    discordText: (params: {
      tier: string;
      title: string;
      mode: string;
      durationSec: number;
      score: string;
      accuracy: string;
      reaction: string;
      reactionLabel: string;
      bestStreak: number;
      kps: string;
      gameShort: string;
      targetSens: string | number;
      targetDpi: number;
      cmPer360: string | number;
      shareUrl: string;
    }) => string;
    nickPlaceholder: string;
    nickAria: string;
    savingScore: string;
    saveTop10: string;
    scoreSaved: string;
    saveScoreError: string;
    playAgain: string;
    exitFsBtn: string;
    sidebarAria: string;
    weaponTitle: string;
    weaponGroupAria: string;
    crosshairTitle: string;
    crosshairColor: string;
    colorAria: (hex: string) => string;
    sizeLabel: (px: number) => string;
    thicknessLabel: (px: number) => string;
    gapLabel: (px: number) => string;
    dotLabel: string;
    outlineLabel: string;
    tStyleLabel: string;
  };
  viplab: {
    sectionAria: string;
    monitorTitle: string;
    measuring: string;
    monitorTipLow: string;
    monitorTipOk: string;
    reflexTitle: string;
    clearBtn: string;
    reflexIdleTitle: string;
    reflexIdleSub: string;
    reflexWaitTitle: string;
    reflexWaitSub: string;
    reflexReadyTitle: string;
    reflexReadySub: string;
    reflexTooSoonTitle: string;
    reflexTooSoonSub: string;
    reflexAttemptSub: (count: number) => string;
    bestPb: string;
    average: string;
    attempts: string;
    discordCopied: string;
    discordChallenge: string;
    discordText: (params: {
      rankLabel: string;
      bestMs: number;
      count: number;
      avgMs: number;
      monitorHz: number;
      url: string;
    }) => string;
    ranks: {
      challenger: string;
      diamond: string;
      emerald: string;
      platinum: string;
      gold: string;
      silver: string;
      bronze: string;
    };
    pollingTitle: string;
    resetBtn: string;
    pollingRegionAria: string;
    pollingHint: string;
    peakDetected: string;
    usbLatency: string;
    esportsStatus: string;
    statusPro: string;
    statusGood: string;
    statusLow: string;
    statusWaiting: string;
  };
  profiles: {
    sectionAria: string;
    savedTitle: string;
    loadingProfiles: string;
    emptyProfiles: string;
    loadBtn: string;
    deleteAria: (name: string) => string;
    leaderboardTitle: string;
    loadingLeaderboard: string;
    emptyLeaderboard: string;
    colPlayer: string;
    colScore: string;
    colAccuracy: string;
    colSetup: string;
    modeLabels: Record<
      | 'gridshot'
      | 'tracking'
      | 'micro'
      | 'reflex'
      | 'sixshot'
      | 'switching'
      | 'strafetrack'
      | 'peekhold'
      | 'counterstrafe',
      string
    >;
  };
}

export const translations: Record<Language, Translations> = {
  pt: {
    meta: {
      title: 'ArcSight — Conversor de sensibilidade FPS e arena 3D'
    },
    nav: {
      ariaLabel: 'Navegação principal',
      hub: 'Início',
      converter: 'Conversor',
      arena: 'Arena 3D',
      viplab: 'Hardware',
      profiles: 'Estatísticas',
      ambientOn: 'Ambiente: ligado',
      ambientEnableTitle: 'Ativar som ambiente de fundo',
      ambientDisableTitle: 'Desativar som ambiente de fundo',
      ambientVolumeLabel: 'Volume da música ambiente',
      languageLabel: 'Idioma da aplicação'
    },
    brand: {
      subtitle: 'Conversor de sensibilidade e treino de mira'
    },
    app: {
      loadingEngine: 'A carregar o ArcSight...',
      initErrorFallback: 'Não foi possível iniciar o ArcSight.',
      invalidSensDpi: 'Indica uma sensibilidade positiva e um DPI entre 100 e 32000.',
      loadingWebgl: 'A iniciar o motor 3D...'
    },
    gamesNotes: {
      valorant: 'FOV horizontal fixo em 103° (16:9).',
      cs2: 'Usa o m_yaw padrão do Source 2 (0.022).',
      apex: 'O mesmo fator de yaw (0.022) do CS2, com FOV ajustável até 110°.',
      overwatch2: 'Escala de sensibilidade mais alta; yaw padrão de 0.0066°.',
      fortnite: 'Valor em percentagem (%) do slider X/Y no menu do jogo.',
      cod: 'Escala unificada (MW2/MW3/BO6/Warzone) com yaw de 0.0066°.',
      r6: 'Multiplicador padrão 0.02 (cerca de 0.00573° por unidade).',
      aimlabs: 'Escala própria do Aimlabs (yaw 0.05°, FOV padrão de 103°).',
      kovaaks: 'Escala padrão Quake/Source (m_yaw 0.022).',
      marvelrivals: 'Escala Unreal/Overwatch (yaw 0.0066°).',
      thefinals: 'Slider de 1 a 100 do jogo (cerca de 0.00101° por unidade).',
      pubg: 'Escala geral do PUBG (yaw aproximado de 0.002°).',
      quake: 'Escala padrão Quake (m_yaw 0.022).'
    },
    crosshairPresets: {
      'val-pro': 'Ciano',
      'one-tap-dot': 'Ponto',
      'cs2-green': 'CS2 clássica',
      't-cross': 'Em T'
    },
    converter: {
      proSectionAria: 'Setups de jogadores profissionais',
      proTitle: 'Setups de jogadores profissionais',
      converterSectionAria: 'Conversor de sensibilidade FPS',
      setupTitle: 'Os teus dados',
      swapAria: 'Inverter jogo de origem e destino',
      swapTitle: 'Inverter jogos',
      swapBtn: 'Inverter',
      sourceGame: 'Jogo de origem',
      targetGame: 'Jogo de destino',
      currentSens: 'Sensibilidade atual',
      originFallback: 'Origem',
      arenaFov: 'FOV da arena 3D',
      sourceDpi: 'DPI de origem',
      targetDpi: 'DPI de destino',
      convertedEyebrow: 'Sensibilidade convertida',
      targetFallback: 'Destino',
      tiers: {
        low: {
          label: 'Sens baixa',
          desc: 'Boa para controlo fino e ajustes com o braço.'
        },
        medium: {
          label: 'Sens média',
          desc: 'Equilíbrio entre flicks rápidos e estabilidade.'
        },
        high: {
          label: 'Sens alta',
          desc: 'Movimentos rápidos de pulso, para jogos mais acelerados.'
        },
        'ultra-high': {
          label: 'Sens muito alta',
          desc: 'Volta de 360° muito curta. Exige pulso firme.'
        }
      },
      copied: 'Copiado!',
      copy: 'Copiar',
      dist360: 'Distância 360°',
      inPer360: 'pol/360°',
      edpiLabel: 'eDPI',
      sourcePrefix: 'Origem',
      adsLabel: 'ADS / sniper 1:1',
      cmZoomed: 'cm com zoom',
      mousepadScale: 'Distância no tapete (cm/360°)',
      tickFast: '10 cm (rápida)',
      tickMedium: '35 cm (média)',
      tickSlow: '70 cm+ (lenta)',
      launchArena: 'Testar esta sensibilidade na arena',
      profilePlaceholder: 'Nome do perfil (ex.: CS2 800 DPI)',
      profileAria: 'Nome do perfil a guardar',
      saving: 'A guardar...',
      save: 'Guardar',
      saveSuccess: 'Perfil guardado.',
      saveErrorFallback: 'Erro ao guardar o perfil',
      psaAria: 'Assistente PSA para encontrar a sensibilidade',
      psaTitle: 'Encontrar a sensibilidade ideal em 6 passos',
      psaStart: 'Começar método PSA',
      psaRestart: 'Recomeçar',
      psaStepOf: (step, total, gameName) =>
        `Passo ${step} de ${total} (${gameName}): Testa as duas opções na arena e escolhe a que te parecer mais natural nos flicks.`,
      psaOptionA: 'Opção A, mais controlada',
      psaOptionB: 'Opção B, mais rápida',
      psaTest3d: 'Testar na arena',
      psaPrefer: 'Prefiro esta',
      psaDoneEyebrow: 'Calibração concluída',
      psaDoneTitle: (gameName) => `A tua sensibilidade ideal em ${gameName} é`,
      psaTrainNow: (val) => `Treinar com ${val} na arena`
    },
    arena: {
      sectionAria: 'Arena de treino 3D',
      modesAria: 'Modos de treino 3D',
      modes: {
        gridshot: { label: 'Gridshot', desc: 'Flicks rápidos, 3 alvos' },
        sixshot: { label: 'Sixshot', desc: '6 alvos pequenos' },
        micro: { label: 'Micro-Adjust', desc: 'Precisão a longa distância' },
        reflex: { label: 'Reflex Pro', desc: 'Acerta antes de desaparecer' },
        tracking: { label: 'Tracking', desc: 'Seguir o alvo' },
        strafetrack: { label: 'Strafe Track', desc: 'Alvo que muda de direção' },
        switching: { label: 'Switching', desc: 'Troca de alvos com vida' },
        peekhold: { label: 'Peek Hold', desc: 'Segurar ângulo e headshot' },
        counterstrafe: { label: 'Counter-Strafe', desc: 'Parar com A/D e disparar' }
      },
      weapons: {
        silenced: { label: 'Phantom / M4A1-S', sub: 'Silenciada' },
        rifle: { label: 'Vandal / AK-47', sub: 'Automática' },
        heavy: { label: 'Sheriff / DEAGLE', sub: 'Calibre pesado' }
      },
      targetSizes: {
        small: 'Pequenos (1.2x pts)',
        normal: 'Normais',
        large: 'Grandes'
      },
      themes: {
        default: 'Padrão',
        cyber: 'Néon',
        tactical: 'Campo de tiro',
        crimson: 'Carmesim'
      },
      enterFullscreen: 'Entrar em ecrã inteiro',
      exitFullscreen: 'Sair do ecrã inteiro',
      fullscreenTitle: 'Atalho: tecla F',
      fullscreenBtn: 'Ecrã inteiro (F)',
      muteSfx: 'Desativar sons de arma',
      unmuteSfx: 'Ativar sons de arma',
      sfxTitle: 'Sons de disparo e impacto',
      resetAria: 'Reiniciar ronda',
      resetBtn: 'Reiniciar',
      timeLabel: 'Tempo',
      targetsLabel: 'Alvos',
      mapLabel: 'Mapa',
      touchWarningBefore: 'A arena 3D usa',
      touchWarningAfter:
        'e foi feita para rato, no computador. No telemóvel podes usar o conversor, o teste de reflexo e o ranking.',
      exitFsTitle: 'Sair do ecrã inteiro (ESC / F)',
      enterFsTitle: 'Ecrã inteiro (F)',
      hudScore: 'PONTOS',
      hudTime: 'TEMPO',
      hudAccuracy: 'PRECISÃO',
      hudReaction: 'REAÇÃO',
      hudTargetTime: 'POR ALVO',
      hudStreak: 'SÉRIE',
      hudSens: 'Sens',
      pausedEyebrow: 'SESSÃO PAUSADA (ESC)',
      readyEyebrow: 'ARENA 3D PRONTA',
      pausedTitle: 'Clica para retomar a mira',
      readyTitle: (modeLabel) => `Treino ${modeLabel}`,
      ptsSuffix: 'pts',
      summaryAccuracy: 'Precisão',
      summaryReaction: 'Reação',
      summaryTargetTime: 'Tempo por alvo',
      summaryMaxStreak: 'Melhor série',
      summaryPace: 'Ritmo',
      discordCopied: 'Copiado. Cola no Discord com Ctrl+V.',
      discordShare: 'Copiar resultado para o Discord',
      discordText: (p) =>
        [
          `🎯 **ARCSIGHT — [${p.tier} ${p.title}]**`,
          `🕹️ Modo: **${p.mode}** (${p.durationSec}s) | Pontuação: **${p.score} pts**`,
          `🔥 Precisão: **${p.accuracy}%** | ${p.reactionLabel}: **${p.reaction}** | Série: **${p.bestStreak}x** (${p.kps} alvos/s)`,
          `⚙️ Setup: **${p.gameShort}** · Sens **${p.targetSens}** (${p.targetDpi} DPI · ${p.cmPer360} cm/360°)`,
          `🔗 Tenta bater o meu recorde: ${p.shareUrl}`
        ].join('\n'),
      nickPlaceholder: 'O teu nick',
      nickAria: 'O teu nick para o ranking',
      savingScore: 'A guardar...',
      saveTop10: 'Guardar no Top 10',
      scoreSaved: 'Pontuação guardada no ranking.',
      saveScoreError: 'Não foi possível guardar a pontuação.',
      playAgain: 'Jogar outra vez',
      exitFsBtn: 'Sair do ecrã inteiro',
      sidebarAria: 'Som, alvos e mira',
      weaponTitle: 'Som da arma',
      weaponGroupAria: 'Escolher som de arma',
      crosshairTitle: 'Mira',
      crosshairColor: 'Cor da mira',
      colorAria: (hex) => `Cor ${hex}`,
      sizeLabel: (px) => `Tamanho (${px}px)`,
      thicknessLabel: (px) => `Espessura (${px}px)`,
      gapLabel: (px) => `Espaçamento (${px}px)`,
      dotLabel: 'Ponto central',
      outlineLabel: 'Contorno preto',
      tStyleLabel: 'Mira em T'
    },
    viplab: {
      sectionAria: 'Testes de hardware e reflexo',
      monitorTitle: 'Taxa do monitor:',
      measuring: 'A medir...',
      monitorTipLow:
        'O browser está a correr a cerca de 60 Hz. Se o teu monitor é de 144 ou 240 Hz, confirma as definições avançadas de ecrã do Windows.',
      monitorTipOk:
        'A taxa de atualização está boa para treinar na arena.',
      reflexTitle: 'Teste de reflexo',
      clearBtn: 'Limpar',
      reflexIdleTitle: 'Clica para começar',
      reflexIdleSub: 'Quando a caixa ficar verde, clica o mais rápido possível.',
      reflexWaitTitle: 'Espera pelo verde...',
      reflexWaitSub: 'Ainda não cliques.',
      reflexReadyTitle: 'Clica agora!',
      reflexReadySub: 'Já!',
      reflexTooSoonTitle: 'Cedo demais',
      reflexTooSoonSub: 'Clica para tentar outra vez.',
      reflexAttemptSub: (count) => `Clica para fazer mais uma tentativa (${count}/5)`,
      bestPb: 'Melhor',
      average: 'Média',
      attempts: 'Tentativas',
      discordCopied: 'Copiado. Cola no Discord com Ctrl+V.',
      discordChallenge: 'Copiar resultado para o Discord',
      discordText: (p) =>
        [
          `⚡ **ARCSIGHT — TESTE DE REFLEXO**`,
          `🏆 Nível: **${p.rankLabel}**`,
          `⏱️ Melhor reflexo: **${p.bestMs} ms** | Média (${p.count}x): **${p.avgMs} ms**`,
          `🖥️ Monitor detetado: **${p.monitorHz} Hz**`,
          `🔗 Consegues reagir mais rápido? ${p.url}`
        ].join('\n'),
      ranks: {
        challenger: 'Challenger',
        diamond: 'Diamond',
        emerald: 'Emerald',
        platinum: 'Platinum',
        gold: 'Gold',
        silver: 'Silver',
        bronze: 'Bronze'
      },
      pollingTitle: 'Polling rate do rato',
      resetBtn: 'Reiniciar',
      pollingRegionAria: 'Zona de leitura do polling rate do rato',
      pollingHint: 'Mexe o rato em círculos aqui dentro.',
      peakDetected: 'Pico',
      usbLatency: 'Latência USB',
      esportsStatus: 'Avaliação',
      statusPro: 'Muito boa (1000 Hz+)',
      statusGood: 'Boa (500 Hz)',
      statusLow: 'Baixa (125 Hz)',
      statusWaiting: 'À espera'
    },
    profiles: {
      sectionAria: 'Perfis guardados e ranking',
      savedTitle: 'Perfis guardados',
      loadingProfiles: 'A carregar perfis...',
      emptyProfiles:
        'Ainda não tens perfis. Guarda uma conversão no conversor e ela aparece aqui.',
      loadBtn: 'Carregar',
      deleteAria: (name) => `Apagar perfil ${name}`,
      leaderboardTitle: 'Top 10 da arena',
      loadingLeaderboard: 'A carregar ranking...',
      emptyLeaderboard: 'Ainda não há sessões neste modo.',
      colPlayer: 'Jogador',
      colScore: 'Pontuação',
      colAccuracy: 'Precisão',
      colSetup: 'Setup',
      modeLabels: {
        gridshot: 'Gridshot',
        sixshot: 'Sixshot',
        micro: 'Micro',
        reflex: 'Reflex',
        tracking: 'Tracking',
        strafetrack: 'Strafe Track',
        switching: 'Switching',
        peekhold: 'Peek Hold',
        counterstrafe: 'Counter-Strafe'
      }
    }
  },
  en: {
    meta: {
      title: 'ArcSight — FPS Sensitivity Converter & 3D Aim Arena'
    },
    nav: {
      ariaLabel: 'Main navigation',
      hub: 'Home',
      converter: 'Converter',
      arena: '3D Arena',
      viplab: 'Hardware',
      profiles: 'Stats',
      ambientOn: 'Ambient: ON',
      ambientEnableTitle: 'Enable background ambient audio',
      ambientDisableTitle: 'Disable background ambient audio',
      ambientVolumeLabel: 'Ambient music volume',
      languageLabel: 'Application language'
    },
    brand: {
      subtitle: 'Sensitivity converter and aim trainer'
    },
    app: {
      loadingEngine: 'Loading ArcSight...',
      initErrorFallback: 'Could not start ArcSight.',
      invalidSensDpi: 'Enter a positive sensitivity and DPI between 100 and 32000.',
      loadingWebgl: 'Starting the 3D engine...'
    },
    gamesNotes: {
      valorant: 'Horizontal FOV locked at 103° (16:9).',
      cs2: 'Uses the default Source 2 m_yaw (0.022).',
      apex: 'Same yaw factor (0.022) as CS2, with adjustable FOV up to 110°.',
      overwatch2: 'Higher sensitivity scale; default yaw of 0.0066°.',
      fortnite: 'Percentage (%) value from the in-game X/Y slider.',
      cod: 'Unified scale (MW2/MW3/BO6/Warzone) with 0.0066° yaw.',
      r6: 'Default 0.02 multiplier (about 0.00573° per unit).',
      aimlabs: 'Native Aimlabs scale (yaw 0.05°, default FOV of 103°).',
      kovaaks: 'Default Quake/Source scale (m_yaw 0.022).',
      marvelrivals: 'Unreal/Overwatch scale (yaw 0.0066°).',
      thefinals: 'In-game 1 to 100 slider (about 0.00101° per unit).',
      pubg: 'General PUBG scale (approximate yaw of 0.002°).',
      quake: 'Default Quake scale (m_yaw 0.022).'
    },
    crosshairPresets: {
      'val-pro': 'Cyan',
      'one-tap-dot': 'Dot',
      'cs2-green': 'CS2 Classic',
      't-cross': 'T-Style'
    },
    converter: {
      proSectionAria: 'Pro Player Setups',
      proTitle: 'Pro Player Setups',
      converterSectionAria: 'FPS Sensitivity Converter',
      setupTitle: 'Your Settings',
      swapAria: 'Swap source and target games',
      swapTitle: 'Swap games',
      swapBtn: 'Swap',
      sourceGame: 'Source Game',
      targetGame: 'Target Game',
      currentSens: 'Current Sensitivity',
      originFallback: 'Source',
      arenaFov: '3D Arena FOV',
      sourceDpi: 'Source DPI',
      targetDpi: 'Target DPI',
      convertedEyebrow: 'Converted Sensitivity',
      targetFallback: 'Target',
      tiers: {
        low: {
          label: 'Low Sens',
          desc: 'Good for fine control and arm adjustments.'
        },
        medium: {
          label: 'Medium Sens',
          desc: 'Balanced between fast flicks and stability.'
        },
        high: {
          label: 'High Sens',
          desc: 'Quick wrist movement for fast-paced shooters.'
        },
        'ultra-high': {
          label: 'Very High Sens',
          desc: 'Extremely short 360° turn; requires a steady wrist.'
        }
      },
      copied: 'Copied!',
      copy: 'Copy',
      dist360: '360° Distance',
      inPer360: 'in/360°',
      edpiLabel: 'eDPI',
      sourcePrefix: 'Source',
      adsLabel: 'ADS / Sniper 1:1',
      cmZoomed: 'cm Zoomed',
      mousepadScale: 'Mousepad Scale (cm/360°)',
      tickFast: '10 cm (Fast)',
      tickMedium: '35 cm (Medium)',
      tickSlow: '70 cm+ (Slow)',
      launchArena: 'Test This Sensitivity in the Arena',
      profilePlaceholder: 'Profile name (e.g. CS2 800 DPI)',
      profileAria: 'Profile name to save',
      saving: 'Saving...',
      save: 'Save',
      saveSuccess: 'Profile saved.',
      saveErrorFallback: 'Could not save the profile',
      psaAria: 'PSA sensitivity finder',
      psaTitle: 'Find Your Ideal Sensitivity in 6 Steps',
      psaStart: 'Start PSA Method',
      psaRestart: 'Restart',
      psaStepOf: (step, total, gameName) =>
        `Step ${step} of ${total} (${gameName}): Test both options in the arena and pick the one that feels more natural on flicks.`,
      psaOptionA: 'Option A, More Controlled',
      psaOptionB: 'Option B, Faster',
      psaTest3d: 'Test in Arena',
      psaPrefer: 'I Prefer This',
      psaDoneEyebrow: 'Calibration Complete',
      psaDoneTitle: (gameName) => `Your ideal sensitivity in ${gameName} is`,
      psaTrainNow: (val) => `Train with ${val} in the Arena`
    },
    arena: {
      sectionAria: '3D training arena',
      modesAria: '3D training modes',
      modes: {
        gridshot: { label: 'Gridshot', desc: 'Fast flicks, 3 targets' },
        sixshot: { label: 'Sixshot', desc: '6 small targets' },
        micro: { label: 'Micro-Adjust', desc: 'Long-range precision' },
        reflex: { label: 'Reflex Pro', desc: 'Hit it before it vanishes' },
        tracking: { label: 'Tracking', desc: 'Follow the target' },
        strafetrack: { label: 'Strafe Track', desc: 'Target that changes direction' },
        switching: { label: 'Switching', desc: 'Switch between targets with HP' },
        peekhold: { label: 'Peek Hold', desc: 'Hold angles and headshots' },
        counterstrafe: { label: 'Counter-Strafe', desc: 'Stop with A/D and shoot' }
      },
      weapons: {
        silenced: { label: 'Phantom / M4A1-S', sub: 'Silenced' },
        rifle: { label: 'Vandal / AK-47', sub: 'Automatic' },
        heavy: { label: 'Sheriff / DEAGLE', sub: 'Heavy caliber' }
      },
      targetSizes: {
        small: 'Small (1.2x pts)',
        normal: 'Normal',
        large: 'Large'
      },
      themes: {
        default: 'Default',
        cyber: 'Neon',
        tactical: 'Shooting Range',
        crimson: 'Crimson'
      },
      enterFullscreen: 'Enter fullscreen',
      exitFullscreen: 'Exit fullscreen',
      fullscreenTitle: 'Shortcut: F key',
      fullscreenBtn: 'Fullscreen (F)',
      muteSfx: 'Mute weapon sounds',
      unmuteSfx: 'Unmute weapon sounds',
      sfxTitle: 'Gunshot and hit sounds',
      resetAria: 'Reset round',
      resetBtn: 'Reset',
      timeLabel: 'Time',
      targetsLabel: 'Targets',
      mapLabel: 'Map',
      touchWarningBefore: 'The 3D arena uses the',
      touchWarningAfter:
        'and is made for a mouse on a computer. On mobile you can use the converter, the reflex test and the ranking.',
      exitFsTitle: 'Exit Fullscreen (ESC / F)',
      enterFsTitle: 'Fullscreen (F)',
      hudScore: 'SCORE',
      hudTime: 'TIME',
      hudAccuracy: 'ACCURACY',
      hudReaction: 'REACTION',
      hudTargetTime: 'PER TARGET',
      hudStreak: 'STREAK',
      hudSens: 'Sens',
      pausedEyebrow: 'SESSION PAUSED (ESC)',
      readyEyebrow: '3D ARENA READY',
      pausedTitle: 'Click to resume aiming',
      readyTitle: (modeLabel) => `${modeLabel} Training`,
      ptsSuffix: 'pts',
      summaryAccuracy: 'Accuracy',
      summaryReaction: 'Reaction',
      summaryTargetTime: 'Time per target',
      summaryMaxStreak: 'Best Streak',
      summaryPace: 'Pace',
      discordCopied: 'Copied. Paste it in Discord with Ctrl+V.',
      discordShare: 'Copy Result for Discord',
      discordText: (p) =>
        [
          `🎯 **ARCSIGHT — [${p.tier} ${p.title}]**`,
          `🕹️ Mode: **${p.mode}** (${p.durationSec}s) | Score: **${p.score} pts**`,
          `🔥 Accuracy: **${p.accuracy}%** | ${p.reactionLabel}: **${p.reaction}** | Streak: **${p.bestStreak}x** (${p.kps} targets/s)`,
          `⚙️ Setup: **${p.gameShort}** · Sens **${p.targetSens}** (${p.targetDpi} DPI · ${p.cmPer360} cm/360°)`,
          `🔗 Try to beat my record: ${p.shareUrl}`
        ].join('\n'),
      nickPlaceholder: 'Your gamer tag',
      nickAria: 'Your nickname for the ranking',
      savingScore: 'Saving...',
      saveTop10: 'Save to Top 10',
      scoreSaved: 'Score saved to the ranking.',
      saveScoreError: 'Could not save the score.',
      playAgain: 'Play Again',
      exitFsBtn: 'Exit Fullscreen',
      sidebarAria: 'Sound, targets and crosshair',
      weaponTitle: 'Weapon Sound',
      weaponGroupAria: 'Choose weapon sound',
      crosshairTitle: 'Crosshair',
      crosshairColor: 'Crosshair Color',
      colorAria: (hex) => `Color ${hex}`,
      sizeLabel: (px) => `Size (${px}px)`,
      thicknessLabel: (px) => `Thickness (${px}px)`,
      gapLabel: (px) => `Gap (${px}px)`,
      dotLabel: 'Center dot',
      outlineLabel: 'Black outline',
      tStyleLabel: 'T-Style crosshair'
    },
    viplab: {
      sectionAria: 'Hardware and reflex tests',
      monitorTitle: 'Monitor Refresh Rate:',
      measuring: 'Measuring...',
      monitorTipLow:
        'Your browser is running at about 60 Hz. If you have a 144 or 240 Hz monitor, check the advanced display settings in Windows.',
      monitorTipOk:
        'Your refresh rate is good for training in the arena.',
      reflexTitle: 'Reflex Test',
      clearBtn: 'Clear',
      reflexIdleTitle: 'Click to Start',
      reflexIdleSub: 'When the box turns green, click as fast as you can.',
      reflexWaitTitle: 'Wait for green...',
      reflexWaitSub: "Don't click yet!",
      reflexReadyTitle: 'Click now!',
      reflexReadySub: 'Go!',
      reflexTooSoonTitle: 'Clicked too soon!',
      reflexTooSoonSub: 'Click to try again.',
      reflexAttemptSub: (count) => `Click for another attempt (${count}/5)`,
      bestPb: 'Best',
      average: 'Average',
      attempts: 'Attempts',
      discordCopied: 'Copied. Paste it in Discord with Ctrl+V.',
      discordChallenge: 'Copy Result for Discord',
      discordText: (p) =>
        [
          `⚡ **ARCSIGHT — REFLEX TEST**`,
          `🏆 Tier: **${p.rankLabel}**`,
          `⏱️ Best reflex: **${p.bestMs} ms** | Average (${p.count}x): **${p.avgMs} ms**`,
          `🖥️ Detected Monitor: **${p.monitorHz} Hz**`,
          `🔗 Can you react faster? ${p.url}`
        ].join('\n'),
      ranks: {
        challenger: 'Challenger',
        diamond: 'Diamond',
        emerald: 'Emerald',
        platinum: 'Platinum',
        gold: 'Gold',
        silver: 'Silver',
        bronze: 'Bronze'
      },
      pollingTitle: 'Mouse Polling Rate',
      resetBtn: 'Reset',
      pollingRegionAria: 'Mouse polling rate area',
      pollingHint: 'Move your mouse in circles in here.',
      peakDetected: 'Peak',
      usbLatency: 'USB Latency',
      esportsStatus: 'Rating',
      statusPro: 'Very good (1000 Hz+)',
      statusGood: 'Good (500 Hz)',
      statusLow: 'Low (125 Hz)',
      statusWaiting: 'Waiting'
    },
    profiles: {
      sectionAria: 'Saved Profiles and Ranking',
      savedTitle: 'Saved Profiles',
      loadingProfiles: 'Loading profiles...',
      emptyProfiles:
        'No profiles yet. Save a conversion in the converter and it will show up here.',
      loadBtn: 'Load',
      deleteAria: (name) => `Delete profile ${name}`,
      leaderboardTitle: 'Arena Top 10',
      loadingLeaderboard: 'Loading ranking...',
      emptyLeaderboard: 'No sessions in this mode yet.',
      colPlayer: 'Player',
      colScore: 'Score',
      colAccuracy: 'Accuracy',
      colSetup: 'Setup',
      modeLabels: {
        gridshot: 'Gridshot',
        sixshot: 'Sixshot',
        micro: 'Micro',
        reflex: 'Reflex',
        tracking: 'Tracking',
        strafetrack: 'Strafe Track',
        switching: 'Switching',
        peekhold: 'Peek Hold',
        counterstrafe: 'Counter-Strafe'
      }
    }
  }
};

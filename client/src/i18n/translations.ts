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
    ambientOff: string;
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
    convertErrorFallback: string;
    loadingWebgl: string;
    footerText: string;
  };
  gamesNotes: Record<string, string>;
  crosshairPresets: Record<string, string>;
  converter: {
    proSectionAria: string;
    proEyebrow: string;
    proTitle: string;
    proTag: string;
    sensLabel: string;
    converterSectionAria: string;
    setupEyebrow: string;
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
    psaEyebrow: string;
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
    hudStreak: string;
    hudSens: string;
    pausedEyebrow: string;
    readyEyebrow: string;
    pausedTitle: string;
    readyTitle: (modeLabel: string) => string;
    trackingDesc: string;
    reflexDesc: string;
    defaultDesc: string;
    resumeNow: string;
    lockAndStart: string;
    fullscreenAndStart: string;
    ptsSuffix: string;
    summaryAccuracy: string;
    summaryReaction: string;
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
    weaponEyebrow: string;
    weaponTitle: string;
    weaponGroupAria: string;
    crosshairEyebrow: string;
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
    monitorEyebrow: string;
    monitorTitle: string;
    measuring: string;
    monitorTipLow: string;
    monitorTipOk: string;
    hardwareTag: string;
    reflexEyebrow: string;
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
    pollingEyebrow: string;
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
    savedEyebrow: string;
    savedTitle: string;
    loadingProfiles: string;
    emptyProfiles: string;
    loadBtn: string;
    deleteAria: (name: string) => string;
    leaderboardEyebrow: string;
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
      title: 'ArcSight — Conversor de Sensibilidade FPS & Arena 3D'
    },
    nav: {
      ariaLabel: 'Navegação principal',
      hub: 'Hub',
      converter: 'Conversor',
      arena: 'Arena 3D',
      viplab: 'Hardware Lab',
      profiles: 'Analytics & Ranks',
      ambientOn: 'Ambiente: ON',
      ambientOff: 'Ambiente: OFF',
      ambientEnableTitle: 'Ativar som ambiente de fundo',
      ambientDisableTitle: 'Desativar som ambiente de fundo',
      ambientVolumeLabel: 'Volume da música ambiente',
      languageLabel: 'Idioma da aplicação'
    },
    brand: {
      subtitle: 'PRO ESPORTS SENSITIVITY & 3D AIM SUITE'
    },
    app: {
      loadingEngine: 'Carregando engine VIP do ArcSight...',
      initErrorFallback: 'Não foi possível inicializar o motor do ArcSight.',
      invalidSensDpi: 'Informe uma sensibilidade positiva e DPI entre 100 e 32000.',
      convertErrorFallback: 'Erro ao converter sensibilidade.',
      loadingWebgl: 'Inicializando motor WebGL 3D...',
      footerText: 'ArcSight VIP Edition · Precisão 1:1 via Three.js + Pointer Lock API + Web Audio'
    },
    gamesNotes: {
      valorant: 'FOV horizontal travado em 103° (16:9).',
      cs2: 'Baseado em m_yaw 0.022 padrão da engine Source 2.',
      apex: 'Mesmo fator de yaw (0.022) do CS2, com FOV ajustável até 110°.',
      overwatch2: 'Escala de sensibilidade mais alta; yaw padrão de 0.0066°.',
      fortnite: 'Valor em porcentagem (%) do slider X/Y no menu do jogo.',
      cod: 'Escala unificada (MW2/MW3/BO6/Warzone) com yaw de 0.0066°.',
      r6: 'Multiplicador padrão 0.02 (equivale a ~0.00573° por unidade).'
    },
    crosshairPresets: {
      'val-pro': 'Cyan Pro',
      'one-tap-dot': 'Ponto Headshot',
      'cs2-green': 'CS2 Clássica',
      't-cross': 'T-Style'
    },
    converter: {
      proSectionAria: 'Setups de Pro Players',
      proEyebrow: 'PRESETS VIP · PRO PLAYERS OFICIAIS',
      proTitle: 'Testar Setup & Mira de Pros com 1 Clique',
      proTag: 'PRO EDITION',
      sensLabel: 'Sens',
      converterSectionAria: 'Conversor de Sensibilidade FPS',
      setupEyebrow: 'CONFIGURAÇÃO DE ORIGEM & DESTINO',
      setupTitle: 'Sincronizar Sensibilidade',
      swapAria: 'Inverter jogo de origem e destino',
      swapTitle: 'Inverter jogos',
      swapBtn: 'Inverter',
      sourceGame: 'Jogo de Origem',
      targetGame: 'Jogo de Destino',
      currentSens: 'Sensibilidade Atual',
      originFallback: 'Origem',
      arenaFov: 'FOV da Arena 3D',
      sourceDpi: 'DPI Origem',
      targetDpi: 'DPI Destino',
      convertedEyebrow: 'SENSIBILIDADE CONVERTIDA',
      targetFallback: 'Destino',
      tiers: {
        low: {
          label: 'Low Sens (Precisão)',
          desc: 'Ideal para controle fino e micro-ajustes com braço.'
        },
        medium: {
          label: 'Medium Sens (Híbrido)',
          desc: 'Equilíbrio entre flicks rápidos e estabilidade.'
        },
        high: {
          label: 'High Sens (Ágil)',
          desc: 'Movimentação rápida de pulso para jogos frenéticos.'
        },
        'ultra-high': {
          label: 'Ultra-High Sens',
          desc: 'Giro 360° extremamente curto; exige pulso firme.'
        }
      },
      copied: 'Copiado!',
      copy: 'Copiar',
      dist360: 'Distância 360°',
      inPer360: 'pol/360°',
      edpiLabel: 'eDPI',
      sourcePrefix: 'Origem',
      adsLabel: 'ADS / Sniper 1:1',
      cmZoomed: 'cm em Zoom',
      mousepadScale: 'Escala no Mousepad (cm/360°)',
      tickFast: '10cm (Rápida)',
      tickMedium: '35cm (Média)',
      tickSlow: '70cm+ (Lenta)',
      launchArena: 'Testar esta Sensibilidade na Arena 3D',
      profilePlaceholder: 'Nome do perfil (ex: Meu Setup CS2 800 DPI)',
      profileAria: 'Nome do perfil para salvar',
      saving: 'Salvando...',
      save: 'Salvar',
      saveSuccess: 'Perfil salvo com sucesso!',
      saveErrorFallback: 'Erro ao salvar perfil',
      psaAria: 'Assistente PSA Descobridor de Sensibilidade',
      psaEyebrow: 'MÉTODO PSA · CALIBRAÇÃO MUSCULAR VIP',
      psaTitle: 'Não sabes qual é a tua sensibilidade ideal? Descobre em 6 passos',
      psaStart: 'Iniciar Calibração PSA',
      psaRestart: 'Recomeçar',
      psaStepOf: (step, total, gameName) =>
        `Passo ${step} de ${total} (${gameName}): Testa as duas opções na Arena 3D e escolhe a que sentires mais natural nos flicks!`,
      psaOptionA: 'OPÇÃO A · MAIS CONTROLADA (BAIXA)',
      psaOptionB: 'OPÇÃO B · MAIS RÁPIDA (ALTA)',
      psaTest3d: 'Testar 3D',
      psaPrefer: 'Prefiro Esta',
      psaDoneEyebrow: 'CALIBRAÇÃO CONCLUÍDA!',
      psaDoneTitle: (gameName) => `A tua sensibilidade natural ideal em ${gameName} é`,
      psaTrainNow: (val) => `Treinar Agora com ${val} na Arena 3D`
    },
    arena: {
      sectionAria: 'Simulador 3D FPS ArcSight',
      modesAria: 'Modos de treino 3D',
      modes: {
        gridshot: { label: 'Gridshot', desc: 'Flicking rápido 3 alvos' },
        sixshot: { label: 'Sixshot', desc: '6 alvos micro precisão' },
        micro: { label: 'Micro-Adjust', desc: 'Precisão longa distância' },
        reflex: { label: 'Reflex Pro', desc: 'One-tap antes de sumir' },
        tracking: { label: 'Tracking', desc: 'Rastreamento contínuo' },
        strafetrack: { label: 'Strafe Track', desc: 'ADAD reativo realista' },
        switching: { label: 'Switching', desc: 'Troca de alvo com HP' },
        peekhold: { label: 'Peek Hold', desc: 'Segurar ângulo & Headshot' },
        counterstrafe: { label: 'Counter-Strafe', desc: 'A/D + parar para atirar' }
      },
      weapons: {
        silenced: { label: 'Phantom / M4A1-S', sub: 'Rifle silenciada' },
        rifle: { label: 'Vandal / AK-47', sub: 'Rifle de assalto' },
        heavy: { label: 'Sheriff / DEAGLE', sub: 'Calibre pesado' }
      },
      targetSizes: {
        small: 'Pro (1.2x pts)',
        normal: 'Padrão',
        large: 'Warmup'
      },
      themes: {
        default: 'Default',
        cyber: 'Cyber Neon',
        tactical: 'Valorant Range',
        crimson: 'Crimson Red'
      },
      enterFullscreen: 'Entrar em tela cheia',
      exitFullscreen: 'Sair da tela cheia',
      fullscreenTitle: 'Atalho: tecla F',
      fullscreenBtn: 'Tela Cheia (F)',
      muteSfx: 'Desativar sons de arma',
      unmuteSfx: 'Ativar sons de arma',
      sfxTitle: 'Sons de disparo e impacto (SFX)',
      resetAria: 'Reiniciar rodada',
      resetBtn: 'Reset',
      timeLabel: 'TEMPO:',
      targetsLabel: 'ALVOS:',
      mapLabel: 'MAPA 3D:',
      touchWarningBefore: 'A Arena 3D usa',
      touchWarningAfter:
        'e foi projetada para rato em desktop. No telemóvel, podes usar o Conversor, o Teste de Reflexo e o Ranking!',
      exitFsTitle: 'Sair da Tela Cheia (ESC / F)',
      enterFsTitle: 'Tela Cheia (F)',
      hudScore: 'SCORE',
      hudTime: 'TEMPO',
      hudAccuracy: 'PRECISÃO',
      hudReaction: 'REAÇÃO',
      hudStreak: 'STREAK',
      hudSens: 'Sens',
      pausedEyebrow: 'SESSÃO PAUSADA (ESC)',
      readyEyebrow: 'ARENA 3D VIP PRONTA',
      pausedTitle: 'Clique para retomar a mira',
      readyTitle: (modeLabel) => `Treino ${modeLabel}`,
      trackingDesc: 'Mantém a mira sobre a esfera em movimento. Pressiona F para Tela Cheia.',
      reflexDesc:
        'Modo VIP One-Tap: acerta o alvo antes de desaparecer (1.15s) para manter o Combo Streak!',
      defaultDesc:
        'Atira nos alvos o mais rápido possível. Pressiona ESC para pausar ou F para Tela Cheia.',
      resumeNow: 'Retomar Agora',
      lockAndStart: 'Travar Mouse & Iniciar',
      fullscreenAndStart: 'Tela Cheia & Iniciar',
      ptsSuffix: 'pts',
      summaryAccuracy: 'Precisão',
      summaryReaction: 'Reação',
      summaryMaxStreak: 'Max Streak',
      summaryPace: 'Ritmo',
      discordCopied: 'Copiado! Faz Ctrl+V no Discord!',
      discordShare: 'Copiar Cartão de Placar para o Discord',
      discordText: (p) =>
        [
          `🎯 **ARCSIGHT VIP — [${p.tier} ${p.title}]**`,
          `🕹️ Modo: **${p.mode}** (${p.durationSec}s) | Score: **${p.score} pts**`,
          `🔥 Precisão: **${p.accuracy}%** | Reação: **${p.reaction}** | Streak: **${p.bestStreak}x** (${p.kps} alvos/s)`,
          `⚙️ Setup: **${p.gameShort}** · Sens **${p.targetSens}** (${p.targetDpi} DPI · ${p.cmPer360} cm/360°)`,
          `🔗 Tenta bater o meu recorde: ${p.shareUrl}`
        ].join('\n'),
      nickPlaceholder: 'Teu nick gamer',
      nickAria: 'Teu nick para o ranking',
      savingScore: 'Salvando...',
      saveTop10: 'Salvar Top 10',
      scoreSaved: 'Pontuação gravada no Ranking!',
      saveScoreError: 'Falha ao salvar pontuação',
      playAgain: 'Jogar Novamente',
      exitFsBtn: 'Sair da Tela Cheia',
      sidebarAria: 'Armamento e Estúdio de Mira VIP',
      weaponEyebrow: 'ÁUDIO BALÍSTICO',
      weaponTitle: 'Som da Arma',
      weaponGroupAria: 'Escolher som de arma',
      crosshairEyebrow: 'HUD TÁTICO VIP',
      crosshairTitle: 'Estúdio de Mira',
      crosshairColor: 'Cor da Mira',
      colorAria: (hex) => `Cor ${hex}`,
      sizeLabel: (px) => `Tamanho (${px}px)`,
      thicknessLabel: (px) => `Espessura (${px}px)`,
      gapLabel: (px) => `Espaçamento / Gap (${px}px)`,
      dotLabel: 'Ponto central',
      outlineLabel: 'Contorno preto (Outline)',
      tStyleLabel: 'Mira em T (T-Style)'
    },
    viplab: {
      sectionAria: 'Laboratório VIP de Hardware e Reflexo',
      monitorEyebrow: 'DIAGNÓSTICO DE ECRÃ EM TEMPO REAL',
      monitorTitle: 'Taxa Atual do Monitor:',
      measuring: 'A medir...',
      monitorTipLow:
        'Dica Pro: O teu navegador está a correr a ~60Hz. Se tens monitor 144Hz/240Hz, verifica as Definições Avançadas de Ecrã do Windows!',
      monitorTipOk:
        'Excelente! Taxa de atualização fluida ativa para baixa latência na Arena 3D.',
      hardwareTag: 'HARDWARE LAB',
      reflexEyebrow: 'TEMPO DE REAÇÃO COGNITIVA (MS)',
      reflexTitle: 'Teste de Reflexo Puro',
      clearBtn: 'Limpar',
      reflexIdleTitle: 'Clica para Iniciar Teste de Reflexo',
      reflexIdleSub: 'Assim que a caixa ficar VERDE, clica o mais rápido possível!',
      reflexWaitTitle: 'AGUARDA O VERDE...',
      reflexWaitSub: 'Não cliques ainda!',
      reflexReadyTitle: 'CLICA AGORA!',
      reflexReadySub: 'DISPARA!',
      reflexTooSoonTitle: 'Disparaste cedo demais!',
      reflexTooSoonSub: 'Clica para tentar novamente.',
      reflexAttemptSub: (count) => `Clica para fazer mais uma tentativa (${count}/5)`,
      bestPb: 'Melhor (PB)',
      average: 'Média',
      attempts: 'Tentativas',
      discordCopied: 'Copiado! Faz Ctrl+V no Discord!',
      discordChallenge: 'Desafiar Malta no Discord com este Reflexo',
      discordText: (p) =>
        [
          `⚡ **ARCSIGHT VIP — TESTE DE REFLEXO**`,
          `🏆 Tier: **${p.rankLabel}**`,
          `⏱️ Melhor Reflexo: **${p.bestMs} ms** | Média (${p.count}x): **${p.avgMs} ms**`,
          `🖥️ Monitor detetado: **${p.monitorHz} Hz**`,
          `🔗 Consegues reagir mais rápido? ${p.url}`
        ].join('\n'),
      ranks: {
        challenger: 'CHALLENGER / PRO TIER',
        diamond: 'DIAMOND / ELITE',
        emerald: 'EMERALD / AVANÇADO',
        platinum: 'PLATINUM / COMPETITIVO',
        gold: 'GOLD / SÓLIDO',
        silver: 'SILVER / WARMUP',
        bronze: 'BRONZE / INICIAL'
      },
      pollingEyebrow: 'SENSOR USB · POLLING RATE',
      pollingTitle: 'Scanner de Hz do Rato',
      resetBtn: 'Reset',
      pollingRegionAria: 'Zona de leitura de Polling Rate do rato',
      pollingHint: 'Mexe o rato em círculos contínuos aqui dentro!',
      peakDetected: 'Pico Detetado',
      usbLatency: 'Latência USB',
      esportsStatus: 'Status Esports',
      statusPro: '1000Hz+ Pro',
      statusGood: '500Hz Bom',
      statusLow: '125Hz Baixo',
      statusWaiting: 'Aguardando'
    },
    profiles: {
      sectionAria: 'Perfis Salvos e Ranking',
      savedEyebrow: 'PRESETS DE SETUP',
      savedTitle: 'Perfis Salvos',
      loadingProfiles: 'Carregando perfis...',
      emptyProfiles:
        'Nenhum perfil salvo ainda. Salve uma conversão no Conversor para carregá-la com 1 clique.',
      loadBtn: 'Carregar',
      deleteAria: (name) => `Excluir perfil ${name}`,
      leaderboardEyebrow: 'ARENA 3D TOP 10',
      leaderboardTitle: 'Ranking Competitivo',
      loadingLeaderboard: 'Carregando ranking...',
      emptyLeaderboard: 'Nenhuma sessão registrada neste modo ainda.',
      colPlayer: 'Jogador',
      colScore: 'Score',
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
      hub: 'Hub',
      converter: 'Converter',
      arena: '3D Arena',
      viplab: 'Hardware Lab',
      profiles: 'Analytics & Ranks',
      ambientOn: 'Ambient: ON',
      ambientOff: 'Ambient: OFF',
      ambientEnableTitle: 'Enable background ambient audio',
      ambientDisableTitle: 'Disable background ambient audio',
      ambientVolumeLabel: 'Ambient music volume',
      languageLabel: 'Application language'
    },
    brand: {
      subtitle: 'PRO ESPORTS SENSITIVITY & 3D AIM SUITE'
    },
    app: {
      loadingEngine: 'Loading ArcSight VIP engine...',
      initErrorFallback: 'Could not initialize the ArcSight engine.',
      invalidSensDpi: 'Enter a positive sensitivity and DPI between 100 and 32000.',
      convertErrorFallback: 'Failed to convert sensitivity.',
      loadingWebgl: 'Initializing 3D WebGL engine...',
      footerText: 'ArcSight VIP Edition · 1:1 Precision via Three.js + Pointer Lock API + Web Audio'
    },
    gamesNotes: {
      valorant: 'Horizontal FOV locked at 103° (16:9).',
      cs2: 'Based on default Source 2 engine m_yaw 0.022.',
      apex: 'Same yaw factor (0.022) as CS2, with adjustable FOV up to 110°.',
      overwatch2: 'Higher sensitivity scale; default yaw of 0.0066°.',
      fortnite: 'Percentage (%) value from the in-game X/Y slider.',
      cod: 'Unified scale (MW2/MW3/BO6/Warzone) with 0.0066° yaw.',
      r6: 'Default 0.02 multiplier (~0.00573° per unit).'
    },
    crosshairPresets: {
      'val-pro': 'Cyan Pro',
      'one-tap-dot': 'Headshot Dot',
      'cs2-green': 'CS2 Classic',
      't-cross': 'T-Style'
    },
    converter: {
      proSectionAria: 'Pro Player Setups',
      proEyebrow: 'VIP PRESETS · OFFICIAL PRO PLAYERS',
      proTitle: 'Test Pro Setups & Crosshairs in 1 Click',
      proTag: 'PRO EDITION',
      sensLabel: 'Sens',
      converterSectionAria: 'FPS Sensitivity Converter',
      setupEyebrow: 'SOURCE & TARGET CONFIGURATION',
      setupTitle: 'Sync Sensitivity',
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
      convertedEyebrow: 'CONVERTED SENSITIVITY',
      targetFallback: 'Target',
      tiers: {
        low: {
          label: 'Low Sens (Precision)',
          desc: 'Ideal for fine control and arm micro-adjustments.'
        },
        medium: {
          label: 'Medium Sens (Hybrid)',
          desc: 'Balanced between fast flicks and stability.'
        },
        high: {
          label: 'High Sens (Agile)',
          desc: 'Fast wrist movement for fast-paced shooters.'
        },
        'ultra-high': {
          label: 'Ultra-High Sens',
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
      tickFast: '10cm (Fast)',
      tickMedium: '35cm (Medium)',
      tickSlow: '70cm+ (Slow)',
      launchArena: 'Test This Sensitivity in 3D Arena',
      profilePlaceholder: 'Profile name (e.g. My CS2 800 DPI Setup)',
      profileAria: 'Profile name to save',
      saving: 'Saving...',
      save: 'Save',
      saveSuccess: 'Profile saved successfully!',
      saveErrorFallback: 'Failed to save profile',
      psaAria: 'PSA Sensitivity Finder Assistant',
      psaEyebrow: 'PSA METHOD · VIP MUSCLE CALIBRATION',
      psaTitle: "Don't know your ideal sensitivity? Find it in 6 steps",
      psaStart: 'Start PSA Calibration',
      psaRestart: 'Restart',
      psaStepOf: (step, total, gameName) =>
        `Step ${step} of ${total} (${gameName}): Test both options in the 3D Arena and pick whichever feels most natural on flicks!`,
      psaOptionA: 'OPTION A · MORE CONTROLLED (LOW)',
      psaOptionB: 'OPTION B · FASTER (HIGH)',
      psaTest3d: 'Test 3D',
      psaPrefer: 'Prefer This',
      psaDoneEyebrow: 'CALIBRATION COMPLETE!',
      psaDoneTitle: (gameName) => `Your ideal natural sensitivity in ${gameName} is`,
      psaTrainNow: (val) => `Train Now with ${val} in 3D Arena`
    },
    arena: {
      sectionAria: 'ArcSight 3D FPS Simulator',
      modesAria: '3D training modes',
      modes: {
        gridshot: { label: 'Gridshot', desc: 'Fast 3-target flicking' },
        sixshot: { label: 'Sixshot', desc: '6 micro precision targets' },
        micro: { label: 'Micro-Adjust', desc: 'Long-range precision' },
        reflex: { label: 'Reflex Pro', desc: 'One-tap before vanish' },
        tracking: { label: 'Tracking', desc: 'Continuous tracking' },
        strafetrack: { label: 'Strafe Track', desc: 'Reactive ADAD strafing' },
        switching: { label: 'Switching', desc: 'Multi-target HP switch' },
        peekhold: { label: 'Peek Hold', desc: 'Angle hold & headshot' },
        counterstrafe: { label: 'Counter-Strafe', desc: 'A/D stop-and-shoot' }
      },
      weapons: {
        silenced: { label: 'Phantom / M4A1-S', sub: 'Silenced rifle' },
        rifle: { label: 'Vandal / AK-47', sub: 'Assault rifle' },
        heavy: { label: 'Sheriff / DEAGLE', sub: 'Heavy caliber' }
      },
      targetSizes: {
        small: 'Pro (1.2x pts)',
        normal: 'Standard',
        large: 'Warmup'
      },
      themes: {
        default: 'Default',
        cyber: 'Cyber Neon',
        tactical: 'Valorant Range',
        crimson: 'Crimson Red'
      },
      enterFullscreen: 'Enter fullscreen',
      exitFullscreen: 'Exit fullscreen',
      fullscreenTitle: 'Shortcut: F key',
      fullscreenBtn: 'Fullscreen (F)',
      muteSfx: 'Mute weapon sounds',
      unmuteSfx: 'Unmute weapon sounds',
      sfxTitle: 'Gunshot & hit sounds (SFX)',
      resetAria: 'Reset round',
      resetBtn: 'Reset',
      timeLabel: 'TIME:',
      targetsLabel: 'TARGETS:',
      mapLabel: '3D MAP:',
      touchWarningBefore: 'The 3D Arena uses the',
      touchWarningAfter:
        'and is designed for a desktop mouse. On mobile, you can still use the Converter, Reflex Test, and Leaderboard!',
      exitFsTitle: 'Exit Fullscreen (ESC / F)',
      enterFsTitle: 'Fullscreen (F)',
      hudScore: 'SCORE',
      hudTime: 'TIME',
      hudAccuracy: 'ACCURACY',
      hudReaction: 'REACTION',
      hudStreak: 'STREAK',
      hudSens: 'Sens',
      pausedEyebrow: 'SESSION PAUSED (ESC)',
      readyEyebrow: '3D VIP ARENA READY',
      pausedTitle: 'Click to resume aiming',
      readyTitle: (modeLabel) => `${modeLabel} Training`,
      trackingDesc: 'Keep your crosshair on the moving sphere. Press F for Fullscreen.',
      reflexDesc:
        'VIP One-Tap Mode: hit the target before it vanishes (1.15s) to keep your Combo Streak!',
      defaultDesc:
        'Shoot targets as fast as possible. Press ESC to pause or F for Fullscreen.',
      resumeNow: 'Resume Now',
      lockAndStart: 'Lock Mouse & Start',
      fullscreenAndStart: 'Fullscreen & Start',
      ptsSuffix: 'pts',
      summaryAccuracy: 'Accuracy',
      summaryReaction: 'Reaction',
      summaryMaxStreak: 'Max Streak',
      summaryPace: 'Pace',
      discordCopied: 'Copied! Press Ctrl+V in Discord!',
      discordShare: 'Copy Score Card for Discord',
      discordText: (p) =>
        [
          `🎯 **ARCSIGHT VIP — [${p.tier} ${p.title}]**`,
          `🕹️ Mode: **${p.mode}** (${p.durationSec}s) | Score: **${p.score} pts**`,
          `🔥 Accuracy: **${p.accuracy}%** | Reaction: **${p.reaction}** | Streak: **${p.bestStreak}x** (${p.kps} targets/s)`,
          `⚙️ Setup: **${p.gameShort}** · Sens **${p.targetSens}** (${p.targetDpi} DPI · ${p.cmPer360} cm/360°)`,
          `🔗 Try to beat my record: ${p.shareUrl}`
        ].join('\n'),
      nickPlaceholder: 'Your gamer tag',
      nickAria: 'Your nickname for the leaderboard',
      savingScore: 'Saving...',
      saveTop10: 'Save Top 10',
      scoreSaved: 'Score saved to Leaderboard!',
      saveScoreError: 'Failed to save score',
      playAgain: 'Play Again',
      exitFsBtn: 'Exit Fullscreen',
      sidebarAria: 'Weapon Audio & VIP Crosshair Studio',
      weaponEyebrow: 'BALLISTIC AUDIO',
      weaponTitle: 'Weapon Sound',
      weaponGroupAria: 'Choose weapon sound',
      crosshairEyebrow: 'VIP TACTICAL HUD',
      crosshairTitle: 'Crosshair Studio',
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
      sectionAria: 'VIP Hardware & Reflex Lab',
      monitorEyebrow: 'REAL-TIME DISPLAY DIAGNOSTICS',
      monitorTitle: 'Current Monitor Refresh Rate:',
      measuring: 'Measuring...',
      monitorTipLow:
        'Pro Tip: Your browser is running at ~60Hz. If you have a 144Hz/240Hz monitor, check your Windows Advanced Display Settings!',
      monitorTipOk:
        'Awesome! High refresh rate active for ultra-low latency in the 3D Arena.',
      hardwareTag: 'HARDWARE LAB',
      reflexEyebrow: 'COGNITIVE REACTION TIME (MS)',
      reflexTitle: 'Pure Reflex Test',
      clearBtn: 'Clear',
      reflexIdleTitle: 'Click to Start Reflex Test',
      reflexIdleSub: 'As soon as the box turns GREEN, click as fast as you can!',
      reflexWaitTitle: 'WAIT FOR GREEN...',
      reflexWaitSub: "Don't click yet!",
      reflexReadyTitle: 'CLICK NOW!',
      reflexReadySub: 'FIRE!',
      reflexTooSoonTitle: 'Clicked too soon!',
      reflexTooSoonSub: 'Click to try again.',
      reflexAttemptSub: (count) => `Click for another attempt (${count}/5)`,
      bestPb: 'Best (PB)',
      average: 'Average',
      attempts: 'Attempts',
      discordCopied: 'Copied! Press Ctrl+V in Discord!',
      discordChallenge: 'Challenge Friends on Discord with This Reflex',
      discordText: (p) =>
        [
          `⚡ **ARCSIGHT VIP — REFLEX TEST**`,
          `🏆 Tier: **${p.rankLabel}**`,
          `⏱️ Best Reflex: **${p.bestMs} ms** | Average (${p.count}x): **${p.avgMs} ms**`,
          `🖥️ Detected Monitor: **${p.monitorHz} Hz**`,
          `🔗 Can you react faster? ${p.url}`
        ].join('\n'),
      ranks: {
        challenger: 'CHALLENGER / PRO TIER',
        diamond: 'DIAMOND / ELITE',
        emerald: 'EMERALD / ADVANCED',
        platinum: 'PLATINUM / COMPETITIVE',
        gold: 'GOLD / SOLID',
        silver: 'SILVER / WARMUP',
        bronze: 'BRONZE / STARTER'
      },
      pollingEyebrow: 'USB SENSOR · POLLING RATE',
      pollingTitle: 'Mouse Hz Scanner',
      resetBtn: 'Reset',
      pollingRegionAria: 'Mouse Polling Rate sensor zone',
      pollingHint: 'Move your mouse in continuous circles inside here!',
      peakDetected: 'Peak Detected',
      usbLatency: 'USB Latency',
      esportsStatus: 'Esports Status',
      statusPro: '1000Hz+ Pro',
      statusGood: '500Hz Good',
      statusLow: '125Hz Low',
      statusWaiting: 'Waiting'
    },
    profiles: {
      sectionAria: 'Saved Profiles and Ranking',
      savedEyebrow: 'SETUP PRESETS',
      savedTitle: 'Saved Profiles',
      loadingProfiles: 'Loading profiles...',
      emptyProfiles:
        'No saved profiles yet. Save a conversion in the Converter to load it in 1 click.',
      loadBtn: 'Load',
      deleteAria: (name) => `Delete profile ${name}`,
      leaderboardEyebrow: '3D ARENA TOP 10',
      leaderboardTitle: 'Competitive Ranking',
      loadingLeaderboard: 'Loading ranking...',
      emptyLeaderboard: 'No sessions recorded in this mode yet.',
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

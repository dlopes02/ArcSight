export interface GameDefinition {
  id: string;
  name: string;
  shortName: string;
  /** Degrees of horizontal camera rotation per 1 mouse count at sensitivity = 1.0 */
  yaw: number;
  defaultFov: number;
  minSens: number;
  maxSens: number;
  accentColor: string;
  notes: string;
}

export const GAMES: GameDefinition[] = [
  {
    id: 'valorant',
    name: 'Valorant',
    shortName: 'VAL',
    yaw: 0.07,
    defaultFov: 103,
    minSens: 0.01,
    maxSens: 10,
    accentColor: '#ff4655',
    notes: 'FOV horizontal travado em 103° (16:9).'
  },
  {
    id: 'cs2',
    name: 'Counter-Strike 2',
    shortName: 'CS2',
    yaw: 0.022,
    defaultFov: 90,
    minSens: 0.05,
    maxSens: 20,
    accentColor: '#f59e0b',
    notes: 'Baseado em m_yaw 0.022 padrão da engine Source 2.'
  },
  {
    id: 'apex',
    name: 'Apex Legends',
    shortName: 'APEX',
    yaw: 0.022,
    defaultFov: 110,
    minSens: 0.1,
    maxSens: 20,
    accentColor: '#ef4444',
    notes: 'Mesmo fator de yaw (0.022) do CS2, com FOV ajustável até 110°.'
  },
  {
    id: 'overwatch2',
    name: 'Overwatch 2',
    shortName: 'OW2',
    yaw: 0.0066,
    defaultFov: 103,
    minSens: 0.1,
    maxSens: 100,
    accentColor: '#f97316',
    notes: 'Escala de sensibilidade mais alta; yaw padrão de 0.0066°.'
  },
  {
    id: 'fortnite',
    name: 'Fortnite',
    shortName: 'FN',
    yaw: 0.005555,
    defaultFov: 80,
    minSens: 0.1,
    maxSens: 100,
    accentColor: '#38bdf8',
    notes: 'Valor em porcentagem (%) do slider X/Y no menu do jogo.'
  },
  {
    id: 'cod',
    name: 'Call of Duty / Warzone',
    shortName: 'COD',
    yaw: 0.0066,
    defaultFov: 120,
    minSens: 0.1,
    maxSens: 100,
    accentColor: '#22c55e',
    notes: 'Escala unificada (MW2/MW3/BO6/Warzone) com yaw de 0.0066°.'
  },
  {
    id: 'r6',
    name: 'Rainbow Six Siege',
    shortName: 'R6',
    yaw: 0.00572957795,
    defaultFov: 90,
    minSens: 1,
    maxSens: 100,
    accentColor: '#a855f7',
    notes: 'Multiplicador padrão 0.02 (equivale a ~0.00573° por unidade).'
  },
  {
    id: 'aimlabs',
    name: 'Aimlabs',
    shortName: 'AIM',
    yaw: 0.05,
    defaultFov: 103,
    minSens: 0.01,
    maxSens: 20,
    accentColor: '#00e5ff',
    notes: 'Escala nativa do Aimlabs (yaw 0.05°, padrão 103° FOV).'
  },
  {
    id: 'kovaaks',
    name: "KovaaK's",
    shortName: 'KVK',
    yaw: 0.022,
    defaultFov: 103,
    minSens: 0.05,
    maxSens: 20,
    accentColor: '#f43f5e',
    notes: 'Escala Quake/Source padrão (m_yaw 0.022).'
  },
  {
    id: 'marvelrivals',
    name: 'Marvel Rivals',
    shortName: 'MR',
    yaw: 0.0066,
    defaultFov: 103,
    minSens: 0.1,
    maxSens: 100,
    accentColor: '#eab308',
    notes: 'Escala Unreal/Overwatch (yaw 0.0066°).'
  },
  {
    id: 'thefinals',
    name: 'The Finals',
    shortName: 'FIN',
    yaw: 0.00101,
    defaultFov: 100,
    minSens: 1,
    maxSens: 100,
    accentColor: '#ec4899',
    notes: 'Escala de slider 1-100 do The Finals (~0.00101° por unidade).'
  },
  {
    id: 'pubg',
    name: 'PUBG: Battlegrounds',
    shortName: 'PUBG',
    yaw: 0.002,
    defaultFov: 103,
    minSens: 1,
    maxSens: 100,
    accentColor: '#d97706',
    notes: 'Escala geral do PUBG (yaw aproximado 0.002°).'
  },
  {
    id: 'quake',
    name: 'Quake Champions / Live',
    shortName: 'QC',
    yaw: 0.022,
    defaultFov: 110,
    minSens: 0.05,
    maxSens: 20,
    accentColor: '#f97316',
    notes: 'Engine id Tech / Quake padrão (m_yaw 0.022).'
  }
];

export const GAMES_BY_ID = new Map<string, GameDefinition>(
  GAMES.map((game) => [game.id, game])
);

export function getGameById(id: string): GameDefinition | undefined {
  return GAMES_BY_ID.get(id);
}

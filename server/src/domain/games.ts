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
  }
];

export const GAMES_BY_ID = new Map<string, GameDefinition>(
  GAMES.map((game) => [game.id, game])
);

export function getGameById(id: string): GameDefinition | undefined {
  return GAMES_BY_ID.get(id);
}

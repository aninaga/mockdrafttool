/**
 * Player position types
 */
export type Position = 'QB' | 'RB' | 'WR' | 'TE' | 'K' | 'DEF' | 'DL' | 'LB' | 'DB' | 'FLEX' | 'SUPER_FLEX' | 'BN' | 'IR';

export type RosterPosition = Position | 'FLEX' | 'SUPER_FLEX' | 'REC_FLEX' | 'WRRB_FLEX' | 'BN' | 'IR';

/**
 * NFL Team abbreviations
 */
export type NFLTeam =
  | 'ARI' | 'ATL' | 'BAL' | 'BUF' | 'CAR' | 'CHI' | 'CIN' | 'CLE'
  | 'DAL' | 'DEN' | 'DET' | 'GB' | 'HOU' | 'IND' | 'JAX' | 'KC'
  | 'LAC' | 'LAR' | 'LV' | 'MIA' | 'MIN' | 'NE' | 'NO' | 'NYG'
  | 'NYJ' | 'PHI' | 'PIT' | 'SEA' | 'SF' | 'TB' | 'TEN' | 'WAS'
  | 'FA'; // Free Agent

/**
 * Player injury status
 */
export type InjuryStatus = 'Healthy' | 'Questionable' | 'Doubtful' | 'Out' | 'IR' | 'PUP' | 'Suspended';

/**
 * Core player information
 */
export interface Player {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  position: Position;
  team: NFLTeam;
  byeWeek: number | null;
  age: number | null;
  yearsExp: number;
  college: string | null;
  height: string | null;
  weight: number | null;
  jerseyNumber: number | null;
  injuryStatus: InjuryStatus;
  searchRank: number | null;
  fantasyPositions: Position[];
}

/**
 * Player rankings and projections
 */
export interface PlayerRanking {
  playerId: string;
  overallRank: number;
  positionRank: number;
  tier: number;
  adp: number; // Average Draft Position
  ecr: number; // Expert Consensus Ranking
  projectedPoints: number;
  vorp: number; // Value Over Replacement Player
}

/**
 * Combined player with ranking data
 */
export interface RankedPlayer extends Player {
  ranking: PlayerRanking;
}

/**
 * Player draft value calculation
 */
export interface PlayerValue {
  playerId: string;
  value: number; // Higher is better
  pickNumber: number; // What pick number this player is valued at
  reachThreshold: number; // How many picks early is considered a "reach"
  stealThreshold: number; // How many picks late is considered a "steal"
}

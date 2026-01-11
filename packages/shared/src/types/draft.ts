import { Player, RankedPlayer, Position, RosterPosition } from './player';
import { League, LeagueTeam } from './league';

/**
 * Draft pick information
 */
export interface DraftPick {
  pickNumber: number;
  round: number;
  pickInRound: number;
  teamId: number;
  teamName: string;
  playerId: string | null;
  player: RankedPlayer | null;
  isUserPick: boolean;
  isOnTheClock: boolean;
  timestamp: number | null;
}

/**
 * Draft state
 */
export type DraftStatus = 'not_started' | 'in_progress' | 'paused' | 'complete';

/**
 * Current roster state for a team during draft
 */
export interface DraftRoster {
  teamId: number;
  players: RankedPlayer[];
  positionCounts: Record<Position, number>;
  rosterSpots: RosterPosition[];
  filledSpots: number;
  totalSpots: number;
}

/**
 * Team draft needs analysis
 */
export interface TeamNeeds {
  teamId: number;
  needs: {
    position: Position;
    priority: 'high' | 'medium' | 'low';
    spotsRemaining: number;
    currentPlayers: number;
  }[];
  suggestedPositions: Position[];
}

/**
 * Pick recommendation from the draft engine
 */
export interface PickRecommendation {
  player: RankedPlayer;
  score: number;
  reason: string;
  isReach: boolean;
  isSteal: boolean;
  positionNeed: 'high' | 'medium' | 'low';
}

/**
 * Draft configuration
 */
export interface DraftConfig {
  league: League;
  userTeamId: number;
  draftOrder: number[];
  rounds: number;
  pickTimeSeconds: number;
  autoPick: boolean; // Auto-pick for user when time runs out
  speedMode: 'instant' | 'fast' | 'normal' | 'slow';
  pauseOnUserPick: boolean;
}

/**
 * Complete draft state
 */
export interface DraftState {
  config: DraftConfig;
  status: DraftStatus;
  currentPick: number;
  picks: DraftPick[];
  availablePlayers: RankedPlayer[];
  rosters: Record<number, DraftRoster>;
  teamNeeds: Record<number, TeamNeeds>;
  pickHistory: DraftPick[];
  userQueue: string[]; // Player IDs the user has queued
  startTime: number | null;
  lastPickTime: number | null;
}

/**
 * Draft simulation speed settings (milliseconds)
 */
export const DRAFT_SPEED = {
  instant: 0,
  fast: 500,
  normal: 1500,
  slow: 3000,
} as const;

/**
 * AI difficulty levels for computer picks
 */
export type AIDifficulty = 'rookie' | 'standard' | 'expert' | 'chaos';

/**
 * AI pick strategy configuration
 */
export interface AIStrategy {
  difficulty: AIDifficulty;

  // Weights for pick decisions (0-1)
  adpWeight: number; // How much to follow ADP
  needWeight: number; // How much to prioritize team needs
  vorpWeight: number; // How much to value VORP
  randomness: number; // Random variance factor

  // Behavioral flags
  allowReaches: boolean; // Will AI reach for players?
  preferSafeFloor: boolean; // Prefer consistent players?
  targetPositionRuns: boolean; // Will AI start position runs?
}

/**
 * Default AI strategies by difficulty
 */
export const AI_STRATEGIES: Record<AIDifficulty, AIStrategy> = {
  rookie: {
    difficulty: 'rookie',
    adpWeight: 0.9,
    needWeight: 0.3,
    vorpWeight: 0.2,
    randomness: 0.3,
    allowReaches: true,
    preferSafeFloor: false,
    targetPositionRuns: false,
  },
  standard: {
    difficulty: 'standard',
    adpWeight: 0.6,
    needWeight: 0.5,
    vorpWeight: 0.5,
    randomness: 0.15,
    allowReaches: false,
    preferSafeFloor: true,
    targetPositionRuns: true,
  },
  expert: {
    difficulty: 'expert',
    adpWeight: 0.4,
    needWeight: 0.6,
    vorpWeight: 0.7,
    randomness: 0.05,
    allowReaches: false,
    preferSafeFloor: true,
    targetPositionRuns: true,
  },
  chaos: {
    difficulty: 'chaos',
    adpWeight: 0.2,
    needWeight: 0.2,
    vorpWeight: 0.2,
    randomness: 0.8,
    allowReaches: true,
    preferSafeFloor: false,
    targetPositionRuns: false,
  },
};

/**
 * Draft results summary
 */
export interface DraftResults {
  draftId: string;
  leagueId: string;
  completedAt: number;
  totalPicks: number;
  userTeamId: number;
  userRoster: DraftRoster;
  allRosters: Record<number, DraftRoster>;
  grades: Record<number, DraftGrade>;
  bestPicks: DraftPick[];
  worstPicks: DraftPick[];
}

/**
 * Draft grade for a team
 */
export interface DraftGrade {
  teamId: number;
  overallGrade: string; // A+, A, B+, etc.
  overallScore: number; // 0-100
  positionGrades: Record<Position, string>;
  analysis: string;
  strengths: string[];
  weaknesses: string[];
}

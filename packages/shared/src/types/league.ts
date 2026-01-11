import { RosterPosition, Position } from './player';

/**
 * Scoring settings for a league
 */
export interface ScoringSettings {
  // Passing
  pass_yd: number;
  pass_td: number;
  pass_int: number;
  pass_2pt: number;
  pass_att: number;
  pass_cmp: number;
  pass_inc: number;
  pass_sack: number;

  // Rushing
  rush_yd: number;
  rush_td: number;
  rush_2pt: number;
  rush_att: number;
  rush_fd: number; // First downs

  // Receiving
  rec: number; // PPR
  rec_yd: number;
  rec_td: number;
  rec_2pt: number;
  bonus_rec_rb: number;
  bonus_rec_wr: number;
  bonus_rec_te: number;
  rec_fd: number; // First downs

  // Kicking
  fgm: number;
  fgm_0_19: number;
  fgm_20_29: number;
  fgm_30_39: number;
  fgm_40_49: number;
  fgm_50p: number;
  fgmiss: number;
  xpm: number;
  xpmiss: number;

  // Defense/Special Teams
  def_td: number;
  def_st_td: number;
  sack: number;
  int: number;
  fum_rec: number;
  safe: number;
  blk_kick: number;
  pts_allow_0: number;
  pts_allow_1_6: number;
  pts_allow_7_13: number;
  pts_allow_14_20: number;
  pts_allow_21_27: number;
  pts_allow_28_34: number;
  pts_allow_35p: number;

  // Misc
  fum: number;
  fum_lost: number;

  // Allow additional settings
  [key: string]: number;
}

/**
 * Roster configuration
 */
export interface RosterSettings {
  positions: RosterPosition[];
  positionCounts: Record<RosterPosition, number>;
  benchSpots: number;
  irSpots: number;
  taxiSpots: number; // For dynasty leagues
}

/**
 * Draft settings
 */
export interface DraftSettings {
  type: 'snake' | 'linear' | 'auction';
  rounds: number;
  pickTime: number; // Seconds per pick
  slotOrder: number[]; // Team slot order for draft
  reversal_round: number; // For snake, which round to start reversing (usually 2)
}

/**
 * League type
 */
export type LeagueType = 'redraft' | 'keeper' | 'dynasty';

/**
 * League status
 */
export type LeagueStatus = 'pre_draft' | 'drafting' | 'in_season' | 'complete';

/**
 * Team/roster in a league
 */
export interface LeagueTeam {
  rosterId: number;
visibleId: string | number;
  ownerId: string | null;
  ownerDisplayName: string;
  teamName: string | null;
  avatar: string | null;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
}

/**
 * Complete league information
 */
export interface League {
  id: string;
  name: string;
  season: string;
  sport: 'nfl';
  status: LeagueStatus;
  leagueType: LeagueType;
  totalTeams: number;
  teams: LeagueTeam[];
  scoringSettings: Partial<ScoringSettings>;
  rosterSettings: RosterSettings;
  draftSettings: DraftSettings;
  previousLeagueId: string | null;
}

/**
 * League formats for quick identification
 */
export interface LeagueFormat {
  isPPR: boolean;
  isHalfPPR: boolean;
  isStandard: boolean;
  isSuperFlex: boolean;
  is2QB: boolean;
  isTEPremium: boolean;
  pprValue: number;
}

/**
 * Determine league format from scoring settings
 */
export function getLeagueFormat(scoring: Partial<ScoringSettings>, roster: RosterSettings): LeagueFormat {
  const pprValue = scoring.rec ?? 0;
  const teBonus = scoring.bonus_rec_te ?? 0;

  const hasSuperFlex = roster.positions.includes('SUPER_FLEX');
  const qbCount = roster.positionCounts['QB'] ?? 1;

  return {
    isPPR: pprValue >= 1,
    isHalfPPR: pprValue === 0.5,
    isStandard: pprValue === 0,
    isSuperFlex: hasSuperFlex,
    is2QB: qbCount >= 2 || hasSuperFlex,
    isTEPremium: teBonus > 0,
    pprValue,
  };
}

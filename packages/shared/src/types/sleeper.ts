/**
 * Sleeper API types
 * Based on: https://docs.sleeper.com/
 */

/**
 * Sleeper User
 */
export interface SleeperUser {
  user_id: string;
  username: string;
  display_name: string;
  avatar: string | null;
  is_bot: boolean;
}

/**
 * Sleeper League
 */
export interface SleeperLeague {
  league_id: string;
  name: string;
  season: string;
  season_type: 'regular' | 'pre' | 'post';
  sport: 'nfl';
  status: 'pre_draft' | 'drafting' | 'in_season' | 'complete';
  total_rosters: number;
  roster_positions: string[];
  settings: SleeperLeagueSettings;
  scoring_settings: SleeperScoringSettings;
  draft_id: string;
  previous_league_id: string | null;
  avatar: string | null;
}

/**
 * Sleeper League Settings
 */
export interface SleeperLeagueSettings {
  num_teams: number;
  type: number; // 0 = redraft, 1 = keeper, 2 = dynasty
  draft_rounds: number;
  pick_trading: number;
  taxi_slots: number;
  reserve_slots: number;
  playoff_teams: number;
  playoff_week_start: number;
  leg: number;
  offseason_adds: number;
  bench_lock: number;
  trade_review_days: number;
  league_average_match: number;
  waiver_type: number;
  waiver_day_of_week: number;
  waiver_clear_days: number;
  waiver_budget: number;
  trade_deadline: number;
  reserve_allow_out: number;
  reserve_allow_doubtful: number;
  reserve_allow_dnr: number;
  reserve_allow_na: number;
  reserve_allow_sus: number;
  reserve_allow_cov: number;
  daily_waivers: number;
  daily_waivers_days: number;
  daily_waivers_hour: number;
  daily_waivers_last_ran: number;
  max_keepers: number;
  [key: string]: number;
}

/**
 * Sleeper Scoring Settings
 */
export interface SleeperScoringSettings {
  pass_yd?: number;
  pass_td?: number;
  pass_int?: number;
  pass_2pt?: number;
  pass_att?: number;
  pass_cmp?: number;
  pass_inc?: number;
  pass_sack?: number;
  rush_yd?: number;
  rush_td?: number;
  rush_2pt?: number;
  rush_att?: number;
  rush_fd?: number;
  rec?: number;
  rec_yd?: number;
  rec_td?: number;
  rec_2pt?: number;
  bonus_rec_rb?: number;
  bonus_rec_wr?: number;
  bonus_rec_te?: number;
  rec_fd?: number;
  fgm?: number;
  fgm_0_19?: number;
  fgm_20_29?: number;
  fgm_30_39?: number;
  fgm_40_49?: number;
  fgm_50p?: number;
  fgmiss?: number;
  xpm?: number;
  xpmiss?: number;
  def_td?: number;
  def_st_td?: number;
  sack?: number;
  int?: number;
  fum_rec?: number;
  safe?: number;
  blk_kick?: number;
  pts_allow_0?: number;
  pts_allow_1_6?: number;
  pts_allow_7_13?: number;
  pts_allow_14_20?: number;
  pts_allow_21_27?: number;
  pts_allow_28_34?: number;
  pts_allow_35p?: number;
  fum?: number;
  fum_lost?: number;
  [key: string]: number | undefined;
}

/**
 * Sleeper Roster
 */
export interface SleeperRoster {
  roster_id: number;
  owner_id: string | null;
  league_id: string;
  players: string[] | null;
  starters: string[] | null;
  reserve: string[] | null;
  taxi: string[] | null;
  co_owners: string[] | null;
  settings: {
    wins: number;
    losses: number;
    ties: number;
    fpts: number;
    fpts_decimal: number;
    fpts_against: number;
    fpts_against_decimal: number;
    ppts: number;
    ppts_decimal: number;
    [key: string]: number;
  };
  metadata: Record<string, string> | null;
}

/**
 * Sleeper Draft
 */
export interface SleeperDraft {
  draft_id: string;
  league_id: string;
  type: 'snake' | 'linear' | 'auction';
  status: 'pre_draft' | 'drafting' | 'paused' | 'complete';
  sport: 'nfl';
  season: string;
  settings: SleeperDraftSettings;
  slot_to_roster_id: Record<string, number>;
  draft_order: Record<string, number> | null;
  start_time: number;
  last_picked: number;
  last_message_id: string;
  last_message_time: number;
  creators: string[] | null;
  created: number;
  metadata: Record<string, string> | null;
}

/**
 * Sleeper Draft Settings
 */
export interface SleeperDraftSettings {
  teams: number;
  rounds: number;
  pick_timer: number;
  slots_wr: number;
  slots_rb: number;
  slots_qb: number;
  slots_te: number;
  slots_k: number;
  slots_def: number;
  slots_flex: number;
  slots_super_flex: number;
  slots_bn: number;
  reversal_round: number;
  player_type: number; // 0 = all, 1 = rookies only
  nomination_timer: number; // For auction
  cpu_autopick: number;
  autostart: number;
  autopause_enabled: number;
  autopause_start_time: number;
  autopause_end_time: number;
  alpha_sort: number;
  [key: string]: number;
}

/**
 * Sleeper Draft Pick
 */
export interface SleeperDraftPick {
  round: number;
  roster_id: number;
  player_id: string;
  picked_by: string;
  pick_no: number;
  metadata: {
    team: string;
    position: string;
    first_name: string;
    last_name: string;
    years_exp: string;
    amount?: string; // For auction
  };
  is_keeper: boolean | null;
  draft_slot: number;
  draft_id: string;
}

/**
 * Sleeper Player (from player database)
 */
export interface SleeperPlayer {
  player_id: string;
  first_name: string;
  last_name: string;
  full_name: string;
  position: string;
  team: string | null;
  fantasy_positions: string[] | null;
  age: number | null;
  years_exp: number;
  college: string | null;
  height: string | null;
  weight: string | null;
  number: number | null;
  status: string;
  injury_status: string | null;
  injury_body_part: string | null;
  injury_notes: string | null;
  injury_start_date: string | null;
  practice_participation: string | null;
  practice_description: string | null;
  sport: string;
  active: boolean;
  depth_chart_position: string | null;
  depth_chart_order: number | null;
  search_rank: number | null;
  search_first_name: string | null;
  search_last_name: string | null;
  search_full_name: string | null;
  espn_id: number | null;
  yahoo_id: number | null;
  rotowire_id: number | null;
  rotoworld_id: number | null;
  fantasy_data_id: number | null;
  stats_id: number | null;
  sportradar_id: string | null;
  gsis_id: string | null;
  hashtag: string | null;
  news_updated: number | null;
  metadata: Record<string, string> | null;
}

/**
 * Sleeper API endpoints
 */
export const SLEEPER_API = {
  BASE_URL: 'https://api.sleeper.app/v1',

  // User endpoints
  user: (username: string) => `/user/${username}`,
  userLeagues: (userId: string, sport: string, season: string) =>
    `/user/${userId}/leagues/${sport}/${season}`,

  // League endpoints
  league: (leagueId: string) => `/league/${leagueId}`,
  leagueRosters: (leagueId: string) => `/league/${leagueId}/rosters`,
  leagueUsers: (leagueId: string) => `/league/${leagueId}/users`,
  leagueMatchups: (leagueId: string, week: number) => `/league/${leagueId}/matchups/${week}`,
  leagueDrafts: (leagueId: string) => `/league/${leagueId}/drafts`,
  leagueTradedPicks: (leagueId: string) => `/league/${leagueId}/traded_picks`,

  // Draft endpoints
  draft: (draftId: string) => `/draft/${draftId}`,
  draftPicks: (draftId: string) => `/draft/${draftId}/picks`,
  draftTradedPicks: (draftId: string) => `/draft/${draftId}/traded_picks`,

  // Player endpoints
  players: (sport: string) => `/players/${sport}`,
  trendingPlayers: (sport: string, type: 'add' | 'drop', lookback?: number, limit?: number) => {
    let url = `/players/${sport}/trending/${type}`;
    const params: string[] = [];
    if (lookback) params.push(`lookback_hours=${lookback}`);
    if (limit) params.push(`limit=${limit}`);
    if (params.length) url += `?${params.join('&')}`;
    return url;
  },

  // State/schedule
  nflState: () => '/state/nfl',
} as const;

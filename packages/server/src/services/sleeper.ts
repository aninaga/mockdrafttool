import axios, { AxiosInstance } from 'axios';
import {
  SLEEPER_API,
  SleeperLeague,
  SleeperRoster,
  SleeperUser,
  SleeperDraft,
  SleeperDraftPick,
  SleeperPlayer,
  League,
  LeagueTeam,
  RosterSettings,
  DraftSettings,
  RosterPosition,
  Position,
  Player,
  NFLTeam,
  InjuryStatus,
} from '@mock-draft/shared';

/**
 * Sleeper API Service
 * Handles all communication with the Sleeper API
 */
export class SleeperService {
  private client: AxiosInstance;
  private playerCache: Map<string, SleeperPlayer> = new Map();
  private playerCacheExpiry: number = 0;
  private readonly CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

  constructor() {
    this.client = axios.create({
      baseURL: SLEEPER_API.BASE_URL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Fetch a user by username
   */
  async getUser(username: string): Promise<SleeperUser | null> {
    try {
      const response = await this.client.get<SleeperUser>(SLEEPER_API.user(username));
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch user ${username}:`, error);
      return null;
    }
  }

  /**
   * Fetch a league by ID
   */
  async getLeague(leagueId: string): Promise<SleeperLeague | null> {
    try {
      const response = await this.client.get<SleeperLeague>(SLEEPER_API.league(leagueId));
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch league ${leagueId}:`, error);
      return null;
    }
  }

  /**
   * Fetch all rosters in a league
   */
  async getLeagueRosters(leagueId: string): Promise<SleeperRoster[]> {
    try {
      const response = await this.client.get<SleeperRoster[]>(SLEEPER_API.leagueRosters(leagueId));
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch rosters for league ${leagueId}:`, error);
      return [];
    }
  }

  /**
   * Fetch all users in a league
   */
  async getLeagueUsers(leagueId: string): Promise<SleeperUser[]> {
    try {
      const response = await this.client.get<SleeperUser[]>(SLEEPER_API.leagueUsers(leagueId));
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch users for league ${leagueId}:`, error);
      return [];
    }
  }

  /**
   * Fetch all drafts for a league
   */
  async getLeagueDrafts(leagueId: string): Promise<SleeperDraft[]> {
    try {
      const response = await this.client.get<SleeperDraft[]>(SLEEPER_API.leagueDrafts(leagueId));
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch drafts for league ${leagueId}:`, error);
      return [];
    }
  }

  /**
   * Fetch a specific draft
   */
  async getDraft(draftId: string): Promise<SleeperDraft | null> {
    try {
      const response = await this.client.get<SleeperDraft>(SLEEPER_API.draft(draftId));
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch draft ${draftId}:`, error);
      return null;
    }
  }

  /**
   * Fetch picks for a draft
   */
  async getDraftPicks(draftId: string): Promise<SleeperDraftPick[]> {
    try {
      const response = await this.client.get<SleeperDraftPick[]>(SLEEPER_API.draftPicks(draftId));
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch draft picks ${draftId}:`, error);
      return [];
    }
  }

  /**
   * Fetch all NFL players - cached for performance
   */
  async getAllPlayers(): Promise<Map<string, SleeperPlayer>> {
    const now = Date.now();

    if (this.playerCache.size > 0 && now < this.playerCacheExpiry) {
      return this.playerCache;
    }

    try {
      const response = await this.client.get<Record<string, SleeperPlayer>>(
        SLEEPER_API.players('nfl')
      );

      this.playerCache.clear();
      Object.entries(response.data).forEach(([id, player]) => {
        this.playerCache.set(id, player);
      });
      this.playerCacheExpiry = now + this.CACHE_DURATION;

      return this.playerCache;
    } catch (error) {
      console.error('Failed to fetch players:', error);
      return this.playerCache; // Return stale cache if available
    }
  }

  /**
   * Get a single player by ID
   */
  async getPlayer(playerId: string): Promise<SleeperPlayer | null> {
    const players = await this.getAllPlayers();
    return players.get(playerId) || null;
  }

  /**
   * Get NFL state (current week, season, etc.)
   */
  async getNFLState(): Promise<{
    season: string;
    week: number;
    season_type: string;
    display_week: number;
  } | null> {
    try {
      const response = await this.client.get(SLEEPER_API.nflState());
      return response.data;
    } catch (error) {
      console.error('Failed to fetch NFL state:', error);
      return null;
    }
  }

  /**
   * Get trending players
   */
  async getTrendingPlayers(
    type: 'add' | 'drop',
    lookbackHours: number = 24,
    limit: number = 25
  ): Promise<{ player_id: string; count: number }[]> {
    try {
      const response = await this.client.get(
        SLEEPER_API.trendingPlayers('nfl', type, lookbackHours, limit)
      );
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch trending ${type} players:`, error);
      return [];
    }
  }

  /**
   * Transform Sleeper league to our League type
   */
  async transformLeague(sleeperLeague: SleeperLeague): Promise<League> {
    const [rosters, users] = await Promise.all([
      this.getLeagueRosters(sleeperLeague.league_id),
      this.getLeagueUsers(sleeperLeague.league_id),
    ]);

    const userMap = new Map(users.map(u => [u.user_id, u]));

    const teams: LeagueTeam[] = rosters.map(roster => {
      const owner = roster.owner_id ? userMap.get(roster.owner_id) : null;
      return {
        rosterId: roster.roster_id,
        visibleId: roster.roster_id,
        ownerId: roster.owner_id,
        ownerDisplayName: owner?.display_name || owner?.username || `Team ${roster.roster_id}`,
        teamName: roster.metadata?.team_name || null,
        avatar: owner?.avatar || null,
        wins: roster.settings?.wins || 0,
        losses: roster.settings?.losses || 0,
        ties: roster.settings?.ties || 0,
        pointsFor: (roster.settings?.fpts || 0) + (roster.settings?.fpts_decimal || 0) / 100,
        pointsAgainst:
          (roster.settings?.fpts_against || 0) +
          (roster.settings?.fpts_against_decimal || 0) / 100,
      };
    });

    // Parse roster positions
    const rosterSettings = this.parseRosterPositions(sleeperLeague.roster_positions);

    // Parse draft settings
    const drafts = await this.getLeagueDrafts(sleeperLeague.league_id);
    const draft = drafts[0]; // Most recent draft
    const draftSettings: DraftSettings = {
      type: draft?.type || 'snake',
      rounds: draft?.settings?.rounds || sleeperLeague.settings?.draft_rounds || 15,
      pickTime: draft?.settings?.pick_timer || 90,
      slotOrder: draft?.draft_order
        ? Object.entries(draft.draft_order)
            .sort(([, a], [, b]) => a - b)
            .map(([id]) => parseInt(id))
        : teams.map(t => t.rosterId),
      reversal_round: draft?.settings?.reversal_round || 2,
    };

    return {
      id: sleeperLeague.league_id,
      name: sleeperLeague.name,
      season: sleeperLeague.season,
      sport: 'nfl',
      status: sleeperLeague.status,
      leagueType: this.getLeagueType(sleeperLeague.settings?.type),
      totalTeams: sleeperLeague.total_rosters,
      teams,
      scoringSettings: sleeperLeague.scoring_settings,
      rosterSettings,
      draftSettings,
      previousLeagueId: sleeperLeague.previous_league_id,
    };
  }

  /**
   * Parse Sleeper roster positions into our format
   */
  private parseRosterPositions(positions: string[]): RosterSettings {
    const positionCounts: Record<RosterPosition, number> = {} as any;
    const rosterPositions: RosterPosition[] = [];

    for (const pos of positions) {
      const normalizedPos = this.normalizePosition(pos);
      if (normalizedPos) {
        rosterPositions.push(normalizedPos);
        positionCounts[normalizedPos] = (positionCounts[normalizedPos] || 0) + 1;
      }
    }

    return {
      positions: rosterPositions,
      positionCounts,
      benchSpots: positionCounts['BN'] || 0,
      irSpots: positionCounts['IR'] || 0,
      taxiSpots: 0, // Set from league settings if dynasty
    };
  }

  /**
   * Normalize Sleeper position strings to our Position type
   */
  private normalizePosition(pos: string): RosterPosition | null {
    const posMap: Record<string, RosterPosition> = {
      QB: 'QB',
      RB: 'RB',
      WR: 'WR',
      TE: 'TE',
      K: 'K',
      DEF: 'DEF',
      DL: 'DL',
      LB: 'LB',
      DB: 'DB',
      FLEX: 'FLEX',
      SUPER_FLEX: 'SUPER_FLEX',
      REC_FLEX: 'REC_FLEX',
      WRRB_FLEX: 'WRRB_FLEX',
      BN: 'BN',
      IR: 'IR',
    };
    return posMap[pos] || null;
  }

  /**
   * Convert Sleeper league type number to our type
   */
  private getLeagueType(type: number | undefined): 'redraft' | 'keeper' | 'dynasty' {
    switch (type) {
      case 1:
        return 'keeper';
      case 2:
        return 'dynasty';
      default:
        return 'redraft';
    }
  }

  /**
   * Transform Sleeper player to our Player type
   */
  transformPlayer(sleeperPlayer: SleeperPlayer): Player {
    return {
      id: sleeperPlayer.player_id,
      firstName: sleeperPlayer.first_name || '',
      lastName: sleeperPlayer.last_name || '',
      fullName: sleeperPlayer.full_name || `${sleeperPlayer.first_name} ${sleeperPlayer.last_name}`,
      position: (sleeperPlayer.position as Position) || 'QB',
      team: (sleeperPlayer.team as NFLTeam) || 'FA',
      byeWeek: this.getByeWeek(sleeperPlayer.team),
      age: sleeperPlayer.age,
      yearsExp: sleeperPlayer.years_exp || 0,
      college: sleeperPlayer.college,
      height: sleeperPlayer.height,
      weight: sleeperPlayer.weight ? parseInt(sleeperPlayer.weight) : null,
      jerseyNumber: sleeperPlayer.number,
      injuryStatus: this.parseInjuryStatus(sleeperPlayer.injury_status),
      searchRank: sleeperPlayer.search_rank,
      fantasyPositions: (sleeperPlayer.fantasy_positions as Position[]) || [],
    };
  }

  /**
   * Get bye week for a team (2024 NFL schedule)
   */
  private getByeWeek(team: string | null): number | null {
    const byeWeeks: Record<string, number> = {
      CAR: 11,
      CIN: 12,
      CLE: 10,
      DAL: 7,
      DEN: 14,
      DET: 5,
      GB: 10,
      HOU: 14,
      JAX: 12,
      KC: 6,
      LAC: 5,
      LAR: 6,
      LV: 10,
      MIA: 6,
      MIN: 6,
      NE: 14,
      NO: 12,
      NYG: 11,
      NYJ: 12,
      PHI: 5,
      PIT: 9,
      SEA: 10,
      SF: 9,
      TB: 11,
      TEN: 5,
      WAS: 14,
      ARI: 11,
      ATL: 12,
      BAL: 14,
      BUF: 12,
      CHI: 7,
      IND: 14,
    };
    return team ? byeWeeks[team] || null : null;
  }

  /**
   * Parse injury status
   */
  private parseInjuryStatus(status: string | null): InjuryStatus {
    if (!status) return 'Healthy';
    const statusMap: Record<string, InjuryStatus> = {
      Questionable: 'Questionable',
      Doubtful: 'Doubtful',
      Out: 'Out',
      IR: 'IR',
      PUP: 'PUP',
      Sus: 'Suspended',
    };
    return statusMap[status] || 'Healthy';
  }
}

// Export singleton instance
export const sleeperService = new SleeperService();

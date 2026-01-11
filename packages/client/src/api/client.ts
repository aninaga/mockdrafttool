import type {
  League,
  LeagueFormat,
  RankedPlayer,
  DraftState,
  DraftPick,
  PickRecommendation,
  DraftResults,
} from '@mock-draft/shared';

const API_BASE = '/api';

/**
 * API Client for Mock Draft Tool
 */
class ApiClient {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || 'Request failed');
    }

    return response.json();
  }

  /**
   * Get league data by ID
   */
  async getLeague(leagueId: string): Promise<{ league: League; format: LeagueFormat }> {
    return this.request(`/league/${leagueId}`);
  }

  /**
   * Get all players for a league
   */
  async getPlayers(leagueId: string): Promise<{ players: RankedPlayer[]; format: LeagueFormat }> {
    return this.request(`/players/${leagueId}`);
  }

  /**
   * Initialize a new mock draft
   */
  async initDraft(
    leagueId: string,
    userTeamId: number,
    speedMode: 'instant' | 'fast' | 'normal' | 'slow' = 'normal'
  ): Promise<{ sessionId: string; state: DraftState }> {
    return this.request('/draft/init', {
      method: 'POST',
      body: JSON.stringify({ leagueId, userTeamId, speedMode }),
    });
  }

  /**
   * Start a draft
   */
  async startDraft(sessionId: string): Promise<{ status: string; state: DraftState }> {
    return this.request(`/draft/${sessionId}/start`, {
      method: 'POST',
    });
  }

  /**
   * Get current draft state
   */
  async getDraftState(sessionId: string): Promise<{ state: DraftState }> {
    return this.request(`/draft/${sessionId}`);
  }

  /**
   * Get available players with filters
   */
  async getAvailablePlayers(
    sessionId: string,
    options: { offset?: number; limit?: number; position?: string; search?: string } = {}
  ): Promise<{
    players: RankedPlayer[];
    total: number;
    offset: number;
    limit: number;
  }> {
    const params = new URLSearchParams();
    if (options.offset) params.set('offset', String(options.offset));
    if (options.limit) params.set('limit', String(options.limit));
    if (options.position) params.set('position', options.position);
    if (options.search) params.set('search', options.search);

    return this.request(`/draft/${sessionId}/players?${params.toString()}`);
  }

  /**
   * Make a pick
   */
  async makePick(
    sessionId: string,
    playerId: string
  ): Promise<{ pick: DraftPick; state: DraftState }> {
    return this.request(`/draft/${sessionId}/pick`, {
      method: 'POST',
      body: JSON.stringify({ playerId }),
    });
  }

  /**
   * Get pick recommendations
   */
  async getRecommendations(
    sessionId: string,
    count: number = 10
  ): Promise<{ recommendations: PickRecommendation[] }> {
    return this.request(`/draft/${sessionId}/recommendations?count=${count}`);
  }

  /**
   * Update user queue
   */
  async updateQueue(
    sessionId: string,
    action: 'add' | 'remove' | 'reorder',
    playerId?: string,
    playerIds?: string[]
  ): Promise<{ queue: string[] }> {
    return this.request(`/draft/${sessionId}/queue`, {
      method: 'POST',
      body: JSON.stringify({ action, playerId, playerIds }),
    });
  }

  /**
   * Pause draft
   */
  async pauseDraft(sessionId: string): Promise<{ status: string }> {
    return this.request(`/draft/${sessionId}/pause`, { method: 'POST' });
  }

  /**
   * Resume draft
   */
  async resumeDraft(sessionId: string): Promise<{ status: string }> {
    return this.request(`/draft/${sessionId}/resume`, { method: 'POST' });
  }

  /**
   * Get draft results
   */
  async getDraftResults(sessionId: string): Promise<{ results: DraftResults }> {
    return this.request(`/draft/${sessionId}/results`);
  }

  /**
   * Get NFL state
   */
  async getNFLState(): Promise<{
    season: string;
    week: number;
    season_type: string;
    display_week: number;
  }> {
    return this.request('/nfl/state');
  }
}

export const api = new ApiClient();

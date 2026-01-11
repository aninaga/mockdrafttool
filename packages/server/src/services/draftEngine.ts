import { v4 as uuidv4 } from 'uuid';
import {
  DraftState,
  DraftConfig,
  DraftPick,
  DraftRoster,
  TeamNeeds,
  PickRecommendation,
  RankedPlayer,
  Position,
  RosterPosition,
  League,
  LeagueFormat,
  AIStrategy,
  AI_STRATEGIES,
  AIDifficulty,
  DRAFT_SPEED,
  DraftResults,
  DraftGrade,
  getLeagueFormat,
} from '@mock-draft/shared';
import { rankingsService, RankingsService } from './rankings';

/**
 * Position eligibility for flex spots
 */
const FLEX_ELIGIBILITY: Record<RosterPosition, Position[]> = {
  FLEX: ['RB', 'WR', 'TE'],
  SUPER_FLEX: ['QB', 'RB', 'WR', 'TE'],
  REC_FLEX: ['WR', 'TE'],
  WRRB_FLEX: ['WR', 'RB'],
  QB: ['QB'],
  RB: ['RB'],
  WR: ['WR'],
  TE: ['TE'],
  K: ['K'],
  DEF: ['DEF'],
  DL: ['DL'],
  LB: ['LB'],
  DB: ['DB'],
  BN: ['QB', 'RB', 'WR', 'TE', 'K', 'DEF'],
  IR: ['QB', 'RB', 'WR', 'TE', 'K', 'DEF'],
};

/**
 * Draft Engine - Core mock draft simulation
 */
export class DraftEngine {
  private rankingsService: RankingsService;
  private state: DraftState | null = null;
  private aiStrategies: Map<number, AIStrategy> = new Map();
  private eventCallbacks: Map<string, ((...args: any[]) => void)[]> = new Map();

  constructor(rankingsSvc: RankingsService = rankingsService) {
    this.rankingsService = rankingsSvc;
  }

  /**
   * Initialize a new draft
   */
  async initialize(config: DraftConfig): Promise<DraftState> {
    const format = getLeagueFormat(
      config.league.scoringSettings,
      config.league.rosterSettings
    );

    // Get all ranked players
    const allPlayers = await this.rankingsService.getRankedPlayers(format);

    // Generate all picks for the draft
    const picks = this.generateDraftPicks(config);

    // Initialize rosters for each team
    const rosters: Record<number, DraftRoster> = {};
    const teamNeeds: Record<number, TeamNeeds> = {};

    for (const team of config.league.teams) {
      rosters[team.rosterId] = this.initializeRoster(
        team.rosterId,
        config.league.rosterSettings.positions
      );
      teamNeeds[team.rosterId] = this.calculateTeamNeeds(
        rosters[team.rosterId],
        config.league.rosterSettings
      );
    }

    // Assign AI strategies to computer teams
    this.assignAIStrategies(config);

    this.state = {
      config,
      status: 'not_started',
      currentPick: 1,
      picks,
      availablePlayers: [...allPlayers],
      rosters,
      teamNeeds,
      pickHistory: [],
      userQueue: [],
      startTime: null,
      lastPickTime: null,
    };

    return this.state;
  }

  /**
   * Generate all draft picks
   */
  private generateDraftPicks(config: DraftConfig): DraftPick[] {
    const picks: DraftPick[] = [];
    const { rounds, draftOrder, userTeamId } = config;
    const numTeams = draftOrder.length;

    for (let round = 1; round <= rounds; round++) {
      const order =
        config.league.draftSettings.type === 'snake' && round % 2 === 0
          ? [...draftOrder].reverse()
          : [...draftOrder];

      for (let pickInRound = 1; pickInRound <= numTeams; pickInRound++) {
        const pickNumber = (round - 1) * numTeams + pickInRound;
        const teamId = order[pickInRound - 1];
        const team = config.league.teams.find(t => t.rosterId === teamId);

        picks.push({
          pickNumber,
          round,
          pickInRound,
          teamId,
          teamName: team?.teamName || team?.ownerDisplayName || `Team ${teamId}`,
          playerId: null,
          player: null,
          isUserPick: teamId === userTeamId,
          isOnTheClock: pickNumber === 1,
          timestamp: null,
        });
      }
    }

    return picks;
  }

  /**
   * Initialize empty roster for a team
   */
  private initializeRoster(
    teamId: number,
    positions: RosterPosition[]
  ): DraftRoster {
    const positionCounts: Record<Position, number> = {
      QB: 0,
      RB: 0,
      WR: 0,
      TE: 0,
      K: 0,
      DEF: 0,
      DL: 0,
      LB: 0,
      DB: 0,
      FLEX: 0,
      SUPER_FLEX: 0,
      BN: 0,
      IR: 0,
    };

    return {
      teamId,
      players: [],
      positionCounts,
      rosterSpots: positions,
      filledSpots: 0,
      totalSpots: positions.length,
    };
  }

  /**
   * Calculate team needs based on roster
   */
  private calculateTeamNeeds(
    roster: DraftRoster,
    settings: any
  ): TeamNeeds {
    const needs: TeamNeeds['needs'] = [];
    const suggestedPositions: Position[] = [];

    // Count required spots by position
    const requiredCounts: Record<Position, number> = {
      QB: 0,
      RB: 0,
      WR: 0,
      TE: 0,
      K: 0,
      DEF: 0,
      DL: 0,
      LB: 0,
      DB: 0,
      FLEX: 0,
      SUPER_FLEX: 0,
      BN: 0,
      IR: 0,
    };

    for (const pos of roster.rosterSpots) {
      if (['QB', 'RB', 'WR', 'TE', 'K', 'DEF'].includes(pos)) {
        requiredCounts[pos as Position]++;
      } else if (pos === 'FLEX') {
        // Count flex toward RB/WR need
        requiredCounts.RB += 0.5;
        requiredCounts.WR += 0.5;
      } else if (pos === 'SUPER_FLEX') {
        requiredCounts.QB += 0.5;
        requiredCounts.RB += 0.25;
        requiredCounts.WR += 0.25;
      }
    }

    // Calculate needs based on current roster
    for (const pos of ['QB', 'RB', 'WR', 'TE', 'K', 'DEF'] as Position[]) {
      const required = Math.ceil(requiredCounts[pos] || 0);
      const current = roster.positionCounts[pos] || 0;
      const spotsRemaining = Math.max(0, required - current);

      let priority: 'high' | 'medium' | 'low' = 'low';

      if (spotsRemaining >= 2) {
        priority = 'high';
        suggestedPositions.push(pos);
      } else if (spotsRemaining === 1) {
        priority = 'medium';
        if (current < 2) {
          suggestedPositions.push(pos);
        }
      }

      if (spotsRemaining > 0 || current < 2) {
        needs.push({
          position: pos,
          priority,
          spotsRemaining,
          currentPlayers: current,
        });
      }
    }

    return {
      teamId: roster.teamId,
      needs: needs.sort((a, b) => {
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      }),
      suggestedPositions,
    };
  }

  /**
   * Assign AI strategies to computer-controlled teams
   */
  private assignAIStrategies(config: DraftConfig): void {
    const difficulties: AIDifficulty[] = ['rookie', 'standard', 'expert', 'chaos'];

    for (const team of config.league.teams) {
      if (team.rosterId !== config.userTeamId) {
        // Assign random difficulty
        const difficulty = difficulties[Math.floor(Math.random() * 4)];
        this.aiStrategies.set(team.rosterId, AI_STRATEGIES[difficulty]);
      }
    }
  }

  /**
   * Start the draft
   */
  start(): void {
    if (!this.state) {
      throw new Error('Draft not initialized');
    }

    this.state.status = 'in_progress';
    this.state.startTime = Date.now();
    this.emit('draftStarted', this.state);

    // If first pick is not user's, start AI picking
    const firstPick = this.state.picks[0];
    if (!firstPick.isUserPick) {
      this.processAIPicks();
    }
  }

  /**
   * Pause the draft
   */
  pause(): void {
    if (this.state) {
      this.state.status = 'paused';
      this.emit('draftPaused', this.state);
    }
  }

  /**
   * Resume the draft
   */
  resume(): void {
    if (this.state && this.state.status === 'paused') {
      this.state.status = 'in_progress';
      this.emit('draftResumed', this.state);

      const currentPick = this.getCurrentPick();
      if (currentPick && !currentPick.isUserPick) {
        this.processAIPicks();
      }
    }
  }

  /**
   * Get current pick
   */
  getCurrentPick(): DraftPick | null {
    if (!this.state) return null;
    return this.state.picks.find(p => p.pickNumber === this.state!.currentPick) || null;
  }

  /**
   * Make a pick (user or AI)
   */
  async makePick(
    playerId: string,
    isUserPick: boolean = false
  ): Promise<DraftPick | null> {
    if (!this.state || this.state.status !== 'in_progress') {
      return null;
    }

    const currentPick = this.getCurrentPick();
    if (!currentPick) {
      return null;
    }

    // Validate it's the right turn
    if (isUserPick && !currentPick.isUserPick) {
      throw new Error("Not user's turn to pick");
    }

    // Find the player
    const playerIndex = this.state.availablePlayers.findIndex(
      p => p.id === playerId
    );
    if (playerIndex === -1) {
      throw new Error('Player not available');
    }

    const player = this.state.availablePlayers[playerIndex];

    // Remove player from available
    this.state.availablePlayers.splice(playerIndex, 1);

    // Update the pick
    currentPick.playerId = playerId;
    currentPick.player = player;
    currentPick.timestamp = Date.now();
    currentPick.isOnTheClock = false;

    // Update team roster
    const roster = this.state.rosters[currentPick.teamId];
    roster.players.push(player);
    roster.positionCounts[player.position]++;
    roster.filledSpots++;

    // Update team needs
    this.state.teamNeeds[currentPick.teamId] = this.calculateTeamNeeds(
      roster,
      this.state.config.league.rosterSettings
    );

    // Add to history
    this.state.pickHistory.push(currentPick);

    // Remove from user queue if present
    const queueIndex = this.state.userQueue.indexOf(playerId);
    if (queueIndex !== -1) {
      this.state.userQueue.splice(queueIndex, 1);
    }

    // Emit pick event
    this.emit('pickMade', currentPick, this.state);

    // Move to next pick
    this.state.currentPick++;
    this.state.lastPickTime = Date.now();

    // Check if draft is complete
    if (this.state.currentPick > this.state.picks.length) {
      this.completeDraft();
      return currentPick;
    }

    // Update next pick
    const nextPick = this.getCurrentPick();
    if (nextPick) {
      nextPick.isOnTheClock = true;
      this.emit('onTheClock', nextPick, this.state);
    }

    return currentPick;
  }

  /**
   * Process AI picks until it's user's turn
   */
  async processAIPicks(): Promise<void> {
    if (!this.state || this.state.status !== 'in_progress') {
      return;
    }

    const speed = DRAFT_SPEED[this.state.config.speedMode];

    while (this.state.status === 'in_progress') {
      const currentPick = this.getCurrentPick();

      if (!currentPick) {
        break;
      }

      // If it's user's pick, pause and wait
      if (currentPick.isUserPick) {
        if (this.state.config.pauseOnUserPick) {
          this.emit('userTurn', currentPick, this.state);
        }
        break;
      }

      // Simulate thinking time
      if (speed > 0) {
        await this.delay(speed + Math.random() * speed * 0.5);
      }

      // Make AI pick
      const aiPick = await this.makeAIPick(currentPick.teamId);

      if (!aiPick) {
        break;
      }
    }
  }

  /**
   * Make an AI pick for a team
   */
  private async makeAIPick(teamId: number): Promise<DraftPick | null> {
    if (!this.state) return null;

    const strategy = this.aiStrategies.get(teamId) || AI_STRATEGIES.standard;
    const recommendations = this.getPickRecommendations(teamId, 10);

    if (recommendations.length === 0) {
      // Fallback to best available
      const bestAvailable = this.rankingsService.getBestAvailable(
        this.state.availablePlayers,
        1
      );
      if (bestAvailable.length > 0) {
        return this.makePick(bestAvailable[0].id);
      }
      return null;
    }

    // Apply randomness based on strategy
    let selectedIndex = 0;
    if (strategy.randomness > 0) {
      const randomFactor = Math.random() * strategy.randomness;
      selectedIndex = Math.min(
        recommendations.length - 1,
        Math.floor(randomFactor * recommendations.length)
      );
    }

    const selectedPlayer = recommendations[selectedIndex].player;
    return this.makePick(selectedPlayer.id);
  }

  /**
   * Get pick recommendations for a team
   */
  getPickRecommendations(
    teamId: number,
    count: number = 10
  ): PickRecommendation[] {
    if (!this.state) return [];

    const strategy = this.aiStrategies.get(teamId) || AI_STRATEGIES.standard;
    const teamNeeds = this.state.teamNeeds[teamId];
    const currentPick = this.state.currentPick;

    const recommendations: PickRecommendation[] = [];

    for (const player of this.state.availablePlayers.slice(0, 50)) {
      const score = this.scorePlayer(player, teamNeeds, strategy, currentPick);

      const isReach = player.ranking.adp - currentPick > 15;
      const isSteal = currentPick - player.ranking.adp > 10;

      const need = teamNeeds.needs.find(n => n.position === player.position);
      const positionNeed = need?.priority || 'low';

      let reason = '';
      if (isSteal) {
        reason = `Steal! ADP ${player.ranking.adp.toFixed(0)} falling to pick ${currentPick}`;
      } else if (positionNeed === 'high') {
        reason = `Fills high-priority ${player.position} need`;
      } else if (player.ranking.vorp > 50) {
        reason = `High value over replacement`;
      } else {
        reason = `Best available ${player.position}`;
      }

      recommendations.push({
        player,
        score,
        reason,
        isReach,
        isSteal,
        positionNeed,
      });
    }

    // Sort by score descending
    recommendations.sort((a, b) => b.score - a.score);

    return recommendations.slice(0, count);
  }

  /**
   * Score a player for AI picking
   */
  private scorePlayer(
    player: RankedPlayer,
    teamNeeds: TeamNeeds,
    strategy: AIStrategy,
    currentPick: number
  ): number {
    let score = 0;

    // ADP component
    const adpDiff = player.ranking.adp - currentPick;
    const adpScore = Math.max(0, 100 - adpDiff * 2);
    score += adpScore * strategy.adpWeight;

    // Need component
    const need = teamNeeds.needs.find(n => n.position === player.position);
    let needScore = 30;
    if (need) {
      needScore = need.priority === 'high' ? 100 : need.priority === 'medium' ? 70 : 40;
    }
    score += needScore * strategy.needWeight;

    // VORP component
    const vorpScore = Math.min(100, Math.max(0, player.ranking.vorp));
    score += vorpScore * strategy.vorpWeight;

    // Randomness
    score += Math.random() * 50 * strategy.randomness;

    // Penalize reaches if not allowed
    if (!strategy.allowReaches && adpDiff < -15) {
      score *= 0.5;
    }

    return score;
  }

  /**
   * Add player to user queue
   */
  addToQueue(playerId: string): void {
    if (!this.state) return;

    if (!this.state.userQueue.includes(playerId)) {
      this.state.userQueue.push(playerId);
      this.emit('queueUpdated', this.state.userQueue, this.state);
    }
  }

  /**
   * Remove player from user queue
   */
  removeFromQueue(playerId: string): void {
    if (!this.state) return;

    const index = this.state.userQueue.indexOf(playerId);
    if (index !== -1) {
      this.state.userQueue.splice(index, 1);
      this.emit('queueUpdated', this.state.userQueue, this.state);
    }
  }

  /**
   * Reorder user queue
   */
  reorderQueue(playerIds: string[]): void {
    if (!this.state) return;
    this.state.userQueue = playerIds;
    this.emit('queueUpdated', this.state.userQueue, this.state);
  }

  /**
   * Complete the draft
   */
  private completeDraft(): void {
    if (!this.state) return;

    this.state.status = 'complete';
    this.emit('draftComplete', this.getDraftResults());
  }

  /**
   * Get draft results
   */
  getDraftResults(): DraftResults | null {
    if (!this.state) return null;

    const results: DraftResults = {
      draftId: uuidv4(),
      leagueId: this.state.config.league.id,
      completedAt: Date.now(),
      totalPicks: this.state.pickHistory.length,
      userTeamId: this.state.config.userTeamId,
      userRoster: this.state.rosters[this.state.config.userTeamId],
      allRosters: this.state.rosters,
      grades: {},
      bestPicks: this.findBestPicks(),
      worstPicks: this.findWorstPicks(),
    };

    // Calculate grades for each team
    for (const teamId of Object.keys(this.state.rosters)) {
      results.grades[Number(teamId)] = this.calculateDraftGrade(Number(teamId));
    }

    return results;
  }

  /**
   * Calculate draft grade for a team
   */
  private calculateDraftGrade(teamId: number): DraftGrade {
    if (!this.state) {
      return {
        teamId,
        overallGrade: 'C',
        overallScore: 50,
        positionGrades: {} as Record<Position, string>,
        analysis: 'Unable to analyze',
        strengths: [],
        weaknesses: [],
      };
    }

    const roster = this.state.rosters[teamId];
    const picks = this.state.pickHistory.filter(p => p.teamId === teamId);

    // Calculate value score based on ADP vs pick position
    let totalValue = 0;
    let totalPicks = 0;

    for (const pick of picks) {
      if (pick.player) {
        const adpDiff = pick.player.ranking.adp - pick.pickNumber;
        totalValue += adpDiff;
        totalPicks++;
      }
    }

    const avgValue = totalPicks > 0 ? totalValue / totalPicks : 0;

    // Convert to grade
    let overallScore = 50 + avgValue * 3;
    overallScore = Math.max(0, Math.min(100, overallScore));

    const gradeMap: Record<number, string> = {
      95: 'A+',
      90: 'A',
      85: 'A-',
      80: 'B+',
      75: 'B',
      70: 'B-',
      65: 'C+',
      60: 'C',
      55: 'C-',
      50: 'D+',
      45: 'D',
      40: 'D-',
      0: 'F',
    };

    let overallGrade = 'F';
    for (const [threshold, grade] of Object.entries(gradeMap).sort(
      (a, b) => Number(b[0]) - Number(a[0])
    )) {
      if (overallScore >= Number(threshold)) {
        overallGrade = grade;
        break;
      }
    }

    // Position grades
    const positionGrades: Record<Position, string> = {} as Record<Position, string>;
    const positions: Position[] = ['QB', 'RB', 'WR', 'TE', 'K', 'DEF'];

    const strengths: string[] = [];
    const weaknesses: string[] = [];

    for (const pos of positions) {
      const posPlayers = roster.players.filter(p => p.position === pos);
      if (posPlayers.length === 0) {
        positionGrades[pos] = 'N/A';
        continue;
      }

      const avgRank =
        posPlayers.reduce((sum, p) => sum + p.ranking.overallRank, 0) / posPlayers.length;

      let posScore = Math.max(0, Math.min(100, 100 - avgRank * 0.4));
      let posGrade = 'C';

      for (const [threshold, grade] of Object.entries(gradeMap).sort(
        (a, b) => Number(b[0]) - Number(a[0])
      )) {
        if (posScore >= Number(threshold)) {
          posGrade = grade;
          break;
        }
      }

      positionGrades[pos] = posGrade;

      if (posScore >= 75) {
        strengths.push(`Strong ${pos} corps`);
      } else if (posScore <= 40) {
        weaknesses.push(`Weak at ${pos}`);
      }
    }

    const analysis = this.generateAnalysis(roster, overallScore, avgValue);

    return {
      teamId,
      overallGrade,
      overallScore: Math.round(overallScore),
      positionGrades,
      analysis,
      strengths: strengths.slice(0, 3),
      weaknesses: weaknesses.slice(0, 3),
    };
  }

  /**
   * Generate text analysis for a draft
   */
  private generateAnalysis(
    roster: DraftRoster,
    score: number,
    avgValue: number
  ): string {
    if (score >= 80) {
      return `Excellent draft! Consistently found value throughout and built a balanced roster.`;
    } else if (score >= 65) {
      return `Solid draft with good value picks. Roster has strong starting lineup potential.`;
    } else if (score >= 50) {
      return `Average draft. Some good picks but also some reaches that limited upside.`;
    } else {
      return `Below average draft. Several reaches and missed opportunities for value.`;
    }
  }

  /**
   * Find the best value picks in the draft
   */
  private findBestPicks(): DraftPick[] {
    if (!this.state) return [];

    return [...this.state.pickHistory]
      .filter(p => p.player)
      .sort((a, b) => {
        const valueA = a.player!.ranking.adp - a.pickNumber;
        const valueB = b.player!.ranking.adp - b.pickNumber;
        return valueB - valueA;
      })
      .slice(0, 5);
  }

  /**
   * Find the worst value picks in the draft
   */
  private findWorstPicks(): DraftPick[] {
    if (!this.state) return [];

    return [...this.state.pickHistory]
      .filter(p => p.player)
      .sort((a, b) => {
        const valueA = a.player!.ranking.adp - a.pickNumber;
        const valueB = b.player!.ranking.adp - b.pickNumber;
        return valueA - valueB;
      })
      .slice(0, 5);
  }

  /**
   * Get current draft state
   */
  getState(): DraftState | null {
    return this.state;
  }

  /**
   * Event handling
   */
  on(event: string, callback: (...args: any[]) => void): void {
    if (!this.eventCallbacks.has(event)) {
      this.eventCallbacks.set(event, []);
    }
    this.eventCallbacks.get(event)!.push(callback);
  }

  private emit(event: string, ...args: any[]): void {
    const callbacks = this.eventCallbacks.get(event);
    if (callbacks) {
      callbacks.forEach(cb => cb(...args));
    }
  }

  /**
   * Utility delay function
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Export factory function
export function createDraftEngine(): DraftEngine {
  return new DraftEngine();
}

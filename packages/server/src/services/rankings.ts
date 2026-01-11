import {
  Player,
  PlayerRanking,
  RankedPlayer,
  Position,
  LeagueFormat,
  PlayerValue,
} from '@mock-draft/shared';
import { sleeperService, SleeperService } from './sleeper';

/**
 * Position-based ranking adjustments for different formats
 */
interface FormatAdjustments {
  QB: number;
  RB: number;
  WR: number;
  TE: number;
  K: number;
  DEF: number;
}

/**
 * Default 2024 ADP data (approximate consensus rankings)
 * This would typically come from an external source or be updated dynamically
 */
const DEFAULT_ADP: Record<string, number> = {
  // Top 50 players by approximate ADP
  '4046': 1, // CeeDee Lamb
  '4034': 2, // Tyreek Hill
  '6794': 3, // Ja'Marr Chase
  '4866': 4, // Amon-Ra St. Brown
  '5850': 5, // Breece Hall
  '6786': 6, // Justin Jefferson - in IR might drop
  '4029': 7, // Christian McCaffrey
  '6803': 8, // Bijan Robinson
  '6801': 9, // Jahmyr Gibbs
  '4988': 10, // Jonathan Taylor
  '8155': 11, // Puka Nacua
  '6813': 12, // Garrett Wilson
  '8150': 13, // Marvin Harrison Jr.
  '5859': 14, // Davante Adams
  '4950': 15, // A.J. Brown
  '6770': 16, // Drake London
  '7547': 17, // De'Von Achane
  '4881': 18, // Travis Kelce
  '7553': 19, // Sam LaPorta
  '2749': 20, // Derrick Henry
  '4039': 21, // Deebo Samuel
  '8205': 22, // Malik Nabers
  '6904': 23, // Chris Olave
  '4983': 24, // D.K. Metcalf
  '8151': 25, // Rome Odunze
  '7564': 26, // DeVonta Smith
  '5892': 27, // Kyren Williams
  '4984': 28, // Terry McLaurin
  '8259': 29, // Ladd McConkey
  '6797': 30, // Rashee Rice
  '6945': 31, // Isiah Pacheco
  '5848': 32, // Kenneth Walker III
  '6790': 33, // Travis Etienne Jr.
  '6151': 34, // Brandon Aiyuk
  '7543': 35, // Jaylen Waddle
  '4035': 36, // Josh Allen
  '6768': 37, // James Cook
  '7526': 38, // Zay Flowers
  '4017': 39, // Jalen Hurts
  '6878': 40, // Jayden Daniels
  '7569': 41, // Tank Dell
  '5001': 42, // Tee Higgins
  '6083': 43, // Mike Evans
  '8148': 44, // Caleb Williams
  '8183': 45, // Brian Thomas Jr.
  '4018': 46, // Patrick Mahomes
  '6845': 47, // George Pickens
  '8154': 48, // Xavier Worthy
  '7567': 49, // David Njoku
  '5012': 50, // Mark Andrews
};

/**
 * Player tiers (1 = elite, 10 = deep sleeper)
 */
const TIER_THRESHOLDS: number[] = [12, 24, 48, 72, 96, 120, 144, 168, 192];

/**
 * Replacement level picks by position (for VORP calculation)
 */
const REPLACEMENT_LEVEL: Record<Position, number> = {
  QB: 85,
  RB: 50,
  WR: 55,
  TE: 100,
  K: 170,
  DEF: 160,
  DL: 200,
  LB: 200,
  DB: 200,
  FLEX: 200,
  SUPER_FLEX: 200,
  BN: 200,
  IR: 200,
};

/**
 * Player Rankings Service
 * Provides rankings, ADP, tiers, and value calculations
 */
export class RankingsService {
  private sleeperService: SleeperService;
  private rankedPlayersCache: Map<string, RankedPlayer[]> = new Map();

  constructor(sleeperSvc: SleeperService = sleeperService) {
    this.sleeperService = sleeperSvc;
  }

  /**
   * Get all ranked players for a league format
   */
  async getRankedPlayers(format: LeagueFormat): Promise<RankedPlayer[]> {
    const cacheKey = this.getFormatCacheKey(format);

    if (this.rankedPlayersCache.has(cacheKey)) {
      return this.rankedPlayersCache.get(cacheKey)!;
    }

    const players = await this.sleeperService.getAllPlayers();
    const rankedPlayers: RankedPlayer[] = [];

    for (const [id, sleeperPlayer] of players) {
      // Only include fantasy-relevant players
      if (!this.isFantasyRelevant(sleeperPlayer)) {
        continue;
      }

      const player = this.sleeperService.transformPlayer(sleeperPlayer);
      const ranking = this.calculateRanking(player, format);

      if (ranking.overallRank <= 300) {
        // Only top 300 players
        rankedPlayers.push({
          ...player,
          ranking,
        });
      }
    }

    // Sort by overall rank
    rankedPlayers.sort((a, b) => a.ranking.overallRank - b.ranking.overallRank);

    // Update position ranks
    const positionRanks: Record<string, number> = {};
    for (const player of rankedPlayers) {
      const pos = player.position;
      positionRanks[pos] = (positionRanks[pos] || 0) + 1;
      player.ranking.positionRank = positionRanks[pos];
    }

    this.rankedPlayersCache.set(cacheKey, rankedPlayers);
    return rankedPlayers;
  }

  /**
   * Check if a player is fantasy relevant
   */
  private isFantasyRelevant(player: any): boolean {
    const relevantPositions = ['QB', 'RB', 'WR', 'TE', 'K', 'DEF'];
    if (!player.position || !relevantPositions.includes(player.position)) {
      return false;
    }
    if (!player.active) {
      return false;
    }
    // Include free agents but filter out clearly inactive players
    if (player.search_rank === null || player.search_rank > 9999) {
      return false;
    }
    return true;
  }

  /**
   * Calculate ranking for a player based on format
   */
  private calculateRanking(player: Player, format: LeagueFormat): PlayerRanking {
    // Get base ADP
    const baseAdp = DEFAULT_ADP[player.id] || this.estimateAdp(player);

    // Apply format adjustments
    const adjustedAdp = this.applyFormatAdjustments(baseAdp, player.position, format);

    // Calculate tier
    const tier = this.calculateTier(adjustedAdp);

    // Calculate projected points (simplified)
    const projectedPoints = this.calculateProjectedPoints(player, format);

    // Calculate VORP
    const vorp = this.calculateVORP(adjustedAdp, player.position, projectedPoints);

    return {
      playerId: player.id,
      overallRank: Math.round(adjustedAdp),
      positionRank: 0, // Will be set after sorting
      tier,
      adp: baseAdp,
      ecr: adjustedAdp,
      projectedPoints,
      vorp,
    };
  }

  /**
   * Estimate ADP for players not in the default list
   */
  private estimateAdp(player: Player): number {
    // Use search rank as a proxy, with position adjustments
    const baseRank = player.searchRank || 500;

    const positionMultipliers: Record<Position, number> = {
      QB: 1.5,
      RB: 0.8,
      WR: 0.85,
      TE: 1.3,
      K: 2.5,
      DEF: 2.2,
      DL: 10,
      LB: 10,
      DB: 10,
      FLEX: 1,
      SUPER_FLEX: 1,
      BN: 10,
      IR: 10,
    };

    const multiplier = positionMultipliers[player.position] || 1;
    return Math.min(300, Math.max(1, baseRank * multiplier * 0.5));
  }

  /**
   * Apply format-specific adjustments to ADP
   */
  private applyFormatAdjustments(
    adp: number,
    position: Position,
    format: LeagueFormat
  ): number {
    let adjustment = 0;

    // PPR adjustments
    if (format.isPPR) {
      if (position === 'WR') adjustment -= 3;
      if (position === 'RB') adjustment += 2;
      if (position === 'TE') adjustment -= 5;
    } else if (format.isHalfPPR) {
      if (position === 'WR') adjustment -= 1;
      if (position === 'TE') adjustment -= 2;
    }

    // SuperFlex/2QB adjustments
    if (format.isSuperFlex || format.is2QB) {
      if (position === 'QB') adjustment -= 20;
    }

    // TE Premium adjustments
    if (format.isTEPremium) {
      if (position === 'TE') adjustment -= 8;
    }

    return Math.max(1, adp + adjustment);
  }

  /**
   * Calculate tier from rank
   */
  private calculateTier(rank: number): number {
    for (let i = 0; i < TIER_THRESHOLDS.length; i++) {
      if (rank <= TIER_THRESHOLDS[i]) {
        return i + 1;
      }
    }
    return 10;
  }

  /**
   * Calculate projected fantasy points (simplified)
   */
  private calculateProjectedPoints(player: Player, format: LeagueFormat): number {
    // Base projections by position (rough estimates)
    const baseProjections: Record<Position, number> = {
      QB: 280,
      RB: 180,
      WR: 160,
      TE: 120,
      K: 120,
      DEF: 100,
      DL: 0,
      LB: 0,
      DB: 0,
      FLEX: 0,
      SUPER_FLEX: 0,
      BN: 0,
      IR: 0,
    };

    const base = baseProjections[player.position] || 0;
    const adp = DEFAULT_ADP[player.id] || 150;

    // Scale based on ADP (top players get higher projections)
    const adpMultiplier = Math.max(0.3, 1 - (adp - 1) / 200);

    // PPR bonus for pass catchers
    let pprBonus = 0;
    if (format.pprValue > 0) {
      if (player.position === 'RB') pprBonus = 40 * format.pprValue;
      if (player.position === 'WR') pprBonus = 80 * format.pprValue;
      if (player.position === 'TE') pprBonus = 60 * format.pprValue;
    }

    return Math.round((base * adpMultiplier + pprBonus) * 10) / 10;
  }

  /**
   * Calculate Value Over Replacement Player
   */
  private calculateVORP(
    rank: number,
    position: Position,
    projectedPoints: number
  ): number {
    const replacementLevel = REPLACEMENT_LEVEL[position] || 150;

    // VORP is relative to when replacement-level players are drafted
    const pickDifference = replacementLevel - rank;

    // Scale by projected points
    const pointsPerPick = projectedPoints / Math.max(1, rank);

    return Math.round(pickDifference * pointsPerPick * 0.1);
  }

  /**
   * Get player value for draft decisions
   */
  getPlayerValue(
    player: RankedPlayer,
    currentPick: number,
    format: LeagueFormat
  ): PlayerValue {
    const adp = player.ranking.adp;
    const pickDiff = adp - currentPick;

    // Value decreases as we get closer to or past ADP
    const baseValue = Math.max(0, pickDiff * 10 + 100);

    // VORP bonus
    const vorpBonus = Math.max(0, player.ranking.vorp);

    return {
      playerId: player.id,
      value: baseValue + vorpBonus,
      pickNumber: Math.round(adp),
      reachThreshold: Math.max(5, Math.round(adp * 0.15)),
      stealThreshold: Math.max(8, Math.round(adp * 0.2)),
    };
  }

  /**
   * Get best available players
   */
  getBestAvailable(
    availablePlayers: RankedPlayer[],
    count: number = 10
  ): RankedPlayer[] {
    return [...availablePlayers]
      .sort((a, b) => a.ranking.overallRank - b.ranking.overallRank)
      .slice(0, count);
  }

  /**
   * Get best available by position
   */
  getBestAvailableByPosition(
    availablePlayers: RankedPlayer[],
    position: Position,
    count: number = 5
  ): RankedPlayer[] {
    return availablePlayers
      .filter(p => p.position === position)
      .sort((a, b) => a.ranking.overallRank - b.ranking.overallRank)
      .slice(0, count);
  }

  /**
   * Generate cache key for format
   */
  private getFormatCacheKey(format: LeagueFormat): string {
    return `${format.pprValue}-${format.isSuperFlex}-${format.isTEPremium}`;
  }

  /**
   * Clear rankings cache
   */
  clearCache(): void {
    this.rankedPlayersCache.clear();
  }
}

// Export singleton instance
export const rankingsService = new RankingsService();

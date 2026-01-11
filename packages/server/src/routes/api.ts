import { Router, Request, Response } from 'express';
import { sleeperService } from '../services/sleeper';
import { rankingsService } from '../services/rankings';
import { createDraftEngine, DraftEngine } from '../services/draftEngine';
import { DraftConfig, getLeagueFormat } from '@mock-draft/shared';

const router = Router();

// Store active draft sessions
const draftSessions: Map<string, DraftEngine> = new Map();

/**
 * Health check
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

/**
 * Get league by ID
 */
router.get('/league/:leagueId', async (req: Request, res: Response) => {
  try {
    const { leagueId } = req.params;

    const sleeperLeague = await sleeperService.getLeague(leagueId);
    if (!sleeperLeague) {
      return res.status(404).json({ error: 'League not found' });
    }

    const league = await sleeperService.transformLeague(sleeperLeague);
    const format = getLeagueFormat(league.scoringSettings, league.rosterSettings);

    res.json({
      league,
      format,
    });
  } catch (error) {
    console.error('Error fetching league:', error);
    res.status(500).json({ error: 'Failed to fetch league' });
  }
});

/**
 * Get all ranked players for a league format
 */
router.get('/players/:leagueId', async (req: Request, res: Response) => {
  try {
    const { leagueId } = req.params;

    const sleeperLeague = await sleeperService.getLeague(leagueId);
    if (!sleeperLeague) {
      return res.status(404).json({ error: 'League not found' });
    }

    const league = await sleeperService.transformLeague(sleeperLeague);
    const format = getLeagueFormat(league.scoringSettings, league.rosterSettings);
    const players = await rankingsService.getRankedPlayers(format);

    res.json({ players, format });
  } catch (error) {
    console.error('Error fetching players:', error);
    res.status(500).json({ error: 'Failed to fetch players' });
  }
});

/**
 * Get user by username
 */
router.get('/user/:username', async (req: Request, res: Response) => {
  try {
    const { username } = req.params;
    const user = await sleeperService.getUser(username);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

/**
 * Initialize a new mock draft
 */
router.post('/draft/init', async (req: Request, res: Response) => {
  try {
    const { leagueId, userTeamId, speedMode = 'normal', autoPick = false } = req.body;

    if (!leagueId) {
      return res.status(400).json({ error: 'leagueId is required' });
    }

    // Fetch league data
    const sleeperLeague = await sleeperService.getLeague(leagueId);
    if (!sleeperLeague) {
      return res.status(404).json({ error: 'League not found' });
    }

    const league = await sleeperService.transformLeague(sleeperLeague);

    // Validate userTeamId
    const validTeamId = userTeamId || league.teams[0]?.rosterId;
    if (!league.teams.find(t => t.rosterId === validTeamId)) {
      return res.status(400).json({ error: 'Invalid userTeamId' });
    }

    // Create draft config
    const config: DraftConfig = {
      league,
      userTeamId: validTeamId,
      draftOrder: league.draftSettings.slotOrder,
      rounds: league.draftSettings.rounds,
      pickTimeSeconds: league.draftSettings.pickTime,
      autoPick,
      speedMode,
      pauseOnUserPick: true,
    };

    // Initialize draft engine
    const engine = createDraftEngine();
    const state = await engine.initialize(config);

    // Store session
    const sessionId = `${leagueId}-${Date.now()}`;
    draftSessions.set(sessionId, engine);

    res.json({
      sessionId,
      state: {
        ...state,
        // Don't send all available players in init response (too large)
        availablePlayers: state.availablePlayers.slice(0, 50),
        totalAvailablePlayers: state.availablePlayers.length,
      },
    });
  } catch (error) {
    console.error('Error initializing draft:', error);
    res.status(500).json({ error: 'Failed to initialize draft' });
  }
});

/**
 * Start a draft
 */
router.post('/draft/:sessionId/start', (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const engine = draftSessions.get(sessionId);

    if (!engine) {
      return res.status(404).json({ error: 'Draft session not found' });
    }

    engine.start();
    const state = engine.getState();

    res.json({ status: 'started', state });
  } catch (error) {
    console.error('Error starting draft:', error);
    res.status(500).json({ error: 'Failed to start draft' });
  }
});

/**
 * Get draft state
 */
router.get('/draft/:sessionId', (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const engine = draftSessions.get(sessionId);

    if (!engine) {
      return res.status(404).json({ error: 'Draft session not found' });
    }

    const state = engine.getState();

    res.json({
      state: {
        ...state,
        availablePlayers: state?.availablePlayers.slice(0, 100),
        totalAvailablePlayers: state?.availablePlayers.length,
      },
    });
  } catch (error) {
    console.error('Error getting draft state:', error);
    res.status(500).json({ error: 'Failed to get draft state' });
  }
});

/**
 * Get available players (paginated)
 */
router.get('/draft/:sessionId/players', (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const { offset = 0, limit = 50, position, search } = req.query;

    const engine = draftSessions.get(sessionId);

    if (!engine) {
      return res.status(404).json({ error: 'Draft session not found' });
    }

    const state = engine.getState();
    if (!state) {
      return res.status(400).json({ error: 'Draft not initialized' });
    }

    let players = state.availablePlayers;

    // Filter by position
    if (position && position !== 'ALL') {
      players = players.filter(p => p.position === position);
    }

    // Filter by search term
    if (search && typeof search === 'string') {
      const searchLower = search.toLowerCase();
      players = players.filter(
        p =>
          p.fullName.toLowerCase().includes(searchLower) ||
          p.team.toLowerCase().includes(searchLower)
      );
    }

    // Paginate
    const start = Number(offset);
    const end = start + Number(limit);
    const paginated = players.slice(start, end);

    res.json({
      players: paginated,
      total: players.length,
      offset: start,
      limit: Number(limit),
    });
  } catch (error) {
    console.error('Error getting players:', error);
    res.status(500).json({ error: 'Failed to get players' });
  }
});

/**
 * Make a pick
 */
router.post('/draft/:sessionId/pick', async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const { playerId } = req.body;

    if (!playerId) {
      return res.status(400).json({ error: 'playerId is required' });
    }

    const engine = draftSessions.get(sessionId);

    if (!engine) {
      return res.status(404).json({ error: 'Draft session not found' });
    }

    const pick = await engine.makePick(playerId, true);

    if (!pick) {
      return res.status(400).json({ error: 'Unable to make pick' });
    }

    // Process AI picks after user pick
    engine.processAIPicks();

    const state = engine.getState();

    res.json({
      pick,
      state: {
        ...state,
        availablePlayers: state?.availablePlayers.slice(0, 50),
        totalAvailablePlayers: state?.availablePlayers.length,
      },
    });
  } catch (error: any) {
    console.error('Error making pick:', error);
    res.status(400).json({ error: error.message || 'Failed to make pick' });
  }
});

/**
 * Get pick recommendations
 */
router.get('/draft/:sessionId/recommendations', (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const { count = 10 } = req.query;

    const engine = draftSessions.get(sessionId);

    if (!engine) {
      return res.status(404).json({ error: 'Draft session not found' });
    }

    const state = engine.getState();
    if (!state) {
      return res.status(400).json({ error: 'Draft not initialized' });
    }

    const recommendations = engine.getPickRecommendations(
      state.config.userTeamId,
      Number(count)
    );

    res.json({ recommendations });
  } catch (error) {
    console.error('Error getting recommendations:', error);
    res.status(500).json({ error: 'Failed to get recommendations' });
  }
});

/**
 * Update user queue
 */
router.post('/draft/:sessionId/queue', (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const { action, playerId, playerIds } = req.body;

    const engine = draftSessions.get(sessionId);

    if (!engine) {
      return res.status(404).json({ error: 'Draft session not found' });
    }

    switch (action) {
      case 'add':
        if (playerId) engine.addToQueue(playerId);
        break;
      case 'remove':
        if (playerId) engine.removeFromQueue(playerId);
        break;
      case 'reorder':
        if (playerIds) engine.reorderQueue(playerIds);
        break;
      default:
        return res.status(400).json({ error: 'Invalid action' });
    }

    const state = engine.getState();
    res.json({ queue: state?.userQueue });
  } catch (error) {
    console.error('Error updating queue:', error);
    res.status(500).json({ error: 'Failed to update queue' });
  }
});

/**
 * Pause draft
 */
router.post('/draft/:sessionId/pause', (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const engine = draftSessions.get(sessionId);

    if (!engine) {
      return res.status(404).json({ error: 'Draft session not found' });
    }

    engine.pause();
    res.json({ status: 'paused' });
  } catch (error) {
    console.error('Error pausing draft:', error);
    res.status(500).json({ error: 'Failed to pause draft' });
  }
});

/**
 * Resume draft
 */
router.post('/draft/:sessionId/resume', (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const engine = draftSessions.get(sessionId);

    if (!engine) {
      return res.status(404).json({ error: 'Draft session not found' });
    }

    engine.resume();
    res.json({ status: 'resumed' });
  } catch (error) {
    console.error('Error resuming draft:', error);
    res.status(500).json({ error: 'Failed to resume draft' });
  }
});

/**
 * Get draft results
 */
router.get('/draft/:sessionId/results', (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const engine = draftSessions.get(sessionId);

    if (!engine) {
      return res.status(404).json({ error: 'Draft session not found' });
    }

    const results = engine.getDraftResults();

    if (!results) {
      return res.status(400).json({ error: 'Draft not complete' });
    }

    res.json({ results });
  } catch (error) {
    console.error('Error getting results:', error);
    res.status(500).json({ error: 'Failed to get results' });
  }
});

/**
 * Get NFL state
 */
router.get('/nfl/state', async (req: Request, res: Response) => {
  try {
    const state = await sleeperService.getNFLState();
    res.json(state);
  } catch (error) {
    console.error('Error getting NFL state:', error);
    res.status(500).json({ error: 'Failed to get NFL state' });
  }
});

export default router;

import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { League, LeagueFormat, DraftState, RankedPlayer, DraftPick, PickRecommendation } from '@mock-draft/shared';
import { api } from '../api/client';
import { PlayerList } from './PlayerList';
import { DraftBoard } from './DraftBoard';
import { MyTeam } from './MyTeam';
import { PickBanner } from './PickBanner';
import './DraftRoom.css';

interface DraftRoomProps {
  sessionId: string;
  initialState: DraftState;
  league: League;
  format: LeagueFormat;
  onComplete: () => void;
}

export function DraftRoom({ sessionId, initialState, league, format, onComplete }: DraftRoomProps) {
  const [draftState, setDraftState] = useState<DraftState>(initialState);
  const [availablePlayers, setAvailablePlayers] = useState<RankedPlayer[]>([]);
  const [recommendations, setRecommendations] = useState<PickRecommendation[]>([]);
  const [selectedPlayer, setSelectedPlayer] = useState<RankedPlayer | null>(null);
  const [positionFilter, setPositionFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [lastPick, setLastPick] = useState<DraftPick | null>(null);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const isUserTurn = draftState.picks.find(
    p => p.pickNumber === draftState.currentPick
  )?.isUserPick;

  const userRoster = draftState.rosters[draftState.config.userTeamId];

  // Load available players
  const loadPlayers = useCallback(async () => {
    try {
      const { players } = await api.getAvailablePlayers(sessionId, {
        limit: 200,
        position: positionFilter !== 'ALL' ? positionFilter : undefined,
        search: searchTerm || undefined,
      });
      setAvailablePlayers(players);
    } catch (err) {
      console.error('Failed to load players:', err);
    }
  }, [sessionId, positionFilter, searchTerm]);

  // Load recommendations
  const loadRecommendations = useCallback(async () => {
    if (!isUserTurn) return;
    try {
      const { recommendations } = await api.getRecommendations(sessionId, 5);
      setRecommendations(recommendations);
    } catch (err) {
      console.error('Failed to load recommendations:', err);
    }
  }, [sessionId, isUserTurn]);

  // Poll for draft state updates
  const pollDraftState = useCallback(async () => {
    try {
      const { state } = await api.getDraftState(sessionId);

      // Check for new picks
      if (state.currentPick !== draftState.currentPick) {
        const newPick = state.pickHistory[state.pickHistory.length - 1];
        if (newPick && newPick.pickNumber !== lastPick?.pickNumber) {
          setLastPick(newPick);
        }
      }

      setDraftState(state);

      if (state.status === 'complete') {
        onComplete();
      }
    } catch (err) {
      console.error('Failed to poll state:', err);
    }
  }, [sessionId, draftState.currentPick, lastPick, onComplete]);

  // Start the draft
  useEffect(() => {
    const startDraft = async () => {
      try {
        await api.startDraft(sessionId);
        await pollDraftState();
      } catch (err) {
        console.error('Failed to start draft:', err);
      }
    };
    startDraft();
  }, [sessionId]);

  // Set up polling
  useEffect(() => {
    pollIntervalRef.current = setInterval(pollDraftState, 1000);
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, [pollDraftState]);

  // Load players when filters change
  useEffect(() => {
    loadPlayers();
  }, [loadPlayers]);

  // Load recommendations when it's user's turn
  useEffect(() => {
    if (isUserTurn) {
      loadRecommendations();
    }
  }, [isUserTurn, loadRecommendations]);

  // Handle making a pick
  const handleMakePick = async (playerId: string) => {
    if (!isUserTurn || isLoading) return;

    setIsLoading(true);
    try {
      const { pick, state } = await api.makePick(sessionId, playerId);
      setLastPick(pick);
      setDraftState(state);
      setSelectedPlayer(null);
      await loadPlayers();
    } catch (err: any) {
      console.error('Failed to make pick:', err);
      alert(err.message || 'Failed to make pick');
    } finally {
      setIsLoading(false);
    }
  };

  // Clear last pick notification after delay
  useEffect(() => {
    if (lastPick) {
      const timeout = setTimeout(() => setLastPick(null), 4000);
      return () => clearTimeout(timeout);
    }
  }, [lastPick]);

  const currentPick = draftState.picks.find(p => p.pickNumber === draftState.currentPick);

  return (
    <div className="draft-room">
      {lastPick && <PickBanner pick={lastPick} />}

      <div className="draft-status-bar">
        <div className="container draft-status-content">
          <div className="status-pick">
            <span className="status-label">Pick</span>
            <span className="status-value">{draftState.currentPick} / {draftState.picks.length}</span>
          </div>
          <div className="status-round">
            <span className="status-label">Round</span>
            <span className="status-value">{currentPick?.round || 1}</span>
          </div>
          <div className={`status-turn ${isUserTurn ? 'your-turn' : ''}`}>
            {isUserTurn ? (
              <>
                <span className="turn-indicator animate-pulse">YOUR PICK</span>
                <span className="turn-team">{currentPick?.teamName}</span>
              </>
            ) : (
              <>
                <span className="status-label">On the Clock</span>
                <span className="status-value">{currentPick?.teamName}</span>
              </>
            )}
          </div>
          <div className="status-actions">
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => api.pauseDraft(sessionId)}
            >
              Pause
            </button>
          </div>
        </div>
      </div>

      <div className="draft-layout container">
        <div className="draft-left-panel">
          <PlayerList
            players={availablePlayers}
            recommendations={recommendations}
            selectedPlayer={selectedPlayer}
            onSelectPlayer={setSelectedPlayer}
            onDraftPlayer={handleMakePick}
            positionFilter={positionFilter}
            onPositionFilterChange={setPositionFilter}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            isUserTurn={!!isUserTurn}
            isLoading={isLoading}
          />
        </div>

        <div className="draft-center-panel">
          <DraftBoard
            picks={draftState.picks}
            currentPick={draftState.currentPick}
            teams={league.teams}
            userTeamId={draftState.config.userTeamId}
          />
        </div>

        <div className="draft-right-panel">
          <MyTeam
            roster={userRoster}
            rosterPositions={draftState.config.league.rosterSettings.positions}
            format={format}
          />
        </div>
      </div>
    </div>
  );
}

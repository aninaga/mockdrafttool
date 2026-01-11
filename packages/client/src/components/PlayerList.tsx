import React from 'react';
import type { RankedPlayer, PickRecommendation, Position } from '@mock-draft/shared';
import './PlayerList.css';

interface PlayerListProps {
  players: RankedPlayer[];
  recommendations: PickRecommendation[];
  selectedPlayer: RankedPlayer | null;
  onSelectPlayer: (player: RankedPlayer | null) => void;
  onDraftPlayer: (playerId: string) => void;
  positionFilter: string;
  onPositionFilterChange: (position: string) => void;
  searchTerm: string;
  onSearchChange: (term: string) => void;
  isUserTurn: boolean;
  isLoading: boolean;
}

const POSITIONS = ['ALL', 'QB', 'RB', 'WR', 'TE', 'K', 'DEF'];

export function PlayerList({
  players,
  recommendations,
  selectedPlayer,
  onSelectPlayer,
  onDraftPlayer,
  positionFilter,
  onPositionFilterChange,
  searchTerm,
  onSearchChange,
  isUserTurn,
  isLoading,
}: PlayerListProps) {
  const recommendedPlayerIds = new Set(recommendations.map(r => r.player.id));

  const getPositionClass = (position: Position) => {
    return `position-${position.toLowerCase()}`;
  };

  return (
    <div className="player-list-container card">
      <div className="player-list-header">
        <h3>Available Players</h3>
        <span className="player-count">{players.length}</span>
      </div>

      <div className="player-filters">
        <input
          type="text"
          className="input"
          placeholder="Search players..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
        />

        <div className="position-filters">
          {POSITIONS.map((pos) => (
            <button
              key={pos}
              className={`position-filter ${positionFilter === pos ? 'active' : ''}`}
              onClick={() => onPositionFilterChange(pos)}
            >
              {pos}
            </button>
          ))}
        </div>
      </div>

      {isUserTurn && recommendations.length > 0 && (
        <div className="recommendations">
          <h4>Recommended Picks</h4>
          <div className="recommendation-list">
            {recommendations.map((rec) => (
              <button
                key={rec.player.id}
                className={`recommendation-item ${rec.isSteal ? 'steal' : ''} ${rec.isReach ? 'reach' : ''}`}
                onClick={() => onDraftPlayer(rec.player.id)}
                disabled={isLoading}
              >
                <div className="rec-player">
                  <span className={`position-badge ${getPositionClass(rec.player.position)}`}>
                    {rec.player.position}
                  </span>
                  <span className="rec-name">{rec.player.fullName}</span>
                </div>
                <div className="rec-meta">
                  {rec.isSteal && <span className="rec-badge steal">STEAL</span>}
                  <span className="rec-reason">{rec.reason}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="player-list">
        {players.map((player) => {
          const isRecommended = recommendedPlayerIds.has(player.id);
          const isSelected = selectedPlayer?.id === player.id;

          return (
            <div
              key={player.id}
              className={`player-row ${isSelected ? 'selected' : ''} ${isRecommended ? 'recommended' : ''}`}
              onClick={() => onSelectPlayer(isSelected ? null : player)}
            >
              <div className="player-rank">
                {player.ranking.overallRank}
              </div>
              <span className={`position-badge ${getPositionClass(player.position)}`}>
                {player.position}
              </span>
              <div className="player-info">
                <span className="player-name">{player.fullName}</span>
                <span className="player-team">{player.team} - Bye {player.byeWeek || '-'}</span>
              </div>
              <div className="player-stats">
                <span className="stat-adp">ADP: {player.ranking.adp.toFixed(0)}</span>
                <span className={`stat-tier tier-${Math.min(player.ranking.tier, 5)}`}>
                  T{player.ranking.tier}
                </span>
              </div>
              {isUserTurn && (
                <button
                  className="btn btn-primary btn-sm draft-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDraftPlayer(player.id);
                  }}
                  disabled={isLoading}
                >
                  Draft
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

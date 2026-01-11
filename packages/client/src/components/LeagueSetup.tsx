import React, { useState } from 'react';
import type { League, LeagueFormat } from '@mock-draft/shared';
import { api } from '../api/client';
import './LeagueSetup.css';

interface LeagueSetupProps {
  onLeagueLoaded: (league: League, format: LeagueFormat) => void;
  onStartDraft: (userTeamId: number, speedMode: 'instant' | 'fast' | 'normal' | 'slow') => void;
  league: League | null;
  format: LeagueFormat | null;
}

export function LeagueSetup({ onLeagueLoaded, onStartDraft, league, format }: LeagueSetupProps) {
  const [leagueId, setLeagueId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedTeam, setSelectedTeam] = useState<number | null>(null);
  const [speedMode, setSpeedMode] = useState<'instant' | 'fast' | 'normal' | 'slow'>('fast');

  const handleLoadLeague = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leagueId.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const { league, format } = await api.getLeague(leagueId.trim());
      onLeagueLoaded(league, format);
      setSelectedTeam(league.teams[0]?.rosterId || null);
    } catch (err: any) {
      setError(err.message || 'Failed to load league');
    } finally {
      setLoading(false);
    }
  };

  const handleStartDraft = () => {
    if (selectedTeam !== null) {
      onStartDraft(selectedTeam, speedMode);
    }
  };

  const getFormatLabel = () => {
    if (!format) return '';
    const labels: string[] = [];
    if (format.isPPR) labels.push('PPR');
    else if (format.isHalfPPR) labels.push('Half PPR');
    else labels.push('Standard');
    if (format.isSuperFlex) labels.push('SuperFlex');
    else if (format.is2QB) labels.push('2QB');
    if (format.isTEPremium) labels.push('TE Premium');
    return labels.join(' | ');
  };

  return (
    <div className="league-setup container">
      <div className="setup-card card">
        <h2>Enter Your Sleeper League ID</h2>
        <p className="setup-description">
          Enter your Sleeper league ID to load your league settings and start a mock draft.
          Your league ID can be found in your league URL: sleeper.app/leagues/<strong>YOUR_LEAGUE_ID</strong>
        </p>

        <form onSubmit={handleLoadLeague} className="league-form">
          <div className="input-group">
            <input
              type="text"
              className="input"
              placeholder="Enter League ID (e.g., 123456789012345678)"
              value={leagueId}
              onChange={(e) => setLeagueId(e.target.value)}
              disabled={loading}
            />
            <button type="submit" className="btn btn-primary" disabled={loading || !leagueId.trim()}>
              {loading ? 'Loading...' : 'Load League'}
            </button>
          </div>
        </form>

        {error && (
          <div className="setup-error">
            {error}
          </div>
        )}

        {league && (
          <div className="league-info animate-slide-in">
            <div className="league-header">
              <h3>{league.name}</h3>
              <span className="league-format">{getFormatLabel()}</span>
            </div>

            <div className="league-details">
              <div className="detail-item">
                <span className="detail-label">Teams</span>
                <span className="detail-value">{league.totalTeams}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Rounds</span>
                <span className="detail-value">{league.draftSettings.rounds}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Type</span>
                <span className="detail-value">{league.draftSettings.type}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Season</span>
                <span className="detail-value">{league.season}</span>
              </div>
            </div>

            <div className="team-select">
              <label>Select Your Team</label>
              <div className="team-grid">
                {league.teams.map((team) => (
                  <button
                    key={team.rosterId}
                    className={`team-option ${selectedTeam === team.rosterId ? 'selected' : ''}`}
                    onClick={() => setSelectedTeam(team.rosterId)}
                  >
                    <span className="team-name">{team.teamName || team.ownerDisplayName}</span>
                    <span className="team-slot">Slot {team.rosterId}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="speed-select">
              <label>Draft Speed</label>
              <div className="speed-options">
                {(['instant', 'fast', 'normal', 'slow'] as const).map((speed) => (
                  <button
                    key={speed}
                    className={`speed-option ${speedMode === speed ? 'selected' : ''}`}
                    onClick={() => setSpeedMode(speed)}
                  >
                    {speed.charAt(0).toUpperCase() + speed.slice(1)}
                  </button>
                ))}
              </div>
              <p className="speed-description">
                {speedMode === 'instant' && 'AI picks are made instantly'}
                {speedMode === 'fast' && 'AI picks take about 0.5 seconds'}
                {speedMode === 'normal' && 'AI picks take about 1.5 seconds'}
                {speedMode === 'slow' && 'AI picks take about 3 seconds'}
              </p>
            </div>

            <button
              className="btn btn-success btn-lg start-button"
              onClick={handleStartDraft}
              disabled={selectedTeam === null}
            >
              Start Mock Draft
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

import React from 'react';
import type { DraftRoster, RosterPosition, LeagueFormat, Position, RankedPlayer } from '@mock-draft/shared';
import './MyTeam.css';

interface MyTeamProps {
  roster: DraftRoster;
  rosterPositions: RosterPosition[];
  format: LeagueFormat;
}

// Map positions to what can fill them
const POSITION_FILLS: Record<RosterPosition, Position[]> = {
  QB: ['QB'],
  RB: ['RB'],
  WR: ['WR'],
  TE: ['TE'],
  K: ['K'],
  DEF: ['DEF'],
  FLEX: ['RB', 'WR', 'TE'],
  SUPER_FLEX: ['QB', 'RB', 'WR', 'TE'],
  REC_FLEX: ['WR', 'TE'],
  WRRB_FLEX: ['WR', 'RB'],
  BN: ['QB', 'RB', 'WR', 'TE', 'K', 'DEF'],
  IR: ['QB', 'RB', 'WR', 'TE', 'K', 'DEF'],
  DL: ['DL'],
  LB: ['LB'],
  DB: ['DB'],
};

export function MyTeam({ roster, rosterPositions, format }: MyTeamProps) {
  // Create roster slots with assigned players
  const slots = createRosterSlots(roster.players, rosterPositions);

  const getPositionClass = (position: Position) => {
    return `position-${position.toLowerCase()}`;
  };

  const formatLabel = () => {
    const labels: string[] = [];
    if (format.isPPR) labels.push('PPR');
    else if (format.isHalfPPR) labels.push('0.5 PPR');
    else labels.push('Standard');
    if (format.isSuperFlex) labels.push('SF');
    if (format.isTEPremium) labels.push('TEP');
    return labels.join(' ');
  };

  // Calculate projected points
  const projectedPoints = roster.players.reduce(
    (sum, p) => sum + p.ranking.projectedPoints,
    0
  );

  return (
    <div className="my-team card">
      <div className="my-team-header">
        <div className="header-title">
          <h3>My Team</h3>
          <span className="format-badge">{formatLabel()}</span>
        </div>
        <div className="team-stats">
          <div className="stat">
            <span className="stat-label">Players</span>
            <span className="stat-value">{roster.filledSpots}/{roster.totalSpots}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Proj Pts</span>
            <span className="stat-value">{projectedPoints.toFixed(0)}</span>
          </div>
        </div>
      </div>

      <div className="roster-slots">
        {slots.map((slot, index) => (
          <div key={index} className={`roster-slot ${slot.player ? 'filled' : 'empty'}`}>
            <div className="slot-position">
              {slot.position}
            </div>
            {slot.player ? (
              <div className="slot-player">
                <span className={`position-badge ${getPositionClass(slot.player.position)}`}>
                  {slot.player.position}
                </span>
                <div className="player-details">
                  <span className="player-name">{slot.player.fullName}</span>
                  <span className="player-meta">
                    {slot.player.team} | Bye {slot.player.byeWeek || '-'} | Proj: {slot.player.ranking.projectedPoints.toFixed(0)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="slot-empty">
                <span className="empty-label">Empty</span>
                <span className="fills-label">
                  {POSITION_FILLS[slot.position]?.join('/') || slot.position}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="position-breakdown">
        <h4>Position Breakdown</h4>
        <div className="breakdown-grid">
          {(['QB', 'RB', 'WR', 'TE', 'K', 'DEF'] as Position[]).map((pos) => (
            <div key={pos} className="breakdown-item">
              <span className={`position-badge ${getPositionClass(pos)}`}>{pos}</span>
              <span className="count">{roster.positionCounts[pos] || 0}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

interface RosterSlot {
  position: RosterPosition;
  player: RankedPlayer | null;
}

function createRosterSlots(players: RankedPlayer[], positions: RosterPosition[]): RosterSlot[] {
  const slots: RosterSlot[] = positions.map(pos => ({ position: pos, player: null }));
  const usedPlayers = new Set<string>();

  // First pass: fill exact position matches (non-flex, non-bench)
  for (const slot of slots) {
    if (['BN', 'IR', 'FLEX', 'SUPER_FLEX', 'REC_FLEX', 'WRRB_FLEX'].includes(slot.position)) {
      continue;
    }

    const player = players.find(
      p => !usedPlayers.has(p.id) && p.position === slot.position
    );
    if (player) {
      slot.player = player;
      usedPlayers.add(player.id);
    }
  }

  // Second pass: fill flex spots
  const flexSlots = slots.filter(s =>
    ['FLEX', 'SUPER_FLEX', 'REC_FLEX', 'WRRB_FLEX'].includes(s.position) && !s.player
  );

  for (const slot of flexSlots) {
    const eligiblePositions = POSITION_FILLS[slot.position] || [];
    const player = players.find(
      p => !usedPlayers.has(p.id) && eligiblePositions.includes(p.position)
    );
    if (player) {
      slot.player = player;
      usedPlayers.add(player.id);
    }
  }

  // Third pass: fill bench
  const benchSlots = slots.filter(s => s.position === 'BN' && !s.player);
  for (const slot of benchSlots) {
    const player = players.find(p => !usedPlayers.has(p.id));
    if (player) {
      slot.player = player;
      usedPlayers.add(player.id);
    }
  }

  return slots;
}

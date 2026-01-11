import React, { useRef, useEffect } from 'react';
import type { DraftPick, LeagueTeam, Position } from '@mock-draft/shared';
import './DraftBoard.css';

interface DraftBoardProps {
  picks: DraftPick[];
  currentPick: number;
  teams: LeagueTeam[];
  userTeamId: number;
}

export function DraftBoard({ picks, currentPick, teams, userTeamId }: DraftBoardProps) {
  const boardRef = useRef<HTMLDivElement>(null);

  // Calculate rounds and picks per round
  const numTeams = teams.length;
  const totalRounds = Math.ceil(picks.length / numTeams);

  // Group picks by round
  const picksByRound: DraftPick[][] = [];
  for (let round = 1; round <= totalRounds; round++) {
    const roundPicks = picks.filter(p => p.round === round);
    picksByRound.push(roundPicks);
  }

  // Scroll to current pick
  useEffect(() => {
    if (boardRef.current) {
      const currentPickElement = boardRef.current.querySelector('.pick-cell.current');
      if (currentPickElement) {
        currentPickElement.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
      }
    }
  }, [currentPick]);

  const getPositionClass = (position?: Position) => {
    if (!position) return '';
    return `position-${position.toLowerCase()}`;
  };

  const getTeamName = (teamId: number) => {
    const team = teams.find(t => t.rosterId === teamId);
    return team?.teamName || team?.ownerDisplayName || `Team ${teamId}`;
  };

  return (
    <div className="draft-board card">
      <div className="draft-board-header">
        <h3>Draft Board</h3>
      </div>

      <div className="draft-board-scroll" ref={boardRef}>
        <table className="draft-table">
          <thead>
            <tr>
              <th className="round-header">Rd</th>
              {teams.map((team) => (
                <th
                  key={team.rosterId}
                  className={`team-header ${team.rosterId === userTeamId ? 'user-team' : ''}`}
                >
                  <span className="team-name-header">
                    {team.teamName || team.ownerDisplayName}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {picksByRound.map((roundPicks, roundIndex) => (
              <tr key={roundIndex}>
                <td className="round-cell">{roundIndex + 1}</td>
                {teams.map((team) => {
                  const pick = roundPicks.find(p => p.teamId === team.rosterId);
                  if (!pick) return <td key={team.rosterId} className="pick-cell empty" />;

                  const isCurrent = pick.pickNumber === currentPick;
                  const isUser = pick.isUserPick;
                  const isPicked = pick.player !== null;

                  return (
                    <td
                      key={team.rosterId}
                      className={`pick-cell ${isCurrent ? 'current' : ''} ${isUser ? 'user-pick' : ''} ${isPicked ? 'picked' : ''}`}
                    >
                      <div className="pick-content">
                        <span className="pick-number">{pick.pickNumber}</span>
                        {pick.player ? (
                          <>
                            <span className={`pick-position ${getPositionClass(pick.player.position)}`}>
                              {pick.player.position}
                            </span>
                            <span className="pick-player-name">
                              {pick.player.lastName}
                            </span>
                            <span className="pick-player-team">
                              {pick.player.team}
                            </span>
                          </>
                        ) : isCurrent ? (
                          <span className="on-clock">On Clock</span>
                        ) : null}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

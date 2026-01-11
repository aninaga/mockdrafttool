import React, { useState, useEffect } from 'react';
import type { DraftResults as DraftResultsType, Position, DraftGrade } from '@mock-draft/shared';
import { api } from '../api/client';
import './DraftResults.css';

interface DraftResultsProps {
  sessionId: string;
  onNewDraft: () => void;
}

export function DraftResults({ sessionId, onNewDraft }: DraftResultsProps) {
  const [results, setResults] = useState<DraftResultsType | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedTeam, setSelectedTeam] = useState<number | null>(null);

  useEffect(() => {
    const loadResults = async () => {
      try {
        const { results } = await api.getDraftResults(sessionId);
        setResults(results);
        setSelectedTeam(results.userTeamId);
      } catch (err) {
        console.error('Failed to load results:', err);
      } finally {
        setLoading(false);
      }
    };
    loadResults();
  }, [sessionId]);

  if (loading) {
    return (
      <div className="draft-results-loading">
        <div className="loading-spinner" />
        <p>Calculating results...</p>
      </div>
    );
  }

  if (!results) {
    return (
      <div className="draft-results-error">
        <p>Failed to load draft results</p>
        <button className="btn btn-primary" onClick={onNewDraft}>
          Start New Draft
        </button>
      </div>
    );
  }

  const userGrade = results.grades[results.userTeamId];
  const selectedGrade = selectedTeam ? results.grades[selectedTeam] : userGrade;
  const selectedRoster = selectedTeam ? results.allRosters[selectedTeam] : results.userRoster;

  const getPositionClass = (position: Position) => {
    return `position-${position.toLowerCase()}`;
  };

  const getGradeClass = (grade: string) => {
    if (grade.startsWith('A')) return 'grade-a';
    if (grade.startsWith('B')) return 'grade-b';
    if (grade.startsWith('C')) return 'grade-c';
    if (grade.startsWith('D')) return 'grade-d';
    return 'grade-f';
  };

  return (
    <div className="draft-results container">
      <div className="results-header">
        <h2>Draft Complete!</h2>
        <p>Your mock draft has finished. Here's how you did.</p>
      </div>

      <div className="results-grid">
        <div className="results-main">
          {/* User Grade Card */}
          <div className="grade-card card">
            <div className="grade-header">
              <h3>Your Draft Grade</h3>
              <div className={`grade-badge ${getGradeClass(userGrade.overallGrade)}`}>
                {userGrade.overallGrade}
              </div>
            </div>
            <div className="grade-score">
              <div className="score-bar">
                <div
                  className="score-fill"
                  style={{ width: `${userGrade.overallScore}%` }}
                />
              </div>
              <span className="score-value">{userGrade.overallScore}/100</span>
            </div>
            <p className="grade-analysis">{userGrade.analysis}</p>

            <div className="grade-details">
              <div className="strengths">
                <h4>Strengths</h4>
                <ul>
                  {userGrade.strengths.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                  {userGrade.strengths.length === 0 && <li>No notable strengths</li>}
                </ul>
              </div>
              <div className="weaknesses">
                <h4>Weaknesses</h4>
                <ul>
                  {userGrade.weaknesses.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                  {userGrade.weaknesses.length === 0 && <li>No notable weaknesses</li>}
                </ul>
              </div>
            </div>

            <div className="position-grades">
              <h4>Position Grades</h4>
              <div className="position-grades-grid">
                {(['QB', 'RB', 'WR', 'TE', 'K', 'DEF'] as Position[]).map((pos) => (
                  <div key={pos} className="position-grade-item">
                    <span className={`position-badge ${getPositionClass(pos)}`}>{pos}</span>
                    <span className={`grade ${getGradeClass(userGrade.positionGrades[pos] || 'C')}`}>
                      {userGrade.positionGrades[pos] || 'N/A'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Notable Picks */}
          <div className="notable-picks card">
            <h3>Best Value Picks</h3>
            <div className="picks-list">
              {results.bestPicks.slice(0, 5).map((pick) => (
                <div key={pick.pickNumber} className="notable-pick good">
                  <span className="pick-num">#{pick.pickNumber}</span>
                  <span className={`position-badge ${getPositionClass(pick.player!.position)}`}>
                    {pick.player!.position}
                  </span>
                  <span className="pick-player">{pick.player!.fullName}</span>
                  <span className="pick-value">
                    ADP {pick.player!.ranking.adp.toFixed(0)} → Pick {pick.pickNumber}
                  </span>
                </div>
              ))}
            </div>

            <h3 style={{ marginTop: '1.5rem' }}>Biggest Reaches</h3>
            <div className="picks-list">
              {results.worstPicks.slice(0, 5).map((pick) => (
                <div key={pick.pickNumber} className="notable-pick bad">
                  <span className="pick-num">#{pick.pickNumber}</span>
                  <span className={`position-badge ${getPositionClass(pick.player!.position)}`}>
                    {pick.player!.position}
                  </span>
                  <span className="pick-player">{pick.player!.fullName}</span>
                  <span className="pick-value">
                    ADP {pick.player!.ranking.adp.toFixed(0)} → Pick {pick.pickNumber}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="results-sidebar">
          {/* All Teams Grades */}
          <div className="all-teams card">
            <h3>All Team Grades</h3>
            <div className="teams-list">
              {Object.entries(results.grades)
                .sort(([, a], [, b]) => b.overallScore - a.overallScore)
                .map(([teamId, grade]) => {
                  const roster = results.allRosters[Number(teamId)];
                  const isUser = Number(teamId) === results.userTeamId;
                  const isSelected = Number(teamId) === selectedTeam;

                  return (
                    <button
                      key={teamId}
                      className={`team-grade-row ${isUser ? 'user' : ''} ${isSelected ? 'selected' : ''}`}
                      onClick={() => setSelectedTeam(Number(teamId))}
                    >
                      <span className="team-name">
                        Team {teamId}
                        {isUser && <span className="you-badge">You</span>}
                      </span>
                      <span className={`grade-badge small ${getGradeClass(grade.overallGrade)}`}>
                        {grade.overallGrade}
                      </span>
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Selected Team Roster */}
          {selectedRoster && selectedGrade && (
            <div className="team-roster card">
              <h3>
                Team {selectedTeam} Roster
                {selectedTeam === results.userTeamId && <span className="you-badge">You</span>}
              </h3>
              <div className="roster-list">
                {selectedRoster.players.map((player) => (
                  <div key={player.id} className="roster-player">
                    <span className={`position-badge ${getPositionClass(player.position)}`}>
                      {player.position}
                    </span>
                    <span className="player-name">{player.fullName}</span>
                    <span className="player-rank">#{player.ranking.overallRank}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="results-actions">
        <button className="btn btn-primary btn-lg" onClick={onNewDraft}>
          Start New Mock Draft
        </button>
      </div>
    </div>
  );
}

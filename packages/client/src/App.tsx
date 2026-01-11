import React, { useState } from 'react';
import type { League, LeagueFormat, DraftState } from '@mock-draft/shared';
import { LeagueSetup } from './components/LeagueSetup';
import { DraftRoom } from './components/DraftRoom';
import { DraftResults } from './components/DraftResults';
import { Header } from './components/Header';
import { api } from './api/client';

type AppState = 'setup' | 'drafting' | 'results';

function App() {
  const [appState, setAppState] = useState<AppState>('setup');
  const [league, setLeague] = useState<League | null>(null);
  const [format, setFormat] = useState<LeagueFormat | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [draftState, setDraftState] = useState<DraftState | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleLeagueLoaded = (loadedLeague: League, loadedFormat: LeagueFormat) => {
    setLeague(loadedLeague);
    setFormat(loadedFormat);
    setError(null);
  };

  const handleStartDraft = async (userTeamId: number, speedMode: 'instant' | 'fast' | 'normal' | 'slow') => {
    if (!league) return;

    try {
      const { sessionId: newSessionId, state } = await api.initDraft(
        league.id,
        userTeamId,
        speedMode
      );
      setSessionId(newSessionId);
      setDraftState(state);
      setAppState('drafting');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDraftComplete = () => {
    setAppState('results');
  };

  const handleNewDraft = () => {
    setAppState('setup');
    setSessionId(null);
    setDraftState(null);
  };

  return (
    <div className="app">
      <Header />

      {error && (
        <div className="container" style={{ paddingTop: '1rem' }}>
          <div className="card" style={{ background: 'rgba(239, 68, 68, 0.1)', borderColor: 'var(--color-danger)' }}>
            <p style={{ color: 'var(--color-danger)' }}>{error}</p>
            <button className="btn btn-secondary btn-sm" onClick={() => setError(null)} style={{ marginTop: '0.5rem' }}>
              Dismiss
            </button>
          </div>
        </div>
      )}

      {appState === 'setup' && (
        <LeagueSetup
          onLeagueLoaded={handleLeagueLoaded}
          onStartDraft={handleStartDraft}
          league={league}
          format={format}
        />
      )}

      {appState === 'drafting' && sessionId && draftState && league && (
        <DraftRoom
          sessionId={sessionId}
          initialState={draftState}
          league={league}
          format={format!}
          onComplete={handleDraftComplete}
        />
      )}

      {appState === 'results' && sessionId && (
        <DraftResults sessionId={sessionId} onNewDraft={handleNewDraft} />
      )}
    </div>
  );
}

export default App;

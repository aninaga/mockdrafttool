import React from 'react';
import type { DraftPick, Position } from '@mock-draft/shared';
import './PickBanner.css';

interface PickBannerProps {
  pick: DraftPick;
}

export function PickBanner({ pick }: PickBannerProps) {
  if (!pick.player) return null;

  const getPositionClass = (position: Position) => {
    return `position-${position.toLowerCase()}`;
  };

  return (
    <div className="pick-banner animate-slide-in">
      <div className="container banner-content">
        <div className="banner-pick-info">
          <span className="banner-pick-number">Pick {pick.pickNumber}</span>
          <span className="banner-team">{pick.teamName}</span>
        </div>
        <div className="banner-player">
          <span className={`position-badge ${getPositionClass(pick.player.position)}`}>
            {pick.player.position}
          </span>
          <span className="banner-player-name">{pick.player.fullName}</span>
          <span className="banner-player-team">{pick.player.team}</span>
        </div>
        <div className="banner-stats">
          <span>ADP: {pick.player.ranking.adp.toFixed(0)}</span>
          <span>Rank: #{pick.player.ranking.overallRank}</span>
        </div>
      </div>
    </div>
  );
}

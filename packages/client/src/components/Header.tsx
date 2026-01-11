import React from 'react';
import './Header.css';

export function Header() {
  return (
    <header className="header">
      <div className="header-content container">
        <div className="header-logo">
          <span className="header-icon">🏈</span>
          <h1>Mock Draft Tool</h1>
        </div>
        <div className="header-tagline">
          Practice your draft strategy with AI opponents
        </div>
      </div>
    </header>
  );
}

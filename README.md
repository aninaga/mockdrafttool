# Mock Draft Tool

A comprehensive fantasy football mock draft tool that integrates with Sleeper leagues. Input your league ID and practice drafting against AI opponents that pick based on ADP, team needs, and value-based drafting strategies.

## Features

- **Sleeper Integration**: Load your actual league settings, roster positions, and scoring
- **Realistic AI Opponents**: Computer teams pick intelligently based on:
  - Average Draft Position (ADP)
  - Team positional needs
  - Value Over Replacement Player (VORP)
  - Different difficulty levels (Rookie, Standard, Expert, Chaos)
- **Full Draft Board**: Visual draft board showing all picks in real-time
- **Pick Recommendations**: Get suggested picks based on value and team needs
- **Player Rankings**: Comprehensive player database with rankings adjusted for your league format
- **Draft Results**: Detailed post-draft analysis with grades for all teams

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Start development servers (both frontend and backend)
npm run dev
```

The frontend will be available at `http://localhost:3000`
The API server runs on `http://localhost:3001`

### Usage

1. Open the app in your browser
2. Enter your Sleeper league ID (found in your league URL: `sleeper.app/leagues/YOUR_LEAGUE_ID`)
3. Select which team you want to draft as
4. Choose your draft speed
5. Start drafting!

## Project Structure

```
mockdrafttool/
├── packages/
│   ├── shared/          # Shared types and utilities
│   │   └── src/
│   │       └── types/   # TypeScript type definitions
│   ├── server/          # Express backend
│   │   └── src/
│   │       ├── routes/  # API routes
│   │       └── services/
│   │           ├── sleeper.ts      # Sleeper API integration
│   │           ├── rankings.ts     # Player rankings service
│   │           └── draftEngine.ts  # Mock draft simulation
│   └── client/          # React frontend
│       └── src/
│           ├── api/         # API client
│           ├── components/  # React components
│           └── styles/      # CSS styles
└── package.json         # Root package with workspaces
```

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **Backend**: Express, TypeScript, Node.js
- **API Integration**: Sleeper API
- **Styling**: CSS with CSS Custom Properties

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/league/:leagueId` | GET | Get league data |
| `/api/players/:leagueId` | GET | Get ranked players for league |
| `/api/draft/init` | POST | Initialize a new mock draft |
| `/api/draft/:sessionId/start` | POST | Start the draft |
| `/api/draft/:sessionId/pick` | POST | Make a pick |
| `/api/draft/:sessionId/recommendations` | GET | Get pick recommendations |
| `/api/draft/:sessionId/results` | GET | Get draft results |

## League Format Support

- PPR, Half-PPR, and Standard scoring
- SuperFlex and 2QB leagues
- TE Premium leagues
- Snake and linear draft orders
- Customizable roster positions

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT

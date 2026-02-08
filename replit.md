# UNO No Mercy - Multiplayer Card Game

## Overview
Browser-based multiplayer UNO No Mercy card game supporting 2-20 players. Uses WebSockets for real-time communication with server-authoritative game logic.

## Architecture
- **Frontend**: React + TypeScript + Tailwind CSS + Framer Motion
- **Backend**: Express + WebSocket (ws library) 
- **No database** - games are ephemeral in-memory sessions
- **Server-authoritative** - all game rules enforced server-side
- **Leaderboard** - in-memory tracking of wins/games per player name

## Key Files
- `shared/schema.ts` - Game types, card types, message protocols (ChatMessage, LeaderboardEntry, playable_cards)
- `server/gameEngine.ts` - Complete UNO No Mercy game engine + leaderboard tracking + playable card detection
- `server/routes.ts` - WebSocket connection handling + chat broadcast + leaderboard API
- `client/src/lib/useWebSocket.ts` - WebSocket React hook (chat, playable cards, leaderboard state)
- `client/src/components/UnoCard.tsx` - Card rendering with recommended/dimmed states
- `client/src/components/PlayerDisplay.tsx` - Player avatar/status with enhanced turn highlighting
- `client/src/components/ColorPicker.tsx` - Wild card color selection
- `client/src/components/TargetPicker.tsx` - Target player selection
- `client/src/pages/Landing.tsx` - Name entry, create/join game, leaderboard display
- `client/src/pages/Lobby.tsx` - Waiting room with settings
- `client/src/pages/GameBoard.tsx` - Main game interface with chat panel and card recommendations

## Game Flow
1. Landing → Enter name, Create or Join game, view leaderboard
2. Lobby → Players gather, host configures rules, starts game  
3. Game → Play cards, draw, call UNO, stack draws, chat with players
4. End → Winner/loser screen, leaderboard updated

## No Mercy Features
- +2, +4, +6, +10 all stack together
- 25+ card draw = instant elimination
- Skip All, Wild Swap Hands, Targeted Draw
- UNO call with catch mechanic
- Turn timers with auto-draw on timeout

## Social Features
- In-game chat panel (toggle with chat icon, unread badge)
- Card recommendations (playable cards highlighted with yellow glow, non-playable dimmed)
- Enhanced player turn highlighting ("PLAYING" badge, pulsing border, bold name)
- Leaderboard on landing page (wins, games played, top 3 medals)

import { z } from "zod";

export type CardColor = "red" | "blue" | "green" | "yellow" | "wild";

export type CardType =
  | "number"
  | "skip"
  | "reverse"
  | "+2"
  | "+4"
  | "+6"
  | "+10"
  | "skip_all"
  | "wild"
  | "wild_swap"
  | "wild_targeted_draw";

export interface UnoCard {
  id: string;
  color: CardColor;
  type: CardType;
  value?: number;
}

export interface Player {
  id: string;
  name: string;
  cardCount: number;
  isHost: boolean;
  isConnected: boolean;
  isEliminated: boolean;
  calledUno: boolean;
}

export interface PlayerPrivateState {
  hand: UnoCard[];
}

export interface GameSettings {
  enablePlus6: boolean;
  enablePlus10: boolean;
  enableSkipAll: boolean;
  enableTargetedDraw: boolean;
  drawCap: number;
  turnTimer: number;
}

export interface GameState {
  gameId: string;
  phase: "lobby" | "playing" | "finished";
  players: Player[];
  currentTurn: string;
  direction: 1 | -1;
  discardPile: UnoCard[];
  drawStackTotal: number;
  topCard: UnoCard | null;
  pendingColor: CardColor | null;
  winner: string | null;
  loser: string | null;
  turnTimeRemaining: number;
  settings: GameSettings;
  lastAction: string | null;
}

export interface ChatMessage {
  id: string;
  playerId: string;
  playerName: string;
  message: string;
  timestamp: number;
}

export interface LeaderboardEntry {
  playerName: string;
  wins: number;
  gamesPlayed: number;
  eliminations: number;
}

export type ClientMessage =
  | { type: "create_game"; playerName: string }
  | { type: "join_game"; gameId: string; playerName: string }
  | { type: "start_game" }
  | { type: "play_card"; cardId: string; chosenColor?: CardColor; targetPlayerId?: string }
  | { type: "draw_card" }
  | { type: "call_uno" }
  | { type: "catch_uno"; targetPlayerId: string }
  | { type: "update_settings"; settings: Partial<GameSettings> }
  | { type: "leave_game" }
  | { type: "chat_message"; message: string }
  | { type: "get_leaderboard" };

export type ServerMessage =
  | { type: "game_created"; gameId: string; playerId: string }
  | { type: "game_joined"; gameId: string; playerId: string }
  | { type: "game_left" }
  | { type: "game_state"; state: GameState }
  | { type: "hand_update"; hand: UnoCard[] }
  | { type: "error"; message: string }
  | { type: "game_over"; winner: string; loser: string | null; reason: string; leaderboard: LeaderboardEntry[] }
  | { type: "action_log"; message: string; playerName?: string }
  | { type: "uno_alert"; playerId: string; playerName: string }
  | { type: "draw_stack_warning"; total: number }
  | { type: "color_prompt" }
  | { type: "target_prompt"; reason: string }
  | { type: "swap_prompt" }
  | { type: "chat_broadcast"; chat: ChatMessage }
  | { type: "leaderboard"; entries: LeaderboardEntry[] }
  | { type: "playable_cards"; cardIds: string[] };

export const insertUserSchema = z.object({
  username: z.string(),
  password: z.string(),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = { id: string; username: string; password: string };

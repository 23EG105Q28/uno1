import type { Express } from "express";
import { type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { randomUUID } from "crypto";
import type { ClientMessage, ServerMessage, ChatMessage } from "@shared/schema";
import {
  initEngine,
  createGame,
  joinGame,
  leaveGame,
  startGame,
  playCard,
  playerDrawCard,
  callUno,
  catchUno,
  updateSettings,
  handleDisconnect,
  getGameForPlayer,
  getLeaderboard,
} from "./gameEngine";

const clients = new Map<string, WebSocket>();
const wsPlayerMap = new Map<WebSocket, string>();
const gameMembers = new Map<string, Set<string>>();

function broadcast(gameId: string, msg: ServerMessage, excludeId?: string) {
  const data = JSON.stringify(msg);
  const members = gameMembers.get(gameId);
  if (!members) return;
  for (const pid of members) {
    if (pid === excludeId) continue;
    const ws = clients.get(pid);
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(data);
    }
  }
}

function sendTo(playerId: string, msg: ServerMessage) {
  const ws = clients.get(playerId);
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  initEngine(broadcast, sendTo);

  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });

  wss.on("connection", (ws) => {
    const playerId = randomUUID();
    clients.set(playerId, ws);
    wsPlayerMap.set(ws, playerId);

    ws.on("message", (raw) => {
      try {
        const msg: ClientMessage = JSON.parse(raw.toString());
        const pid = wsPlayerMap.get(ws);
        if (!pid) return;

        switch (msg.type) {
          case "create_game": {
            const gameId = createGame(pid, msg.playerName);
            console.log(`[create_game] Player ${pid} (${msg.playerName}) created game ${gameId}`);
            if (!gameMembers.has(gameId)) gameMembers.set(gameId, new Set());
            gameMembers.get(gameId)!.add(pid);
            sendTo(pid, { type: "game_created", gameId, playerId: pid });
            const game = getGameForPlayer(pid);
            if (game) {
              sendTo(pid, {
                type: "game_state",
                state: {
                  gameId: game.gameId,
                  phase: game.phase,
                  players: game.players.map(p => ({
                    id: p.id,
                    name: p.name,
                    cardCount: p.hand.length,
                    isHost: p.isHost,
                    isConnected: p.isConnected,
                    isEliminated: p.isEliminated,
                    calledUno: p.calledUno,
                  })),
                  currentTurn: "",
                  direction: 1,
                  discardPile: [],
                  drawStackTotal: 0,
                  topCard: null,
                  pendingColor: null,
                  winner: null,
                  loser: null,
                  turnTimeRemaining: game.settings.turnTimer,
                  settings: game.settings,
                  lastAction: null,
                },
              });
            }
            break;
          }

          case "join_game": {
            const joinId = msg.gameId.trim().toUpperCase();
            console.log(`[join_game] Player ${pid} attempting to join game ${joinId}`);
            if (!gameMembers.has(joinId)) gameMembers.set(joinId, new Set());
            gameMembers.get(joinId)!.add(pid);
            const err = joinGame(pid, joinId, msg.playerName);
            if (err) {
              console.log(`[join_game] Failed: ${err}`);
              gameMembers.get(joinId)!.delete(pid);
              sendTo(pid, { type: "error", message: err });
            } else {
              console.log(`[join_game] Success: ${pid} joined ${joinId}`);
              sendTo(pid, { type: "game_joined", gameId: joinId, playerId: pid });
            }
            break;
          }

          case "start_game": {
            const err = startGame(pid);
            if (err) sendTo(pid, { type: "error", message: err });
            break;
          }

          case "play_card": {
            const err = playCard(pid, msg.cardId, msg.chosenColor, msg.targetPlayerId);
            if (err) sendTo(pid, { type: "error", message: err });
            break;
          }

          case "draw_card": {
            const err = playerDrawCard(pid);
            if (err) sendTo(pid, { type: "error", message: err });
            break;
          }

          case "call_uno": {
            const err = callUno(pid);
            if (err) sendTo(pid, { type: "error", message: err });
            break;
          }

          case "catch_uno": {
            const err = catchUno(pid, msg.targetPlayerId);
            if (err) sendTo(pid, { type: "error", message: err });
            break;
          }

          case "update_settings": {
            const err = updateSettings(pid, msg.settings);
            if (err) sendTo(pid, { type: "error", message: err });
            break;
          }

          case "leave_game": {
            const result = leaveGame(pid);
            if (result) {
              const members = gameMembers.get(result.gameId);
              if (members) {
                members.delete(pid);
                if (members.size === 0) gameMembers.delete(result.gameId);
              }
            }
            sendTo(pid, { type: "game_left" });
            break;
          }

          case "chat_message": {
            const chatGame = getGameForPlayer(pid);
            if (!chatGame) break;
            const chatPlayer = chatGame.players.find((p: any) => p.id === pid);
            if (!chatPlayer) break;
            const text = msg.message.trim().slice(0, 200);
            if (!text) break;
            const chat: ChatMessage = {
              id: randomUUID(),
              playerId: pid,
              playerName: chatPlayer.name,
              message: text,
              timestamp: Date.now(),
            };
            broadcast(chatGame.gameId, { type: "chat_broadcast", chat });
            break;
          }

          case "get_leaderboard": {
            sendTo(pid, { type: "leaderboard", entries: getLeaderboard() });
            break;
          }
        }
      } catch (e) {
        console.error("WS message error:", e);
      }
    });

    ws.on("close", () => {
      const pid = wsPlayerMap.get(ws);
      if (pid) {
        const game = getGameForPlayer(pid);
        if (game) {
          const members = gameMembers.get(game.gameId);
          if (members) {
            members.delete(pid);
            if (members.size === 0) gameMembers.delete(game.gameId);
          }
        }
        handleDisconnect(pid);
        clients.delete(pid);
        wsPlayerMap.delete(ws);
      }
    });
  });

  return httpServer;
}

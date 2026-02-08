import { useCallback, useEffect, useRef, useState } from "react";
import type { ClientMessage, ServerMessage, GameState, UnoCard, ChatMessage, LeaderboardEntry } from "@shared/schema";

interface UseWebSocketReturn {
  connected: boolean;
  gameState: GameState | null;
  hand: UnoCard[];
  playerId: string | null;
  gameId: string | null;
  actionLog: string[];
  error: string | null;
  colorPrompt: boolean;
  targetPrompt: string | null;
  swapPrompt: boolean;
  unoAlert: { playerId: string; playerName: string } | null;
  chatMessages: ChatMessage[];
  playableCardIds: string[];
  leaderboard: LeaderboardEntry[];
  send: (msg: ClientMessage) => void;
  clearError: () => void;
  clearColorPrompt: () => void;
  clearTargetPrompt: () => void;
  clearSwapPrompt: () => void;
  clearUnoAlert: () => void;
}

export function useGameWebSocket(): UseWebSocketReturn {
  const wsRef = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [hand, setHand] = useState<UnoCard[]>([]);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [gameId, setGameId] = useState<string | null>(null);
  const [actionLog, setActionLog] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [colorPrompt, setColorPrompt] = useState(false);
  const [targetPrompt, setTargetPrompt] = useState<string | null>(null);
  const [swapPrompt, setSwapPrompt] = useState(false);
  const [unoAlert, setUnoAlert] = useState<{ playerId: string; playerName: string } | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [playableCardIds, setPlayableCardIds] = useState<string[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);

    ws.onopen = () => {
      setConnected(true);
      setError(null);
    };

    ws.onclose = () => {
      setConnected(false);
      reconnectTimeoutRef.current = setTimeout(connect, 2000);
    };

    ws.onerror = () => {
      setError("Connection lost. Reconnecting...");
    };

    ws.onmessage = (event) => {
      const msg: ServerMessage = JSON.parse(event.data);

      switch (msg.type) {
        case "game_created":
          setGameId(msg.gameId);
          setPlayerId(msg.playerId);
          break;
        case "game_joined":
          setGameId(msg.gameId);
          setPlayerId(msg.playerId);
          break;
        case "game_state":
          setGameState(msg.state);
          break;
        case "hand_update":
          setHand(msg.hand);
          break;
        case "error":
          setError(msg.message);
          setTimeout(() => setError(null), 4000);
          break;
        case "game_over":
          setActionLog((prev) => [...prev, `Game Over! ${msg.reason}`].slice(-50));
          if (msg.leaderboard) {
            setLeaderboard(msg.leaderboard);
          }
          break;
        case "action_log":
          setActionLog((prev) => [...prev, msg.message].slice(-50));
          break;
        case "uno_alert":
          setUnoAlert({ playerId: msg.playerId, playerName: msg.playerName });
          setTimeout(() => setUnoAlert(null), 4000);
          break;
        case "draw_stack_warning":
          setActionLog((prev) => [...prev, `Draw stack is now ${msg.total}!`].slice(-50));
          break;
        case "color_prompt":
          setColorPrompt(true);
          break;
        case "target_prompt":
          setTargetPrompt(msg.reason);
          break;
        case "swap_prompt":
          setSwapPrompt(true);
          break;
        case "game_left":
          setGameId(null);
          setGameState(null);
          setHand([]);
          setActionLog([]);
          setColorPrompt(false);
          setTargetPrompt(null);
          setSwapPrompt(false);
          setUnoAlert(null);
          setChatMessages([]);
          setPlayableCardIds([]);
          break;
        case "chat_broadcast":
          setChatMessages((prev) => [...prev, msg.chat].slice(-100));
          break;
        case "playable_cards":
          setPlayableCardIds(msg.cardIds);
          break;
        case "leaderboard":
          setLeaderboard(msg.entries);
          break;
      }
    };

    wsRef.current = ws;
  }, []);

  useEffect(() => {
    connect();
    return () => {
      clearTimeout(reconnectTimeoutRef.current);
      wsRef.current?.close();
    };
  }, [connect]);

  const send = useCallback((msg: ClientMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  return {
    connected,
    gameState,
    hand,
    playerId,
    gameId,
    actionLog,
    error,
    colorPrompt,
    targetPrompt,
    swapPrompt,
    unoAlert,
    chatMessages,
    playableCardIds,
    leaderboard,
    send,
    clearError: () => setError(null),
    clearColorPrompt: () => setColorPrompt(false),
    clearTargetPrompt: () => setTargetPrompt(null),
    clearSwapPrompt: () => setSwapPrompt(false),
    clearUnoAlert: () => setUnoAlert(null),
  };
}

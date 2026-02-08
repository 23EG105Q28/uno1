import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useGameWebSocket } from "@/lib/useWebSocket";
import { Landing } from "@/pages/Landing";
import { Lobby } from "@/pages/Lobby";
import { GameBoard } from "@/pages/GameBoard";
import type { CardColor } from "@shared/schema";
import { useState, useCallback, useRef } from "react";

function Game() {
  const {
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
    clearError,
    clearColorPrompt,
    clearTargetPrompt,
    clearSwapPrompt,
    clearUnoAlert,
  } = useGameWebSocket();

  const pendingCardRef = useRef<string | null>(null);
  const pendingColorRef = useRef<CardColor | null>(null);

  const handleCreateGame = useCallback(
    (playerName: string) => {
      send({ type: "create_game", playerName });
    },
    [send]
  );

  const handleJoinGame = useCallback(
    (playerName: string, code: string) => {
      send({ type: "join_game", gameId: code, playerName });
    },
    [send]
  );

  const handleStartGame = useCallback(() => {
    send({ type: "start_game" });
  }, [send]);

  const handlePlayCard = useCallback(
    (cardId: string, chosenColor?: CardColor, targetPlayerId?: string) => {
      pendingCardRef.current = cardId;
      if (chosenColor) pendingColorRef.current = chosenColor;
      send({
        type: "play_card",
        cardId,
        chosenColor: chosenColor || pendingColorRef.current || undefined,
        targetPlayerId,
      });
    },
    [send]
  );

  const handleDrawCard = useCallback(() => {
    send({ type: "draw_card" });
  }, [send]);

  const handleCallUno = useCallback(() => {
    send({ type: "call_uno" });
  }, [send]);

  const handleCatchUno = useCallback(
    (targetPlayerId: string) => {
      send({ type: "catch_uno", targetPlayerId });
    },
    [send]
  );

  const handleColorSelect = useCallback(
    (color: CardColor) => {
      clearColorPrompt();
      pendingColorRef.current = color;
      if (pendingCardRef.current) {
        send({
          type: "play_card",
          cardId: pendingCardRef.current,
          chosenColor: color,
        });
      }
    },
    [clearColorPrompt, send]
  );

  const handleTargetSelect = useCallback(
    (targetId: string) => {
      clearTargetPrompt();
      clearSwapPrompt();
      if (pendingCardRef.current) {
        send({
          type: "play_card",
          cardId: pendingCardRef.current,
          chosenColor: pendingColorRef.current || undefined,
          targetPlayerId: targetId,
        });
        pendingCardRef.current = null;
        pendingColorRef.current = null;
      }
    },
    [clearTargetPrompt, clearSwapPrompt, send]
  );

  const handleLeaveGame = useCallback(() => {
    send({ type: "leave_game" });
  }, [send]);

  const handleSendChat = useCallback(
    (message: string) => {
      send({ type: "chat_message", message });
    },
    [send]
  );

  const handleRequestLeaderboard = useCallback(() => {
    send({ type: "get_leaderboard" });
  }, [send]);

  const handleUpdateSettings = useCallback(
    (settings: any) => {
      send({ type: "update_settings", settings });
    },
    [send]
  );

  if (!gameId || !gameState) {
    return (
      <Landing
        onCreateGame={handleCreateGame}
        onJoinGame={handleJoinGame}
        connected={connected}
        error={error}
        leaderboard={leaderboard}
        onRequestLeaderboard={handleRequestLeaderboard}
      />
    );
  }

  if (gameState.phase === "lobby") {
    return (
      <Lobby
        gameState={gameState}
        myId={playerId}
        onStartGame={handleStartGame}
        onUpdateSettings={handleUpdateSettings}
        onLeaveGame={handleLeaveGame}
      />
    );
  }

  return (
    <GameBoard
      gameState={gameState}
      hand={hand}
      myId={playerId}
      actionLog={actionLog}
      colorPrompt={colorPrompt}
      targetPrompt={targetPrompt}
      swapPrompt={swapPrompt}
      unoAlert={unoAlert}
      chatMessages={chatMessages}
      playableCardIds={playableCardIds}
      leaderboard={leaderboard}
      onPlayCard={handlePlayCard}
      onDrawCard={handleDrawCard}
      onCallUno={handleCallUno}
      onCatchUno={handleCatchUno}
      onColorSelect={handleColorSelect}
      onTargetSelect={handleTargetSelect}
      clearColorPrompt={clearColorPrompt}
      clearTargetPrompt={clearTargetPrompt}
      clearSwapPrompt={clearSwapPrompt}
      onLeaveGame={handleLeaveGame}
      onSendChat={handleSendChat}
    />
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Game />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

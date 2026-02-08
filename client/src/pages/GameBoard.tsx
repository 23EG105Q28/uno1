import { useState, useMemo, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { GameState, UnoCard, CardColor, ChatMessage, LeaderboardEntry } from "@shared/schema";
import { UnoCardComponent, DiscardPile, DrawPile } from "@/components/UnoCard";
import { PlayerRing, PlayerDisplay } from "@/components/PlayerDisplay";
import { ColorPicker } from "@/components/ColorPicker";
import { TargetPicker } from "@/components/TargetPicker";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowUp,
  ArrowDown,
  AlertTriangle,
  Layers,
  Timer,
  Trophy,
  Skull,
  MessageCircle,
  LogOut,
  Send,
  X,
  Lightbulb,
  Medal,
  Crown,
} from "lucide-react";

interface GameBoardProps {
  gameState: GameState;
  hand: UnoCard[];
  myId: string | null;
  actionLog: string[];
  colorPrompt: boolean;
  targetPrompt: string | null;
  swapPrompt: boolean;
  unoAlert: { playerId: string; playerName: string } | null;
  chatMessages: ChatMessage[];
  playableCardIds: string[];
  leaderboard: LeaderboardEntry[];
  onPlayCard: (cardId: string, color?: CardColor, targetId?: string) => void;
  onDrawCard: () => void;
  onCallUno: () => void;
  onCatchUno: (playerId: string) => void;
  onColorSelect: (color: CardColor) => void;
  onTargetSelect: (playerId: string) => void;
  clearColorPrompt: () => void;
  clearTargetPrompt: () => void;
  clearSwapPrompt: () => void;
  onLeaveGame: () => void;
  onSendChat: (message: string) => void;
}

export function GameBoard({
  gameState,
  hand,
  myId,
  actionLog,
  colorPrompt,
  targetPrompt,
  swapPrompt,
  unoAlert,
  chatMessages,
  playableCardIds,
  leaderboard,
  onPlayCard,
  onDrawCard,
  onCallUno,
  onCatchUno,
  onColorSelect,
  onTargetSelect,
  onLeaveGame,
  onSendChat,
}: GameBoardProps) {
  const [showChat, setShowChat] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [showRecommendations, setShowRecommendations] = useState(true);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [unreadChats, setUnreadChats] = useState(0);
  const prevChatCountRef = useRef(0);

  const isMyTurn = gameState.currentTurn === myId;
  const me = gameState.players.find((p) => p.id === myId);
  const currentPlayer = gameState.players.find((p) => p.id === gameState.currentTurn);
  const showUnoButton = me && hand.length === 2 && isMyTurn;

  useEffect(() => {
    if (showChat) {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
      setUnreadChats(0);
      prevChatCountRef.current = chatMessages.length;
    }
  }, [chatMessages, showChat]);

  useEffect(() => {
    const delta = chatMessages.length - prevChatCountRef.current;
    if (!showChat && delta > 0) {
      setUnreadChats((prev) => prev + delta);
    }
    prevChatCountRef.current = chatMessages.length;
  }, [chatMessages.length]);

  const sortedHand = useMemo(() => {
    const colorOrder: Record<string, number> = { red: 0, blue: 1, green: 2, yellow: 3, wild: 4 };
    return [...hand].sort((a, b) => {
      const colorDiff = (colorOrder[a.color] ?? 5) - (colorOrder[b.color] ?? 5);
      if (colorDiff !== 0) return colorDiff;
      if (a.type === "number" && b.type === "number") return (a.value ?? 0) - (b.value ?? 0);
      return a.type.localeCompare(b.type);
    });
  }, [hand]);

  const playableSet = useMemo(() => new Set(playableCardIds), [playableCardIds]);

  const handleCardClick = (card: UnoCard) => {
    if (!isMyTurn) return;
    onPlayCard(card.id);
  };

  const handleSendChat = () => {
    const text = chatInput.trim();
    if (!text) return;
    onSendChat(text);
    setChatInput("");
  };

  if (gameState.phase === "finished") {
    const winner = gameState.players.find((p) => p.id === gameState.winner);
    const loser = gameState.players.find((p) => p.id === gameState.loser);
    const rankIcon = (i: number) => {
      if (i === 0) return <Crown className="w-4 h-4 text-yellow-500" />;
      if (i === 1) return <Medal className="w-4 h-4 text-gray-400" />;
      if (i === 2) return <Medal className="w-4 h-4 text-amber-600" />;
      return <span className="w-4 text-center text-xs text-muted-foreground">{i + 1}</span>;
    };

    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center space-y-6 w-full max-w-md"
        >
          {gameState.winner === myId ? (
            <>
              <motion.div
                animate={{ rotate: [0, 5, -5, 0] }}
                transition={{ repeat: Infinity, duration: 2 }}
              >
                <Trophy className="w-20 h-20 text-yellow-500 mx-auto" />
              </motion.div>
              <h1 className="text-4xl font-black" data-testid="text-win">You Win!</h1>
              <p className="text-muted-foreground">No mercy was shown.</p>
            </>
          ) : gameState.loser === myId ? (
            <>
              <Skull className="w-20 h-20 text-destructive mx-auto" />
              <h1 className="text-4xl font-black text-destructive" data-testid="text-eliminated">Eliminated!</h1>
              <p className="text-muted-foreground">
                You had 25+ cards. Total destruction.
              </p>
            </>
          ) : (
            <>
              <Trophy className="w-20 h-20 text-yellow-500 mx-auto" />
              <h1 className="text-4xl font-black" data-testid="text-winner">{winner?.name} Wins!</h1>
              {loser && (
                <p className="text-muted-foreground">
                  {loser.name} was eliminated.
                </p>
              )}
            </>
          )}

          {leaderboard.length > 0 && (
            <div className="mt-4 border rounded-md overflow-hidden" data-testid="game-over-leaderboard">
              <div className="px-3 py-2 bg-muted/50 border-b">
                <h2 className="text-sm font-bold flex items-center justify-center gap-2">
                  <Trophy className="w-4 h-4 text-yellow-500" />
                  Leaderboard
                </h2>
              </div>
              <div className="divide-y">
                {leaderboard.slice(0, 10).map((entry, i) => (
                  <div
                    key={entry.playerName}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2 text-sm",
                      gameState.players.some(p => p.name === entry.playerName) && "bg-muted/30"
                    )}
                    data-testid={`leaderboard-row-${i}`}
                  >
                    <span className="flex items-center justify-center w-5">{rankIcon(i)}</span>
                    <span className="flex-1 text-left font-medium truncate">
                      {entry.playerName}
                      {gameState.players.some(p => p.name === entry.playerName && p.id === gameState.winner) && (
                        <Badge variant="outline" className="ml-2 text-[10px] text-yellow-500 border-yellow-500/30">
                          Winner
                        </Badge>
                      )}
                    </span>
                    <span className="text-muted-foreground text-xs">{entry.wins}W / {entry.gamesPlayed}G</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Button
            variant="outline"
            onClick={onLeaveGame}
            className="gap-2"
            data-testid="button-leave-finished"
          >
            <LogOut className="w-4 h-4" />
            Back to Menu
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-background flex flex-col overflow-hidden">
      <header className="flex items-center justify-between gap-2 px-3 py-2 border-b flex-shrink-0 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold">
            <span className="text-red-500">U</span>
            <span className="text-blue-500">N</span>
            <span className="text-green-500">O</span>
          </span>
          <Badge variant="outline" className="text-[10px] font-mono">
            {gameState.gameId}
          </Badge>
        </div>

        <div className="flex items-center gap-3">
          {gameState.direction === 1 ? (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <ArrowDown className="w-3 h-3" /> Clockwise
            </span>
          ) : (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <ArrowUp className="w-3 h-3" /> Counter-CW
            </span>
          )}

          {gameState.drawStackTotal > 0 && (
            <Badge variant="destructive" className="text-xs gap-1" data-testid="badge-draw-stack">
              <Layers className="w-3 h-3" />
              Stack: {gameState.drawStackTotal}
            </Badge>
          )}

          <Badge variant="outline" className="text-xs gap-1" data-testid="badge-timer">
            <Timer className="w-3 h-3" />
            {gameState.turnTimeRemaining}s
          </Badge>

          <Button
            variant={showRecommendations ? "default" : "ghost"}
            size="icon"
            onClick={() => setShowRecommendations(!showRecommendations)}
            title="Toggle card recommendations"
            data-testid="button-toggle-recommendations"
          >
            <Lightbulb className="w-4 h-4" />
          </Button>

          <div className="relative">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => { setShowChat(!showChat); setShowLog(false); setUnreadChats(0); }}
              data-testid="button-toggle-chat"
            >
              <MessageCircle className="w-4 h-4" />
            </Button>
            {unreadChats > 0 && !showChat && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[9px] rounded-full flex items-center justify-center font-bold">
                {unreadChats > 9 ? "9+" : unreadChats}
              </span>
            )}
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => { setShowLog(!showLog); setShowChat(false); }}
            data-testid="button-toggle-log"
          >
            <Layers className="w-4 h-4" />
          </Button>

          {!confirmLeave ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setConfirmLeave(true)}
              data-testid="button-exit-game"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          ) : (
            <div className="flex items-center gap-1">
              <Button
                variant="destructive"
                size="sm"
                onClick={() => { setConfirmLeave(false); onLeaveGame(); }}
                data-testid="button-confirm-leave"
              >
                Leave
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmLeave(false)}
                data-testid="button-cancel-leave"
              >
                Stay
              </Button>
            </div>
          )}
        </div>
      </header>

      <div className="flex-1 flex flex-col overflow-hidden relative">
        <AnimatePresence>
          {showLog && (
            <motion.div
              initial={{ opacity: 0, x: 300 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 300 }}
              className="absolute right-0 top-0 bottom-0 w-72 bg-card border-l z-30 flex flex-col"
            >
              <div className="p-3 border-b font-medium text-sm flex items-center justify-between gap-1">
                <span>Game Log</span>
                <Button variant="ghost" size="icon" onClick={() => setShowLog(false)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
                {actionLog.map((msg, i) => (
                  <div key={i} className="text-xs text-muted-foreground">
                    {msg}
                  </div>
                ))}
                {actionLog.length === 0 && (
                  <div className="text-xs text-muted-foreground text-center py-4">
                    No actions yet
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showChat && (
            <motion.div
              initial={{ opacity: 0, x: 300 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 300 }}
              className="absolute right-0 top-0 bottom-0 w-72 bg-card border-l z-30 flex flex-col"
            >
              <div className="p-3 border-b font-medium text-sm flex items-center justify-between gap-1">
                <span>Chat</span>
                <Button variant="ghost" size="icon" onClick={() => setShowChat(false)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {chatMessages.map((chat) => (
                  <div key={chat.id} className="text-xs" data-testid={`chat-message-${chat.id}`}>
                    <span className={cn(
                      "font-bold",
                      chat.playerId === myId ? "text-primary" : "text-foreground"
                    )}>
                      {chat.playerName}:
                    </span>{" "}
                    <span className="text-muted-foreground">{chat.message}</span>
                  </div>
                ))}
                {chatMessages.length === 0 && (
                  <div className="text-xs text-muted-foreground text-center py-4">
                    No messages yet. Say hi!
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
              <div className="p-2 border-t flex gap-2">
                <Input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Type a message..."
                  maxLength={200}
                  className="text-xs"
                  data-testid="input-chat-message"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSendChat();
                  }}
                />
                <Button
                  size="icon"
                  onClick={handleSendChat}
                  disabled={!chatInput.trim()}
                  data-testid="button-send-chat"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {unoAlert && (
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              className="absolute top-4 left-1/2 -translate-x-1/2 z-40"
            >
              <Badge className="text-lg px-4 py-2 bg-yellow-500 text-black border-yellow-400 gap-2">
                <AlertTriangle className="w-5 h-5" />
                {unoAlert.playerName} has UNO!
              </Badge>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex-shrink-0 py-3 px-2 overflow-x-auto">
          <PlayerRing
            players={gameState.players}
            currentTurn={gameState.currentTurn}
            myId={myId}
            direction={gameState.direction}
            onCatchUno={onCatchUno}
          />
        </div>

        <div className="flex-1 flex items-center justify-center gap-6 px-4">
          <DrawPile
            onClick={onDrawCard}
            disabled={!isMyTurn}
            suggested={isMyTurn && showRecommendations && playableCardIds.length === 0}
          />

          <div className="flex flex-col items-center gap-2">
            <DiscardPile
              card={gameState.topCard}
              pendingColor={gameState.pendingColor}
            />
            {currentPlayer && (
              <motion.div
                key={currentPlayer.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center"
                data-testid="text-current-turn"
              >
                {isMyTurn ? (
                  <motion.div
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                    className="text-sm font-bold text-primary"
                  >
                    Your turn!
                  </motion.div>
                ) : (
                  <div className="text-xs text-muted-foreground">
                    {currentPlayer.name}'s turn
                  </div>
                )}
              </motion.div>
            )}
          </div>
        </div>

        {me && (
          <div className={cn(
            "flex-shrink-0 border-t px-2 py-2 flex items-center gap-2 transition-colors duration-300",
            isMyTurn ? "bg-primary/5 border-primary/30" : "bg-card/50"
          )}>
            <PlayerDisplay
              player={me}
              isCurrentTurn={isMyTurn}
              isYou={true}
              direction={gameState.direction}
            />
            {isMyTurn && showRecommendations && playableCardIds.length > 0 && (
              <div className="flex items-center gap-1 ml-auto">
                <Lightbulb className="w-3.5 h-3.5 text-yellow-500" />
                <span className="text-[10px] text-muted-foreground">
                  {playableCardIds.length} playable {playableCardIds.length === 1 ? "card" : "cards"}
                </span>
              </div>
            )}
            {isMyTurn && playableCardIds.length === 0 && (
              <div className="flex items-center gap-1 ml-auto">
                <span className="text-[10px] text-muted-foreground">
                  No playable cards - draw!
                </span>
              </div>
            )}
          </div>
        )}

        <div className={cn(
          "flex-shrink-0 border-t relative transition-colors duration-300",
          isMyTurn ? "bg-card/50" : "bg-card/30"
        )}>
          <div className="flex items-center gap-1">
            {showUnoButton && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="flex-shrink-0 pl-2"
              >
                <Button
                  onClick={onCallUno}
                  className="bg-yellow-500 text-black font-bold gap-1"
                  size="sm"
                  data-testid="button-call-uno"
                >
                  <AlertTriangle className="w-4 h-4" />
                  UNO!
                </Button>
              </motion.div>
            )}

            <div
              className="flex-1 overflow-x-auto py-3 px-2"
              data-testid="player-hand"
            >
              <div className="flex gap-1 justify-center min-w-min">
                {sortedHand.map((card) => {
                  const isPlayable = isMyTurn && showRecommendations && playableSet.has(card.id);
                  const isUnplayable = isMyTurn && showRecommendations && !playableSet.has(card.id) && playableCardIds.length > 0;
                  return (
                    <UnoCardComponent
                      key={card.id}
                      card={card}
                      size="md"
                      onClick={() => handleCardClick(card)}
                      disabled={!isMyTurn}
                      recommended={isPlayable}
                      dimmed={isUnplayable}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      <ColorPicker
        open={colorPrompt}
        onSelect={onColorSelect}
      />

      <TargetPicker
        open={targetPrompt !== null || swapPrompt}
        players={gameState.players}
        myId={myId}
        reason={swapPrompt ? "swap" : targetPrompt || "target"}
        onSelect={onTargetSelect}
      />
    </div>
  );
}

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
import type { LeaderboardEntry } from "@shared/schema";
import {
  Flame,
  Users,
  Zap,
  Layers,
  ArrowRight,
  Trophy,
  Medal,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface LandingProps {
  onCreateGame: (name: string) => void;
  onJoinGame: (name: string, gameId: string) => void;
  connected: boolean;
  error: string | null;
  leaderboard: LeaderboardEntry[];
  onRequestLeaderboard: () => void;
}

export function Landing({ onCreateGame, onJoinGame, connected, error, leaderboard, onRequestLeaderboard }: LandingProps) {
  const [playerName, setPlayerName] = useState("");
  const [gameCode, setGameCode] = useState("");
  const [mode, setMode] = useState<"menu" | "create" | "join">("menu");
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  useEffect(() => {
    if (connected) {
      onRequestLeaderboard();
    }
  }, [connected]);

  const handleCreate = () => {
    if (playerName.trim().length < 1) return;
    onCreateGame(playerName.trim());
  };

  const handleJoin = () => {
    if (playerName.trim().length < 1 || gameCode.trim().length < 1) return;
    onJoinGame(playerName.trim(), gameCode.trim().toUpperCase());
  };

  const toggleLeaderboard = () => {
    if (!showLeaderboard) {
      onRequestLeaderboard();
    }
    setShowLeaderboard(!showLeaderboard);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-32 h-32 bg-red-500/5 rounded-full blur-3xl" />
        <div className="absolute top-40 right-20 w-40 h-40 bg-blue-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-20 left-1/3 w-36 h-36 bg-green-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-40 right-10 w-28 h-28 bg-yellow-500/5 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center mb-8 relative z-10"
      >
        <div className="flex items-center justify-center gap-3 mb-3">
          <motion.div
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
          >
            <Flame className="w-10 h-10 text-red-500" />
          </motion.div>
          <h1 className="text-5xl md:text-6xl font-black tracking-tight">
            <span className="text-red-500">U</span>
            <span className="text-blue-500">N</span>
            <span className="text-green-500">O</span>
          </h1>
          <motion.div
            animate={{ rotate: [0, -10, 10, 0] }}
            transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
          >
            <Zap className="w-10 h-10 text-yellow-500" />
          </motion.div>
        </div>
        <Badge variant="outline" className="text-base px-4 py-1 font-bold tracking-wider">
          NO MERCY
        </Badge>
        <p className="text-muted-foreground text-sm mt-3 max-w-xs mx-auto">
          The brutal card game. Stack draws. Show no mercy.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="w-full max-w-sm relative z-10"
      >
        {error && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mb-4 p-3 rounded-md bg-destructive/10 border border-destructive/20 text-destructive text-sm text-center"
            data-testid="text-error"
          >
            {error}
          </motion.div>
        )}

        {mode === "menu" && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg text-center">Enter Your Name</CardTitle>
              <CardDescription className="text-center">
                Pick a name to play with friends
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                placeholder="Your name"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                maxLength={16}
                data-testid="input-player-name"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && playerName.trim()) setMode("create");
                }}
              />

              <div className="flex flex-col gap-2">
                <Button
                  onClick={() => {
                    if (playerName.trim()) {
                      setMode("create");
                      handleCreate();
                    }
                  }}
                  disabled={!playerName.trim() || !connected}
                  className="w-full gap-2"
                  data-testid="button-create-game"
                >
                  <Users className="w-4 h-4" />
                  Create Game
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    if (playerName.trim()) setMode("join");
                  }}
                  disabled={!playerName.trim() || !connected}
                  className="w-full gap-2"
                  data-testid="button-join-game"
                >
                  <ArrowRight className="w-4 h-4" />
                  Join Game
                </Button>
              </div>

              {!connected && (
                <p className="text-xs text-muted-foreground text-center">
                  Connecting to server...
                </p>
              )}
            </CardContent>
          </Card>
        )}

        {mode === "join" && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg text-center">Join Game</CardTitle>
              <CardDescription className="text-center">
                Enter the game code from the host
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                placeholder="Game Code (e.g. ABC123)"
                value={gameCode}
                onChange={(e) => setGameCode(e.target.value.toUpperCase())}
                maxLength={6}
                className="text-center text-lg font-mono tracking-widest"
                data-testid="input-game-code"
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleJoin();
                }}
              />
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setMode("menu")}
                  className="flex-1"
                  data-testid="button-back"
                >
                  Back
                </Button>
                <Button
                  onClick={handleJoin}
                  disabled={!gameCode.trim() || !connected}
                  className="flex-1 gap-2"
                  data-testid="button-join-submit"
                >
                  <ArrowRight className="w-4 h-4" />
                  Join
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="mt-8 flex flex-wrap justify-center gap-4 text-xs text-muted-foreground relative z-10"
      >
        <span className="flex items-center gap-1">
          <Users className="w-3 h-3" /> 2-20 Players
        </span>
        <span className="flex items-center gap-1">
          <Layers className="w-3 h-3" /> Draw Stacking
        </span>
        <span className="flex items-center gap-1">
          <Flame className="w-3 h-3" /> +10 Cards
        </span>
        <span className="flex items-center gap-1">
          <Zap className="w-3 h-3" /> No Mercy Rules
        </span>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.0 }}
        className="mt-6 w-full max-w-sm relative z-10"
      >
        <Button
          variant="ghost"
          onClick={toggleLeaderboard}
          className="w-full gap-2 text-muted-foreground"
          data-testid="button-toggle-leaderboard"
        >
          <Trophy className="w-4 h-4 text-yellow-500" />
          Leaderboard
          {showLeaderboard ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </Button>

        <AnimatePresence>
          {showLeaderboard && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <Card className="mt-2">
                <CardContent className="pt-4">
                  {leaderboard.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No games played yet. Be the first!
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {leaderboard.map((entry, i) => (
                        <div
                          key={entry.playerName}
                          className="flex items-center gap-3 py-1.5"
                          data-testid={`leaderboard-entry-${i}`}
                        >
                          <div className="w-6 text-center flex-shrink-0">
                            {i === 0 ? (
                              <Trophy className="w-4 h-4 text-yellow-500 mx-auto" />
                            ) : i === 1 ? (
                              <Medal className="w-4 h-4 text-gray-400 mx-auto" />
                            ) : i === 2 ? (
                              <Medal className="w-4 h-4 text-amber-600 mx-auto" />
                            ) : (
                              <span className="text-xs text-muted-foreground">{i + 1}</span>
                            )}
                          </div>
                          <span className="text-sm font-medium flex-1 truncate">{entry.playerName}</span>
                          <div className="flex items-center gap-3 flex-shrink-0">
                            <span className="text-xs text-muted-foreground">{entry.gamesPlayed} games</span>
                            <Badge variant="outline" className="text-[10px]">
                              {entry.wins}W
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

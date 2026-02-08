import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { GameState, GameSettings } from "@shared/schema";
import { motion, AnimatePresence } from "framer-motion";
import {
  Copy,
  Crown,
  Users,
  Wifi,
  WifiOff,
  Play,
  Settings,
  Flame,
  Zap,
  SkipForward,
  Target,
  LogOut,
} from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

interface LobbyProps {
  gameState: GameState;
  myId: string | null;
  onStartGame: () => void;
  onUpdateSettings: (settings: Partial<GameSettings>) => void;
  onLeaveGame: () => void;
}

export function Lobby({ gameState, myId, onStartGame, onUpdateSettings, onLeaveGame }: LobbyProps) {
  const { toast } = useToast();
  const [showSettings, setShowSettings] = useState(false);
  const isHost = gameState.players.find((p) => p.id === myId)?.isHost ?? false;
  const canStart = isHost && gameState.players.length >= 2;

  const copyGameCode = async () => {
    try {
      await navigator.clipboard.writeText(gameState.gameId);
      toast({ title: "Copied!", description: "Game code copied to clipboard" });
    } catch {
      toast({ title: "Game Code", description: gameState.gameId });
    }
  };

  const ruleToggles = [
    {
      key: "enablePlus6",
      label: "+6 Cards",
      icon: Zap,
      description: "Add +6 draw cards to the deck",
    },
    {
      key: "enablePlus10",
      label: "+10 Cards",
      icon: Flame,
      description: "Nuclear +10 draw cards",
    },
    {
      key: "enableSkipAll",
      label: "Skip All",
      icon: SkipForward,
      description: "Skip everyone, play again",
    },
    {
      key: "enableTargetedDraw",
      label: "Targeted Draw",
      icon: Target,
      description: "Force a chosen player to draw 5",
    },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md space-y-4"
      >
        <div className="text-center mb-6">
          <h1 className="text-3xl font-black mb-2">
            <span className="text-red-500">U</span>
            <span className="text-blue-500">N</span>
            <span className="text-green-500">O</span>
            <span className="text-muted-foreground text-lg ml-2">NO MERCY</span>
          </h1>
          <div className="flex items-center justify-center gap-2">
            <span className="text-muted-foreground text-sm">Game Code:</span>
            <button
              onClick={copyGameCode}
              className="flex items-center gap-1.5 group"
              data-testid="button-copy-code"
            >
              <span className="text-2xl font-mono font-bold tracking-[0.3em] text-foreground">
                {gameState.gameId}
              </span>
              <Copy className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          </div>
        </div>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="w-4 h-4" />
                Players ({gameState.players.length}/20)
              </CardTitle>
              {isHost && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowSettings(!showSettings)}
                  data-testid="button-toggle-settings"
                >
                  <Settings className="w-4 h-4 mr-1" />
                  Rules
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <AnimatePresence>
              {gameState.players.map((player, i) => (
                <motion.div
                  key={player.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ delay: i * 0.1 }}
                  className={cn(
                    "flex items-center gap-3 p-2.5 rounded-md",
                    player.id === myId ? "bg-primary/5" : "bg-muted/30"
                  )}
                >
                  <div
                    className={cn(
                      "w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold",
                      "border-2",
                      player.id === myId
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-muted bg-muted text-foreground"
                    )}
                  >
                    {player.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium truncate">
                        {player.name}
                      </span>
                      {player.id === myId && (
                        <Badge variant="outline" className="text-[10px] py-0">
                          You
                        </Badge>
                      )}
                      {player.isHost && (
                        <Badge className="text-[10px] py-0 bg-yellow-500/90 text-black border-yellow-400">
                          <Crown className="w-2.5 h-2.5 mr-0.5" />
                          Host
                        </Badge>
                      )}
                    </div>
                  </div>
                  {player.isConnected ? (
                    <Wifi className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                  ) : (
                    <WifiOff className="w-4 h-4 text-destructive flex-shrink-0" />
                  )}
                </motion.div>
              ))}
            </AnimatePresence>

            {gameState.players.length < 2 && (
              <p className="text-xs text-muted-foreground text-center py-2">
                Waiting for at least 2 players to start...
              </p>
            )}
          </CardContent>
        </Card>

        <AnimatePresence>
          {showSettings && isHost && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
            >
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Settings className="w-4 h-4" />
                    No Mercy Rules
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {ruleToggles.map(({ key, label, icon: Icon, description }) => (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                        <div className="min-w-0">
                          <div className="text-sm font-medium">{label}</div>
                          <div className="text-xs text-muted-foreground truncate">
                            {description}
                          </div>
                        </div>
                      </div>
                      <Switch
                        checked={gameState.settings[key as keyof GameSettings] as boolean}
                        onCheckedChange={(val) =>
                          onUpdateSettings({ [key]: val })
                        }
                        data-testid={`switch-${key}`}
                      />
                    </div>
                  ))}
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {isHost && (
          <Button
            onClick={onStartGame}
            disabled={!canStart}
            className="w-full gap-2 text-base"
            size="lg"
            data-testid="button-start-game"
          >
            <Play className="w-5 h-5" />
            {canStart ? "Start Game" : "Need at least 2 players"}
          </Button>
        )}

        {!isHost && (
          <div className="text-center">
            <p className="text-sm text-muted-foreground">
              Waiting for the host to start the game...
            </p>
          </div>
        )}

        <Button
          variant="outline"
          onClick={onLeaveGame}
          className="w-full gap-2"
          data-testid="button-leave-game"
        >
          <LogOut className="w-4 h-4" />
          Leave Game
        </Button>
      </motion.div>
    </div>
  );
}

import { cn } from "@/lib/utils";
import type { Player } from "@shared/schema";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import {
  Crown,
  Wifi,
  WifiOff,
  Skull,
  AlertTriangle,
} from "lucide-react";

interface PlayerDisplayProps {
  player: Player;
  isCurrentTurn: boolean;
  isYou: boolean;
  direction: 1 | -1;
  onCatchUno?: () => void;
  showCatchButton?: boolean;
}

export function PlayerDisplay({
  player,
  isCurrentTurn,
  isYou,
  onCatchUno,
  showCatchButton,
}: PlayerDisplayProps) {
  return (
    <motion.div
      layout
      className={cn(
        "flex flex-col items-center gap-1.5 p-3 rounded-md min-w-[90px] max-w-[110px] relative",
        "transition-all duration-300",
        isCurrentTurn && !player.isEliminated &&
          "bg-primary/10 dark:bg-primary/20 ring-2 ring-primary shadow-[0_0_12px_rgba(var(--primary),0.3)]",
        player.isEliminated && "opacity-40",
        !player.isConnected && !player.isEliminated && "opacity-60"
      )}
      data-testid={`player-display-${player.id}`}
    >
      {isCurrentTurn && !player.isEliminated && (
        <>
          <motion.div
            className="absolute -top-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-primary text-primary-foreground text-[8px] font-bold whitespace-nowrap"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
          >
            PLAYING
          </motion.div>
          <motion.div
            className="absolute inset-0 rounded-md border-2 border-primary/50 pointer-events-none"
            animate={{ opacity: [0.3, 0.8, 0.3] }}
            transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
          />
        </>
      )}

      <div className="relative">
        <div
          className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold",
            "border-2",
            isCurrentTurn ? "border-primary bg-primary/20" : "border-muted bg-muted",
            player.isEliminated && "border-destructive bg-destructive/20"
          )}
        >
          {player.isEliminated ? (
            <Skull className="w-5 h-5 text-destructive" />
          ) : (
            <span className={cn(
              isCurrentTurn ? "text-primary" : "text-foreground"
            )}>
              {player.name.charAt(0).toUpperCase()}
            </span>
          )}
        </div>

        {player.isHost && (
          <Crown className="w-3.5 h-3.5 text-yellow-500 absolute -top-1 -right-1" />
        )}

        <div className="absolute -bottom-0.5 -right-0.5">
          {player.isConnected ? (
            <Wifi className="w-3 h-3 text-emerald-500" />
          ) : (
            <WifiOff className="w-3 h-3 text-destructive" />
          )}
        </div>
      </div>

      <div className="text-center w-full">
        <div className={cn(
          "text-xs font-medium truncate max-w-full",
          isCurrentTurn && "font-bold"
        )} title={player.name}>
          {isYou ? `${player.name} (You)` : player.name}
        </div>
        {!player.isEliminated && (
          <Badge
            variant="outline"
            className="text-[10px] px-1.5 py-0 mt-1"
          >
            {player.cardCount} {player.cardCount === 1 ? "card" : "cards"}
          </Badge>
        )}
        {player.calledUno && player.cardCount === 1 && (
          <Badge className="text-[10px] px-1.5 py-0 mt-1 bg-yellow-500 text-black border-yellow-400">
            UNO!
          </Badge>
        )}
      </div>

      {showCatchButton && !player.isEliminated && player.cardCount === 1 && !player.calledUno && (
        <motion.button
          onClick={onCatchUno}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className={cn(
            "absolute -top-2 -right-2 z-10",
            "w-7 h-7 rounded-full",
            "bg-yellow-500 text-black",
            "flex items-center justify-center",
            "shadow-lg"
          )}
          data-testid={`button-catch-uno-${player.id}`}
        >
          <AlertTriangle className="w-4 h-4" />
        </motion.button>
      )}
    </motion.div>
  );
}

interface PlayerRingProps {
  players: Player[];
  currentTurn: string;
  myId: string | null;
  direction: 1 | -1;
  onCatchUno: (playerId: string) => void;
}

export function PlayerRing({
  players,
  currentTurn,
  myId,
  direction,
  onCatchUno,
}: PlayerRingProps) {
  const otherPlayers = players.filter((p) => p.id !== myId);

  return (
    <div className="flex flex-wrap justify-center gap-2 px-2" data-testid="player-ring">
      {otherPlayers.map((player) => (
        <PlayerDisplay
          key={player.id}
          player={player}
          isCurrentTurn={player.id === currentTurn}
          isYou={false}
          direction={direction}
          onCatchUno={() => onCatchUno(player.id)}
          showCatchButton={player.id !== myId && player.cardCount === 1 && !player.calledUno}
        />
      ))}
    </div>
  );
}

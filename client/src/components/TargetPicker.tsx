import type { Player } from "@shared/schema";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Target, ArrowRightLeft } from "lucide-react";

interface TargetPickerProps {
  open: boolean;
  players: Player[];
  myId: string | null;
  reason: string;
  onSelect: (playerId: string) => void;
}

export function TargetPicker({ open, players, myId, reason, onSelect }: TargetPickerProps) {
  const targets = players.filter(
    (p) => p.id !== myId && !p.isEliminated && p.isConnected
  );

  const isSwap = reason === "swap";

  return (
    <Dialog open={open}>
      <DialogContent className="sm:max-w-sm" onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isSwap ? (
              <>
                <ArrowRightLeft className="w-5 h-5" />
                Swap Hands
              </>
            ) : (
              <>
                <Target className="w-5 h-5" />
                Choose Target
              </>
            )}
          </DialogTitle>
          <DialogDescription>
            {isSwap
              ? "Choose a player to swap hands with"
              : "Choose a player to target with this card"}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
          {targets.map((player) => (
            <motion.div key={player.id} whileHover={{ x: 4 }}>
              <Button
                variant="outline"
                className="w-full justify-start gap-3"
                onClick={() => onSelect(player.id)}
                data-testid={`button-target-${player.id}`}
              >
                <div
                  className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold",
                    "bg-muted text-foreground border border-muted"
                  )}
                >
                  {player.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex flex-col items-start">
                  <span className="text-sm font-medium">{player.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {player.cardCount} cards
                  </span>
                </div>
              </Button>
            </motion.div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

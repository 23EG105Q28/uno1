import { cn } from "@/lib/utils";
import type { UnoCard as UnoCardType, CardColor } from "@shared/schema";
import { motion } from "framer-motion";
import {
  Ban,
  RefreshCw,
  Layers,
  Zap,
  ArrowRightLeft,
  Target,
  SkipForward,
  Flame,
} from "lucide-react";

const COLOR_MAP: Record<CardColor, {
  bg: string;
  border: string;
  ring: string;
  ovalBg: string;
  text: string;
}> = {
  red: {
    bg: "bg-red-600",
    border: "border-red-400/80",
    ring: "shadow-[0_0_12px_rgba(239,68,68,0.5)]",
    ovalBg: "bg-red-700",
    text: "text-white",
  },
  blue: {
    bg: "bg-blue-600",
    border: "border-blue-400/80",
    ring: "shadow-[0_0_12px_rgba(59,130,246,0.5)]",
    ovalBg: "bg-blue-700",
    text: "text-white",
  },
  green: {
    bg: "bg-emerald-600",
    border: "border-emerald-400/80",
    ring: "shadow-[0_0_12px_rgba(16,185,129,0.5)]",
    ovalBg: "bg-emerald-700",
    text: "text-white",
  },
  yellow: {
    bg: "bg-yellow-500",
    border: "border-yellow-300/80",
    ring: "shadow-[0_0_12px_rgba(234,179,8,0.5)]",
    ovalBg: "bg-yellow-600",
    text: "text-white",
  },
  wild: {
    bg: "bg-gray-900",
    border: "border-gray-600/80",
    ring: "shadow-[0_0_14px_rgba(168,85,247,0.5)]",
    ovalBg: "bg-gray-800",
    text: "text-white",
  },
};

function getCardSymbol(card: UnoCardType, size: "sm" | "md" | "lg") {
  const iconSm = size === "sm" ? "w-4 h-4" : size === "md" ? "w-6 h-6" : "w-8 h-8";
  const iconXs = size === "sm" ? "w-3 h-3" : size === "md" ? "w-4 h-4" : "w-5 h-5";
  const textLg = size === "sm" ? "text-xl" : size === "md" ? "text-3xl" : "text-4xl";
  const textMd = size === "sm" ? "text-sm" : size === "md" ? "text-xl" : "text-2xl";

  switch (card.type) {
    case "number":
      return (
        <span className={cn(textLg, "font-black drop-shadow-[0_2px_2px_rgba(0,0,0,0.3)]")}>
          {card.value}
        </span>
      );
    case "skip":
      return <Ban className={cn(iconSm, "drop-shadow-[0_2px_2px_rgba(0,0,0,0.3)]")} />;
    case "reverse":
      return <RefreshCw className={cn(iconSm, "drop-shadow-[0_2px_2px_rgba(0,0,0,0.3)]")} />;
    case "+2":
      return (
        <span className={cn(textMd, "font-black drop-shadow-[0_2px_2px_rgba(0,0,0,0.3)]")}>
          +2
        </span>
      );
    case "+4":
      return (
        <div className="flex flex-col items-center">
          <div className="flex -space-x-1 mb-0.5">
            <div className="w-2 h-3 rounded-sm bg-red-500 border border-white/40" />
            <div className="w-2 h-3 rounded-sm bg-blue-500 border border-white/40" />
            <div className="w-2 h-3 rounded-sm bg-green-500 border border-white/40" />
            <div className="w-2 h-3 rounded-sm bg-yellow-400 border border-white/40" />
          </div>
          <span className={cn(textMd, "font-black drop-shadow-[0_2px_2px_rgba(0,0,0,0.3)]")}>
            +4
          </span>
        </div>
      );
    case "+6":
      return (
        <div className="flex flex-col items-center">
          <Zap className={cn(iconXs, "text-yellow-300 drop-shadow-[0_2px_2px_rgba(0,0,0,0.3)]")} />
          <span className={cn(textMd, "font-black drop-shadow-[0_2px_2px_rgba(0,0,0,0.3)]")}>
            +6
          </span>
        </div>
      );
    case "+10":
      return (
        <div className="flex flex-col items-center">
          <Flame className={cn(iconXs, "text-orange-300 drop-shadow-[0_2px_2px_rgba(0,0,0,0.3)]")} />
          <span className={cn(textMd, "font-black drop-shadow-[0_2px_2px_rgba(0,0,0,0.3)]")}>
            +10
          </span>
        </div>
      );
    case "skip_all":
      return (
        <div className="flex flex-col items-center gap-0.5">
          <SkipForward className={cn(iconXs, "drop-shadow-[0_2px_2px_rgba(0,0,0,0.3)]")} />
          <span className={cn(
            size === "sm" ? "text-[7px]" : size === "md" ? "text-[9px]" : "text-xs",
            "font-black tracking-wide drop-shadow-[0_2px_2px_rgba(0,0,0,0.3)]"
          )}>
            SKIP ALL
          </span>
        </div>
      );
    case "wild":
      return (
        <div className="grid grid-cols-2 gap-0.5">
          <div className="w-3 h-3 rounded-tl-full bg-red-500" />
          <div className="w-3 h-3 rounded-tr-full bg-blue-500" />
          <div className="w-3 h-3 rounded-bl-full bg-yellow-400" />
          <div className="w-3 h-3 rounded-br-full bg-green-500" />
        </div>
      );
    case "wild_swap":
      return (
        <div className="flex flex-col items-center gap-0.5">
          <ArrowRightLeft className={cn(iconXs, "text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.3)]")} />
          <span className={cn(
            size === "sm" ? "text-[7px]" : size === "md" ? "text-[9px]" : "text-xs",
            "font-black tracking-wide drop-shadow-[0_2px_2px_rgba(0,0,0,0.3)]"
          )}>
            SWAP
          </span>
        </div>
      );
    case "wild_targeted_draw":
      return (
        <div className="flex flex-col items-center gap-0.5">
          <Target className={cn(iconXs, "text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.3)]")} />
          <span className={cn(
            size === "sm" ? "text-[7px]" : size === "md" ? "text-[9px]" : "text-xs",
            "font-black tracking-wide drop-shadow-[0_2px_2px_rgba(0,0,0,0.3)]"
          )}>
            TARGET
          </span>
        </div>
      );
    default:
      return null;
  }
}

function getCornerLabel(card: UnoCardType): string {
  switch (card.type) {
    case "number": return `${card.value}`;
    case "skip": return "\u00D8";
    case "reverse": return "\u21C4";
    case "+2": return "+2";
    case "+4": return "+4";
    case "+6": return "+6";
    case "+10": return "+10";
    case "skip_all": return "\u00D8\u00D8";
    case "wild": return "\u2605";
    case "wild_swap": return "\u21C4";
    case "wild_targeted_draw": return "\u25CE";
    default: return "";
  }
}

interface UnoCardProps {
  card: UnoCardType;
  onClick?: () => void;
  disabled?: boolean;
  faceDown?: boolean;
  size?: "sm" | "md" | "lg";
  selected?: boolean;
  recommended?: boolean;
  dimmed?: boolean;
  className?: string;
}

export function UnoCardComponent({
  card,
  onClick,
  disabled = false,
  faceDown = false,
  size = "md",
  selected = false,
  recommended = false,
  dimmed = false,
  className,
}: UnoCardProps) {
  const colors = COLOR_MAP[card.color];

  const sizeClasses = {
    sm: "w-12 h-[72px]",
    md: "w-[68px] h-[100px]",
    lg: "w-24 h-[144px]",
  };

  const cornerSize = {
    sm: "text-[8px]",
    md: "text-[10px]",
    lg: "text-sm",
  };

  if (faceDown) {
    return (
      <div
        className={cn(
          sizeClasses[size],
          "rounded-lg border-2 border-white/20",
          "bg-gray-900",
          "flex items-center justify-center",
          "select-none relative overflow-hidden",
          className
        )}
      >
        <div className="absolute inset-1.5 rounded-md border border-white/10 bg-gradient-to-br from-gray-700 via-gray-800 to-gray-700 flex items-center justify-center">
          <div className="text-center">
            <span className="text-[10px] font-black text-white/30 tracking-wider">UNO</span>
          </div>
        </div>
      </div>
    );
  }

  const isWild = card.color === "wild";

  return (
    <motion.button
      onClick={onClick}
      disabled={disabled}
      whileHover={!disabled ? { y: -10, scale: 1.08, transition: { duration: 0.15 } } : undefined}
      whileTap={!disabled ? { scale: 0.95 } : undefined}
      data-testid={`card-${card.id}`}
      className={cn(
        sizeClasses[size],
        colors.bg,
        "rounded-lg border-2 border-white/30",
        "flex flex-col items-center justify-between",
        "select-none cursor-pointer relative overflow-hidden",
        "transition-all duration-200",
        !disabled && !dimmed && colors.ring,
        disabled && !recommended && "opacity-60 cursor-not-allowed",
        selected && "ring-2 ring-white ring-offset-2 ring-offset-background -translate-y-3",
        recommended && "ring-2 ring-yellow-400 ring-offset-1 ring-offset-background shadow-[0_0_16px_rgba(250,204,21,0.6)] -translate-y-1",
        dimmed && "opacity-40 saturate-50",
        className
      )}
    >
      <div className={cn(
        "absolute inset-[3px] rounded-md flex flex-col items-center justify-between",
        size === "sm" ? "p-1" : size === "md" ? "p-1.5" : "p-2"
      )}>
        <span className={cn(
          cornerSize[size],
          "self-start font-black text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.4)] leading-none"
        )}>
          {getCornerLabel(card)}
        </span>

        <div className={cn(
          "flex items-center justify-center",
          "rounded-[50%] rotate-[-20deg]",
          isWild ? "bg-black/40" : "bg-white/20",
          size === "sm" ? "w-9 h-6" : size === "md" ? "w-12 h-8" : "w-16 h-11"
        )}>
          <div className="rotate-[20deg]">
            {getCardSymbol(card, size)}
          </div>
        </div>

        <span className={cn(
          cornerSize[size],
          "self-end font-black text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.4)] rotate-180 leading-none"
        )}>
          {getCornerLabel(card)}
        </span>
      </div>

      {isWild && (
        <div className="absolute inset-0 rounded-lg overflow-hidden pointer-events-none">
          <div className="absolute top-0 left-0 w-1/2 h-1/2 bg-red-500/15" />
          <div className="absolute top-0 right-0 w-1/2 h-1/2 bg-blue-500/15" />
          <div className="absolute bottom-0 left-0 w-1/2 h-1/2 bg-yellow-400/15" />
          <div className="absolute bottom-0 right-0 w-1/2 h-1/2 bg-green-500/15" />
        </div>
      )}
    </motion.button>
  );
}

export function DiscardPile({
  card,
  pendingColor,
}: {
  card: UnoCardType | null;
  pendingColor: CardColor | null;
}) {
  if (!card) {
    return (
      <div className="w-24 h-[144px] rounded-lg border-2 border-dashed border-muted-foreground/20 flex items-center justify-center bg-muted/5">
        <span className="text-xs text-muted-foreground">Discard</span>
      </div>
    );
  }

  const displayColor = pendingColor || card.color;
  const colorIndicator = pendingColor && pendingColor !== card.color;

  return (
    <div className="relative">
      <motion.div
        key={card.id}
        initial={{ scale: 0.5, rotate: -20, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
      >
        <UnoCardComponent card={{ ...card, color: displayColor }} size="lg" disabled />
      </motion.div>
      {colorIndicator && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className={cn(
            "absolute -bottom-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[10px] font-bold border",
            COLOR_MAP[pendingColor].bg,
            "text-white border-white/30"
          )}
        >
          {pendingColor.toUpperCase()}
        </motion.div>
      )}
    </div>
  );
}

export function DrawPile({ onClick, disabled, suggested }: { onClick: () => void; disabled: boolean; suggested?: boolean }) {
  return (
    <motion.button
      onClick={onClick}
      disabled={disabled}
      whileHover={!disabled ? { scale: 1.05 } : undefined}
      whileTap={!disabled ? { scale: 0.95 } : undefined}
      animate={suggested ? { scale: [1, 1.04, 1] } : undefined}
      transition={suggested ? { repeat: Infinity, duration: 1.5, ease: "easeInOut" } : undefined}
      data-testid="button-draw-card"
      className={cn(
        "w-24 h-[144px] rounded-lg border-2",
        "flex flex-col items-center justify-center gap-2",
        "select-none cursor-pointer relative overflow-hidden",
        "transition-all duration-200",
        suggested
          ? "border-yellow-400 shadow-[0_0_20px_rgba(250,204,21,0.5)] ring-2 ring-yellow-400/60"
          : "border-white/20",
        "bg-gray-900",
        !disabled && !suggested && "shadow-[0_0_15px_rgba(100,100,100,0.2)]",
        disabled && "opacity-50 cursor-not-allowed"
      )}
    >
      <div className="absolute inset-1.5 rounded-md border border-white/10 bg-gradient-to-br from-gray-700 via-gray-800 to-gray-700 flex flex-col items-center justify-center gap-2">
        <Layers className={cn("w-7 h-7", suggested ? "text-yellow-400" : "text-white/40")} />
        <span className={cn("text-xs font-bold tracking-wider", suggested ? "text-yellow-400" : "text-white/50")}>DRAW</span>
      </div>
    </motion.button>
  );
}

import type { CardColor } from "@shared/schema";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { motion } from "framer-motion";

const COLORS: { color: CardColor; label: string; bg: string; ring: string }[] = [
  { color: "red", label: "Red", bg: "bg-red-600", ring: "ring-red-400" },
  { color: "blue", label: "Blue", bg: "bg-blue-600", ring: "ring-blue-400" },
  { color: "green", label: "Green", bg: "bg-emerald-600", ring: "ring-emerald-400" },
  { color: "yellow", label: "Yellow", bg: "bg-yellow-500", ring: "ring-yellow-400" },
];

interface ColorPickerProps {
  open: boolean;
  onSelect: (color: CardColor) => void;
}

export function ColorPicker({ open, onSelect }: ColorPickerProps) {
  return (
    <Dialog open={open}>
      <DialogContent className="sm:max-w-sm" onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Choose a Color</DialogTitle>
          <DialogDescription>Pick the color for the next play</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3 p-2">
          {COLORS.map(({ color, label, bg, ring }) => (
            <motion.button
              key={color}
              onClick={() => onSelect(color)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              data-testid={`button-color-${color}`}
              className={cn(
                "h-20 rounded-md flex items-center justify-center",
                "text-white font-bold text-lg",
                "transition-all duration-200",
                "focus:outline-none focus:ring-2",
                bg,
                ring,
                "shadow-md"
              )}
            >
              {label}
            </motion.button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

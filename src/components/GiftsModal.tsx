import React from "react";
import { Gift, Heart, Coffee, X, Sparkles, Smile } from "lucide-react";
import { GiftEvent, GiftType } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface GiftsModalProps {
  gift: GiftEvent | null;
  onClose: () => void;
}

const GIFT_META: Record<
  GiftType,
  { emoji: string; color: string; label: string; bgClass: string; borderClass: string }
> = {
  rose: {
    emoji: "⭐",
    color: "from-amber-400 to-yellow-600",
    label: "Golden Star / Excellent Effort Award",
    bgClass: "bg-amber-950/40",
    borderClass: "border-amber-500/40",
  },
  chocolate_box: {
    emoji: "📝",
    color: "from-blue-500 to-indigo-600",
    label: "JEE Study & Formula Sheet Pack",
    bgClass: "bg-blue-950/40",
    borderClass: "border-blue-500/40",
  },
  sassy_kiss: {
    emoji: "🏆",
    color: "from-emerald-500 to-teal-600",
    label: "Teacher's Praise Badge",
    bgClass: "bg-emerald-950/40",
    borderClass: "border-emerald-500/40",
  },
  latte: {
    emoji: "☕",
    color: "from-amber-500 to-amber-700",
    label: "Warm Cup of Focus Chai",
    bgClass: "bg-amber-950/40",
    borderClass: "border-amber-500/40",
  },
  cozy_blanket: {
    emoji: "🛡️",
    color: "from-purple-500 to-indigo-600",
    label: "Focus Shield / Concentration Blanket",
    bgClass: "bg-purple-950/40",
    borderClass: "border-indigo-500/40",
  },
};

export default function GiftsModal({ gift, onClose }: GiftsModalProps) {
  if (!gift) return null;

  const meta = GIFT_META[gift.type] || {
    emoji: "🎁",
    color: "from-purple-500 to-pink-500",
    label: "Motivational Reward",
    bgClass: "bg-purple-950/40",
    borderClass: "border-purple-500/40",
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
        <motion.div
          initial={{ scale: 0.8, opacity: 0, y: 50 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.8, opacity: 0, y: 50 }}
          transition={{ type: "spring", damping: 25, stiffness: 350 }}
          className={`relative w-full max-w-sm rounded-3xl p-6 border ${meta.bgClass} ${meta.borderClass} shadow-[0_0_50px_rgba(244,63,94,0.15)] shadow-pink-500/10 text-center overflow-hidden`}
        >
          {/* Neon Grid Decorative Background */}
          <div className="absolute inset-0 bg-radial-gradient from-transparent via-transparent to-black pointer-events-none opacity-40"></div>

          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 transition-colors text-white/70 hover:text-white"
            id="close-gift-button"
          >
            <X size={16} />
          </button>

          {/* Gift Icon Header */}
          <div className="flex justify-center mb-6">
            <div className="relative">
              <span className="text-8xl select-none filter drop-shadow-[0_0_20px_rgba(255,255,255,0.3)] animate-bounce block">
                {meta.emoji}
              </span>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 flex items-center justify-center -z-10"
              >
                <Sparkles className="text-yellow-400 opacity-60 w-16 h-16 blur-[1.5px]" />
              </motion.div>
            </div>
          </div>

          {/* Sassy Label */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/5 border border-white/10 rounded-full text-xs font-medium text-yellow-300 mb-2">
            <Gift size={12} className="text-yellow-400" />
            <span>ZOYA ACADEMIC REWARD</span>
          </div>

          <h3 className="text-2xl font-bold font-sans text-white tracking-tight mb-2">
            {meta.label}
          </h3>

          <div className="relative py-4 px-3 mb-6 bg-black/40 rounded-2xl border border-white/5">
            <span className="absolute top-2 left-2 text-yellow-500/20 text-4xl font-serif select-none pointer-events-none">
              “
            </span>
            <p className="text-sm text-gray-200 italic leading-relaxed relative z-10 px-4">
              {gift.reason}
            </p>
            <span className="absolute bottom-2 right-2 text-yellow-500/20 text-4xl font-serif select-none pointer-events-none">
              ”
            </span>
          </div>

          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={onClose}
            className="w-full py-3.5 px-6 rounded-2xl font-semibold text-white bg-gradient-to-r from-yellow-500 to-amber-600 hover:opacity-90 shadow-[0_0_20px_rgba(245,158,11,0.4)] transition-all flex items-center justify-center gap-2"
            id="accept-gift-button"
          >
            <Smile size={16} />
            <span>Thank you, Zoya Ma'am! I'll study hard!</span>
          </motion.button>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

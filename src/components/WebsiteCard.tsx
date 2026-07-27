import React from "react";
import { ExternalLink, Globe, Compass, ArrowRight } from "lucide-react";
import { WebsiteOpenEvent } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface WebsiteCardProps {
  event: WebsiteOpenEvent | null;
  onDismiss: () => void;
}

export default function WebsiteCard({ event, onDismiss }: WebsiteCardProps) {
  if (!event) return null;

  const handleOpen = () => {
    try {
      window.open(event.url, "_blank", "noopener,noreferrer");
    } catch (e) {
      console.error("Window.open blocked. Prompting user.", e);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed bottom-24 left-4 right-4 z-40 max-w-sm mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.9 }}
          className="bg-zinc-950/90 border border-violet-500/30 rounded-2xl p-4 shadow-[0_0_30px_rgba(139,92,246,0.15)] backdrop-blur-md relative"
        >
          {/* Top Banner */}
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-violet-300 font-mono text-[9px] tracking-widest font-bold uppercase">
              <Globe size={11} className="text-violet-400 animate-pulse" />
              <span>Zoya Browser Command</span>
            </div>
            <button
              onClick={onDismiss}
              className="text-gray-400 hover:text-white text-xs font-mono px-1.5 py-0.5 bg-white/5 hover:bg-white/10 rounded transition-colors"
              id="dismiss-website-card"
            >
              Dismiss
            </button>
          </div>

          <h4 className="text-sm font-bold text-white tracking-tight flex items-center gap-1">
            Opening {event.name}
          </h4>
          <p className="text-[11px] text-gray-400 font-mono truncate mt-0.5 mb-3 bg-black/40 p-1.5 rounded border border-white/5">
            {event.url}
          </p>

          <div className="flex gap-2">
            {/* Direct Open Button */}
            <button
              onClick={handleOpen}
              className="flex-1 py-2 px-4 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:opacity-95 shadow-[0_0_15px_rgba(124,58,237,0.3)] transition-all flex items-center justify-center gap-1.5"
              id="visit-website-button"
            >
              <span>Visit Website</span>
              <ExternalLink size={12} />
            </button>
          </div>

          <p className="text-[9px] text-gray-500 text-center mt-2.5 font-mono">
            *Iframe sandbox protection may require clicking standard buttons.
          </p>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

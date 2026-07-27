import React from "react";
import { AuraColor, AudioState, ConnectionStatus } from "../types";
import { motion } from "motion/react";

interface VisualAuraProps {
  color: AuraColor;
  connectionStatus: ConnectionStatus;
  audioState: AudioState;
}

const AURA_COLORS: Record<AuraColor, { primary: string; secondary: string; shadow: string; label: string }> = {
  romantic_pink: {
    primary: "from-rose-500",
    secondary: "to-pink-600",
    shadow: "shadow-pink-500/50",
    label: "Supportive Pink Aura",
  },
  sassy_violet: {
    primary: "from-violet-500",
    secondary: "to-fuchsia-600",
    shadow: "shadow-violet-500/50",
    label: "Creative Violet Aura",
  },
  energetic_amber: {
    primary: "from-amber-400",
    secondary: "to-orange-500",
    shadow: "shadow-orange-500/50",
    label: "Energetic Orange Aura",
  },
  calm_cyan: {
    primary: "from-cyan-400",
    secondary: "to-emerald-500",
    shadow: "shadow-cyan-400/50",
    label: "Attentive Teal Aura",
  },
  mysterious_indigo: {
    primary: "from-indigo-500",
    secondary: "to-blue-600",
    shadow: "shadow-indigo-500/50",
    label: "Analytical Indigo Aura",
  },
};

export default function VisualAura({ color, connectionStatus, audioState }: VisualAuraProps) {
  const currentAura = AURA_COLORS[color] || AURA_COLORS.sassy_violet;

  // Let's decide size, pulse rate and glow based on States
  let pulseDuration = 3;
  let ringScaleMax = 1.3;
  let waveformBarsCount = 8;
  let motionScaleValue = 1;

  if (connectionStatus === ConnectionStatus.CONNECTING) {
    pulseDuration = 1.2;
    ringScaleMax = 1.4;
  } else if (audioState === AudioState.LISTENING) {
    pulseDuration = 1.5;
    ringScaleMax = 1.6; // High expand for user mic recording
    motionScaleValue = 1.05;
  } else if (audioState === AudioState.SPEAKING) {
    pulseDuration = 0.8; // Very rapid jitter for active speech
    ringScaleMax = 1.8;
    motionScaleValue = 1.15;
  }

  return (
    <div className="relative flex flex-col items-center justify-center select-none py-10">
      {/* Glow Subtitle indicator */}
      <div className="absolute -top-10 py-1 px-3 bg-white/5 border border-white/5 rounded-full text-[10px] font-mono tracking-widest uppercase text-white/50">
        Aura: {currentAura.label}
      </div>

      {/* Aura container with concentric animated circles */}
      <div className="relative w-72 h-72 flex items-center justify-center">
        {/* Ring 3 (Outer Ripple) */}
        {connectionStatus === ConnectionStatus.CONNECTED && (
          <motion.div
            animate={{
              scale: [1, ringScaleMax, 1],
              opacity: [0.1, 0, 0.1],
            }}
            transition={{
              duration: pulseDuration * 1.5,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className={`absolute w-full h-full rounded-full bg-gradient-to-r ${currentAura.primary} ${currentAura.secondary} blur-2xl opacity-10 pointer-events-none`}
          />
        )}

        {/* Ring 2 (Middle Ripple) */}
        {connectionStatus !== ConnectionStatus.DISCONNECTED && (
          <motion.div
            animate={{
              scale: [1, ringScaleMax - 0.2, 1],
              opacity: [0.2, 0.05, 0.2],
            }}
            transition={{
              duration: pulseDuration,
              repeat: Infinity,
              ease: "easeInOut",
              delay: 0.3,
            }}
            className={`absolute w-[80%] h-[80%] rounded-full bg-gradient-to-r ${currentAura.primary} ${currentAura.secondary} blur-xl opacity-20 pointer-events-none`}
          />
        )}

        {/* Ring 1 (Inner Spinning Border) - Only spins when connected/speaking/connecting */}
        {connectionStatus !== ConnectionStatus.DISCONNECTED && (
          <motion.div
            animate={{
              rotate: 360,
              scale: [1, motionScaleValue + 0.02, 1],
            }}
            transition={{
              rotate: {
                duration: connectionStatus === ConnectionStatus.CONNECTING ? 3 : 15,
                repeat: Infinity,
                ease: "linear",
              },
              scale: {
                duration: pulseDuration,
                repeat: Infinity,
                ease: "easeInOut",
              },
            }}
            className={`absolute w-[65%] h-[65%] rounded-full border border-dashed border-white/20 p-2 blur-[0.5px] pointer-events-none`}
          />
        )}

        {/* Core glowing Orb */}
        <motion.div
          animate={
            connectionStatus === ConnectionStatus.DISCONNECTED
              ? { scale: 0.95 }
              : audioState === AudioState.SPEAKING
              ? {
                  scale: [1, 1.15, 0.95, 1.1, 1],
                  rotate: [0, 5, -5, 3, 0],
                }
              : audioState === AudioState.LISTENING
              ? {
                  scale: [1, 1.05, 1],
                }
              : {
                  scale: [1, 1.02, 1],
                }
          }
          transition={{
            duration: audioState === AudioState.SPEAKING ? 0.6 : 3,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className={`relative z-10 w-[55%] h-[55%] rounded-full bg-gradient-to-br ${currentAura.primary} ${currentAura.secondary} p-[1.5px] shadow-[0_0_80px_20px_rgba(244,63,94,0.15)] ${currentAura.shadow} transition-all duration-700 flex items-center justify-center`}
        >
          {/* Internal gradient sphere masking */}
          <div className="w-full h-full rounded-full bg-black/90 p-4 relative flex flex-col justify-center items-center overflow-hidden">
            {/* Dynamic Glassmorphism Overlay */}
            <div className="absolute inset-0 bg-radial-gradient from-white/10 to-transparent opacity-60"></div>

            {/* Glowing Center Core */}
            <motion.div
              animate={{
                opacity: [0.4, 0.8, 0.4],
                scale: [0.9, 1.1, 0.9],
              }}
              transition={{
                duration: pulseDuration / 2,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className={`w-14 h-14 rounded-full bg-gradient-to-tr ${currentAura.primary} ${currentAura.secondary} blur-md absolute`}
            />

            {/* Active Speech visualizer bars embedded inside */}
            <div className="relative z-10 flex items-end justify-center gap-[4px] h-10 w-full px-4 mt-1">
              {Array.from({ length: waveformBarsCount }).map((_, i) => (
                <motion.div
                  key={i}
                  animate={
                    audioState === AudioState.SPEAKING
                      ? {
                          height: [8, Math.random() * 32 + 8, 8],
                        }
                      : audioState === AudioState.LISTENING
                      ? {
                          height: [6, Math.random() * 12 + 6, 6],
                        }
                      : {
                          height: [4, 6, 4],
                        }
                  }
                  transition={{
                    duration: audioState === AudioState.SPEAKING ? 0.2 + i * 0.05 : 0.6 + i * 0.1,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className={`w-[6px] rounded-full bg-gradient-to-t ${currentAura.primary} ${currentAura.secondary}`}
                  style={{ height: "6px" }}
                />
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Human-focused visual state label */}
      <div className="mt-4 flex flex-col items-center">
        <span className="text-xl font-bold font-sans tracking-wide text-white capitalize">
          {connectionStatus === ConnectionStatus.DISCONNECTED
            ? "Offline"
            : connectionStatus === ConnectionStatus.CONNECTING
            ? "Connecting..."
            : audioState === AudioState.LISTENING
            ? "Listening..."
            : audioState === AudioState.SPEAKING
            ? "Zoya is Speaking"
            : "Zoya is Online"}
        </span>
        <span className="text-xs font-mono text-gray-400 mt-1 uppercase tracking-wider">
          {connectionStatus === ConnectionStatus.DISCONNECTED
            ? "Power button to launch"
            : connectionStatus === ConnectionStatus.CONNECTING
            ? "Establishing secure bridge"
            : audioState === AudioState.LISTENING
            ? "Speak casually, I can hear you"
            : audioState === AudioState.SPEAKING
            ? "Voice feedback active"
            : "Tap space or say 'hey'"}
        </span>
      </div>
    </div>
  );
}

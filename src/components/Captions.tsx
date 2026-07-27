import React, { useEffect, useState } from "react";
import { MessageSquare, GraduationCap } from "lucide-react";
import { AudioState } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface CaptionsProps {
  userTranscript: string;
  zoyaTranscript: string;
  audioState: AudioState;
}

export default function Captions({ userTranscript, zoyaTranscript, audioState }: CaptionsProps) {
  const [displayedUserText, setDisplayedUserText] = useState("");
  const [displayedZoyaText, setDisplayedZoyaText] = useState("");

  // Smooth local clearing of stale transcripts
  useEffect(() => {
    if (userTranscript) {
      setDisplayedUserText(userTranscript);
    }
  }, [userTranscript]);

  useEffect(() => {
    if (zoyaTranscript) {
      setDisplayedZoyaText(zoyaTranscript);
    }
  }, [zoyaTranscript]);

  const hasContent = displayedUserText || displayedZoyaText;

  return (
    <AnimatePresence>
      {hasContent && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          className="w-full max-w-sm mx-auto px-4 mt-auto mb-6 relative z-10"
        >
          <div className="bg-black/60 border border-white/5 shadow-2xl backdrop-blur-md rounded-2xl p-4 flex flex-col gap-3">
            {/* User Speech Transcription */}
            {displayedUserText && (
              <div className="flex gap-2.5 items-start">
                <div className="w-5 h-5 rounded-md bg-cyan-950 flex items-center justify-center border border-cyan-500/20 text-cyan-400 mt-0.5 shrink-0">
                  <MessageSquare size={10} />
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-mono tracking-widest text-cyan-300 font-bold uppercase">
                    You Said
                  </span>
                  <p className="text-sm text-gray-200 mt-0.5 font-sans leading-relaxed">
                    {displayedUserText}
                  </p>
                </div>
              </div>
            )}

            {/* Divider */}
            {displayedUserText && displayedZoyaText && (
              <div className="border-t border-white/5 w-full my-1"></div>
            )}

            {/* Zoya speech transcription */}
            {displayedZoyaText && (
              <div className="flex gap-2.5 items-start">
                <div className="w-5 h-5 rounded-md bg-pink-950 flex items-center justify-center border border-pink-500/20 text-pink-400 mt-0.5 shrink-0">
                  <GraduationCap size={10} />
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-mono tracking-widest text-pink-300 font-bold uppercase flex items-center gap-1">
                    <span>Zoya</span>
                    {audioState === AudioState.SPEAKING && (
                      <span className="w-1.5 h-1.5 rounded-full bg-pink-500 animate-ping"></span>
                    )}
                  </span>
                  <p className="text-sm text-pink-200 mt-0.5 font-sans font-medium leading-relaxed">
                    {displayedZoyaText}
                  </p>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

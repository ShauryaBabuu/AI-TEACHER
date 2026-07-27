import React, { useState } from "react";
import { KeyRound, Eye, EyeOff, ExternalLink, X, Loader2, ShieldCheck, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { saveApiKey, validateApiKey } from "../utils/geminiKey";

interface ApiKeyModalProps {
  isOpen: boolean;
  /** True once a key already exists — lets the user cancel out of the modal. */
  allowClose: boolean;
  onClose?: () => void;
  onSaved: () => void;
}

export default function ApiKeyModal({ isOpen, allowClose, onClose, onSaved }: ApiKeyModalProps) {
  const [value, setValue] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleClose = () => {
    if (!allowClose) return;
    setError(null);
    setNotice(null);
    setValue("");
    onClose?.();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const trimmed = value.trim();
    if (!trimmed) {
      setError("Please enter an API key.");
      return;
    }

    setIsValidating(true);
    try {
      const result = await validateApiKey(trimmed);
      if (!result.valid) {
        setError(result.error || "This API key could not be verified. Please try again.");
        setIsValidating(false);
        return;
      }

      saveApiKey(trimmed);
      if (result.warning) {
        setNotice(result.warning);
      }
      setIsValidating(false);
      setValue("");
      onSaved();
    } catch (err) {
      console.error("Unexpected error while validating API key:", err);
      setError("Something went wrong while verifying the key. Please try again.");
      setIsValidating(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/85 backdrop-blur-md z-[100] flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="bg-zinc-950 border border-white/10 rounded-3xl p-6 w-full max-w-md shadow-2xl shadow-pink-950/40 relative"
            id="api-key-modal"
          >
            {allowClose && (
              <button
                onClick={handleClose}
                className="absolute top-4 right-4 p-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
                id="close-api-key-modal-button"
              >
                <X size={16} />
              </button>
            )}

            <div className="flex items-center gap-3 mb-1.5">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-600 flex items-center justify-center shadow-lg shadow-pink-500/25 shrink-0">
                <KeyRound className="text-white w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-black font-sans">Enter your Gemini API Key</h2>
                <p className="text-[11px] text-gray-400 font-mono tracking-wide uppercase">
                  Stored only in your browser
                </p>
              </div>
            </div>

            <p className="text-xs text-gray-400 leading-relaxed mb-4 mt-3">
              Zoya runs on your own Google Gemini API key — nobody else can see it, and it never
              leaves your browser except to talk to Gemini directly for your sessions.
            </p>

            <form onSubmit={handleSave} className="space-y-3">
              <div className="relative">
                <input
                  type={showKey ? "text" : "password"}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder="AIzaSy..."
                  autoFocus
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-3 pr-11 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-pink-500/50 font-mono"
                  id="api-key-input"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((s) => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-zinc-400 hover:text-white transition-colors"
                  id="toggle-show-api-key-button"
                  aria-label={showKey ? "Hide API key" : "Show API key"}
                >
                  {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {error && (
                <div className="flex items-start gap-2 bg-red-950/50 border border-red-500/30 rounded-xl px-3 py-2.5 text-xs text-red-200">
                  <AlertCircle size={14} className="text-red-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {notice && !error && (
                <div className="flex items-start gap-2 bg-amber-950/40 border border-amber-500/25 rounded-xl px-3 py-2.5 text-xs text-amber-200">
                  <AlertCircle size={14} className="text-amber-400 shrink-0 mt-0.5" />
                  <span>{notice}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isValidating}
                className="w-full py-3 px-4 bg-gradient-to-r from-pink-500 to-rose-600 hover:opacity-90 disabled:opacity-60 disabled:cursor-wait text-white font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-pink-500/20"
                id="save-api-key-button"
              >
                {isValidating ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Verifying key...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck size={16} />
                    <span>Save API Key</span>
                  </>
                )}
              </button>
            </form>

            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex items-center justify-center gap-1.5 text-xs text-pink-400 hover:text-pink-300 font-semibold transition-colors"
              id="get-free-api-key-link"
            >
              <span>Get a free Gemini API key</span>
              <ExternalLink size={12} />
            </a>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

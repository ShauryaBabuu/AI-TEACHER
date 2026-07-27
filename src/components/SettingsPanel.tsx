import React, { useEffect, useState } from "react";
import {
  Settings as SettingsIcon,
  X,
  KeyRound,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  Trash2,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import {
  getStoredApiKey,
  saveApiKey,
  removeApiKey,
  maskApiKey,
  validateApiKey,
} from "../utils/geminiKey";

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  /** Called after the key is removed, so the parent can re-show the entry modal. */
  onKeyRemoved: () => void;
  /** Called after a key is saved from within Settings. */
  onKeySaved: () => void;
}

type TestState = { status: "idle" } | { status: "testing" } | { status: "success"; message?: string } | { status: "error"; message: string };

export default function SettingsPanel({ isOpen, onClose, onKeyRemoved, onKeySaved }: SettingsPanelProps) {
  const [storedKey, setStoredKey] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [testState, setTestState] = useState<TestState>({ status: "idle" });
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Refresh status whenever the panel is opened.
  useEffect(() => {
    if (isOpen) {
      setStoredKey(getStoredApiKey());
      setInputValue("");
      setShowKey(false);
      setTestState({ status: "idle" });
      setSaveError(null);
      setSaveSuccess(false);
    }
  }, [isOpen]);

  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSaveSuccess(false);

    const trimmed = inputValue.trim();
    if (!trimmed) {
      setSaveError("Enter a new key above before saving, or use Remove Key instead.");
      return;
    }

    setIsSaving(true);
    const result = await validateApiKey(trimmed);
    setIsSaving(false);

    if (!result.valid) {
      setSaveError(result.error || "This API key could not be verified.");
      return;
    }

    saveApiKey(trimmed);
    setStoredKey(trimmed);
    setInputValue("");
    setSaveSuccess(true);
    setTestState({ status: "idle" });
    onKeySaved();
  };

  const handleTestKey = async () => {
    const candidate = inputValue.trim() || storedKey || "";
    if (!candidate) {
      setTestState({ status: "error", message: "There's no key to test yet — enter one above first." });
      return;
    }

    setTestState({ status: "testing" });
    const result = await validateApiKey(candidate);
    if (result.valid) {
      setTestState({ status: "success", message: result.warning });
    } else {
      setTestState({ status: "error", message: result.error || "This key isn't working." });
    }
  };

  const handleRemoveKey = () => {
    removeApiKey();
    setStoredKey(null);
    setInputValue("");
    setSaveError(null);
    setSaveSuccess(false);
    setTestState({ status: "idle" });
    onKeyRemoved();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="bg-zinc-950 border border-white/5 rounded-3xl p-6 w-full max-w-md shadow-2xl relative max-h-[85vh] overflow-y-auto flex flex-col"
            id="settings-panel"
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10"
              id="close-settings-button"
            >
              <X size={16} />
            </button>

            <h2 className="text-xl font-black mb-1 font-sans text-pink-400 flex items-center gap-1.5">
              <SettingsIcon size={18} />
              <span>Settings</span>
            </h2>
            <p className="text-xs text-gray-400 leading-relaxed mb-4">
              Manage the Gemini API key that powers Zoya's voice sessions on this device.
            </p>

            {/* API Key Section */}
            <div className="bg-zinc-900 border border-white/5 p-4 rounded-2xl space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono tracking-widest text-pink-300 uppercase font-bold flex items-center gap-1.5">
                  <KeyRound size={12} />
                  <span>Gemini API Key</span>
                </span>

                {storedKey ? (
                  <span className="flex items-center gap-1 text-[10px] font-mono font-bold uppercase text-emerald-400 bg-emerald-950/40 border border-emerald-500/20 px-2 py-1 rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Saved
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-[10px] font-mono font-bold uppercase text-red-400 bg-red-950/40 border border-red-500/20 px-2 py-1 rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                    Not Saved
                  </span>
                )}
              </div>

              {storedKey && (
                <div className="text-[11px] text-zinc-400 font-mono bg-black/40 border border-white/5 rounded-lg px-3 py-2">
                  Current key: <span className="text-zinc-200">{maskApiKey(storedKey)}</span>
                </div>
              )}

              <div>
                <label className="text-[10px] font-mono font-bold tracking-wider text-zinc-500 uppercase block mb-1.5">
                  {storedKey ? "Change API Key" : "Add API Key"}
                </label>
                <div className="relative">
                  <input
                    type={showKey ? "text" : "password"}
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder={storedKey ? "Enter a new key to replace it..." : "AIzaSy..."}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 pr-11 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-pink-500/50 font-mono"
                    id="settings-api-key-input"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-zinc-400 hover:text-white transition-colors"
                    id="settings-toggle-show-api-key-button"
                    aria-label={showKey ? "Hide API key" : "Show API key"}
                  >
                    {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>

              {saveError && (
                <div className="flex items-start gap-2 bg-red-950/50 border border-red-500/30 rounded-xl px-3 py-2.5 text-[11px] text-red-200">
                  <AlertCircle size={13} className="text-red-400 shrink-0 mt-0.5" />
                  <span>{saveError}</span>
                </div>
              )}

              {saveSuccess && !saveError && (
                <div className="flex items-start gap-2 bg-emerald-950/40 border border-emerald-500/25 rounded-xl px-3 py-2.5 text-[11px] text-emerald-200">
                  <CheckCircle2 size={13} className="text-emerald-400 shrink-0 mt-0.5" />
                  <span>Key saved successfully.</span>
                </div>
              )}

              {testState.status === "success" && (
                <div className="flex items-start gap-2 bg-emerald-950/40 border border-emerald-500/25 rounded-xl px-3 py-2.5 text-[11px] text-emerald-200">
                  <CheckCircle2 size={13} className="text-emerald-400 shrink-0 mt-0.5" />
                  <span>{testState.message || "This key is working."}</span>
                </div>
              )}

              {testState.status === "error" && (
                <div className="flex items-start gap-2 bg-red-950/50 border border-red-500/30 rounded-xl px-3 py-2.5 text-[11px] text-red-200">
                  <AlertCircle size={13} className="text-red-400 shrink-0 mt-0.5" />
                  <span>{testState.message}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleTestKey}
                  disabled={testState.status === "testing"}
                  className="py-2.5 px-3 bg-white/5 hover:bg-white/10 disabled:opacity-60 border border-white/10 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                  id="test-api-key-button"
                >
                  {testState.status === "testing" ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <ShieldCheck size={13} />
                  )}
                  <span>Test API Key</span>
                </button>

                <button
                  type="button"
                  onClick={handleRemoveKey}
                  disabled={!storedKey}
                  className="py-2.5 px-3 bg-red-950/40 hover:bg-red-950/60 disabled:opacity-40 disabled:cursor-not-allowed border border-red-500/20 text-red-300 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                  id="remove-api-key-button"
                >
                  <Trash2 size={13} />
                  <span>Remove Key</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleSaveChanges}
                disabled={isSaving}
                className="w-full py-3 px-4 bg-gradient-to-r from-pink-500 to-rose-600 hover:opacity-90 disabled:opacity-60 disabled:cursor-wait text-white font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-pink-500/20"
                id="settings-save-api-key-button"
              >
                {isSaving ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck size={14} />
                    <span>Save Changes</span>
                  </>
                )}
              </button>

              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 text-[11px] text-pink-400 hover:text-pink-300 font-semibold transition-colors pt-1"
                id="settings-get-free-api-key-link"
              >
                <span>Get a free Gemini API key</span>
                <ExternalLink size={11} />
              </a>
            </div>

            <button
              onClick={onClose}
              className="w-full py-3 px-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-bold transition-colors mt-4 shrink-0"
              id="confirm-settings-button"
            >
              Done
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

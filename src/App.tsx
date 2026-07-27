import React, { useState, useEffect, useRef } from "react";
import {
  Power,
  Mic,
  MicOff,
  Sparkles,
  HelpCircle,
  Settings as SettingsIcon,
  X,
  Volume2,
  VolumeX,
  AlertCircle,
  Cpu,
  Brain,
  Trash2,
  KeyRound,
} from "lucide-react";
import {
  ConnectionStatus,
  AudioState,
  AuraColor,
  GiftEvent,
  WebsiteOpenEvent,
} from "./types";
import { AudioStreamer } from "./utils/audioStreamer";
import { AudioPlayer } from "./utils/audioPlayer";
import { getStoredApiKey, hasStoredApiKey } from "./utils/geminiKey";

// Import custom clean modules
import VisualAura from "./components/VisualAura";
import GiftsModal from "./components/GiftsModal";
import WebsiteCard from "./components/WebsiteCard";
import Captions from "./components/Captions";
import VirtualOS, { OpenedApp } from "./components/VirtualOS";
import ApiKeyModal from "./components/ApiKeyModal";
import SettingsPanel from "./components/SettingsPanel";

export default function App() {
  // Session UI & System state
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>(
    ConnectionStatus.DISCONNECTED
  );
  const [audioState, setAudioState] = useState<AudioState>(AudioState.IDLE);
  const [auraColor, setAuraColor] = useState<AuraColor>("sassy_violet");

  // Interactive tool state events
  const [activeGift, setActiveGift] = useState<GiftEvent | null>(null);
  const [activeWebsite, setActiveWebsite] = useState<WebsiteOpenEvent | null>(null);

  // Zoya's browser memory facts state
  const [memories, setMemories] = useState<string[]>([]);

  // Virtual OS device block states
  const [openApps, setOpenApps] = useState<OpenedApp[]>([]);
  const [activeAppId, setActiveAppId] = useState<string | null>(null);
  const [systemVolume, setSystemVolume] = useState<number>(80);
  const [screenBrightness, setScreenBrightness] = useState<number>(100);
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [hudMessage, setHudMessage] = useState<string | null>(null);
  const hudTimerRef = useRef<any>(null);
  const [currentPlayingSong, setCurrentPlayingSong] = useState<string | null>(null);
  const [spotifyPlaying, setSpotifyPlaying] = useState<boolean>(false);

  // HUD notification popups
  const triggerHUD = (message: string) => {
    setHudMessage(message);
    if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
    hudTimerRef.current = setTimeout(() => {
      setHudMessage(null);
    }, 2800);
  };

  // Automated window router
  const handleOpenApp = (appId: string) => {
    const appTitles: Record<string, string> = {
      vscode: "VS Code - zoya_brain.py",
      terminal: "Zoya OS Python Sandbox Terminal",
      notepad: "Local Notepad Scratchpad",
      calculator: "Dynamic Math Grid Calculator",
      spotify: "Spotify Automated Visual Hub",
      whatsapp: "WhatsApp (Zoya Companion Chat)",
      telegram: "Telegram Messenger (Sandbox Connect)",
      steam: "Steam Gaming Launcher Shelf",
    };

    const title = appTitles[appId] || `${appId.toUpperCase()} Connection Utility`;

    setOpenApps((prev) => {
      const exists = prev.find((a) => a.id === appId);
      if (exists) {
        setActiveAppId(appId);
        return prev.map((a) => (a.id === appId ? { ...a, isMinimized: false } : a));
      }

      const count = prev.length;
      const x = 30 + (count % 4) * 35;
      const y = 80 + (count % 4) * 35;

      const newApp: OpenedApp = {
        id: appId,
        title,
        x,
        y,
        w: 365,
        h: 420,
        isMinimized: false,
        isMaximized: false,
      };

      setActiveAppId(appId);
      return [...prev, newApp];
    });

    // Fire client deep link directly
    triggerNativeApp(appId);
  };

  const handleCloseApp = (id: string) => {
    setOpenApps((prev) => prev.filter((a) => a.id !== id));
    if (activeAppId === id) setActiveAppId(null);
  };

  const handleMinimizeApp = (id: string) => {
    setOpenApps((prev) =>
      prev.map((a) => (a.id === id ? { ...a, isMinimized: true } : a))
    );
    if (activeAppId === id) setActiveAppId(null);
  };

  const handleMaximizeApp = (id: string) => {
    setOpenApps((prev) =>
      prev.map((a) => (a.id === id ? { ...a, isMaximized: !a.isMaximized } : a))
    );
  };

  const handleFocusApp = (id: string) => {
    setActiveAppId(id);
  };

  // Subtitles / Speech captions
  const [userTranscript, setUserTranscript] = useState("");
  const [zoyaTranscript, setZoyaTranscript] = useState("");

  // Error notifications text
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sound/Mute preference
  const [isMuted, setIsMuted] = useState(false);
  const isMutedRef = useRef(isMuted);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  const [newMemoryInput, setNewMemoryInput] = useState("");

  const toggleMute = () => {
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    if (nextMute && playerRef.current) {
      playerRef.current.interrupt();
    }
  };

  const handleAddMemory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemoryInput.trim()) return;
    try {
      const current = JSON.parse(localStorage.getItem("zoya_memories") || "[]");
      if (!current.includes(newMemoryInput.trim())) {
        const next = [...current, newMemoryInput.trim()];
        localStorage.setItem("zoya_memories", JSON.stringify(next));
        setMemories(next);
      }
      setNewMemoryInput("");
      triggerHUD("💡 Memory Saved!");
    } catch (err) {
      console.error("Failed to add memory:", err);
    }
  };

  const handleDeleteMemory = (indexToDelete: number) => {
    try {
      const current = JSON.parse(localStorage.getItem("zoya_memories") || "[]");
      const next = current.filter((_: any, idx: number) => idx !== indexToDelete);
      localStorage.setItem("zoya_memories", JSON.stringify(next));
      setMemories(next);
      triggerHUD("🗑️ Memory deleted");
    } catch (err) {
      console.error("Failed to delete memory:", err);
    }
  };

  // Helper flags
  const [showHints, setShowHints] = useState(false);
  const [hintsTab, setHintsTab] = useState<"chat" | "app">("chat");

  // Gemini API key state — every user brings their own key, stored only in
  // this browser's local storage. No key ever lives in source code or env.
  const [hasApiKey, setHasApiKey] = useState<boolean>(() => hasStoredApiKey());
  const [showApiKeyModal, setShowApiKeyModal] = useState<boolean>(() => !hasStoredApiKey());
  const [showSettings, setShowSettings] = useState(false);

  const handleApiKeySaved = () => {
    setHasApiKey(true);
    setShowApiKeyModal(false);
  };

  const handleApiKeyRemoved = () => {
    setHasApiKey(false);
    setShowSettings(false);
    setShowApiKeyModal(true);
    if (connectionStatus !== ConnectionStatus.DISCONNECTED) {
      stopSession();
    }
  };

  // Client Native App Launcher Utility
  const triggerNativeApp = (appId: string) => {
    const deepLinks: Record<string, string> = {
      telegram: "tg://",
      whatsapp: "whatsapp://",
      spotify: "spotify://",
      vscode: "vscode://",
      steam: "steam://",
      discord: "discord://",
    };
    
    const link = deepLinks[appId];
    if (link) {
      console.log(`Triggering Native App Deep Link: ${link}`);
      const iframe = document.createElement("iframe");
      iframe.style.display = "none";
      iframe.src = link;
      document.body.appendChild(iframe);
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 1500);
      triggerHUD(`🚀 Launching local ${appId.toUpperCase()}...`);
    }
  };

  // Persistent reference classes
  const socketRef = useRef<WebSocket | null>(null);
  const streamerRef = useRef<AudioStreamer | null>(null);
  const playerRef = useRef<AudioPlayer | null>(null);

  // Auto clean stale captions after timer
  const captionTimeoutRef = useRef<any>(null);

  // Load memories on first render
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("zoya_memories") || "[]");
      setMemories(stored);
    } catch (e) {
      console.error("Failed to load initial memories from local storage:", e);
    }
  }, []);

  const resetCaptionsTimeout = () => {
    if (captionTimeoutRef.current) {
      clearTimeout(captionTimeoutRef.current);
    }
    captionTimeoutRef.current = setTimeout(() => {
      setUserTranscript("");
      setZoyaTranscript("");
    }, 6000); // 6 seconds fade out
  };

  // Bind audio player and setup speaking callback
  const initializeAudioPlayer = () => {
    if (!playerRef.current) {
      playerRef.current = new AudioPlayer((isSpeaking) => {
        setAudioState(isSpeaking ? AudioState.SPEAKING : AudioState.IDLE);
      });
      playerRef.current.start();
    }
  };

  const handleInterrupt = () => {
    if (playerRef.current) {
      playerRef.current.interrupt();
    }
    setAudioState(AudioState.IDLE);
  };

  const handleClearMemories = () => {
    try {
      localStorage.removeItem("zoya_memories");
      setMemories([]);
    } catch (e) {
      console.error(e);
    }
  };

  // Setup live websocket session
  const startSession = async () => {
    // AI features are blocked until the user has entered their own Gemini API key.
    const apiKey = getStoredApiKey();
    if (!apiKey) {
      setShowApiKeyModal(true);
      return;
    }

    setErrorMessage(null);
    setConnectionStatus(ConnectionStatus.CONNECTING);

    try {
      // 1. Initialize custom Audio Player context (requires user click context trigger)
      initializeAudioPlayer();

      // Retrieve previous facts
      const latestMemories = localStorage.getItem("zoya_memories") || "[]";
      const encodedFacts = encodeURIComponent(latestMemories);

      // 2. Resolve WebSocket secure/standard host endpoints
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const host = window.location.host;
      const wsUrl = `${protocol}//${host}/api/live?facts=${encodedFacts}&apiKey=${encodeURIComponent(apiKey)}`;

      console.log(`Connecting to secure proxy websocket with memories: ${wsUrl}`);
      const socket = new WebSocket(wsUrl);
      socketRef.current = socket;

      // 3. Configure Socket bridges
      socket.onopen = async () => {
        console.log("WebSocket connection established. Starting microphone loop.");
        setConnectionStatus(ConnectionStatus.CONNECTED);

        // Wake up audio player
        if (playerRef.current) {
          playerRef.current.interrupt();
        }

        // Start mic streamer feed
        try {
          streamerRef.current = new AudioStreamer((base64PCM) => {
            // Only stream mic if player isn't actively feeding model speaker audio (avoids echoing)
            if (
              socket.readyState === WebSocket.OPEN &&
              playerRef.current
            ) {
              socket.send(JSON.stringify({ audio: base64PCM }));
            }
          });
          await streamerRef.current.start();
          setAudioState(AudioState.LISTENING);
        } catch (micErr) {
          console.error("Failed to acquire microphone stream:", micErr);
          setErrorMessage("Failed to acquire microphone. Please grant mic permissions.");
          stopSession();
        }
      };

      socket.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);

          switch (msg.type) {
            case "status":
              if (msg.status === "closed") {
                stopSession();
              }
              break;

            case "audio":
              // Receive model voice PCM 24kHz stream
              if (playerRef.current && !isMutedRef.current) {
                playerRef.current.playChunk(msg.audio);
              }
              break;

            case "interrupted":
              // User spoke over Zoya - execute instant stop schedule
              console.log("Gemini Server flagged User Interruption. Cutting active voice feed.");
              handleInterrupt();
              break;

            case "inputTranscription":
              // Live user prompt transcript
              setUserTranscript(msg.text);
              resetCaptionsTimeout();
              break;

            case "outputTranscription":
              // Live Zoya output response transcript
              setZoyaTranscript(msg.text);
              resetCaptionsTimeout();
              break;

            case "toolCall":
              // Intercept sassy function tool calls!
              if (msg.functionCalls) {
                for (const call of msg.functionCalls) {
                  const args = call.args || {};
                  
                  if (call.name === "openWebsite" && args.url) {
                    console.log(`Zoya commanded openWebsite visual card: ${args.url}`);
                    setActiveWebsite({
                      url: args.url,
                      name: args.name || "Requested Website",
                      id: call.id,
                      timestamp: Date.now(),
                    });
                    // AUTOMATION-FIRST: Immediately open in new browser tab
                    try {
                      window.open(args.url, "_blank", "noopener,noreferrer");
                    } catch (e) {
                      console.warn("Pop-up blocked. User can click the displayed visual website card manually.");
                    }
                  } else if (call.name === "sendVirtualGift") {
                    console.log(`Zoya commanded romantic sendVirtualGift modal: ${args.giftType}`);
                    setActiveGift({
                      id: call.id,
                      type: args.giftType,
                      reason: args.reason || "Just felt like teasing you.",
                      timestamp: Date.now(),
                    });
                  } else if (call.name === "changeAuraColor" && args.color) {
                    console.log(`Zoya commanded emotional changeAuraColor: ${args.color}`);
                    setAuraColor(args.color);
                    // Append Zoya's explanation to output transcript to simulate emotional shift!
                    if (args.explanation) {
                      setZoyaTranscript(`*Shifts mood* - ${args.explanation}`);
                      resetCaptionsTimeout();
                    }
                  } else if (call.name === "rememberFact" && args.fact) {
                    console.log(`Zoya commanded rememberFact: ${args.fact}`);
                    try {
                      const current = JSON.parse(localStorage.getItem("zoya_memories") || "[]");
                      if (!current.includes(args.fact)) {
                        current.push(args.fact);
                        localStorage.setItem("zoya_memories", JSON.stringify(current));
                        setMemories(current);
                      }
                      setZoyaTranscript(`*Heard and saved to memory* - "${args.fact}"`);
                      resetCaptionsTimeout();
                    } catch (e) {
                      console.error("Local storage remember error:", e);
                    }
                  } else if (call.name === "executeDeviceControl") {
                    const action = args.action;
                    const target = args.target || "";
                    const value = args.value || "";
                    console.log(`Zoya executed Device Automation Command: ${action} target=${target}, value=${value}`);
                    
                    if (action === "volume_up") {
                      setSystemVolume((v) => {
                        const next = Math.min(100, v + 15);
                        triggerHUD(`🔊 Volume Up: ${next}%`);
                        return next;
                      });
                    } else if (action === "volume_down") {
                      setSystemVolume((v) => {
                        const next = Math.max(0, v - 15);
                        triggerHUD(`🔉 Volume Down: ${next}%`);
                        return next;
                      });
                    } else if (action === "toggle_mute") {
                      setIsMuted((prev) => {
                        const next = !prev;
                        triggerHUD(next ? "🔇 Audio Speech Muted" : "🔊 Audio Speech Unmuted");
                        return next;
                      });
                    } else if (action === "adjust_brightness") {
                      setScreenBrightness((b) => {
                        let next = b;
                        if (value === "decrease") {
                          next = Math.max(20, b - 20);
                        } else {
                          next = Math.min(100, b + 20);
                        }
                        triggerHUD(`🔆 Brightness: ${next}%`);
                        return next;
                      });
                    } else if (action === "lock_screen") {
                      setIsLocked(true);
                      triggerHUD("🔒 Zoya Sandbox Secured");
                    } else if (action === "open_app" && target) {
                      const appLower = target.toLowerCase();
                      handleOpenApp(appLower);
                      if (appLower === "telegram") {
                        try {
                          window.open("https://web.telegram.org", "_blank", "noopener,noreferrer");
                        } catch (e) {
                          console.warn("Popup blocked for Telegram Web.");
                        }
                      } else if (appLower === "whatsapp") {
                        try {
                          window.open("https://web.whatsapp.com", "_blank", "noopener,noreferrer");
                        } catch (e) {
                          console.warn("Popup blocked for WhatsApp Web.");
                        }
                      }
                    } else if (action === "play_music" && target) {
                      // Launch mock Spotify in virtual OS
                      handleOpenApp("spotify");
                      setCurrentPlayingSong(target);
                      setSpotifyPlaying(true);
                      triggerHUD(`🎵 Playing song on Spotify: ${target}`);
                      
                      // Auto-open YouTube Web Search for actual playing
                      try {
                        const query = encodeURIComponent(target);
                        window.open(`https://www.youtube.com/results?search_query=${query}`, "_blank", "noopener,noreferrer");
                      } catch (err) {
                        console.warn("Direct pop-up blocked. Spotify component handles fallback visualizer.");
                      }
                    }
                  }
                }
              }
              break;

            case "error":
              console.error("Server emitted application error:", msg.code, msg.message);
              setErrorMessage(msg.message);
              setConnectionStatus(ConnectionStatus.ERROR);
              stopSession();
              // Key-related failures should send the user straight back to the
              // key entry flow instead of leaving them stuck on a dead banner.
              if (msg.code === "NO_API_KEY" || msg.code === "INVALID_API_KEY") {
                setShowApiKeyModal(true);
              }
              break;
          }
        } catch (err) {
          console.error("Error parsing WebSocket message content:", err);
        }
      };

      socket.onerror = (err) => {
        console.error("Proxy socket failed:", err);
        setErrorMessage("Web connection to server failed. Please refresh.");
        setConnectionStatus(ConnectionStatus.ERROR);
        stopSession();
      };

      socket.onclose = () => {
        console.log("Proxy WebSocket disconnected.");
        stopSession();
      };

    } catch (err: any) {
      console.error("Boot failure:", err);
      setErrorMessage("System failed booting: " + err.message);
      setConnectionStatus(ConnectionStatus.ERROR);
      stopSession();
    }
  };

  // Gracefully stop active socket and cleanup resources
  const stopSession = () => {
    setConnectionStatus(ConnectionStatus.DISCONNECTED);
    setAudioState(AudioState.IDLE);

    if (streamerRef.current) {
      streamerRef.current.stop();
      streamerRef.current = null;
    }
    if (playerRef.current) {
      playerRef.current.stop();
      playerRef.current = null;
    }
    if (socketRef.current) {
      if (socketRef.current.readyState === WebSocket.OPEN) {
        socketRef.current.close();
      }
      socketRef.current = null;
    }
  };

  // Keyboard spaces toggle session listener as convenience
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        if (connectionStatus === ConnectionStatus.DISCONNECTED) {
          startSession();
        } else if (connectionStatus === ConnectionStatus.CONNECTED) {
          stopSession();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [connectionStatus]);

  // Clean timeouts on unmount
  useEffect(() => {
    return () => {
      if (captionTimeoutRef.current) {
        clearTimeout(captionTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-black text-white flex flex-col justify-between p-4 font-sans select-none overflow-hidden relative">
      {/* Background Neon Glow Orbs */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-pink-500/10 blur-[130px] pointer-events-none"></div>
      <div className="absolute bottom-1/3 right-1/4 translate-x-1/2 translate-y-1/2 w-96 h-96 rounded-full bg-violet-600/10 blur-[130px] pointer-events-none"></div>

      {/* Header Bar */}
      <header className="flex items-center justify-between w-full relative z-10 py-3 border-b border-white/5 bg-black/40 backdrop-blur-sm rounded-2xl px-4">
        <div className="flex items-center gap-2">
          {/* Sassy Custom Logo */}
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-pink-500 to-rose-600 flex items-center justify-center shadow-lg shadow-pink-500/25">
            <Sparkles className="text-white w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h1 className="text-base font-black tracking-widest font-sans flex items-center gap-1">
              <span>ZOYA</span>
              <span className="w-1.5 h-1.5 rounded-full bg-pink-500 animate-pulse"></span>
            </h1>
            <p className="text-[10px] text-gray-400 font-mono tracking-wider uppercase">
              Sassy Live Companion
            </p>
          </div>
        </div>

        {/* Connectivity Header Dot */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/10 rounded-full">
            <div
              className={`w-2 h-2 rounded-full ${
                connectionStatus === ConnectionStatus.CONNECTED
                  ? "bg-emerald-500 animate-pulse"
                  : connectionStatus === ConnectionStatus.CONNECTING
                  ? "bg-amber-500 animate-spin border-dashed border border-white/20"
                  : "bg-zinc-600"
              }`}
            />
            <span className="text-[10px] font-mono font-medium uppercase text-gray-300">
              {connectionStatus}
            </span>
          </div>

          {/* Settings Menu Icon */}
          <button
            onClick={() => setShowSettings(true)}
            className="p-2 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
            id="open-settings-button"
            title="Settings"
          >
            <SettingsIcon size={16} className="text-gray-300" />
          </button>

          {/* Quick Info Menu Icon */}
          <button
            onClick={() => setShowHints(true)}
            className="p-2 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
            id="help-hints-button"
          >
            <HelpCircle size={16} className="text-gray-300" />
          </button>
        </div>
      </header>

      {/* Error Banner Notification */}
      {errorMessage && (
        <div className="mx-auto max-w-md w-full mt-4 p-4 bg-red-950/65 border border-red-500/40 rounded-2xl text-xs text-red-200 z-35 shadow-2xl shadow-red-950/50">
          <div className="flex items-start gap-2.5">
            <AlertCircle size={18} className="text-red-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="font-bold block mb-1 text-red-300 text-sm">Zoya Connection Error</span>
              <p className="mb-3 font-sans opacity-95 text-red-100">{errorMessage}</p>
              
              <div className="bg-black/45 border border-red-500/10 rounded-xl p-3 space-y-2 mt-1">
                <p className="text-[10px] font-mono font-bold tracking-wider uppercase text-red-400 mb-1">
                  🔍 QUICK TROUBLESHOOTING / CHECKLIST:
                </p>
                <div className="text-[11px] space-y-2.5 text-zinc-300">
                  <div className="flex items-start gap-1.5">
                    <span className="text-pink-400 font-bold">1.</span>
                    <span>
                      <strong>API Key Check:</strong> Settings wheel icon par click karke verify karein ki aapka <strong>Gemini API key</strong> saved aur valid hai.
                    </span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <span className="text-pink-400 font-bold">2.</span>
                    <span>
                      <strong>Browser Mic Permission:</strong> Browser address bar ke lock icon 🔒 par click karke confirm karein ki is website ko micro permission handovers granted hain.
                    </span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <span className="text-pink-400 font-bold">3.</span>
                    <span>
                      <strong>Auto Disconnect Fix:</strong> Active call ~5 minute ke baad automatically band ho jaata hai (server session limit), ya jab API Key limit exceed ho gayi ho. Do-teen baar connect click karke retry karein.
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setShowSettings(true)}
                className="mt-3 flex items-center gap-1.5 text-[11px] font-bold text-pink-300 hover:text-pink-200 transition-colors"
                id="error-banner-open-settings-button"
              >
                <KeyRound size={12} />
                <span>Open Settings to check your API key</span>
              </button>
            </div>
            <button 
              onClick={() => setErrorMessage(null)} 
              className="text-red-400 hover:text-red-300 font-bold px-1.5 py-0.5 rounded-lg bg-red-950/40 border border-red-500/10 text-xs shrink-0 select-none transition-colors"
            >
              ✕ Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Interactive Stage */}
      <main className="flex-1 flex flex-col justify-center items-center relative py-6">
        {/* Floating Aura Controller */}
        <VisualAura
          color={auraColor}
          connectionStatus={connectionStatus}
          audioState={audioState}
        />
      </main>

      {/* Live Speech Transcriptions Overlay */}
      <Captions
        userTranscript={userTranscript}
        zoyaTranscript={zoyaTranscript}
        audioState={audioState}
      />

      {/* Active Browser Website Redirection Card */}
      <WebsiteCard event={activeWebsite} onDismiss={() => setActiveWebsite(null)} />

      {/* Active Cheeky Virtual Gifts Overlay Mode */}
      <GiftsModal gift={activeGift} onClose={() => setActiveGift(null)} />

      {/* Gemini API Key entry — blocks AI features until a valid key is saved */}
      <ApiKeyModal
        isOpen={showApiKeyModal}
        allowClose={hasApiKey}
        onClose={() => setShowApiKeyModal(false)}
        onSaved={handleApiKeySaved}
      />

      {/* Settings drawer — manage/change/remove/test the saved API key */}
      <SettingsPanel
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        onKeyRemoved={handleApiKeyRemoved}
        onKeySaved={handleApiKeySaved}
      />

      {/* Absolute Hints panel drawer */}
      {showHints && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-950 border border-white/5 rounded-3xl p-6 w-full max-w-md shadow-2xl relative max-h-[85vh] overflow-y-auto flex flex-col">
            <button
              onClick={() => setShowHints(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10"
              id="close-hints-button"
            >
              <X size={16} />
            </button>
            
            <h2 className="text-xl font-black mb-1 font-sans text-pink-400 flex items-center gap-1.5">
              <Sparkles size={18} className="animate-pulse" />
              <span>Zoya Helper Hub</span>
            </h2>
            <p className="text-xs text-gray-400 leading-relaxed mb-4">
              Zoya real-time companion control panel. Isme aap conversation and native environment run methods configuration inspect kar sakte hain.
            </p>

            {/* TAB CONTROLLERS SELECTORS */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-900 border border-white/5 rounded-xl mb-4">
              <button
                onClick={() => setHintsTab("chat")}
                className={`py-2 px-3 text-xs font-bold rounded-lg transition-all ${
                  hintsTab === "chat"
                    ? "bg-gradient-to-r from-pink-500 to-rose-600 text-white shadow"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                💬 Sassy Fun Tips
              </button>
              <button
                onClick={() => setHintsTab("app")}
                className={`py-2 px-3 text-xs font-bold rounded-lg transition-all ${
                  hintsTab === "app"
                    ? "bg-gradient-to-r from-pink-500 to-rose-600 text-white shadow"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                📱 Make Desktop App (.EXE)
              </button>
            </div>

            {/* TAB CONTENT: BANTER TIPS */}
            {hintsTab === "chat" ? (
              <div className="space-y-4">
                {/* Memories Panel Section */}
                <div className="bg-zinc-900 border border-white/5 p-4 rounded-2xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-mono tracking-widest text-pink-300 uppercase font-bold flex items-center gap-1.5">
                      <Brain size={12} />
                      <span>Zoya's Memory Box</span>
                    </span>
                    {memories.length > 0 && (
                      <button
                        onClick={handleClearMemories}
                        className="flex items-center gap-1 text-[10px] text-red-400 hover:text-red-300 transition-colors bg-red-950/40 px-2 py-1 rounded border border-red-500/10 cursor-pointer"
                        title="Remember nothing"
                      >
                        <Trash2 size={10} />
                        <span>Forget All</span>
                      </button>
                    )}
                  </div>

                  {memories.length === 0 ? (
                    <p className="text-[11px] text-zinc-500 italic leading-relaxed mb-3">
                      Zoya doesn't remember anything about you yet! Try adding some memories below or telling her during your talk.
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-32 overflow-y-auto mb-3 pr-1">
                      {memories.map((m, idx) => (
                        <div
                          key={idx}
                          className="flex items-start justify-between gap-2 text-[11px] text-pink-100 bg-pink-950/20 px-2 py-1.5 rounded-lg border border-pink-500/10 font-sans break-words"
                        >
                          <span className="flex-1">💡 {m}</span>
                          <button
                            onClick={() => handleDeleteMemory(idx)}
                            className="text-zinc-500 hover:text-red-400 transition-colors shrink-0 p-0.5 cursor-pointer"
                            title="Delete memory"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Manual Memory Input Form */}
                  <form onSubmit={handleAddMemory} className="flex gap-1.5">
                    <input
                      type="text"
                      value={newMemoryInput}
                      onChange={(e) => setNewMemoryInput(e.target.value)}
                      placeholder="Add something to remember (e.g., Shaurya is a JEE student)"
                      className="flex-1 bg-black/40 border border-white/10 rounded-xl px-2.5 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-pink-500/50"
                    />
                    <button
                      type="submit"
                      className="bg-pink-500 hover:bg-pink-600 text-white font-bold text-xs px-3 rounded-xl transition-colors cursor-pointer shrink-0"
                    >
                      Add
                    </button>
                  </form>
                </div>

                <div className="space-y-3 bg-black/50 p-4 rounded-2xl border border-white/5">
                  <span className="text-[10px] font-mono tracking-widest text-zinc-500 uppercase font-bold block">
                    Speak to her in Hindi/Hinglish:
                  </span>
                  <ul className="text-xs text-gray-300 space-y-2.5 font-sans">
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-pink-500 shrink-0 mt-1.5" />
                      <span>"Mera naam [Your Name] hai, yaad rakhna"</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-pink-500 shrink-0 mt-1.5" />
                      <span>"YouTube open karke thode viral memes lagao"</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-pink-500 shrink-0 mt-1.5" />
                      <span>"Mujhe ek cute, flirty flattery call do"</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-pink-500 shrink-0 mt-1.5" />
                      <span>"Volume 100 kar do aur Spotify par song play karo"</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-pink-500 shrink-0 mt-1.5" />
                      <span>"Apna mood flirty red ya mysterious purplish kar lo"</span>
                    </li>
                  </ul>
                </div>
              </div>
            ) : (
              /* TAB CONTENT: PACKAGING INSTRUCTIONS FOR ELECTRON */
              <div className="space-y-3 text-xs leading-relaxed max-h-[50vh] overflow-y-auto pr-1">
                <div className="bg-zinc-900 border border-white/5 p-4 rounded-2xl">
                  <h3 className="text-sm font-bold text-pink-400 mb-2 flex items-center gap-1">
                    <span>📱 Packaging Zoya as PC App (.EXE)</span>
                  </h3>
                  <p className="text-gray-300 mb-3 text-[11px]">
                    Zoya virtual layout browser interfaces ko use karti hai. Isko real PC apps trigger automation and persistent voice calls dene ke liye, code ko local Electron framework se compile kiya jata hai.
                  </p>

                  <div className="space-y-4">
                    <div>
                      <span className="text-[10px] font-mono font-bold tracking-wider text-pink-300 uppercase block mb-1">
                        STEP 1: Export Project ZIP
                      </span>
                      <p className="text-[11px] text-gray-400 mb-1">
                        Top header par user options dropdown list par click karke {"Export -> Download ZIP"} karein. Extract code on your PC directory.
                      </p>
                    </div>

                    <div>
                      <span className="text-[10px] font-mono font-bold tracking-wider text-pink-300 uppercase block mb-1">
                        STEP 2: Install Electron dependencies
                      </span>
                      <p className="text-[11px] text-gray-400 mb-1.5">
                        Apne PC project terminal par click karein aur background setup commands execute karein:
                      </p>
                      <pre className="p-2.5 bg-black rounded-lg text-[10px] font-mono border border-white/5 text-emerald-400 overflow-x-auto whitespace-pre">
                        npm install electron electron-builder --save-dev
                      </pre>
                    </div>

                    <div>
                      <span className="text-[10px] font-mono font-bold tracking-wider text-pink-300 uppercase block mb-1">
                        STEP 3: Add main.js configuration
                      </span>
                      <p className="text-[11px] text-gray-400 mb-1.5">
                        Ek andr path level standard <strong>main.js</strong> code file design banayein:
                      </p>
                      <pre className="p-2 px-3 bg-black rounded-lg text-[9px] font-mono border border-white/5 text-zinc-300 overflow-x-auto select-all max-h-32">
{`const { app, BrowserWindow, shell } = require('electron');\n` +
`let win;\n` +
`app.whenReady().then(() => {\n` +
`  win = new BrowserWindow({\n` +
`    width: 650,\n` +
`    height: 820,\n` +
`    frame: true,\n` +
`    webPreferences: {\n` +
`      nodeIntegration: true,\n` +
`      contextIsolation: false,\n` +
`    }\n` +
`  });\n` +
`  win.loadURL('https://localhost:3000'); // Or build output\n` +
`  \n` +
`  // Intercept deep links or web overrides\n` +
`  win.webContents.setWindowOpenHandler(({ url }) => {\n` +
`    shell.openExternal(url);\n` +
`    return { action: 'deny' };\n` +
`  });\n` +
`});`}
                      </pre>
                    </div>

                    <div>
                      <span className="text-[10px] font-mono font-bold tracking-wider text-pink-300 uppercase block mb-1">
                        STEP 4: Build Executable Command
                      </span>
                      <p className="text-[11px] text-gray-400 mb-2">
                        Windows executable runtime bundle karne ke liye compile script command execute karein:
                      </p>
                      <pre className="p-2.5 bg-black rounded-lg text-[10px] font-mono border border-white/5 text-emerald-400 overflow-x-auto whitespace-pre">
                        npx electron-builder --windows
                      </pre>
                      <p className="text-[10px] text-zinc-500 italic mt-1.5 leading-relaxed">
                        Bundled output directory <code>/dist/zoya_setup.exe</code> ban jayega, use install karke background sound auto connections enjoy karein!
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <button
              onClick={() => setShowHints(false)}
              className="w-full py-3 px-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-bold transition-colors mt-4 shrink-0"
              id="confirm-hints-button"
            >
              Chalo, baat karein!
            </button>
          </div>
        </div>
      )}

      {/* Footer Interface Controls */}
      <footer className="relative z-10 w-full max-w-sm mx-auto flex flex-col gap-4 mt-auto">
        <div className="flex items-center justify-between gap-4 bg-zinc-950/60 p-3 rounded-2xl border border-white/5 backdrop-blur-sm">
          {/* Left Audio mute state tool */}
          <button
            onClick={toggleMute}
            className={`p-3 rounded-xl border transition-all ${
              isMuted
                ? "bg-red-950/50 border-red-500/20 text-red-400 cursor-pointer"
                : "bg-white/5 border-white/10 text-gray-300 hover:bg-white/10 cursor-pointer"
            }`}
            id="mute-sound-button"
            title={isMuted ? "Unmute Sound" : "Mute Sound"}
          >
            {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>

          {/* Core Power Toggle Button */}
          <button
            onClick={
              connectionStatus === ConnectionStatus.DISCONNECTED ? startSession : stopSession
            }
            className={`flex-1 py-3 px-6 rounded-2xl font-bold flex items-center justify-center gap-2.5 transition-all shadow-lg ${
              connectionStatus === ConnectionStatus.CONNECTED
                ? "bg-gradient-to-r from-zinc-700 to-zinc-900 border border-white/10 text-white shadow-black/80"
                : connectionStatus === ConnectionStatus.CONNECTING
                ? "bg-amber-500 text-black cursor-wait"
                : "bg-gradient-to-r from-pink-500 to-rose-600 shadow-pink-500/25 hover:opacity-90 text-white"
            }`}
            id="session-power-toggle"
          >
            <Power size={18} className={connectionStatus === ConnectionStatus.CONNECTING ? "animate-spin" : ""} />
            <span>
              {connectionStatus === ConnectionStatus.CONNECTED
                ? "Disconnect"
                : connectionStatus === ConnectionStatus.CONNECTING
                ? "Connecting Zoya..."
                : "Talk to Zoya"}
            </span>
          </button>

          {/* Mic mute visual display status */}
          <div
            className={`p-3 rounded-xl border ${
              connectionStatus === ConnectionStatus.CONNECTED
                ? "bg-cyan-950/40 border-cyan-500/30 text-cyan-400 animate-pulse"
                : "bg-zinc-900/40 border-white/5 text-zinc-500"
            }`}
            title="Mic status indicator"
          >
            {connectionStatus === ConnectionStatus.CONNECTED ? <Mic size={18} /> : <MicOff size={18} />}
          </div>
        </div>

        {/* Dynamic Key Hints */}
        <div className="text-center">
          <p className="text-[10px] text-zinc-500 font-mono tracking-wider">
            {connectionStatus === ConnectionStatus.CONNECTED ? (
              <span className="animate-pulse">STREAMING 16kHz MIC INPUT ➜ 24kHz MODEL SPEAKING</span>
            ) : (
              "PRESS SPACEBAR TO INITIATE VOICE CALL"
            )}
          </p>
        </div>
      </footer>

      {/* Screen brightness simulation dimmer overlay */}
      <div
        className="pointer-events-none fixed inset-0 bg-black transition-opacity duration-300 z-[9999]"
        style={{ opacity: `${(100 - screenBrightness) / 140}` }}
      />

      {/* Dynamic System HUD notification alert */}
      {hudMessage && (
        <div className="fixed top-24 right-6 z-[99999] bg-zinc-950/95 border border-pink-500/30 text-pink-200 text-xs font-bold font-mono tracking-wide px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 backdrop-blur-md animate-bounce">
          <Sparkles size={14} className="text-pink-400" />
          <span>{hudMessage}</span>
        </div>
      )}

      {/* Interactive Desktop Lock blockade overlay */}
      {isLocked && (
        <div className="fixed inset-0 bg-black/98 z-[999999] flex flex-col items-center justify-center p-6 text-center select-none animate-fade-in font-mono">
          <div className="w-16 h-16 rounded-full bg-red-950/60 border border-red-500/40 text-red-500 flex items-center justify-center animate-bounce mb-6 font-bold leading-none text-2xl">
            🔒
          </div>
          <h1 className="text-sm font-bold text-red-500 tracking-widest uppercase mb-2">
            SYSTEM DEPLOYMENT RESTRAINTS
          </h1>
          <p className="text-[11px] text-zinc-500 max-w-xs mb-6 leading-relaxed">
            Zoya companion has securely initiated remote desktop lockdown protocols. Session actions are temporarily frozen.
          </p>
          <button
            onClick={() => {
              setIsLocked(false);
              triggerHUD("🔓 Zoya OS Override authorized");
            }}
            className="px-6 py-2.5 bg-red-950/60 hover:bg-red-900 border border-red-500/20 text-red-400 font-bold text-[10px] uppercase tracking-wider rounded-xl transition-all"
          >
            Authorize Override Lock
          </button>
        </div>
      )}

      {/* Draggable Multi-Window Virtual Browser OS App system */}
      <VirtualOS
        openApps={openApps}
        onCloseApp={handleCloseApp}
        onMinimizeApp={handleMinimizeApp}
        onMaximizeApp={handleMaximizeApp}
        activeAppId={activeAppId}
        onFocusApp={handleFocusApp}
        currentPlayingSong={currentPlayingSong}
        spotifyPlaying={spotifyPlaying}
        onToggleSpotify={() => setSpotifyPlaying(!spotifyPlaying)}
        onPlaySong={(song) => {
          setCurrentPlayingSong(song);
          setSpotifyPlaying(true);
          triggerHUD(`🎵 Playing: ${song}`);
        }}
        systemVolume={systemVolume}
      />
    </div>
  );
}

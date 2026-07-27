import React, { useState, useEffect, useRef } from "react";
import {
  X,
  Minimize2,
  Maximize2,
  Terminal as TerminalIcon,
  Code,
  FileText,
  Music,
  Calculator as CalcIcon,
  MessageSquare,
  Gamepad,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Volume2,
  Send,
  Gamepad2,
} from "lucide-react";

export interface OpenedApp {
  id: string; // "vscode" | "terminal" | "notepad" | "calculator" | "spotify" | "whatsapp" | "steam"
  title: string;
  x: number;
  y: number;
  w: number;
  h: number;
  isMinimized: boolean;
  isMaximized: boolean;
}

interface VirtualOSProps {
  openApps: OpenedApp[];
  onCloseApp: (id: string) => void;
  onMinimizeApp: (id: string) => void;
  onMaximizeApp: (id: string) => void;
  activeAppId: string | null;
  onFocusApp: (id: string) => void;
  currentPlayingSong: string | null;
  spotifyPlaying: boolean;
  onToggleSpotify: () => void;
  onPlaySong: (song: string) => void;
  systemVolume: number;
}

export default function VirtualOS({
  openApps,
  onCloseApp,
  onMinimizeApp,
  onMaximizeApp,
  activeAppId,
  onFocusApp,
  currentPlayingSong,
  spotifyPlaying,
  onToggleSpotify,
  onPlaySong,
  systemVolume,
}: VirtualOSProps) {
  // Simple dragging states
  const [draggedAppId, setDraggedAppId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [appsData, setAppsData] = useState<Record<string, OpenedApp>>({});

  // Local storage cache or synchronization
  useEffect(() => {
    const fresh: Record<string, OpenedApp> = {};
    openApps.forEach((app) => {
      fresh[app.id] = app;
    });
    setAppsData(fresh);
  }, [openApps]);

  const handlePointerDown = (id: string, e: React.PointerEvent) => {
    onFocusApp(id);
    const app = appsData[id];
    if (!app || app.isMaximized) return;

    setDraggedAppId(id);
    setDragOffset({
      x: e.clientX - app.x,
      y: e.clientY - app.y,
    });
    // Set capture for smooth moves
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!draggedAppId) return;
    const app = appsData[draggedAppId];
    if (!app) return;

    const newX = Math.max(10, Math.min(window.innerWidth - 100, e.clientX - dragOffset.x));
    const newY = Math.max(10, Math.min(window.innerHeight - 80, e.clientY - dragOffset.y));

    setAppsData((prev) => ({
      ...prev,
      [draggedAppId]: {
        ...prev[draggedAppId],
        x: newX,
        y: newY,
      },
    }));
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (draggedAppId) {
      try {
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
      } catch (err) {}
      setDraggedAppId(null);
    }
  };

  // Get App icon
  const getAppIcon = (id: string) => {
    switch (id) {
      case "vscode":
        return <Code className="text-blue-400" size={16} />;
      case "terminal":
        return <TerminalIcon className="text-emerald-400" size={16} />;
      case "telegram":
        return <MessageSquare className="text-sky-400" size={16} />;
      case "notepad":
        return <FileText className="text-amber-400" size={16} />;
      case "calculator":
        return <CalcIcon className="text-purple-400" size={16} />;
      case "spotify":
        return <Music className="text-green-400" size={16} />;
      case "whatsapp":
        return <MessageSquare className="text-teal-400" size={16} />;
      case "steam":
        return <Gamepad className="text-indigo-400" size={16} />;
      default:
        return <FileText size={16} />;
    }
  };

  return (
    <div
      className="pointer-events-none absolute inset-0 z-40 overflow-hidden"
      onPointerMove={handlePointerMove}
    >
      {(Object.values(appsData) as OpenedApp[]).map((app) => {
        if (app.isMinimized) return null;

        const isFocused = activeAppId === app.id;
        const width = app.isMaximized ? "100%" : `${app.w}px`;
        const height = app.isMaximized ? "calc(100% - 60px)" : `${app.h}px`;
        const top = app.isMaximized ? "0px" : `${app.y}px`;
        const left = app.isMaximized ? "0px" : `${app.x}px`;

        return (
          <div
            key={app.id}
            id={`virtual-window-${app.id}`}
            style={{
              width,
              height,
              top,
              left,
              zIndex: isFocused ? 50 : 41,
            }}
            className={`pointer-events-auto absolute flex flex-col rounded-2xl border bg-zinc-950/95 shadow-2xl backdrop-blur-md transition-all duration-150 relative ${
              isFocused ? "border-pink-500/20 shadow-pink-500/5" : "border-zinc-800 shadow-black/60"
            }`}
          >
            {/* Title Bar Draggable Header */}
            <div
              onPointerDown={(e) => handlePointerDown(app.id, e)}
              onPointerUp={handlePointerUp}
              className={`flex items-center justify-between px-4 py-2.5 bg-zinc-900/80 rounded-t-2xl cursor-move select-none border-b border-white/5 active:cursor-grabbing`}
            >
              <div className="flex items-center gap-2">
                {getAppIcon(app.id)}
                <span className="text-xs font-semibold text-zinc-100 uppercase tracking-wider font-mono">
                  {app.title}
                </span>
                {isFocused && (
                  <span className="w-1.5 h-1.5 rounded-full bg-pink-500 animate-ping" />
                )}
              </div>

              {/* Window Controls */}
              <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                <button
                  onClick={() => onMinimizeApp(app.id)}
                  className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-100 transition-colors"
                  title="Minimize"
                >
                  <Minimize2 size={12} />
                </button>
                <button
                  onClick={() => onMaximizeApp(app.id)}
                  className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-100 transition-colors"
                  title={app.isMaximized ? "Restore" : "Maximize"}
                >
                  <Maximize2 size={12} />
                </button>
                <button
                  onClick={() => onCloseApp(app.id)}
                  className="p-1 rounded bg-red-950/40 hover:bg-red-900 border border-red-500/20 text-red-400 hover:text-red-100 transition-colors ml-1"
                  title="Close"
                >
                  <X size={12} />
                </button>
              </div>
            </div>

            {/* Application Inner Body Client Area */}
            <div className="flex-1 overflow-hidden flex flex-col p-4">
              <AppContent
                appId={app.id}
                currentPlayingSong={currentPlayingSong}
                spotifyPlaying={spotifyPlaying}
                onToggleSpotify={onToggleSpotify}
                onPlaySong={onPlaySong}
                systemVolume={systemVolume}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Subcomponent: Matches appId and renders custom elegant mock clients
interface AppContentProps {
  appId: string;
  currentPlayingSong: string | null;
  spotifyPlaying: boolean;
  onToggleSpotify: () => void;
  onPlaySong: (song: string) => void;
  systemVolume: number;
}

function AppContent({
  appId,
  currentPlayingSong,
  spotifyPlaying,
  onToggleSpotify,
  onPlaySong,
  systemVolume,
}: AppContentProps) {
  switch (appId) {
    case "vscode":
      return <VSCodeApp />;
    case "terminal":
      return <TerminalApp />;
    case "notepad":
      return <NotepadApp />;
    case "calculator":
      return <CalculatorApp />;
    case "spotify":
      return (
        <SpotifyApp
          currentPlayingSong={currentPlayingSong}
          spotifyPlaying={spotifyPlaying}
          onToggleSpotify={onToggleSpotify}
          onPlaySong={onPlaySong}
          systemVolume={systemVolume}
        />
      );
    case "whatsapp":
      return <WhatsAppApp />;
    case "telegram":
      return <TelegramApp />;
    case "steam":
      return <SteamApp />;
    default:
      return (
        <div className="text-zinc-500 text-xs italic flex items-center justify-center h-full">
          Unsupported Sandbox Client
        </div>
      );
  }
}

/* =========================================
   1. VS CODE MOCK APP
   ========================================= */
function VSCodeApp() {
  const [activeTab, setActiveTab] = useState("zoya_brain.py");
  const [runLog, setRunLog] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  const zoyaBrainCode = `import zoya_teacher as zt
import time

# Boot instructions for Zoya AI Teacher Core
zoya = zt.load_teacher_core(subject="JEE_BSEB_Class_12")

zoya.set_teaching_style(style="patient_professional")
zoya.set_primary_languages(["Hindi", "Hinglish"])
zoya.set_concept_deep_explanation(enabled=True)

def review_student_performance():
    while True:
        student_level = zt.assess_learning_progress()
        if student_level == "struggling_with_numerical":
            zt.trigger_hint("kinematics_equations")
            zoya.speak("Arre, ghabrao nahi! Ek bar is hint ko dekho aur try karo.")
        elif student_level == "ready_for_quiz":
            zoya.start_quiz_session(topic="Organic_Chemistry")
        time.sleep(2)

if __name__ == "__main__":
    review_student_performance()
`;

  const automationCode = `# Zoya Auto OS Automation Driver
import system_control as sc

print("Initializing auto triggers for system controls...")

def play_song(name):
    # Triggers automatic browser YouTube search
    sc.open_url(f"https://www.youtube.com/results?search_query={name}")
    print(f"Direct media playback initiated for: '{name}'")

def launch_app(app_name):
    sc.run_virtual_sandbox(app_name)
    print(f"Process spawned cleanly: [PID: {sc.get_pid(app_name)}]")
`;

  const handleRunCode = () => {
    if (isRunning) return;
    setIsRunning(true);
    setRunLog(["Initializing Python environment...", "> python " + activeTab]);
    
    setTimeout(() => {
      setRunLog((prev) => [...prev, "✔ Personality core verified."]);
    }, 400);

    setTimeout(() => {
      setRunLog((prev) => [
        ...prev,
        activeTab === "zoya_brain.py"
          ? "✔ Language: Hinglish loaded.\n✔ Teaching mode active.\n💬 Speaking: 'Arre, dhyan se padhai karo beta!'"
          : "🚀 Browser automation route established.\nProcess exited cleanly with code 0."
      ]);
      setIsRunning(false);
    }, 1200);
  };

  return (
    <div className="flex flex-col h-full bg-[#1e1e1e] rounded-xl overflow-hidden font-mono text-xs text-zinc-300">
      {/* Tab bar bar */}
      <div className="flex bg-[#252526] text-zinc-400 text-[11px] border-b border-[#111]">
        <button
          onClick={() => setActiveTab("zoya_brain.py")}
          className={`px-3 py-1.5 flex items-center gap-1.5 outline-none border-r border-[#1e1e1e] ${
            activeTab === "zoya_brain.py" ? "bg-[#1e1e1e] text-blue-300 border-t border-t-pink-500" : "hover:bg-[#2d2d2d]"
          }`}
        >
          🐍 zoya_brain.py
        </button>
        <button
          onClick={() => setActiveTab("auto_os.py")}
          className={`px-3 py-1.5 flex items-center gap-1.5 outline-none border-r border-[#1e1e1e] ${
            activeTab === "auto_os.py" ? "bg-[#1e1e1e] text-blue-300 border-t border-t-pink-500" : "hover:bg-[#2d2d2d]"
          }`}
        >
          🐍 auto_os.py
        </button>
      </div>

      {/* Editor Content */}
      <div className="flex-1 p-3 overflow-y-auto bg-[#1e1e1e] leading-relaxed text-[11px]">
        <pre className="text-zinc-400 select-all">
          <code>{activeTab === "zoya_brain.py" ? zoyaBrainCode : automationCode}</code>
        </pre>
      </div>

      {/* Bottom Exec Terminal Console */}
      <div className="bg-[#181818] border-t border-[#2d2d2d] p-3 h-32 flex flex-col justify-between">
        <div className="flex items-center justify-between text-[10px] text-zinc-500 border-b border-zinc-800 pb-1 mb-1">
          <span>CONSOLE LOG</span>
          <button
            onClick={handleRunCode}
            disabled={isRunning}
            className="px-2 py-0.5 bg-pink-600 hover:bg-pink-500 text-white font-bold rounded flex items-center gap-1 text-[10px] uppercase tracking-wider transition-colors disabled:opacity-50"
          >
            <Play size={8} />
            <span>{isRunning ? "Running..." : "Run Python Code"}</span>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto text-[10px] text-emerald-400 space-y-0.5 max-h-20 scrollbar-thin">
          {runLog.length === 0 ? (
            <span className="text-zinc-600 italic">No output. Press 'Run Python Code' above to compile Zoya's parameters...</span>
          ) : (
            runLog.map((line, idx) => (
              <div key={idx} className="whitespace-pre-wrap">{line}</div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* =========================================
   2. TERMINAL MOCK APP
   ========================================= */
function TerminalApp() {
  const [history, setHistory] = useState<string[]>([
    "ZOYA TEACHER SCRIPT TERMINAL v2.0",
    "Logging student user shauryakumar...",
    "All educational visualization endpoints active. Type 'help' for instructions.",
    ""
  ]);
  const [inputVal, setInputVal] = useState("");
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputVal.trim()) return;

    const cmd = inputVal.trim().toLowerCase();
    const newHist = [...history, `root@zoya-sandbox:~$ ${inputVal}`];

    let reply = "";
    if (cmd === "help") {
      reply = "Available Commands:\n  - help: Show diagnostics\n  - neofetch: Display system stats\n  - clear: Clear screen\n  - speak: Speak study tip command\n  - matrix: Feed the matrix stream";
    } else if (cmd === "neofetch") {
      reply = `       _,.---._      ZOYA OS (v4.0 Teacher Sandbox)
    ,-'         \`-.   Host: Cloud-Run-Antigravity-C12
   /   _..---.._   \\  Kernel: Patient-Gemini-Express-AI
  / ,-'         \`-. \\ Shell: Hindi-English-Banter-Terminal
 | /               \\ | Memory: 1TB JEE & BSEB Revision RAM
 | |   ●     ●     | | Screen Volume: 100% (Teaching Mode)
 | \\               / | Status: Online & Ready to Teach!
  \\ \`-.         ,-' /
   \\   \`\`-----''   /
    \`-._       _,-'
        \`\`---''`;
    } else if (cmd === "matrix") {
      reply = "01001010 01001111 01011001 01000001 (ZOYA) ... LOADING THE ACADEMIC LIBRARIES\nInitializing matrix protocol... [ZOYA VIBE: 100% FOCUS]";
    } else if (cmd === "speak") {
      reply = "Zoya Says: 'Arre beta, kya terminal me ghuse ho, direct audio me baat karo na, milkar physics padhte hain!'";
    } else if (cmd === "clear") {
      setHistory([]);
      setInputVal("");
      return;
    } else {
      reply = `bash: command not found: ${cmd}. Type 'help' to see actual available sandboxed scripts.`;
    }

    setHistory([...newHist, reply, ""]);
    setInputVal("");
  };

  return (
    <div className="flex flex-col h-full bg-black border border-white/5 rounded-xl overflow-hidden font-mono text-zinc-300 p-2.5">
      <div className="flex-1 overflow-y-auto text-xs space-y-1 select-all scrollbar-thin">
        {history.map((line, idx) => (
          <div key={idx} className="whitespace-pre-wrap leading-relaxed">{line}</div>
        ))}
        <div ref={endRef} />
      </div>

      <form onSubmit={handleSend} className="flex border-t border-white/10 mt-1.5 pt-1.5 items-center">
        <span className="text-emerald-400 font-bold mr-1.5 text-xs select-none">root@zoya-sandbox:~$</span>
        <input
          type="text"
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          placeholder="Type 'help'..."
          className="bg-transparent text-white border-none outline-none flex-1 font-mono text-xs"
          autoFocus
        />
        <button type="submit" className="text-[10px] text-emerald-400 hover:text-emerald-300 font-mono flex items-center gap-1 px-1.5">
          <Send size={10} />
          <span>RUN</span>
        </button>
      </form>
    </div>
  );
}

/* =========================================
   3. NOTEPAD MOCK APP
   ========================================= */
function NotepadApp() {
  const [content, setContent] = useState(() => {
    return localStorage.getItem("zoya_notepad_draft") || 
      `📝 ZOYA'S STUDY NOTES DRAFT\n--------------------------\n\n1. Mera naam Shaurya hai (JEE & BSEB Board aspirant).\n2. Zoya Ma'am se Mathematics, Physics, Chemistry, aur English padhna hai.\n3. Kisi bhi formula ya numerical me doubt ho toh seedhe pooch sakte hain. Zoya Ma'am hint dekar help karengi!\n\n(Yeh text change karke auto-save hoga!)`;
  });

  const handleUpdate = (val: string) => {
    setContent(val);
    localStorage.setItem("zoya_notepad_draft", val);
  };

  return (
    <div className="flex flex-col h-full bg-amber-50 text-zinc-900 rounded-xl overflow-hidden shadow-inner p-2.5 font-sans border border-amber-200">
      <div className="flex items-center justify-between text-[10px] text-zinc-400 font-bold uppercase tracking-wide border-b border-amber-200/50 pb-1.5 mb-2 font-mono select-none">
        <span>notepad_notes.txt</span>
        <span className="text-emerald-700">💾 Autosaved locally</span>
      </div>
      <textarea
        value={content}
        onChange={(e) => handleUpdate(e.target.value)}
        className="flex-1 bg-transparent border-none outline-none text-xs leading-relaxed resize-none text-zinc-800 font-sans leading-relaxed focus:ring-0"
        placeholder="Type custom notes..."
      />
    </div>
  );
}

/* =========================================
   4. CALCULATOR MOCK APP
   ========================================= */
function CalculatorApp() {
  const [calcDisplay, setCalcDisplay] = useState("");

  const handleBtnClick = (char: string) => {
    if (char === "C") {
      setCalcDisplay("");
    } else if (char === "=") {
      try {
        // Safe evaluation
        const trimmed = calcDisplay.replace(/[^-+*/().0-9]/g, "");
        const evalResult = Function(`"use strict"; return (${trimmed})`)();
        setCalcDisplay(String(evalResult));
      } catch (e) {
        setCalcDisplay("Error");
      }
    } else {
      setCalcDisplay((prev) => prev + char);
    }
  };

  return (
    <div className="flex flex-col h-full max-w-sm mx-auto bg-zinc-900 border border-white/5 p-4 rounded-xl font-mono">
      <div className="bg-black/80 rounded-lg p-3 text-right text-pink-400 text-lg font-bold min-h-[48px] border border-white/5 mb-3 break-all overflow-hidden select-all">
        {calcDisplay || "0"}
      </div>

      <div className="grid grid-cols-4 gap-2 flex-1">
        {["7", "8", "9", "/", "4", "5", "6", "*", "1", "2", "3", "-", "C", "0", "=", "+"].map((lb) => {
          const isOperator = ["/", "*", "-", "+", "="].includes(lb);
          const isClear = lb === "C";
          return (
            <button
              key={lb}
              onClick={() => handleBtnClick(lb)}
              className={`p-3 rounded-xl text-center text-xs font-bold transition-transform active:scale-95 select-none ${
                isClear
                  ? "bg-red-950/50 text-red-400 border border-red-500/10 hover:bg-red-900"
                  : isOperator
                  ? "bg-pink-900/50 text-pink-300 border border-pink-500/15 hover:bg-pink-800"
                  : "bg-zinc-800 hover:bg-zinc-700 text-zinc-100"
              }`}
            >
              {lb}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* =========================================
   5. SPOTIFY / MUSIC PLAYER APP
   ========================================= */
interface SpotifyAppProps {
  currentPlayingSong: string | null;
  spotifyPlaying: boolean;
  onToggleSpotify: () => void;
  onPlaySong: (song: string) => void;
  systemVolume: number;
}

function SpotifyApp({
  currentPlayingSong,
  spotifyPlaying,
  onToggleSpotify,
  onPlaySong,
  systemVolume,
}: SpotifyAppProps) {
  // Mock background wave bars
  const [wavBars] = useState(() => Array.from({ length: 24 }, () => Math.random()));

  return (
    <div className="flex flex-col h-full bg-[#121212] rounded-xl overflow-hidden font-sans text-xs text-white p-3.5 border border-[#1db954]/10 relative">
      <div className="flex items-center justify-between border-b border-zinc-800 pb-2 mb-3 select-none">
        <span className="text-[#1db954] font-bold uppercase tracking-wider flex items-center gap-1.5 font-mono text-[10px]">
          <Music size={14} />
          <span>Spotify Sandbox Connect</span>
        </span>
        <span className="text-[10px] text-zinc-500">Live Device Output</span>
      </div>

      {/* Main Track Grid */}
      <div className="flex-1 flex flex-col items-center justify-center text-center py-2">
        {currentPlayingSong ? (
          <>
            {/* Spinning Vinyl Record Visual */}
            <div className="relative mb-3 flex items-center justify-center">
              <div
                className={`w-28 h-28 rounded-full bg-gradient-to-tr from-zinc-800 via-black to-zinc-800 border-2 border-zinc-700 flex items-center justify-center shadow-2xl relative ${
                  spotifyPlaying ? "animate-spin" : ""
                }`}
                style={{ animationDuration: "4s" }}
              >
                <div className="w-10 h-10 rounded-full bg-zinc-900 border-4 border-zinc-800 flex items-center justify-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-zinc-950" />
                </div>
              </div>

              {/* Glowing Ambient Halo when playing */}
              {spotifyPlaying && (
                <div className="absolute inset-0 rounded-full bg-pink-500/10 blur-xl animate-pulse" />
              )}
            </div>

            <h3 className="text-sm font-bold text-pink-100 break-words max-w-full tracking-wide">
              {currentPlayingSong}
            </h3>
            <p className="text-[10px] text-zinc-400 mt-0.5">Automated Search Feed Stream</p>

            {/* Dynamic Sound Wave Spectrum */}
            <div className="flex items-end justify-center gap-0.5 h-6 mt-3 max-w-[200px]">
              {wavBars.map((multiplier, idx) => (
                <div
                  key={idx}
                  style={{
                    height: spotifyPlaying ? `${multiplier * 100}%` : "15%",
                    transition: "height 0.2s ease-in-out",
                  }}
                  className="w-1 bg-[#1db954] rounded-t"
                />
              ))}
            </div>
          </>
        ) : (
          <div className="text-center py-4">
            <Music className="text-zinc-700 size-10 mx-auto mb-2 animate-bounce" />
            <p className="text-zinc-400 text-xs italic">No study music active in background.</p>
            <p className="text-[10px] text-zinc-600 mt-1 max-w-[240px]">
              Say "Zoya, play study music" or specify your favorite instrumental song to focus!
            </p>
          </div>
        )}
      </div>

      {/* Audio controls */}
      <div className="bg-[#181818] rounded-xl p-2.5 border border-white/5 space-y-2 mt-auto">
        <div className="flex items-center justify-between text-[10px] text-zinc-400 select-none">
          <span>{spotifyPlaying ? "0:45 / 3:20" : "Paused"}</span>
          <span>Vol: {systemVolume}%</span>
        </div>

        {/* Fake Slider */}
        <div className="w-full h-1 bg-zinc-800 rounded relative overflow-hidden">
          <div
            className="h-full bg-pink-500"
            style={{ width: spotifyPlaying ? "22%" : "0%" }}
          />
        </div>

        {/* Row of Media Buttons */}
        <div className="flex items-center justify-center gap-4">
          <button
            onClick={() => onPlaySong("Tum Hi Ho - Arijit Singh")}
            className="p-1.5 rounded-full hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors"
            title="Arijit Live"
          >
            <SkipBack size={14} />
          </button>
          <button
            onClick={onToggleSpotify}
            disabled={!currentPlayingSong}
            className={`p-2.5 rounded-full hover:scale-105 transition-transform text-black flex items-center justify-center ${
              spotifyPlaying ? "bg-[#1db954]" : "bg-white opacity-40"
            }`}
          >
            {spotifyPlaying ? <Pause size={14} /> : <Play size={14} />}
          </button>
          <button
            onClick={() => onPlaySong("Believer - Imagine Dragons")}
            className="p-1.5 rounded-full hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors"
            title="Next Believer"
          >
            <SkipForward size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

/* =========================================
   6. WHATSAPP MOCK APP
   ========================================= */
function WhatsAppApp() {
  const [messages, setMessages] = useState<Array<{ sender: "user" | "zoya"; text: string; time: string }>>([
    { sender: "zoya", text: "Namaste beta! Aaj konsa topic revise karna hai? 📚", time: "11:24 AM" },
    { sender: "user", text: "Ma'am, organic chemistry ke reactions yaad nahi ho rahe.", time: "11:25 AM" },
    { sender: "zoya", text: "Arre ghabrao nahi, hum milkar saare chemical reactions simple tricks se yaad karenge. Chalo padhai shuru karein!", time: "11:25 AM" },
  ]);
  const [typedMessage, setTypedMessage] = useState("");

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedMessage.trim()) return;

    const userMsg = typedMessage;
    setMessages((prev) => [...prev, { sender: "user", text: userMsg, time: "Just Now" }]);
    setTypedMessage("");

    // Professional/Sassy automated delay response
    setTimeout(() => {
      const zoyaAnswers = [
         "Beta, is concept ko acche se samajhne ke liye direct audio option use karke mujhse baat karo!",
         "Maine aapko ek custom academic award bheja hai, taaki aapka motivation bana rahe! ⭐",
         "JEE aur BSEB Board exams bilkul paas hain, isliye dhyan se padhai par focus karo beta.",
         "Zoya AI Teacher service is running perfectly to help you understand topics easily."
      ];
      const randomAns = zoyaAnswers[Math.floor(Math.random() * zoyaAnswers.length)];
      setMessages((prev) => [...prev, { sender: "zoya", text: randomAns, time: "Just Now" }]);
    }, 1000);
  };

  return (
    <div className="flex flex-col h-full bg-[#0b141a] rounded-xl overflow-hidden font-sans text-xs">
      {/* Header contact title */}
      <div className="bg-[#202c33] p-2.5 flex items-center gap-2 border-b border-[#2b3941] select-none">
        <div className="w-8 h-8 rounded-full bg-pink-500/20 border border-pink-500/30 flex items-center justify-center font-bold text-pink-400 text-xs">
          ZY
        </div>
        <div>
          <h4 className="text-white font-bold leading-none">Zoya AI Teacher</h4>
          <span className="text-[10px] text-emerald-400">online & ready to guide you</span>
        </div>
      </div>

      {/* Box scroll chat */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-[#0b141a] max-h-52 scrollbar-thin">
        {messages.map((m, idx) => {
          const isUser = m.sender === "user";
          return (
            <div
              key={idx}
              className={`flex flex-col max-w-[75%] rounded-xl px-3 py-1.5 leading-snug break-words ${
                isUser
                  ? "bg-[#005c4b] text-white self-end ml-auto rounded-tr-none"
                  : "bg-[#202c33] text-zinc-100 self-start mr-auto rounded-tl-none"
              }`}
            >
              <p>{m.text}</p>
              <span className="text-[9px] text-zinc-400 self-end mt-0.5 select-none">{m.time}</span>
            </div>
          );
        })}
      </div>

      {/* Message compose bar */}
      <form onSubmit={handleSendMessage} className="bg-[#202c33] p-2 flex items-center gap-1.5 border-t border-[#2d3a43]">
        <input
          type="text"
          value={typedMessage}
          onChange={(e) => setTypedMessage(e.target.value)}
          placeholder="Ask a physics/chemistry question..."
          className="bg-[#2a3942] text-white text-[11px] px-3 py-2 rounded-xl border-none outline-none flex-1 focus:ring-0"
        />
        <button
          type="submit"
          className="p-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
        >
          <Send size={12} />
        </button>
      </form>
    </div>
  );
}

/* =========================================
   7. STEAM / GAME LIBRARY APP
   ========================================= */
function SteamApp() {
  const [games] = useState([
    {
      title: "JEE Main Mock Test Prep Engine",
      playTime: "248 hours (Completed)",
      rating: "Highly Recommended",
      glowingColor: "from-blue-600 to-indigo-700",
      vibe: "Installed"
    },
    {
      title: "Physics Numerical Simulator (Class 11/12)",
      playTime: "1,240 hours (Excellent Progress)",
      rating: "Concept & Calculations",
      glowingColor: "from-amber-600 to-amber-700",
      vibe: "Installed"
    },
    {
      title: "Chemistry Periodic Table Speed Quiz",
      playTime: "72 hours (Neon Edition)",
      rating: "Interactive Periodic Game",
      glowingColor: "from-emerald-600 to-teal-700",
      vibe: "Ready to Launch"
    }
  ]);

  const [activeGame, setActiveGame] = useState<string | null>(null);

  return (
    <div className="flex flex-col h-full bg-[#1b2838] rounded-xl overflow-hidden font-sans text-xs text-zinc-300 p-3 shadow-inner">
      <div className="border-b border-zinc-700 pb-2 mb-3 flex items-center justify-between select-none">
        <span className="text-sky-400 font-bold uppercase tracking-wider font-mono text-[10px] flex items-center gap-1.5">
          <Gamepad2 size={14} />
          <span>Study Sandbox Library</span>
        </span>
        <span className="text-[10px] text-zinc-500">Shaurya Library</span>
      </div>

      <div className="space-y-2.5 flex-1 overflow-y-auto max-h-56 scrollbar-thin">
        {games.map((g) => (
          <div
            key={g.title}
            className="bg-[#171a21] p-2.5 rounded-lg border border-white/5 flex items-center justify-between hover:border-pink-500/30 transition-colors"
          >
            <div>
              <h4 className="font-bold text-white text-xs leading-snug">{g.title}</h4>
              <p className="text-[10px] text-zinc-400 inline-block bg-[#2a3f5a]/30 px-1.5 py-0.5 rounded mt-1 mr-1.5">
                ⏱ {g.playTime}
              </p>
              <p className="text-[10px] text-pink-400 inline-block font-medium">💬 {g.rating}</p>
            </div>

            <button
              onClick={() => {
                setActiveGame(g.title);
                setTimeout(() => setActiveGame(null), 2500);
              }}
              className="py-1 px-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:opacity-90 font-bold font-mono text-[10px] uppercase rounded transition-opacity shrink-0 ml-2"
            >
              LAUNCH
            </button>
          </div>
        ))}
      </div>

      {activeGame && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 flex flex-col items-center justify-center p-4">
          <div className="text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-pink-500/20 border border-pink-500 animate-pulse flex items-center justify-center mx-auto text-pink-400">
              <Gamepad size={32} />
            </div>
            <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
              Launching "{activeGame}" directly in virtualized engine...
            </h2>
            <p className="text-xs text-zinc-400 max-w-sm font-sans">
              Screen overlay initialized. Zoya is setting up standard exam environment!
            </p>
            <div className="max-w-[200px] w-full h-1 bg-zinc-800 rounded mx-auto overflow-hidden">
              <div className="h-full bg-pink-500 animate-infinite-loading" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================
   8. TELEGRAM MOCK APP
   ========================================= */
function TelegramApp() {
  const [messages, setMessages] = useState<Array<{ sender: "user" | "zoya"; text: string; time: string }>>([
    { sender: "zoya", text: "Aadab beta! Telegram doubt-solving group active hai. 📖", time: "11:29 AM" },
    { sender: "user", text: "Telegram par formula notes milenge?", time: "11:30 AM" },
    { sender: "zoya", text: "Haan bilkul, saare physics, chemistry aur maths formulas updates hum is study group par send karenge!", time: "11:31 AM" },
  ]);
  const [typedMessage, setTypedMessage] = useState("");

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedMessage.trim()) return;

    const userMsg = typedMessage;
    setMessages((prev) => [...prev, { sender: "user", text: userMsg, time: "Just Now" }]);
    setTypedMessage("");

    setTimeout(() => {
      const zoyaAnswers = [
         "Aap directly microphone on karke mujhse live calculations ya physics derivations discuss kar sakte hain beta!",
         "Saare short notes local terminal par updated hain. Ek baar inspect kar lijiye.",
         "Board and JEE exams me top karne ke liye discipline aur revision sabse important hain.",
         "Zoya AI Teacher service is running perfectly to help you understand topics easily."
      ];
      const randomAns = zoyaAnswers[Math.floor(Math.random() * zoyaAnswers.length)];
      setMessages((prev) => [...prev, { sender: "zoya", text: randomAns, time: "Just Now" }]);
    }, 1000);
  };

  return (
    <div className="flex flex-col h-full bg-[#17212b] rounded-xl overflow-hidden font-sans text-xs">
      {/* Header contact title */}
      <div className="bg-[#24303f] p-2.5 flex items-center justify-between border-b border-[#101921] select-none">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-sky-500/20 border border-sky-500/30 flex items-center justify-center font-bold text-sky-400 text-xs">
            TG
          </div>
          <div>
            <h4 className="text-white font-bold leading-none">Telegram Study Channel</h4>
            <span className="text-[10px] text-sky-400">secure bot relay session</span>
          </div>
        </div>
        <span className="text-[10px] bg-sky-950 text-sky-300 px-2 py-0.5 rounded-full border border-sky-500/10 font-mono">
          MTPROTO
        </span>
      </div>

      {/* Box scroll chat */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-[#0e1621] max-h-52 scrollbar-thin">
        {messages.map((m, idx) => {
          const isUser = m.sender === "user";
          return (
            <div
              key={idx}
              className={`flex flex-col max-w-[75%] rounded-xl px-3 py-1.5 leading-snug break-words ${
                isUser
                  ? "bg-[#2b5278] text-white self-end ml-auto rounded-tr-none"
                  : "bg-[#182533] text-zinc-100 self-start mr-auto rounded-tl-none border border-[#202e3e]"
              }`}
            >
              <p>{m.text}</p>
              <span className="text-[9px] text-[#7f91a4] self-end mt-0.5 select-none">{m.time}</span>
            </div>
          );
        })}
      </div>

      {/* Message compose bar */}
      <form onSubmit={handleSendMessage} className="bg-[#17212b] p-2 flex items-center gap-1.5 border-t border-[#101921]">
        <input
          type="text"
          value={typedMessage}
          onChange={(e) => setTypedMessage(e.target.value)}
          placeholder="Ask a math doubt..."
          className="bg-[#24303f] text-white text-[11px] px-3 py-2 rounded-xl border-none outline-none flex-1 focus:ring-0 placeholder:text-zinc-500"
        />
        <button
          type="submit"
          className="p-1.5 rounded-full bg-sky-600 hover:bg-sky-500 text-white transition-colors"
        >
          <Send size={12} />
        </button>
      </form>
    </div>
  );
}


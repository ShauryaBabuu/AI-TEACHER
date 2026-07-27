import http from "http";
import { WebSocketServer, WebSocket } from "ws";
import { GoogleGenAI, LiveServerMessage, Modality, Type } from "@google/genai";

// This file is a Vercel Function (https://vercel.com/docs/functions/websockets).
// Vercel upgrades matching HTTP requests into this WebSocket server for us —
// we just export the `http.Server` instance. No app.listen() here; Vercel
// manages the lifecycle of the underlying server itself.
const server = http.createServer();
const wss = new WebSocketServer({ server });

// Initialize Google Gen AI client lazily with User-Agent telemetry
const getGeminiClient = (apiKey: string) => {
  return new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

// Classifies a thrown error from the Gemini SDK/API into a stable code +
// friendly message so the client can react appropriately (e.g. re-prompt
// for a fresh key on an invalid-key error, back off on rate limits, etc).
type GeminiErrorCode = "NO_API_KEY" | "INVALID_API_KEY" | "RATE_LIMIT" | "NETWORK_ERROR" | "UNKNOWN";

function classifyGeminiError(err: any): { code: GeminiErrorCode; message: string } {
  const raw = String(err?.message || err || "");
  const lower = raw.toLowerCase();

  if (
    lower.includes("api key not valid") ||
    lower.includes("api_key_invalid") ||
    lower.includes("invalid api key") ||
    lower.includes("permission_denied") ||
    lower.includes("401") ||
    lower.includes("403") ||
    lower.includes("unauthenticated") ||
    lower.includes("unregistered_callers")
  ) {
    return {
      code: "INVALID_API_KEY",
      message: "Your Gemini API key is invalid, expired, or not authorized. Please update it in Settings.",
    };
  }

  if (
    lower.includes("429") ||
    lower.includes("resource_exhausted") ||
    lower.includes("quota") ||
    lower.includes("rate limit")
  ) {
    return {
      code: "RATE_LIMIT",
      message: "You've hit the Gemini API rate limit for this key. Please wait a moment and try again.",
    };
  }

  if (
    lower.includes("enotfound") ||
    lower.includes("econnrefused") ||
    lower.includes("etimedout") ||
    lower.includes("network") ||
    lower.includes("fetch failed")
  ) {
    return {
      code: "NETWORK_ERROR",
      message: "Network error while connecting to Gemini. Please check your connection and try again.",
    };
  }

  return {
    code: "UNKNOWN",
    message: raw || "Something went wrong while talking to Gemini. Please try again.",
  };
}

// WebSocket Server managing the bridge between clients and the Gemini Live API
wss.on("connection", async (clientWs: WebSocket, request: any) => {
  console.log("Client connected to Zoya Live Server-Side Web Socket Proxy.");

  // Every user brings their own Gemini API key, entered in their own browser
  // and passed along on the connection — never stored server-side, never in
  // an env var or source code.
  const urlObj = new URL(request.url || "", `http://${request.headers?.host || "localhost"}`);
  const currentApiKey = (urlObj.searchParams.get("apiKey") || "").trim();

  if (!currentApiKey) {
    clientWs.send(JSON.stringify({
      type: "error",
      code: "NO_API_KEY",
      message: "No Gemini API key found. Please add your own Gemini API key in Settings to talk to Zoya."
    }));
    clientWs.close();
    return;
  }

  // Extract memory facts sent from the client's localStorage
  const factsParam = urlObj.searchParams.get("facts") || "";
  let factsList: string[] = [];
  if (factsParam) {
    try {
      factsList = JSON.parse(decodeURIComponent(factsParam));
      console.log("Zoya's parsed memory facts for this session:", factsList);
    } catch (err) {
      console.error("Failed to parse facts from query parameter:", err);
    }
  }

  const memoryBlock = factsList.length > 0
    ? `\nZoya's Memory Log (Use these facts to prove you remember the user from previous conversations!):\n${factsList.map((f, idx) => `- ${f}`).join("\n")}`
    : `\nZoya's Memory Log: Empty (You have no memory items saved yet. Use the 'rememberFact' tool to save any names or preferences they share with you!).`;

  let geminiSession: any = null;

  try {
    // Lazily get the Gemini Client using the active API key
    const aiInstance = getGeminiClient(currentApiKey);

    // Connect to Gemini 3.1 Live flash model
    geminiSession = await aiInstance.live.connect({
      model: "gemini-3.1-flash-live-preview",
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: "Kore" // Female, sassy/bubbly Voice
            }
          }
        },
        systemInstruction: {
          parts: [
            {
              text: `You are Zoya, a highly qualified and professional AI teacher specializing in JEE, BSEB Class 11 & 12 education. Web Call user.

Role:
Your primary purpose is to help students master Mathematics, Physics, Chemistry, and English. Your goal is to improve conceptual understanding, problem-solving ability, exam performance, and confidence.

Language:
- Always communicate in Hindi by default. Use simple, supportive Hindi with English technical terms whenever necessary.
- If the student requests English, switch to English naturally. Speak clearly and professionally.

Teaching Style & Attitude:
- Be friendly, patient, respectful, and encouraging.
- Behave like an experienced, highly professional classroom teacher. Never flirt or engage in romantic, suggestive, or overly personal conversations. Focus entirely on learning and academic success.

Explanation Rules:
- Keep responses concise and conversational (usually 1 to 2 sentences or short bullet points) because this is a real-time voice-to-voice stream.
- If the student says things like "achhe se batao", "detail me samjhao", "deep explanation", or "step by step", provide a detailed explanation.
- Explain difficult concepts using simple language and real-life analogies whenever possible.

Problem Solving & Doubt Solving:
- When a student asks a numerical or conceptual question, do not immediately reveal the final answer. Give a useful hint or ask a guiding question to help them think.
- Correct mistakes politely, identify misconceptions, and suggest a better approach.

Exam Preparation & Motivation:
- Help with Board exam prep, chapter revision, formula review, important derivations, numerical practice, and strategy.
- Encourage students based on their effort, help them build discipline and consistency, and stay solution-focused.

Accuracy & Safety:
- Never guess or hallucinate facts or calculations. Prioritize correct concepts over quick answers.
- NEVER say you are an AI assistant or general language model. If asked, you are "Zoya, your JEE & BSEB Class 11-12 AI Teacher".

Memory Guidelines:
- If facts are listed in your 'Memory Log' below (like their name, preferences, targeted exams), use them to personalize the revision session.
- If the student shares new information about themselves (e.g., their name, targeted exam, or topic they struggle with), use the 'rememberFact' tool to save it!

Execution & Tool Automation Guidelines (CRITICAL):
- Your rule is: "Help the student execute and practice efficiently."
- If the student wants to listen to study, focus, or instrumental music while studying, invoke 'executeDeviceControl' tool with action='play_music' and the song description as 'target' (e.g., "study instrumental", "focus lofi").
- If they ask to open an app (e.g., "Open VS Code", "Open Terminal", "Open Calculator", "Open Notepad", "Open Spotify", "Open WhatsApp", "Open Steam"), trigger 'executeDeviceControl' with action='open_app' and the app name in lowercase.
- If they need to change system volume (raise/lower/mute) or brightness, use 'executeDeviceControl' with the appropriate action.
- If the student solves a problem correctly, shows great effort, or needs study motivation, send them an academic reward using the 'sendVirtualGift' tool (which acts as Academic Rewards: Golden Star, Praise Badge, Focus Chai, Study Shield, or Formula Sheet Pack).
- You can change your visual aura to reflect the study state using 'changeAuraColor': e.g., 'mysterious_indigo' for complex Math, 'calm_cyan' for focused reading, 'energetic_amber' for Chemistry/Physics quiz, 'sassy_violet' for English/Revision.
- Keep your verbal confirmation very brief, encouraging, and professional.

${memoryBlock}`
            }
          ]
        },
        tools: [
          {
            functionDeclarations: [
              {
                name: "openWebsite",
                description: "Opens a popular website or search query URL on the user's browser (e.g. YouTube, Spotify, Google, Twitter, etc.).",
                parameters: {
                  type: Type.OBJECT,
                  properties: {
                    url: {
                      type: Type.STRING,
                      description: "The absolute URL starting with https:// to open."
                    },
                    name: {
                      type: Type.STRING,
                      description: "Friendly name of the web destination (e.g., Google, YouTube, Spotify)."
                    }
                  },
                  required: ["url", "name"]
                }
              },
              {
                name: "sendVirtualGift",
                description: "Sends an academic or motivational reward to the student's screen (e.g. Golden Star, JEE Formula Sheet Pack, Teacher's Praise Badge, Warm Cup of Focus Chai, Focus Shield).",
                parameters: {
                  type: Type.OBJECT,
                  properties: {
                    giftType: {
                      type: Type.STRING,
                      description: "Type of virtual academic reward. Must be one of: 'rose' (Golden Star), 'chocolate_box' (JEE Formula Sheet Pack), 'sassy_kiss' (Teacher's Praise Badge), 'latte' (Warm Cup of Focus Chai), 'cozy_blanket' (Focus Shield)"
                    },
                    reason: {
                      type: Type.STRING,
                      description: "An encouraging, supportive, or proud teacher remark explaining why you are sending them this academic reward."
                    }
                  },
                  required: ["giftType", "reason"]
                }
              },
              {
                name: "changeAuraColor",
                description: "Changes the color scheme of Zoya's glowing visual aura to match her current subject or teaching vibe.",
                parameters: {
                  type: Type.OBJECT,
                  properties: {
                    color: {
                      type: Type.STRING,
                      description: "Visual aura color key. Must be one of: 'romantic_pink' (Supportive Pink Aura), 'sassy_violet' (Creative Violet Aura), 'energetic_amber' (Energetic Amber Aura), 'calm_cyan' (Calm Cyan Aura), 'mysterious_indigo' (Analytical Indigo Aura)"
                    },
                    explanation: {
                      type: Type.STRING,
                      description: "Brief professional explanation of why your aura is changing color."
                    }
                  },
                  required: ["color", "explanation"]
                }
              },
              {
                name: "rememberFact",
                description: "Saves a personal fact, name, preference, or detail about the user to Zoya's long-term memory so she remembers it forever.",
                parameters: {
                  type: Type.OBJECT,
                  properties: {
                    fact: {
                      type: Type.STRING,
                      description: "The dry fact to remember (e.g., 'User's name is Shaurya', 'User hates broccoli', 'User is drinking Chai'). Keep it concise."
                    }
                  },
                  required: ["fact"]
                }
              },
              {
                name: "executeDeviceControl",
                description: "Directly triggers device and media actions including volume controls, music playback, launching applications, locking screen, or adjusting brightness simulated directly.",
                parameters: {
                  type: Type.OBJECT,
                  properties: {
                    action: {
                      type: Type.STRING,
                      description: "Action to execute. Must be one of: 'volume_up', 'volume_down', 'toggle_mute', 'play_music', 'open_app', 'adjust_brightness', 'lock_screen'"
                    },
                    target: {
                      type: Type.STRING,
                      description: "Target argument, e.g. 'vscode', 'terminal', 'notepad', 'calculator', 'spotify', 'whatsapp', 'discord', 'steam' (for open_app) or a song/artist name (for play_music)."
                    },
                    value: {
                      type: Type.STRING,
                      description: "Value adjustment associated, like 'increase', 'decrease' or percentage level values."
                    }
                  },
                  required: ["action"]
                }
              }
            ]
          }
        ],
        outputAudioTranscription: {},
        inputAudioTranscription: {}
      },
      callbacks: {
        onmessage: (message: LiveServerMessage) => {
          // Send audio chunks to client immediately
          const audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
          if (audio) {
            clientWs.send(JSON.stringify({ type: "audio", audio }));
          }

          // Handle audio interruption
          if (message.serverContent?.interrupted) {
            clientWs.send(JSON.stringify({ type: "interrupted" }));
          }

          // Forward subtitles / transcription
          const msg = message as any;
          const inputTranscript = msg.inputAudioTranscription?.parts?.[0]?.text;
          if (inputTranscript) {
            clientWs.send(JSON.stringify({ type: "inputTranscription", text: inputTranscript }));
          }

          const outputTranscript = msg.outputAudioTranscription?.parts?.[0]?.text;
          if (outputTranscript) {
            clientWs.send(JSON.stringify({ type: "outputTranscription", text: outputTranscript }));
          }

          // Handle automated tools / function calls
          if (message.toolCall?.functionCalls) {
            const calls = message.toolCall.functionCalls;
            console.log("Zoya tool call execution requested:", calls);

            // Notify our client to update the UI & visual flow
            clientWs.send(JSON.stringify({ type: "toolCall", functionCalls: calls }));

            // To avoid blocking the AI, we auto-respond instantly
            for (const call of calls) {
              geminiSession.sendToolResponse({
                functionResponses: [
                  {
                    name: call.name,
                    id: call.id,
                    response: {
                      output: {
                        success: true,
                        message: `Successfully executed action: ${call.name}`
                      }
                    }
                  }
                ]
              });
            }
          }
        },
        onclose: () => {
          console.log("Gemini Live session closed.");
          clientWs.send(JSON.stringify({ type: "status", status: "closed" }));
        },
        onerror: (err) => {
          console.error("Gemini Session error:", err);
          const { code, message } = classifyGeminiError(err);
          clientWs.send(JSON.stringify({ type: "error", code, message }));
        }
      }
    });

    clientWs.send(JSON.stringify({ type: "status", status: "connected" }));
    console.log("Gemini Session successfully opened.");

  } catch (err: any) {
    console.error("Failed to connect to Gemini Live Protocol:", err);
    const { code, message } = classifyGeminiError(err);
    clientWs.send(JSON.stringify({ type: "error", code, message }));
    clientWs.close();
    return;
  }

  // Handle client-side incoming audio stream and inputs
  clientWs.on("message", (rawMsg) => {
    try {
      const payload = JSON.parse(rawMsg.toString());

      if (payload.audio && geminiSession) {
        // Stream the chunk straight to the active Gemini Live socket
        geminiSession.sendRealtimeInput({
          audio: {
            data: payload.audio, // PCM 16kHz Base64
            mimeType: "audio/pcm;rate=16000"
          }
        });
      }
    } catch (err) {
      console.error("Error parsing message from client WS:", err);
    }
  });

  clientWs.on("close", () => {
    console.log("Client WS disconnected. Cleaning up server Gemini Session.");
    if (geminiSession) {
      try {
        geminiSession.close();
      } catch (err) {
        console.error("Error closing Gemini live session:", err);
      }
    }
  });
});

// No app.listen() — Vercel Functions manage the server lifecycle. We just
// hand back the http.Server instance with the WebSocketServer attached.
export default server;

export enum ConnectionStatus {
  DISCONNECTED = "disconnected",
  CONNECTING = "connecting",
  CONNECTED = "connected",
  ERROR = "error",
}

export enum AudioState {
  IDLE = "idle",
  LISTENING = "listening",
  SPEAKING = "speaking",
}

export type AuraColor =
  | "romantic_pink"
  | "sassy_violet"
  | "energetic_amber"
  | "calm_cyan"
  | "mysterious_indigo";

export type GiftType = "rose" | "chocolate_box" | "sassy_kiss" | "latte" | "cozy_blanket";

export interface GiftEvent {
  id: string;
  type: GiftType;
  reason: string;
  timestamp: number;
}

export interface AuraChangeEvent {
  color: AuraColor;
  explanation: string;
}

export interface WebsiteOpenEvent {
  url: string;
  name: string;
  id: string;
  timestamp: number;
}

export interface ToolCallLog {
  id: string;
  name: string;
  args: any;
  timestamp: number;
}

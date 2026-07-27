/**
 * Decodes 24kHz raw PCM little-endian audio streaming from Gemini Live,
 * manages queueing for gapless low-jitter playback, handles immediate
 * interrupt demands, and reports state changes.
 */
export class AudioPlayer {
  private audioContext: AudioContext | null = null;
  private nextStartTime: number = 0;
  private activeSources: AudioBufferSourceNode[] = [];
  private onSpeakingChange: (isSpeaking: boolean) => void;
  private statePollInterval: any = null;

  constructor(onSpeakingChange: (isSpeaking: boolean) => void) {
    this.onSpeakingChange = onSpeakingChange;
  }

  start() {
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: 24000, // Gemini Live output Audio rate is 24kHz
      });
      this.nextStartTime = this.audioContext.currentTime;
      this.activeSources = [];

      // Poll speaking status based on current playback queue
      this.statePollInterval = setInterval(() => {
        this.updateSpeakingState();
      }, 50);

      console.log("Audio Player initialized successfully at 24,000Hz PCM.");
    } catch (err) {
      console.error("Failed to start audio player context:", err);
    }
  }

  /**
   * Schedules a raw PCM chunk for playback at the appropriate queued time
   */
  playChunk(base64PCM: string) {
    if (!this.audioContext) return;

    try {
      const float32Data = this.base64ToFloat32(base64PCM);
      if (float32Data.length === 0) return;

      // Create a single-channel AudioBuffer
      const buffer = this.audioContext.createBuffer(1, float32Data.length, 24000);
      buffer.copyToChannel(float32Data, 0);

      const source = this.audioContext.createBufferSource();
      source.buffer = buffer;
      source.connect(this.audioContext.destination);

      const currentTime = this.audioContext.currentTime;

      // If next scheduled start is lagging, sync to present + slightly ahead padding (50ms)
      if (this.nextStartTime < currentTime) {
        this.nextStartTime = currentTime + 0.05;
      }

      // Schedule play and track node
      source.start(this.nextStartTime);
      this.activeSources.push(source);

      source.onended = () => {
        this.activeSources = this.activeSources.filter((s) => s !== source);
      };

      // Push timeline marker forward by play duration
      this.nextStartTime += buffer.duration;
    } catch (err) {
      console.error("Error playing audio chunk:", err);
    }
  }

  /**
   * Immediate cessation of active auditory playback (runs on model user interruption event).
   */
  interrupt() {
    console.log("Interrupting audio queue instantly.");
    this.activeSources.forEach((source) => {
      try {
        source.stop();
        source.disconnect();
      } catch (e) {
        // Buffer source might not have started or already ended
      }
    });
    this.activeSources = [];
    if (this.audioContext) {
      this.nextStartTime = this.audioContext.currentTime;
    }
    this.onSpeakingChange(false);
  }

  stop() {
    this.interrupt();
    if (this.statePollInterval) {
      clearInterval(this.statePollInterval);
      this.statePollInterval = null;
    }
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
    console.log("Audio Player stopped.");
  }

  private updateSpeakingState() {
    if (!this.audioContext) {
      this.onSpeakingChange(false);
      return;
    }
    const currentTime = this.audioContext.currentTime;
    // Model is speaking if we have scheduled items in the future queue
    const isSpeaking = this.activeSources.length > 0 && currentTime < this.nextStartTime;
    this.onSpeakingChange(isSpeaking);
  }

  /**
   * Helper that parses Base64 Raw 16-bit PCM little-endian back into Float32 blocks ranging from -1.0 to 1.0.
   */
  private base64ToFloat32(base64: string): Float32Array {
    const binary = window.atob(base64);
    const byteLen = binary.length;
    const arrayBuffer = new ArrayBuffer(byteLen);
    const uint8View = new Uint8Array(arrayBuffer);

    for (let i = 0; i < byteLen; i++) {
      uint8View[i] = binary.charCodeAt(i);
    }

    // Integers are 2-bytes big
    const int16View = new Int16Array(arrayBuffer);
    const float32Array = new Float32Array(int16View.length);

    for (let i = 0; i < int16View.length; i++) {
      // Norm integers back to float -1.0 to 1.0
      float32Array[i] = int16View[i] / 32768.0;
    }

    return float32Array;
  }
}

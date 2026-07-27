/**
 * Handles capturing microphone input, converting it to raw 16-bit PCM (little-endian)
 * at 16kHz, and encoding it as Base64 chunks to stream to Gemini Live.
 */
export class AudioStreamer {
  private audioContext: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private processor: ScriptProcessorNode | null = null;
  private onAudioChunk: (base64PCM: string) => void;

  constructor(onAudioChunk: (base64PCM: string) => void) {
    this.onAudioChunk = onAudioChunk;
  }

  async start() {
    try {
      // 1. Get raw microphone stream
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      // 2. Set up AudioContext with 16000Hz expected by Gemini Live
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: 16000,
      });

      this.source = this.audioContext.createMediaStreamSource(this.stream);

      // 3. Create processor to capture audio buffer chunks
      // Buffer size of 4096 is standard and low latency
      this.processor = this.audioContext.createScriptProcessor(4096, 1, 1);

      this.processor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);
        const pcm16 = this.floatToPCM16(inputData);
        const base64 = this.pcm16ToBase64(pcm16);
        this.onAudioChunk(base64);
      };

      // Connect nodes
      this.source.connect(this.processor);
      this.processor.connect(this.audioContext.destination);

      console.log("Audio Streamer initialized successfully at 16,000Hz PCM.");
    } catch (err) {
      console.error("Failed to start audio capture:", err);
      throw err;
    }
  }

  stop() {
    try {
      if (this.processor) {
        this.processor.disconnect();
        this.processor.onaudioprocess = null;
        this.processor = null;
      }
      if (this.source) {
        this.source.disconnect();
        this.source = null;
      }
      if (this.stream) {
        this.stream.getTracks().forEach((track) => track.stop());
        this.stream = null;
      }
      if (this.audioContext) {
        this.audioContext.close();
        this.audioContext = null;
      }
      console.log("Audio Streamer stopped and resources released.");
    } catch (err) {
      console.error("Error stopping Audio Streamer:", err);
    }
  }

  /**
   * Helper to convert Float32 float audio data into Int16 raw PCM values
   */
  private floatToPCM16(floatData: Float32Array): Int16Array {
    const pcmData = new Int16Array(floatData.length);
    for (let i = 0; i < floatData.length; i++) {
      const sample = Math.max(-1, Math.min(1, floatData[i]));
      pcmData[i] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
    }
    return pcmData;
  }

  /**
   * Encodes a 16-bit Int16 raw PCM data into a Base64 string
   */
  private pcm16ToBase64(int16Array: Int16Array): string {
    const buffer = int16Array.buffer;
    const bytes = new Uint8Array(buffer);
    let binary = "";
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  }
}

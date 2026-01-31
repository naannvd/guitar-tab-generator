/**
 * Audio file loading and decoding using Web Audio API
 * Decodes uploaded files into AudioBuffer for pitch detection
 */

export interface AudioData {
  buffer: AudioBuffer;
  sampleRate: number;
  duration: number;
  channelData: Float32Array; // First channel for pitch detection
}

/**
 * Loads and decodes an audio file using Web Audio API
 *
 * @param file - Audio file to load (MP3 or WAV)
 * @returns Promise resolving to AudioData with decoded buffer and channel data
 * @throws Error if file reading or audio decoding fails
 */
export async function loadAudioFile(file: File): Promise<AudioData> {
  try {
    // Read file as ArrayBuffer
    const arrayBuffer = await readFileAsArrayBuffer(file);

    // Create AudioContext with browser compatibility
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) {
      throw new Error('Web Audio API not supported in this browser');
    }

    const audioContext = new AudioContext();

    // Decode audio data
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

    // Extract first channel as Float32Array for pitch detection
    const channelData = audioBuffer.getChannelData(0);

    return {
      buffer: audioBuffer,
      sampleRate: audioBuffer.sampleRate,
      duration: audioBuffer.duration,
      channelData: channelData
    };
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Failed to load audio file: ${error.message}`);
    }
    throw new Error('Failed to load audio file: Unknown error');
  }
}

/**
 * Reads a File object as ArrayBuffer using FileReader
 *
 * @param file - File to read
 * @returns Promise resolving to ArrayBuffer
 */
function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        resolve(reader.result);
      } else {
        reject(new Error('FileReader did not return ArrayBuffer'));
      }
    };

    reader.onerror = () => {
      reject(new Error(`Failed to read file: ${reader.error?.message || 'Unknown error'}`));
    };

    reader.readAsArrayBuffer(file);
  });
}

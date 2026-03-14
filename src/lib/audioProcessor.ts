/**
 * Audio processor for YouTube input
 * Handles API calls and audio decoding for YouTube videos
 */

import { isValidYoutubeUrl } from './youtubeExtractor';
import { validateTimeRange, parseTimeToSeconds } from './timeUtils';

export interface ProcessedAudio {
  source: 'file' | 'youtube';
  audioBuffer: AudioBuffer;
  channelData: Float32Array;
  sampleRate: number;
  duration: number;
  timeRange?: { start: number; end: number }; // For YouTube with time range
}

/**
 * Processes YouTube input by calling API and decoding audio
 *
 * @param url - YouTube video URL
 * @param startTime - Start time in MM:SS format
 * @param endTime - End time in MM:SS format
 * @returns Promise resolving to ProcessedAudio with sliced channel data
 * @throws Error if validation fails, API call fails, or audio decoding fails
 */
export async function processYouTubeInput(
  url: string,
  startTime: string,
  endTime: string
): Promise<ProcessedAudio> {
  // Validate YouTube URL
  if (!isValidYoutubeUrl(url)) {
    throw new Error('Invalid YouTube URL. Please provide a valid YouTube video link.');
  }

  // Validate time range
  const timeValidation = validateTimeRange(startTime, endTime);
  if (!timeValidation.valid) {
    throw new Error(timeValidation.error || 'Invalid time range');
  }

  // Parse time range to seconds
  const startSeconds = parseTimeToSeconds(startTime);
  const endSeconds = parseTimeToSeconds(endTime);

  // Call YouTube API
  const response = await fetch('/api/youtube', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      url,
      startTime,
      endTime,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Failed to extract audio from YouTube');
  }

  const data = await response.json();

  // Decode base64 audio data
  const audioBase64 = data.audioData;
  const binaryString = atob(audioBase64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  const arrayBuffer = bytes.buffer;

  // Create AudioContext with browser compatibility
  const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioContext) {
    throw new Error('Web Audio API not supported in this browser');
  }

  const audioContext = new AudioContext();

  // Decode audio data
  let audioBuffer: AudioBuffer;
  try {
    audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
  } catch (error) {
    throw new Error(`Failed to decode audio: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }

  // Slice audio buffer to requested time range
  const slicedBuffer = sliceToAudioBuffer(audioBuffer, audioContext, startSeconds, endSeconds);
  const slicedChannelData = slicedBuffer.getChannelData(0);

  return {
    source: 'youtube',
    audioBuffer: slicedBuffer,
    channelData: slicedChannelData,
    sampleRate: slicedBuffer.sampleRate,
    duration: slicedBuffer.duration,
    timeRange: {
      start: startSeconds,
      end: endSeconds,
    },
  };
}

/**
 * Slices an AudioBuffer to extract a specific time range,
 * returning a new AudioBuffer (needed by Basic Pitch ML model).
 */
function sliceToAudioBuffer(
  buffer: AudioBuffer,
  audioContext: AudioContext,
  startSeconds: number,
  endSeconds: number,
): AudioBuffer {
  const sampleRate = buffer.sampleRate;
  const startSample = Math.floor(startSeconds * sampleRate);
  const endSample = Math.min(
    Math.floor(endSeconds * sampleRate),
    buffer.length,
  );
  const length = endSample - startSample;

  const sliced = audioContext.createBuffer(
    buffer.numberOfChannels,
    length,
    sampleRate,
  );

  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const source = buffer.getChannelData(ch);
    const dest = sliced.getChannelData(ch);
    dest.set(source.subarray(startSample, endSample));
  }

  return sliced;
}

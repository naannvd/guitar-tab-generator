/**
 * Audio processor for YouTube input
 * Handles API calls and audio decoding for YouTube videos
 */

import { isValidYoutubeUrl } from './youtubeExtractor';
import { validateTimeRange, parseTimeToSeconds } from './timeUtils';

export interface ProcessedAudio {
  source: 'file' | 'youtube';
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
  const slicedChannelData = sliceAudioBuffer(audioBuffer, startSeconds, endSeconds);

  // Calculate actual duration of sliced audio
  const slicedDuration = slicedChannelData.length / audioBuffer.sampleRate;

  return {
    source: 'youtube',
    channelData: slicedChannelData,
    sampleRate: audioBuffer.sampleRate,
    duration: slicedDuration,
    timeRange: {
      start: startSeconds,
      end: endSeconds,
    },
  };
}

/**
 * Slices an AudioBuffer to extract a specific time range
 *
 * @param buffer - AudioBuffer to slice
 * @param startSeconds - Start time in seconds
 * @param endSeconds - End time in seconds
 * @returns Float32Array containing only the selected samples
 */
function sliceAudioBuffer(
  buffer: AudioBuffer,
  startSeconds: number,
  endSeconds: number
): Float32Array {
  const sampleRate = buffer.sampleRate;

  // Calculate sample indices
  const startSample = Math.floor(startSeconds * sampleRate);
  const endSample = Math.floor(endSeconds * sampleRate);

  // Ensure we don't exceed buffer length
  const actualEndSample = Math.min(endSample, buffer.length);

  // Get first channel data and slice it
  const channelData = buffer.getChannelData(0);
  return channelData.slice(startSample, actualEndSample);
}

/**
 * Audio processing utilities for pitch detection
 * Uses pitchfinder library for detecting guitar note frequencies
 */

// @ts-ignore - pitchfinder doesn't have type definitions
import * as Pitchfinder from 'pitchfinder';

/**
 * Detects the pitch (frequency) from an audio buffer using the YIN algorithm
 * YIN is most accurate for monophonic audio like single guitar notes
 *
 * @param audioBuffer - Float32Array of audio samples (normalized between -1 and 1)
 * @param sampleRate - Sample rate in Hz (e.g., 44100)
 * @returns Detected frequency in Hz, or null if no pitch detected
 */
export function detectPitch(
  audioBuffer: Float32Array,
  sampleRate: number
): number | null {
  // Initialize YIN pitch detector with the given sample rate
  const detectPitchYIN = Pitchfinder.YIN({ sampleRate });

  // Detect pitch from the audio buffer
  const frequency = detectPitchYIN(audioBuffer);

  // YIN returns a frequency or null if no clear pitch detected
  return frequency;
}

/**
 * Convert frequency in Hz to the nearest MIDI note number
 * Useful for mapping detected frequencies to guitar frets/strings
 *
 * @param frequency - Frequency in Hz
 * @returns MIDI note number (0-127)
 */
export function frequencyToMidi(frequency: number): number {
  return Math.round(12 * Math.log2(frequency / 440) + 69);
}

/**
 * Convert MIDI note number to note name
 *
 * @param midi - MIDI note number (0-127)
 * @returns Note name with octave (e.g., "E2", "A3", "D4")
 */
export function midiToNoteName(midi: number): string {
  const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const octave = Math.floor(midi / 12) - 1;
  const noteIndex = midi % 12;
  return `${noteNames[noteIndex]}${octave}`;
}

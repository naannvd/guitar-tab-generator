import { getBasicPitchModel } from './basicPitchModel';
import {
  outputToNotesPoly,
  addPitchBendsToNoteEvents,
  noteFramesToTime,
  type NoteEventTime,
} from '@spotify/basic-pitch';

export interface TabNote {
  time: number;
  string: number; // 1-6 (1 = high E, 6 = low E)
  fret: number; // 0-22
  noteName: string;
  midi: number;
  frequency: number;
  velocity: number; // 0-1 normalized
  duration: number; // seconds
}

export interface TabData {
  notes: TabNote[];
  sampleRate: number;
  duration: number;
}

const NOTE_NAMES = [
  'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B',
];

// Open string MIDI notes: string 1 (high E) -> string 6 (low E)
const STRING_MIDI = [64, 59, 55, 50, 45, 40];

// Guitar frequency range: E2 (~82 Hz) to D6 (~1175 Hz)
const GUITAR_MIN_HZ = 82;
const GUITAR_MAX_HZ = 1175;

export function frequencyToMidi(frequency: number): number {
  return Math.round(12 * Math.log2(frequency / 440) + 69);
}

export function getNoteName(midi: number): string {
  return `${NOTE_NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`;
}

function getBestPlacement(
  midi: number,
  prevString: number,
  prevFret: number,
): { string: number; fret: number } {
  let best: { string: number; fret: number } | null = null;
  let bestCost = Infinity;

  for (let s = 0; s < 6; s++) {
    const fret = midi - STRING_MIDI[s];
    if (fret < 0 || fret > 22) continue;

    let cost: number;
    if (prevString > 0) {
      cost = Math.abs(fret - prevFret) + Math.abs(s + 1 - prevString) * 3;
    } else {
      cost = fret;
    }

    if (cost < bestCost || (cost === bestCost && best && fret < best.fret)) {
      bestCost = cost;
      best = { string: s + 1, fret };
    }
  }

  return best || { string: 0, fret: -1 };
}

const BASIC_PITCH_SAMPLE_RATE = 22050;

async function resampleBuffer(buffer: AudioBuffer): Promise<AudioBuffer> {
  // Always resample through OfflineAudioContext to ensure mono + correct sample rate
  // (skipping this for matching sample rate would pass stereo buffers to BasicPitch, which crashes)
  const duration = buffer.duration;
  const targetLength = Math.ceil(duration * BASIC_PITCH_SAMPLE_RATE);
  const offlineCtx = new OfflineAudioContext(1, targetLength, BASIC_PITCH_SAMPLE_RATE);
  const source = offlineCtx.createBufferSource();
  source.buffer = buffer;
  source.connect(offlineCtx.destination);
  source.start(0);
  return offlineCtx.startRendering();
}

/**
 * Thin polyphonic output to at most `maxSimultaneous` notes per time window.
 * Keeps the loudest notes when multiple overlap.
 */
function thinNotes(
  notes: NoteEventTime[],
  maxSimultaneous: number,
  minGapSeconds: number,
): NoteEventTime[] {
  if (notes.length === 0) return notes;

  // Sort by time, then by amplitude descending
  const sorted = [...notes].sort((a, b) =>
    a.startTimeSeconds - b.startTimeSeconds || b.amplitude - a.amplitude
  );

  const kept: NoteEventTime[] = [];

  for (const note of sorted) {
    // Count how many already-kept notes overlap this one's time window
    const windowStart = note.startTimeSeconds - minGapSeconds;
    const windowEnd = note.startTimeSeconds + minGapSeconds;

    let overlapping = 0;
    for (let i = kept.length - 1; i >= 0; i--) {
      const k = kept[i];
      if (k.startTimeSeconds < windowStart) break;
      if (k.startTimeSeconds <= windowEnd) overlapping++;
    }

    if (overlapping < maxSimultaneous) {
      kept.push(note);
    }
  }

  return kept.sort((a, b) => a.startTimeSeconds - b.startTimeSeconds);
}

export async function generateTabs(
  audioBuffer: AudioBuffer,
  onProgress?: (percent: number) => void,
): Promise<TabData> {
  const basicPitch = await getBasicPitchModel();
  const resampled = await resampleBuffer(audioBuffer);

  const allFrames: number[][] = [];
  const allOnsets: number[][] = [];
  const allContours: number[][] = [];

  await basicPitch.evaluateModel(
    resampled,
    (frames, onsets, contours) => {
      allFrames.push(...frames);
      allOnsets.push(...onsets);
      allContours.push(...contours);
    },
    (percent) => {
      onProgress?.(percent);
    },
  );

  // --- Diagnostics ---
  const maxFrame = allFrames.reduce((m, row) => Math.max(m, ...row), 0);
  const maxOnset = allOnsets.reduce((m, row) => Math.max(m, ...row), 0);
  const activeFrames = allFrames.filter(row => row.some(v => v > 0.1)).length;
  console.log(`[BP] Model output: ${allFrames.length} frames, ${activeFrames} active (>0.1)`);
  console.log(`[BP] Max activations — frame: ${maxFrame.toFixed(3)}, onset: ${maxOnset.toFixed(3)}`);
  console.log(`[BP] Resampled: ${resampled.sampleRate}Hz, ${resampled.duration.toFixed(1)}s, ${resampled.length} samples`);

  // Check if resampled audio has actual signal
  const chanData = resampled.getChannelData(0);
  let rmsSum = 0;
  for (let i = 0; i < chanData.length; i++) rmsSum += chanData[i] * chanData[i];
  const rms = Math.sqrt(rmsSum / chanData.length);
  console.log(`[BP] Audio RMS: ${rms.toFixed(4)} (should be >0.01 for audible signal)`);

  // Tuned thresholds + guitar frequency constraints
  const noteEvents = outputToNotesPoly(
    allFrames, allOnsets,
    0.3,    // onsetThresh
    0.15,   // frameThresh
    8,      // minNoteLen
    true,   // inferOnsets
    GUITAR_MAX_HZ,  // maxFreq
    GUITAR_MIN_HZ,  // minFreq
    true,   // melodiaTrick
    11,     // energyTolerance
  );
  console.log(`[BP] Raw noteEvents: ${noteEvents.length}`);

  const withBends = addPitchBendsToNoteEvents(allContours, noteEvents);
  const timedNotes = noteFramesToTime(withBends);
  console.log(`[BP] After timing: ${timedNotes.length}`);

  // Filter to guitar MIDI range
  const guitarNotes = timedNotes.filter(
    (n) => n.pitchMidi >= 40 && n.pitchMidi <= 86,
  );
  console.log(`[BP] After guitar filter (40-86): ${guitarNotes.length}`);

  // Thin to max 3 simultaneous notes with 50ms minimum gap
  const thinned = thinNotes(guitarNotes, 3, 0.05);
  console.log(`[BP] After thinning: ${thinned.length}`);

  // Dump first 10 detected notes
  console.log(`[BP] First 10 notes:`,
    thinned.slice(0, 10).map(n =>
      `t=${n.startTimeSeconds.toFixed(2)}s midi=${n.pitchMidi} amp=${n.amplitude.toFixed(3)} dur=${n.durationSeconds.toFixed(2)}s`
    )
  );

  let prevString = 0;
  let prevFret = 0;
  const notes: TabNote[] = [];

  for (const n of thinned) {
    const { string, fret } = getBestPlacement(n.pitchMidi, prevString, prevFret);
    if (string === 0) continue;

    notes.push({
      time: n.startTimeSeconds,
      string,
      fret,
      noteName: getNoteName(n.pitchMidi),
      midi: n.pitchMidi,
      frequency: 440 * Math.pow(2, (n.pitchMidi - 69) / 12),
      velocity: n.amplitude,
      duration: n.durationSeconds,
    });

    prevString = string;
    prevFret = fret;
  }

  // Sort by time
  notes.sort((a, b) => a.time - b.time);

  // Normalize velocity to 0-1
  if (notes.length > 0) {
    let maxVel = 0;
    for (const n of notes) {
      if (n.velocity > maxVel) maxVel = n.velocity;
    }
    if (maxVel > 0) {
      for (const n of notes) {
        n.velocity /= maxVel;
      }
    }
  }

  return {
    notes,
    sampleRate: audioBuffer.sampleRate,
    duration: audioBuffer.duration,
  };
}

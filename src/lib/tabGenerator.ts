import { ACF2PLUS } from 'pitchfinder';

export interface TabNote {
    time: number;
    string: number; // 1-6 (1 is high E, 6 is low E)
    fret: number;
    noteName: string;
    midi: number;
    frequency: number;
    velocity: number; // normalized 0-1
}

export interface TabData {
    notes: TabNote[];
    sampleRate: number;
    duration: number;
}

export function frequencyToMidi(frequency: number, tuningOffset = 0): number {
    return Math.round(12 * Math.log2(frequency / 440) + 69 - tuningOffset);
}

const STRING_BASE_NOTES = [40, 45, 50, 55, 59, 64];
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function getNoteName(midi: number): string {
    const name = NOTE_NAMES[midi % 12];
    const octave = Math.floor(midi / 12) - 1;
    return `${name}${octave}`;
}

function getRMS(chunk: Float32Array): number {
    let sum = 0;
    for (let i = 0; i < chunk.length; i++) {
        sum += chunk[i] * chunk[i];
    }
    return Math.sqrt(sum / chunk.length);
}

/**
 * Physically realistic string placement.
 * Minimizes hand movement (fret distance + string distance to previous note),
 * with lower-fret preference as tiebreaker.
 */
function getBestPlacement(midi: number, prevString: number, prevFret: number): { string: number; fret: number } {
    const placements: { string: number; fret: number }[] = [];

    for (let i = 0; i < 6; i++) {
        const baseMidi = STRING_BASE_NOTES[i];
        const fret = midi - baseMidi;
        if (fret >= 0 && fret <= 22) {
            placements.push({ string: 6 - i, fret });
        }
    }

    if (placements.length === 0) return { string: 0, fret: -1 };

    return placements.sort((a, b) => {
        if (prevString !== 0) {
            const costA = Math.abs(a.fret - prevFret) + Math.abs(a.string - prevString) * 3;
            const costB = Math.abs(b.fret - prevFret) + Math.abs(b.string - prevString) * 3;
            if (costA !== costB) return costA - costB;
        }
        // Tiebreaker: prefer lower fret positions
        return a.fret - b.fret;
    })[0];
}

function estimateTuningOffset(frequencies: number[]): number {
    if (frequencies.length === 0) return 0;
    const offsets = frequencies.map(f => {
        const midiRaw = 12 * Math.log2(f / 440) + 69;
        return midiRaw - Math.round(midiRaw);
    });
    offsets.sort((a, b) => a - b);
    return offsets[Math.floor(offsets.length / 2)];
}

/**
 * Corrects octave errors from ACF2PLUS harmonic confusion.
 * When detected frequency > 330Hz and halving it gives a valid guitar
 * fundamental in the open-string range (MIDI 40-64), prefer the lower octave.
 */
function correctHarmonics(freq: number, tuningOffset: number): number {
    if (freq <= 330) return freq;
    const halfFreq = freq / 2;
    if (halfFreq < 75) return freq;
    const halfMidi = frequencyToMidi(halfFreq, tuningOffset);
    if (halfMidi >= 40 && halfMidi <= 64) {
        return halfFreq;
    }
    return freq;
}

export async function generateTabs(
    channelData: Float32Array,
    sampleRate: number,
    windowSize = 2048,
    hopSize = 256
): Promise<TabData> {
    const detectPitch = ACF2PLUS({ sampleRate });

    const snapshots: { freq: number; time: number; energy: number }[] = [];
    const duration = channelData.length / sampleRate;

    // Calculate adaptive noise floor
    const energies = [];
    for (let i = 0; i < channelData.length - windowSize; i += sampleRate / 20) {
        energies.push(getRMS(channelData.slice(i, i + windowSize)));
    }
    energies.sort((a, b) => a - b);
    const noiseFloor = energies[Math.floor(energies.length * 0.15)] || 0.002;
    const minEnergy = Math.max(0.004, noiseFloor * 1.5);

    // Initial pass - expanded frequency range covers full guitar (E2=82Hz to E6~1318Hz)
    const validFreqs: number[] = [];
    for (let i = 0; i < channelData.length - windowSize; i += hopSize) {
        const chunk = channelData.slice(i, i + windowSize);
        const energy = getRMS(chunk);

        if (energy < minEnergy) {
            snapshots.push({ freq: 0, time: i / sampleRate, energy });
            continue;
        }

        const frequency = detectPitch(chunk);

        if (frequency && frequency > 75 && frequency < 1400) {
            snapshots.push({ freq: frequency, time: i / sampleRate, energy });
            validFreqs.push(frequency);
        } else {
            snapshots.push({ freq: 0, time: i / sampleRate, energy });
        }
    }

    const tuningOffset = estimateTuningOffset(validFreqs);

    // 3-point median filter (preserves fast passages better than 5-point)
    const filtered: typeof snapshots = [];
    for (let i = 1; i < snapshots.length - 1; i++) {
        const windowFreqs = [snapshots[i - 1], snapshots[i], snapshots[i + 1]]
            .map(s => s.freq).sort((a, b) => a - b);

        filtered.push({
            freq: windowFreqs[1],
            time: snapshots[i].time,
            energy: snapshots[i].energy
        });
    }

    const notes: TabNote[] = [];
    let curString = 0;
    let curFret = 0;
    let lastEnergy = 0;
    let prevPrevEnergy = 0; // for dip/recovery detection

    for (let i = 0; i < filtered.length; i++) {
        const item = filtered[i];
        if (item.freq === 0) {
            prevPrevEnergy = lastEnergy;
            lastEnergy = 0;
            continue;
        }

        // Apply harmonic correction before MIDI conversion
        const correctedFreq = correctHarmonics(item.freq, tuningOffset);
        const midi = frequencyToMidi(correctedFreq, tuningOffset);

        // Guitar range validation: reject notes outside physical guitar range
        if (midi < 40 || midi > 88) {
            prevPrevEnergy = lastEnergy;
            lastEnergy = item.energy;
            continue;
        }

        const { string, fret } = getBestPlacement(midi, curString, curFret);

        // Onset detection: energy increase OR dip-recovery pattern
        const energyIncrease = lastEnergy > 0 && item.energy > lastEnergy * 1.12;
        const dipRecovery = prevPrevEnergy > 0 && lastEnergy < prevPrevEnergy * 0.85 && item.energy > lastEnergy * 1.05;
        const isOnset = energyIncrease || dipRecovery;

        if (string > 0) {
            const lastNote = notes[notes.length - 1];

            if (lastNote && !isOnset) {
                const isSameNote = lastNote.midi === midi;
                const isCloseTime = (item.time - lastNote.time) < 0.04;

                if (isSameNote && isCloseTime) {
                    if (item.energy > lastNote.velocity) lastNote.velocity = item.energy;
                    prevPrevEnergy = lastEnergy;
                    lastEnergy = item.energy;
                    continue;
                }
            }

            notes.push({
                time: item.time,
                string,
                fret,
                noteName: getNoteName(midi),
                midi,
                frequency: correctedFreq,
                velocity: item.energy // raw; normalized below
            });

            curString = string;
            curFret = fret;
        }

        prevPrevEnergy = lastEnergy;
        lastEnergy = item.energy;
    }

    // Normalize velocity to 0-1 range
    if (notes.length > 0) {
        let maxVel = 0;
        for (const n of notes) {
            if (n.velocity > maxVel) maxVel = n.velocity;
        }
        if (maxVel > 0) {
            for (const n of notes) {
                n.velocity = n.velocity / maxVel;
            }
        }
    }

    return {
        notes,
        sampleRate,
        duration
    };
}

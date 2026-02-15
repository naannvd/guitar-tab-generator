import { TabNote } from './tabGenerator';

export type NoteChangeCallback = (index: number | null) => void;

export class NotePlayer {
    private ctx: AudioContext | null = null;
    private notes: TabNote[] = [];
    private onNoteChange: NoteChangeCallback;
    private currentIndex = 0;
    private playing = false;
    private paused = false;
    private speed = 1;
    private timerId: ReturnType<typeof setTimeout> | null = null;
    private startedAt = 0; // performance.now() when current note started
    private pauseOffset = 0; // ms remaining when paused

    constructor(notes: TabNote[], onNoteChange: NoteChangeCallback) {
        this.notes = notes;
        this.onNoteChange = onNoteChange;
    }

    private ensureContext(): AudioContext {
        if (!this.ctx) {
            this.ctx = new AudioContext();
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
        return this.ctx;
    }

    private midiToFreq(midi: number): number {
        return 440 * Math.pow(2, (midi - 69) / 12);
    }

    private playTone(midi: number, velocity: number, durationSec: number) {
        const ctx = this.ensureContext();
        const freq = this.midiToFreq(midi);
        const now = ctx.currentTime;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);

        const vol = Math.max(0.05, velocity) * 0.4;
        const attack = 0.01;
        const decay = 0.05;
        const sustainLevel = vol * 0.6;
        const release = 0.1;

        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(vol, now + attack);
        gain.gain.linearRampToValueAtTime(sustainLevel, now + attack + decay);
        gain.gain.setValueAtTime(sustainLevel, now + durationSec - release);
        gain.gain.linearRampToValueAtTime(0, now + durationSec);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + durationSec + 0.01);
    }

    private getNoteDuration(index: number): number {
        if (index >= this.notes.length - 1) return 0.3;
        const gap = this.notes[index + 1].time - this.notes[index].time;
        return Math.max(0.05, Math.min(gap, 0.5));
    }

    private scheduleNext() {
        if (!this.playing || this.paused) return;
        if (this.currentIndex >= this.notes.length) {
            this.stop();
            return;
        }

        const note = this.notes[this.currentIndex];
        const duration = this.getNoteDuration(this.currentIndex);

        this.onNoteChange(this.currentIndex);
        this.playTone(note.midi, note.velocity, duration);

        // Calculate delay to next note
        let delayMs: number;
        if (this.currentIndex < this.notes.length - 1) {
            const gap = this.notes[this.currentIndex + 1].time - note.time;
            delayMs = (Math.max(gap, 0.05) * 1000) / this.speed;
        } else {
            delayMs = (duration * 1000) / this.speed;
        }

        this.startedAt = performance.now();
        this.pauseOffset = delayMs;
        this.currentIndex++;

        this.timerId = setTimeout(() => {
            this.scheduleNext();
        }, delayMs);
    }

    play() {
        if (this.playing && this.paused) {
            // Resume from pause
            this.paused = false;
            this.startedAt = performance.now();
            this.timerId = setTimeout(() => {
                this.scheduleNext();
            }, this.pauseOffset);
            return;
        }

        if (this.playing) return;
        this.playing = true;
        this.paused = false;
        this.ensureContext();
        this.scheduleNext();
    }

    pause() {
        if (!this.playing || this.paused) return;
        this.paused = true;
        if (this.timerId !== null) {
            clearTimeout(this.timerId);
            this.timerId = null;
        }
        const elapsed = performance.now() - this.startedAt;
        this.pauseOffset = Math.max(0, this.pauseOffset - elapsed);
    }

    stop() {
        this.playing = false;
        this.paused = false;
        this.currentIndex = 0;
        if (this.timerId !== null) {
            clearTimeout(this.timerId);
            this.timerId = null;
        }
        this.onNoteChange(null);
    }

    seekTo(noteIndex: number) {
        const wasPlaying = this.playing && !this.paused;
        if (this.timerId !== null) {
            clearTimeout(this.timerId);
            this.timerId = null;
        }
        this.currentIndex = Math.max(0, Math.min(noteIndex, this.notes.length - 1));
        if (wasPlaying) {
            this.playing = true;
            this.paused = false;
            this.scheduleNext();
        } else {
            this.onNoteChange(this.currentIndex < this.notes.length ? this.currentIndex : null);
        }
    }

    setPlaybackSpeed(speed: number) {
        this.speed = speed;
    }

    get isPlaying() {
        return this.playing && !this.paused;
    }

    get isPaused() {
        return this.paused;
    }

    get noteCount() {
        return this.notes.length;
    }

    get currentNoteIndex() {
        return this.currentIndex;
    }

    dispose() {
        this.stop();
        if (this.ctx) {
            this.ctx.close();
            this.ctx = null;
        }
    }
}

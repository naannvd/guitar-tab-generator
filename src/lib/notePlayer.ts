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
    private startedAt = 0;
    private remainingMs = 0;
    private activeNodes: { gain: GainNode; oscs: OscillatorNode[] }[] = [];

    constructor(notes: TabNote[], onNoteChange: NoteChangeCallback) {
        this.notes = notes;
        this.onNoteChange = onNoteChange;
    }

    private ensureContext(): AudioContext {
        if (!this.ctx) this.ctx = new AudioContext();
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return this.ctx;
    }

    private midiToFreq(midi: number): number {
        return 440 * Math.pow(2, (midi - 69) / 12);
    }

    private silenceAll() {
        const now = this.ctx?.currentTime ?? 0;
        for (const node of this.activeNodes) {
            try {
                node.gain.gain.cancelScheduledValues(now);
                node.gain.gain.setValueAtTime(0, now);
                for (const osc of node.oscs) osc.stop(now + 0.01);
            } catch { /* already stopped */ }
        }
        this.activeNodes = [];
    }

    private playTone(note: TabNote) {
        const ctx = this.ensureContext();
        const freq = this.midiToFreq(note.midi);
        const now = ctx.currentTime;

        const toneDuration = Math.max(0.2, Math.min(note.duration || 0.5, 3.0));
        const vol = Math.max(0.05, note.velocity) * 0.3;

        const osc1 = ctx.createOscillator();
        osc1.type = 'triangle';
        osc1.frequency.setValueAtTime(freq, now);

        const osc2 = ctx.createOscillator();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(freq * 2, now);

        const osc3 = ctx.createOscillator();
        osc3.type = 'sine';
        osc3.frequency.setValueAtTime(freq * 3, now);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(Math.min(freq * 6, 5000), now);
        filter.frequency.exponentialRampToValueAtTime(
            Math.max(freq * 2, 200), now + toneDuration * 0.6
        );
        filter.Q.setValueAtTime(1, now);

        const mainGain = ctx.createGain();
        mainGain.gain.setValueAtTime(0, now);
        mainGain.gain.linearRampToValueAtTime(vol, now + 0.003);
        mainGain.gain.setTargetAtTime(vol * 0.6, now + 0.003, 0.05);
        mainGain.gain.setTargetAtTime(0.001, now + toneDuration * 0.3, toneDuration * 0.3);

        const h2Gain = ctx.createGain();
        h2Gain.gain.setValueAtTime(0, now);
        h2Gain.gain.linearRampToValueAtTime(vol * 0.2, now + 0.003);
        h2Gain.gain.exponentialRampToValueAtTime(0.001, now + toneDuration * 0.4);

        const h3Gain = ctx.createGain();
        h3Gain.gain.setValueAtTime(0, now);
        h3Gain.gain.linearRampToValueAtTime(vol * 0.08, now + 0.003);
        h3Gain.gain.exponentialRampToValueAtTime(0.001, now + toneDuration * 0.25);

        osc1.connect(filter);
        osc2.connect(h2Gain);
        osc3.connect(h3Gain);
        h2Gain.connect(filter);
        h3Gain.connect(filter);
        filter.connect(mainGain);
        mainGain.connect(ctx.destination);

        const stopTime = now + toneDuration + 0.05;
        const oscs = [osc1, osc2, osc3];
        oscs.forEach(o => { o.start(now); o.stop(stopTime); });

        // Track for cleanup
        const nodeRef = { gain: mainGain, oscs };
        this.activeNodes.push(nodeRef);
        osc1.onended = () => {
            mainGain.disconnect();
            const idx = this.activeNodes.indexOf(nodeRef);
            if (idx >= 0) this.activeNodes.splice(idx, 1);
        };
    }

    private getDelayMs(): number {
        if (this.currentIndex < this.notes.length - 1) {
            const gap = this.notes[this.currentIndex + 1].time - this.notes[this.currentIndex].time;
            return (Math.max(gap, 0.1) * 1000) / this.speed;
        }
        const dur = Math.max(this.notes[this.currentIndex]?.duration || 0.5, 0.2);
        return (dur * 1000) / this.speed;
    }

    private scheduleNext() {
        if (!this.playing || this.paused) return;
        if (this.currentIndex >= this.notes.length) {
            this.stop();
            return;
        }

        this.onNoteChange(this.currentIndex);
        this.playTone(this.notes[this.currentIndex]);

        const delayMs = this.getDelayMs();
        this.startedAt = performance.now();
        this.remainingMs = delayMs;
        this.currentIndex++;

        this.timerId = setTimeout(() => this.scheduleNext(), delayMs);
    }

    play() {
        if (this.playing && this.paused) {
            this.paused = false;
            this.ctx?.resume();
            this.startedAt = performance.now();
            this.timerId = setTimeout(() => this.scheduleNext(), this.remainingMs);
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
        this.remainingMs = Math.max(0, this.remainingMs - (performance.now() - this.startedAt));
        this.ctx?.suspend();
    }

    stop() {
        this.playing = false;
        this.paused = false;
        this.currentIndex = 0;
        if (this.timerId !== null) {
            clearTimeout(this.timerId);
            this.timerId = null;
        }
        this.silenceAll();
        this.onNoteChange(null);
    }

    seekTo(noteIndex: number) {
        const wasPlaying = this.playing && !this.paused;
        if (this.timerId !== null) {
            clearTimeout(this.timerId);
            this.timerId = null;
        }
        this.silenceAll();
        this.currentIndex = Math.max(0, Math.min(noteIndex, this.notes.length - 1));
        // Reset remaining time so resume after seek-while-paused uses correct delay
        this.remainingMs = 0;
        if (wasPlaying) {
            this.scheduleNext();
        } else {
            this.onNoteChange(this.currentIndex < this.notes.length ? this.currentIndex : null);
        }
    }

    setPlaybackSpeed(speed: number) {
        if (this.playing && !this.paused && this.timerId !== null) {
            // Reschedule in-flight timer with new speed
            clearTimeout(this.timerId);
            const elapsed = performance.now() - this.startedAt;
            const oldRemaining = Math.max(0, this.remainingMs - elapsed);
            // Scale remaining time by speed ratio
            const newRemaining = oldRemaining * (this.speed / speed);
            this.speed = speed;
            this.remainingMs = newRemaining;
            this.startedAt = performance.now();
            this.timerId = setTimeout(() => this.scheduleNext(), newRemaining);
        } else {
            this.speed = speed;
        }
    }

    get isPlaying() { return this.playing && !this.paused; }
    get isPaused() { return this.paused; }
    get noteCount() { return this.notes.length; }
    get currentNoteIndex() { return this.currentIndex; }

    dispose() {
        this.stop();
        if (this.ctx) {
            this.ctx.close();
            this.ctx = null;
        }
    }
}

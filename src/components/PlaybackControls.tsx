'use client';

interface PlaybackControlsProps {
    isPlaying: boolean;
    isPaused: boolean;
    activeNoteIndex: number | null;
    noteCount: number;
    playbackSpeed: number;
    onPlay: () => void;
    onPause: () => void;
    onStop: () => void;
    onSkipForward: () => void;
    onSkipBack: () => void;
    onSpeedChange: (speed: number) => void;
}

export default function PlaybackControls({
    isPlaying,
    isPaused,
    activeNoteIndex,
    noteCount,
    playbackSpeed,
    onPlay,
    onPause,
    onStop,
    onSkipForward,
    onSkipBack,
    onSpeedChange,
}: PlaybackControlsProps) {
    const progress = activeNoteIndex !== null ? ((activeNoteIndex + 1) / noteCount) * 100 : 0;
    const speeds = [0.5, 1, 1.5];

    return (
        <div className="premium-card bg-white paper-shadow p-6 sm:p-8 animate-reveal">
            <div className="flex flex-col gap-5">
                {/* Progress bar */}
                <div className="w-full h-1.5 bg-[#F4F1EE] rounded-full overflow-hidden">
                    <div
                        className="h-full bg-[#B08D57] rounded-full transition-all duration-150"
                        style={{ width: `${progress}%` }}
                    />
                </div>

                <div className="flex items-center justify-between gap-4 flex-wrap">
                    {/* Transport controls */}
                    <div className="flex items-center gap-2">
                        <button
                            onClick={onSkipBack}
                            className="w-9 h-9 rounded-lg bg-[#F4F1EE] hover:bg-[#E8E4E1] flex items-center justify-center text-[#1A1A1A] transition-colors text-sm"
                            title="Skip back 10 notes"
                        >
                            &#x23EE;
                        </button>

                        {isPlaying && !isPaused ? (
                            <button
                                onClick={onPause}
                                className="w-11 h-11 rounded-xl bg-[#1A1A1A] hover:bg-[#B08D57] flex items-center justify-center text-white transition-colors text-lg shadow-md"
                                title="Pause"
                            >
                                &#x23F8;
                            </button>
                        ) : (
                            <button
                                onClick={onPlay}
                                className="w-11 h-11 rounded-xl bg-[#1A1A1A] hover:bg-[#B08D57] flex items-center justify-center text-white transition-colors text-lg shadow-md"
                                title="Play"
                            >
                                &#x25B6;
                            </button>
                        )}

                        <button
                            onClick={onStop}
                            className="w-9 h-9 rounded-lg bg-[#F4F1EE] hover:bg-[#E8E4E1] flex items-center justify-center text-[#1A1A1A] transition-colors text-sm"
                            title="Stop"
                        >
                            &#x23F9;
                        </button>

                        <button
                            onClick={onSkipForward}
                            className="w-9 h-9 rounded-lg bg-[#F4F1EE] hover:bg-[#E8E4E1] flex items-center justify-center text-[#1A1A1A] transition-colors text-sm"
                            title="Skip forward 10 notes"
                        >
                            &#x23ED;
                        </button>
                    </div>

                    {/* Note counter */}
                    <div className="text-[11px] font-mono text-gray-400">
                        Note{' '}
                        <span className="text-[#1A1A1A] font-bold">
                            {activeNoteIndex !== null ? activeNoteIndex + 1 : 0}
                        </span>
                        {' / '}
                        <span className="text-[#1A1A1A]">{noteCount}</span>
                    </div>

                    {/* Speed selector */}
                    <div className="flex items-center gap-1.5">
                        {speeds.map(s => (
                            <button
                                key={s}
                                onClick={() => onSpeedChange(s)}
                                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold tracking-wider transition-colors ${
                                    playbackSpeed === s
                                        ? 'bg-[#1A1A1A] text-white shadow-sm'
                                        : 'bg-[#F4F1EE] text-gray-500 hover:bg-[#E8E4E1]'
                                }`}
                            >
                                {s}x
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

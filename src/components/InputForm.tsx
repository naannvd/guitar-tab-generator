'use client';

import { useState, useRef, useEffect, useCallback, ChangeEvent } from 'react';
import { validateAudioFile } from '@/lib/audioValidation';
import { loadAudioFile, AudioData } from '@/lib/audioLoader';
import { processYouTubeInput } from '@/lib/audioProcessor';
import { isValidYoutubeUrl } from '@/lib/youtubeExtractor';
import { validateTimeRange } from '@/lib/timeUtils';
import { generateTabs, TabData } from '@/lib/tabGenerator';
import { NotePlayer } from '@/lib/notePlayer';
import TabDisplay from './TabDisplay';
import PlaybackControls from './PlaybackControls';

export default function InputForm() {
  const [url, setUrl] = useState('');
  const [startTime, setStartTime] = useState('0:00');
  const [endTime, setEndTime] = useState('0:30');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [audioData, setAudioData] = useState<AudioData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [tabData, setTabData] = useState<TabData | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [progress, setProgress] = useState<number>(0);

  // Playback state
  const [activeNoteIndex, setActiveNoteIndex] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const playerRef = useRef<NotePlayer | null>(null);

  const onNoteChange = useCallback((index: number | null) => {
    setActiveNoteIndex(index);
    if (index === null) {
      setIsPlaying(false);
      setIsPaused(false);
    }
  }, []);

  // Create/dispose player when tabData changes
  useEffect(() => {
    if (playerRef.current) {
      playerRef.current.dispose();
      playerRef.current = null;
    }
    setActiveNoteIndex(null);
    setIsPlaying(false);
    setIsPaused(false);

    if (tabData && tabData.notes.length > 0) {
      playerRef.current = new NotePlayer(tabData.notes, onNoteChange);
    }

    return () => {
      if (playerRef.current) {
        playerRef.current.dispose();
        playerRef.current = null;
      }
    };
  }, [tabData, onNoteChange]);

  const handlePlay = useCallback(() => {
    if (!playerRef.current) return;
    playerRef.current.play();
    setIsPlaying(true);
    setIsPaused(false);
  }, []);

  const handlePause = useCallback(() => {
    if (!playerRef.current) return;
    playerRef.current.pause();
    setIsPaused(true);
  }, []);

  const handleStop = useCallback(() => {
    if (!playerRef.current) return;
    playerRef.current.stop();
    setIsPlaying(false);
    setIsPaused(false);
  }, []);

  const handleSkipForward = useCallback(() => {
    if (!playerRef.current) return;
    const next = Math.min((playerRef.current.currentNoteIndex || 0) + 10, playerRef.current.noteCount - 1);
    playerRef.current.seekTo(next);
  }, []);

  const handleSkipBack = useCallback(() => {
    if (!playerRef.current) return;
    const prev = Math.max((playerRef.current.currentNoteIndex || 0) - 10, 0);
    playerRef.current.seekTo(prev);
  }, []);

  const handleSpeedChange = useCallback((speed: number) => {
    setPlaybackSpeed(speed);
    if (playerRef.current) {
      playerRef.current.setPlaybackSpeed(speed);
    }
  }, []);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setError(null); setAudioData(null); setFile(null); setTabData(null); setStatus('idle');

    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);

      const validationResult = validateAudioFile(selectedFile);
      if (!validationResult.valid) {
        setError(validationResult.error || 'Unsupported format');
        return;
      }

      setIsLoading(true);
      try {
        const data = await loadAudioFile(selectedFile);
        setAudioData(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Decoding failed');
      } finally {
        setIsLoading(false);
      }
    }
  };

  const hasValidYouTubeInput = url && isValidYoutubeUrl(url) && validateTimeRange(startTime, endTime).valid;
  const hasValidFileInput = audioData !== null;
  const isProcessing = status === 'loading';
  const canSubmit = (hasValidYouTubeInput || hasValidFileInput) && !isProcessing;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;

    setStatus('loading');
    setTabData(null);
    setError(null);

    try {
      let bufferToProcess: AudioBuffer | null = null;

      if (audioData) {
        bufferToProcess = audioData.buffer;
      } else if (url && hasValidYouTubeInput) {
        setStatusMessage('Loading audio...');
        const processed = await processYouTubeInput(url, startTime, endTime);
        bufferToProcess = processed.audioBuffer;
      }

      if (bufferToProcess) {
        setStatusMessage('Loading ML model...');
        setProgress(0);
        const generated = await generateTabs(bufferToProcess, (percent) => {
          setProgress(percent);
          setStatusMessage(`Analyzing audio... ${Math.round(percent * 100)}%`);
        });
        setTabData(generated);
        setStatus('ready');
        setStatusMessage('Tab generation complete');
      }
    } catch (err) {
      console.error('Transcription error:', err);
      setStatus('error');
      setStatusMessage(err instanceof Error ? err.message : 'Processing failed');
    }
  }

  return (
    <div className="w-full flex flex-col items-center">
      <div className="premium-card bg-white paper-shadow w-full max-w-5xl mx-auto overflow-hidden">
        <form onSubmit={handleSubmit} className="p-10 sm:p-14 md:p-16 lg:p-20 space-y-16 md:space-y-24">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-16 md:gap-24">

            {/* Section 01: YouTube */}
            <div className="flex flex-col gap-10">
              <div className="flex items-center gap-6 border-b border-[#E8E4E1] pb-8">
                <div className="w-12 h-12 rounded-full bg-[#B08D57] text-white flex items-center justify-center text-[10px] font-black shrink-0 shadow-md">01</div>
                <h3 className="text-sm font-bold tracking-[0.3em] uppercase text-[#1A1A1A] whitespace-nowrap">Web Source</h3>
              </div>

              <div className="space-y-10">
                <div className="space-y-4">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.25em] block pl-1">Video Endpoint</label>
                  <input
                    type="text"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://youtube.com/..."
                    className="field-input italic"
                  />
                </div>

                <div className="grid grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.25em] block pl-1">Start</label>
                    <input
                      type="text"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="field-input text-center font-mono"
                    />
                  </div>
                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.25em] block pl-1">End</label>
                    <input
                      type="text"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="field-input text-center font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section 02: Local File */}
            <div className="flex flex-col gap-10">
              <div className="flex items-center gap-6 border-b border-[#E8E4E1] pb-8">
                <div className="w-12 h-12 rounded-full bg-[#B08D57] text-white flex items-center justify-center text-[10px] font-black shrink-0 shadow-md">02</div>
                <h3 className="text-sm font-bold tracking-[0.3em] uppercase text-[#1A1A1A] whitespace-nowrap">Local Audio</h3>
              </div>

              <div className="relative group cursor-pointer flex-1 min-h-[180px] flex flex-col">
                <input
                  type="file"
                  accept=".mp3,.wav"
                  onChange={handleFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                />
                <div className="border border-dashed border-[#E8E4E1] rounded-3xl flex-1 flex flex-col items-center justify-center text-center group-hover:border-[#B08D57] group-hover:bg-[#FDFCFB] transition-all p-10 bg-[#FDFCFB]/50 shadow-sm">
                  <div className="text-4xl mb-5 group-hover:scale-110 transition-transform">📂</div>
                  <div className="px-4 w-full">
                    <p className="text-[11px] font-bold text-gray-500 uppercase tracking-[0.1em] line-clamp-1">
                      {file ? file.name : 'Choose Audio File'}
                    </p>
                    <p className="text-[9px] text-gray-400 uppercase tracking-widest mt-3">{file ? (file.size / (1024 * 1024)).toFixed(1) + 'MB' : 'MP3 / WAV / Max 50MB'}</p>
                  </div>
                  {isLoading && <p className="mt-6 text-[10px] text-[#B08D57] font-black animate-pulse tracking-widest uppercase italic bg-[#F4F1EE] px-5 py-2 rounded-full">Buffering...</p>}
                </div>
              </div>

              {audioData && !isLoading && (
                <div className="mt-6 px-8 py-5 bg-[#F9F8F7] rounded-2xl border border-[#E8E4E1] flex items-center justify-between shadow-sm animate-reveal">
                  <div className="flex items-center gap-4">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#B08D57]" />
                    <span className="text-[10px] font-black tracking-[0.2em] text-[#B08D57] uppercase">Audio Loaded</span>
                  </div>
                  <span className="text-[11px] font-mono italic text-gray-400">{audioData.duration.toFixed(1)}s</span>
                </div>
              )}
            </div>
          </div>

          <div className="pt-20 border-t border-[#E8E4E1] flex flex-col items-center gap-12">
            <div className="text-center space-y-6">
              <div className="flex items-center justify-center gap-5">
                <div className={`w-3 h-3 rounded-full ${isProcessing ? 'bg-[#B08D57] animate-pulse' : 'bg-green-500'} shadow-[0_0_15px_rgba(176,141,87,0.2)]`} />
                <span className="text-[12px] font-black text-[#1A1A1A] tracking-[0.6em] uppercase">
                  {isProcessing ? 'Processing' : 'Ready'}
                </span>
              </div>
              <p className="text-[11px] text-gray-400 font-medium italic tracking-wide h-4">
                {statusMessage || 'Upload a file or paste a YouTube link to begin'}
              </p>
              {isProcessing && progress > 0 && (
                <div className="w-full max-w-xs mx-auto mt-4">
                  <div className="h-1.5 bg-[#E8E4E1] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#B08D57] rounded-full transition-all duration-300"
                      style={{ width: `${Math.round(progress * 100)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={!canSubmit}
              className="accent-button w-full md:max-w-lg h-20 shadow-2xl active:scale-95 transition-all text-[12px] rounded-2xl"
            >
              {isProcessing ? (
                <span className="flex items-center gap-5">
                  <svg className="animate-spin h-6 w-6 text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                  Processing...
                </span>
              ) : 'Generate Tabs'}
            </button>
            <p className="text-[10px] text-gray-300 uppercase tracking-[0.2em] max-w-sm text-center leading-relaxed">Optimized for monophonic lead guitar. Best results with clean, isolated audio.</p>
          </div>

          {error && (
            <div className="p-8 bg-red-50 text-red-600 rounded-3xl text-[11px] font-black tracking-[0.2em] uppercase border border-red-100 flex items-center justify-center gap-6 animate-reveal">
              <span className="text-xl">⚠️</span> {error}
            </div>
          )}
        </form>
      </div>

      {tabData && tabData.notes.length > 0 && (
        <div className="w-full max-w-5xl mt-16 mb-40 flex flex-col gap-8 animate-reveal">
          {/* Playback Controls */}
          <PlaybackControls
            isPlaying={isPlaying}
            isPaused={isPaused}
            activeNoteIndex={activeNoteIndex}
            noteCount={tabData.notes.length}
            playbackSpeed={playbackSpeed}
            onPlay={handlePlay}
            onPause={handlePause}
            onStop={handleStop}
            onSkipForward={handleSkipForward}
            onSkipBack={handleSkipBack}
            onSpeedChange={handleSpeedChange}
          />

          {/* Tab Display with active note */}
          <TabDisplay tabData={tabData} activeNoteIndex={activeNoteIndex} />
        </div>
      )}
    </div>
  );
}

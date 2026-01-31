'use client';

import { useState, ChangeEvent } from 'react';
import { validateAudioFile } from '@/lib/audioValidation';
import { loadAudioFile, AudioData } from '@/lib/audioLoader';
import { processYouTubeInput, ProcessedAudio } from '@/lib/audioProcessor';
import { isValidYoutubeUrl } from '@/lib/youtubeExtractor';
import { validateTimeRange } from '@/lib/timeUtils';

export default function InputForm() {
  const [url, setUrl] = useState('');
  const [startTime, setStartTime] = useState('0:00');
  const [endTime, setEndTime] = useState('0:30');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [audioData, setAudioData] = useState<AudioData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [processedAudio, setProcessedAudio] = useState<ProcessedAudio | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState<string>('');

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    // Clear previous state
    setError(null);
    setAudioData(null);
    setFile(null);
    setProcessedAudio(null);
    setStatus('idle');

    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);

      // Validate file format
      const validationResult = validateAudioFile(selectedFile);
      if (!validationResult.valid) {
        setError(validationResult.error || 'Invalid audio file');
        return;
      }

      // Load and decode audio file
      setIsLoading(true);
      try {
        const data = await loadAudioFile(selectedFile);
        setAudioData(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load audio file');
      } finally {
        setIsLoading(false);
      }
    }
  };

  // Compute form validity for submit button
  const hasValidYouTubeInput = url && isValidYoutubeUrl(url) &&
    validateTimeRange(startTime, endTime).valid;
  const hasValidFileInput = audioData !== null;
  const isProcessing = status === 'loading';
  const canSubmit = (hasValidYouTubeInput || hasValidFileInput) && !isProcessing;

  // Handle form submission
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus('loading');
    setProcessedAudio(null);
    setError(null);

    try {
      if (audioData) {
        // File path - already loaded, just wrap it
        setProcessedAudio({
          source: 'file',
          channelData: audioData.channelData,
          sampleRate: audioData.sampleRate,
          duration: audioData.duration
        });
        setStatus('ready');
        setStatusMessage(`Audio ready: ${audioData.duration.toFixed(1)}s from file`);
      } else if (url && hasValidYouTubeInput) {
        // YouTube path
        setStatusMessage('Extracting audio from YouTube...');
        const processed = await processYouTubeInput(url, startTime, endTime);
        setProcessedAudio(processed);
        setStatus('ready');
        setStatusMessage(`Audio ready: ${processed.duration.toFixed(1)}s from YouTube`);
      }
    } catch (err) {
      setStatus('error');
      setStatusMessage(err instanceof Error ? err.message : 'Failed to process audio');
    }
  }

  return (
    <div className="max-w-2xl mx-auto bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8">
      <form onSubmit={handleSubmit} className="space-y-8">
        {/* YouTube URL Section */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-100">
            Option 1: YouTube URL
          </h2>

          <div>
            <label htmlFor="youtube-url" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              YouTube URL
            </label>
            <input
              id="youtube-url"
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Paste YouTube URL here"
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="start-time" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Start Time
              </label>
              <input
                id="start-time"
                type="text"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                placeholder="0:00"
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
              />
            </div>
            <div>
              <label htmlFor="end-time" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                End Time
              </label>
              <input
                id="end-time"
                type="text"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                placeholder="0:30"
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
              />
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-300 dark:border-gray-600"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-2 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400">
              OR
            </span>
          </div>
        </div>

        {/* File Upload Section */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-100">
            Option 2: Upload Audio File
          </h2>

          <div>
            <label htmlFor="audio-file" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Audio File (MP3 or WAV)
            </label>
            <input
              id="audio-file"
              type="file"
              accept=".mp3,.wav,audio/mpeg,audio/wav"
              onChange={handleFileChange}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 dark:file:bg-gray-600 dark:file:text-gray-200"
            />
            {error && (
              <p className="mt-2 text-sm text-red-600 dark:text-red-400">
                {error}
              </p>
            )}
            {isLoading && (
              <p className="mt-2 text-sm text-blue-600 dark:text-blue-400">
                Loading audio...
              </p>
            )}
            {audioData && !isLoading && (
              <p className="mt-2 text-sm text-green-600 dark:text-green-400">
                Audio loaded: {audioData.duration.toFixed(1)}s
              </p>
            )}
          </div>
        </div>

        {/* Mutual exclusivity hint */}
        {url && file && (
          <p className="text-sm text-amber-600 dark:text-amber-400 text-center">
            Both inputs provided. YouTube URL will be used. Clear URL to use uploaded file.
          </p>
        )}

        {/* Submit Button */}
        <div className="pt-4">
          <button
            type="submit"
            disabled={!canSubmit || isProcessing}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-md transition-colors duration-200"
          >
            {isProcessing ? 'Processing...' : 'Generate Tabs'}
          </button>

          {/* Status display */}
          {status !== 'idle' && (
            <div className={`mt-4 p-3 rounded-md ${
              status === 'ready' ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200' :
              status === 'error' ? 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200' :
              'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200'
            }`}>
              {statusMessage}
            </div>
          )}
        </div>
      </form>
    </div>
  );
}

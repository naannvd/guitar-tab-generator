/**
 * API route for YouTube audio extraction
 * POST /api/youtube
 */

import { NextRequest, NextResponse } from 'next/server';
import ytdl from '@distube/ytdl-core';
import { isValidYoutubeUrl, extractVideoId } from '@/lib/youtubeExtractor';
import { validateTimeRange, parseTimeToSeconds } from '@/lib/timeUtils';

interface YouTubeRequest {
  url: string;
  startTime: string;  // MM:SS format
  endTime: string;    // MM:SS format
}

interface YouTubeResponse {
  audioData: string;  // base64-encoded audio
  duration: number;   // total duration in seconds
  format: string;     // audio format (e.g., "webm", "mp4")
  requestedRange: {
    start: number;    // start time in seconds
    end: number;      // end time in seconds
  };
}

export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const body: YouTubeRequest = await request.json();
    const { url, startTime, endTime } = body;

    // Validate required fields
    if (!url || !startTime || !endTime) {
      return NextResponse.json(
        { error: 'Missing required fields: url, startTime, endTime' },
        { status: 400 }
      );
    }

    // Validate YouTube URL
    if (!isValidYoutubeUrl(url)) {
      return NextResponse.json(
        { error: 'Invalid YouTube URL. Please provide a valid YouTube video link.' },
        { status: 400 }
      );
    }

    // Validate time range
    const timeValidation = validateTimeRange(startTime, endTime);
    if (!timeValidation.valid) {
      return NextResponse.json(
        { error: timeValidation.error },
        { status: 400 }
      );
    }

    // Extract video ID
    const videoId = extractVideoId(url);
    if (!videoId) {
      return NextResponse.json(
        { error: 'Could not extract video ID from URL' },
        { status: 400 }
      );
    }

    // Get video info to check if it's available
    let info;
    try {
      info = await ytdl.getInfo(videoId);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      if (errorMessage.includes('Video unavailable')) {
        return NextResponse.json(
          { error: 'Video is unavailable. It may be private, deleted, or region-restricted.' },
          { status: 400 }
        );
      }

      if (errorMessage.includes('age')) {
        return NextResponse.json(
          { error: 'Video is age-restricted and cannot be accessed.' },
          { status: 400 }
        );
      }

      return NextResponse.json(
        { error: `Failed to access video: ${errorMessage}` },
        { status: 400 }
      );
    }

    // Parse time range to seconds
    const startSeconds = parseTimeToSeconds(startTime);
    const endSeconds = parseTimeToSeconds(endTime);

    // Get audio-only stream
    const audioStream = ytdl(videoId, {
      filter: 'audioonly',
      quality: 'highestaudio',
    });

    // Collect audio data into a buffer
    const chunks: Buffer[] = [];
    let audioFormat = 'unknown';

    // Set timeout for the download (30 seconds)
    const timeout = setTimeout(() => {
      audioStream.destroy();
    }, 30000);

    try {
      // Listen for format information
      audioStream.on('info', (_, format) => {
        if (format.container) {
          audioFormat = format.container;
        }
      });

      // Collect chunks
      await new Promise<void>((resolve, reject) => {
        audioStream.on('data', (chunk: Buffer) => {
          chunks.push(chunk);
        });

        audioStream.on('end', () => {
          clearTimeout(timeout);
          resolve();
        });

        audioStream.on('error', (error) => {
          clearTimeout(timeout);
          reject(error);
        });
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      return NextResponse.json(
        { error: `Failed to download audio: ${errorMessage}` },
        { status: 500 }
      );
    }

    // Combine chunks into single buffer
    const audioBuffer = Buffer.concat(chunks);

    // Convert to base64 for JSON response
    const audioBase64 = audioBuffer.toString('base64');

    // Get video duration from info
    const videoDuration = parseInt(info.videoDetails.lengthSeconds, 10);

    // Return response with audio data and metadata
    const response: YouTubeResponse = {
      audioData: audioBase64,
      duration: videoDuration,
      format: audioFormat,
      requestedRange: {
        start: startSeconds,
        end: endSeconds,
      },
    };

    return NextResponse.json(response, { status: 200 });

  } catch (error) {
    console.error('YouTube API error:', error);

    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: `Server error: ${errorMessage}` },
      { status: 500 }
    );
  }
}

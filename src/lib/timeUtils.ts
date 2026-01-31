/**
 * Time utilities for MM:SS format parsing and validation
 */

/**
 * Validates if time string matches M:SS or MM:SS format
 * Examples: "0:30", "1:45", "12:00"
 *
 * @param time - Time string to validate
 * @returns true if format is valid
 */
export function validateTimeFormat(time: string): boolean {
  // Pattern: one or two digits, colon, exactly two digits
  const pattern = /^\d{1,2}:\d{2}$/;

  if (!pattern.test(time)) {
    return false;
  }

  // Extract minutes and seconds
  const [minutes, seconds] = time.split(':').map(Number);

  // Seconds must be 0-59
  if (seconds < 0 || seconds > 59) {
    return false;
  }

  // Minutes must be non-negative
  if (minutes < 0) {
    return false;
  }

  return true;
}

/**
 * Parses time string in M:SS or MM:SS format to total seconds
 *
 * @param time - Time string to parse (e.g., "1:30", "12:00")
 * @returns Total seconds
 * @throws Error if format is invalid
 */
export function parseTimeToSeconds(time: string): number {
  if (!validateTimeFormat(time)) {
    throw new Error(`Invalid time format: "${time}". Expected M:SS or MM:SS format.`);
  }

  const [minutes, seconds] = time.split(':').map(Number);
  return minutes * 60 + seconds;
}

/**
 * Converts seconds to M:SS or MM:SS format
 *
 * @param seconds - Total seconds
 * @returns Formatted time string (e.g., "1:30", "12:05")
 */
export function formatSecondsToTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);

  // Pad seconds with leading zero if needed
  const paddedSecs = secs.toString().padStart(2, '0');

  return `${mins}:${paddedSecs}`;
}

/**
 * Validates a time range for audio processing
 * Checks: both times valid, end > start, range <= 5 minutes
 *
 * @param start - Start time in M:SS or MM:SS format
 * @param end - End time in M:SS or MM:SS format
 * @returns Validation result with descriptive error if invalid
 */
export function validateTimeRange(
  start: string,
  end: string
): { valid: boolean; error?: string } {
  // Validate start time format
  if (!validateTimeFormat(start)) {
    return {
      valid: false,
      error: `Invalid start time format: "${start}". Expected M:SS or MM:SS format (e.g., "0:30", "1:45").`
    };
  }

  // Validate end time format
  if (!validateTimeFormat(end)) {
    return {
      valid: false,
      error: `Invalid end time format: "${end}". Expected M:SS or MM:SS format (e.g., "0:30", "1:45").`
    };
  }

  // Convert to seconds for comparison
  const startSeconds = parseTimeToSeconds(start);
  const endSeconds = parseTimeToSeconds(end);

  // Check that end > start
  if (endSeconds <= startSeconds) {
    return {
      valid: false,
      error: `End time (${end}) must be after start time (${start}).`
    };
  }

  // Check range is not too long (max 5 minutes = 300 seconds)
  const duration = endSeconds - startSeconds;
  const maxDuration = 300; // 5 minutes

  if (duration > maxDuration) {
    return {
      valid: false,
      error: `Time range is too long (${formatSecondsToTime(duration)}). Maximum allowed is 5 minutes.`
    };
  }

  return { valid: true };
}

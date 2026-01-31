/**
 * Audio file validation utilities
 * Validates file format, type, and size before decoding
 */

export interface AudioValidationResult {
  valid: boolean;
  error?: string;
  fileType?: 'mp3' | 'wav';
  fileSize?: number;
}

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB limit for browser processing

/**
 * Validates audio file format, type, and size
 *
 * @param file - File object from file input
 * @returns Validation result with detailed error message if invalid
 */
export function validateAudioFile(file: File): AudioValidationResult {
  // Check file extension
  const fileName = file.name.toLowerCase();
  const isMP3 = fileName.endsWith('.mp3');
  const isWAV = fileName.endsWith('.wav');

  if (!isMP3 && !isWAV) {
    return {
      valid: false,
      error: 'Invalid file format. Please upload an MP3 or WAV file.'
    };
  }

  // Check MIME type
  const mimeType = file.type.toLowerCase();
  const validMimeTypes = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/wave', 'audio/x-wav'];

  if (!validMimeTypes.includes(mimeType)) {
    return {
      valid: false,
      error: `Invalid audio type: ${mimeType || 'unknown'}. Expected MP3 or WAV format.`
    };
  }

  // Check file size
  if (file.size > MAX_FILE_SIZE) {
    const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `File too large: ${sizeMB}MB. Maximum size is 50MB.`
    };
  }

  // Validation passed
  return {
    valid: true,
    fileType: isMP3 ? 'mp3' : 'wav',
    fileSize: file.size
  };
}

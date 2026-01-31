/**
 * YouTube URL utilities for validation and video ID extraction
 */

/**
 * Validates if a URL is a valid YouTube URL
 * Supports multiple YouTube URL formats:
 * - youtube.com/watch?v=ID
 * - youtu.be/ID
 * - youtube.com/embed/ID
 * - youtube.com/v/ID
 * - m.youtube.com/watch?v=ID
 *
 * @param url - URL string to validate
 * @returns true if URL is a valid YouTube URL
 */
export function isValidYoutubeUrl(url: string): boolean {
  if (!url || typeof url !== 'string') {
    return false;
  }

  // YouTube URL patterns
  const patterns = [
    /^(https?:\/\/)?(www\.)?youtube\.com\/watch\?v=[\w-]+/,
    /^(https?:\/\/)?(www\.)?youtu\.be\/[\w-]+/,
    /^(https?:\/\/)?(www\.)?youtube\.com\/embed\/[\w-]+/,
    /^(https?:\/\/)?(www\.)?youtube\.com\/v\/[\w-]+/,
    /^(https?:\/\/)?m\.youtube\.com\/watch\?v=[\w-]+/
  ];

  return patterns.some(pattern => pattern.test(url));
}

/**
 * Extracts video ID from a YouTube URL
 * Handles multiple YouTube URL formats
 *
 * @param url - YouTube URL
 * @returns Video ID string, or null if URL is invalid
 */
export function extractVideoId(url: string): string | null {
  if (!isValidYoutubeUrl(url)) {
    return null;
  }

  try {
    // Try to parse as URL
    const urlObj = new URL(url);

    // Case 1: youtube.com/watch?v=ID
    if (urlObj.hostname.includes('youtube.com') && urlObj.pathname === '/watch') {
      return urlObj.searchParams.get('v');
    }

    // Case 2: youtu.be/ID
    if (urlObj.hostname === 'youtu.be' || urlObj.hostname === 'www.youtu.be') {
      // Video ID is the pathname without leading slash
      return urlObj.pathname.slice(1).split('?')[0];
    }

    // Case 3: youtube.com/embed/ID
    if (urlObj.hostname.includes('youtube.com') && urlObj.pathname.startsWith('/embed/')) {
      return urlObj.pathname.split('/')[2];
    }

    // Case 4: youtube.com/v/ID
    if (urlObj.hostname.includes('youtube.com') && urlObj.pathname.startsWith('/v/')) {
      return urlObj.pathname.split('/')[2];
    }

    return null;
  } catch (error) {
    // If URL parsing fails, try regex extraction as fallback
    const patterns = [
      /[?&]v=([^&]+)/,  // ?v=ID or &v=ID
      /youtu\.be\/([^?]+)/,  // youtu.be/ID
      /embed\/([^?]+)/,  // embed/ID
      /\/v\/([^?]+)/  // /v/ID
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match && match[1]) {
        return match[1];
      }
    }

    return null;
  }
}

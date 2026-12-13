// src/utils/mediaUrl.ts
// Utilitas validasi URL media dan konversi embed YouTube aman (youtube-nocookie.com)

const ALLOWED_YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{6,20}$/;

/**
 * Mengubah URL YouTube (watch, youtu.be, shorts, live, embed) menjadi URL embed youtube-nocookie.com yang aman.
 * Mengembalikan null bila URL bukan domain YouTube yang diizinkan atau ID tidak valid.
 */
export function toSafeYouTubeEmbedUrl(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }

    const host = parsed.hostname.toLowerCase();
    let videoId: string | null = null;

    if (host === 'youtu.be') {
      const seg = parsed.pathname.split('/').filter(Boolean)[0];
      if (seg && YOUTUBE_ID_REGEX.test(seg)) {
        videoId = seg;
      }
    } else if (ALLOWED_YOUTUBE_HOSTS.has(host)) {
      if (parsed.pathname === '/watch') {
        const v = parsed.searchParams.get('v');
        if (v && YOUTUBE_ID_REGEX.test(v)) {
          videoId = v;
        }
      } else {
        const parts = parsed.pathname.split('/').filter(Boolean);
        if (
          parts.length >= 2 &&
          (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live') &&
          YOUTUBE_ID_REGEX.test(parts[1])
        ) {
          videoId = parts[1];
        }
      }
    }

    if (!videoId) return null;
    return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`;
  } catch {
    return null;
  }
}

/**
 * Memeriksa apakah URL menunjuk ke berkas video langsung (MP4/MOV/WebM/Ogg atau data:video).
 */
export function isDirectVideoFileUrl(rawUrl?: string): boolean {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('data:video/')) return true;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    const path = parsed.pathname.toLowerCase();
    return (
      path.endsWith('.mp4') ||
      path.endsWith('.mov') ||
      path.endsWith('.webm') ||
      path.endsWith('.ogg')
    );
  } catch {
    return false;
  }
}

/**
 * Memvalidasi URL tautan eksternal sesuai SECURITY.md (hanya https:, mailto:, tel:).
 */
export function toSafeExternalUrl(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed === '#') return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'mailto:' || parsed.protocol === 'tel:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

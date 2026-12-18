const YOUTUBE_HOSTS = [
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
] as const;

const REGEX_YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

export function normalizarVideoUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) {
    return '';
  }
  if (trimmed.startsWith('//')) {
    return `https:${trimmed}`;
  }
  if (!/^https?:\/\//i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export function extrairYouTubeVideoId(url: string): string | null {
  const normalizada = normalizarVideoUrl(url);
  if (!normalizada) {
    return null;
  }

  try {
    const parsed = new URL(normalizada);
    const hostname = parsed.hostname.toLowerCase();
    if (!YOUTUBE_HOSTS.includes(hostname as (typeof YOUTUBE_HOSTS)[number])) {
      return null;
    }

    let candidato = '';
    if (hostname === 'youtu.be') {
      candidato = parsed.pathname.replace(/^\/+/, '').split('/')[0] ?? '';
    } else if (parsed.pathname.startsWith('/shorts/')) {
      candidato = parsed.pathname.split('/shorts/')[1]?.split('/')[0] ?? '';
    } else if (parsed.pathname.startsWith('/embed/')) {
      candidato = parsed.pathname.split('/embed/')[1]?.split('/')[0] ?? '';
    } else if (parsed.searchParams.has('v')) {
      candidato = parsed.searchParams.get('v') ?? '';
    }

    return REGEX_YOUTUBE_ID.test(candidato) ? candidato : null;
  } catch {
    return null;
  }
}

export function ehVideoDiretoCacheavel(url: string | null | undefined): boolean {
  if (!url) {
    return false;
  }
  const normalizada = normalizarVideoUrl(url);
  if (!normalizada) {
    return false;
  }
  return extrairYouTubeVideoId(normalizada) === null;
}


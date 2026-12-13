import { useCallback, useEffect, useRef, useState } from 'react';
import { InfoLengthPreference, Place } from '../data/places';

const SENTENCES_BY_LENGTH: Record<InfoLengthPreference, number> = {
  corta: 4,
  media: 8,
  larga: 14,
};

const scriptCache = new Map<string, string>();

/** Fetches an introductory plain-text extract from Spanish Wikipedia. */
async function fetchWikipediaExtract(
  query: string,
  sentences: number
): Promise<string> {
  const url =
    'https://es.wikipedia.org/w/api.php?action=query&format=json&origin=*' +
    '&generator=search&gsrlimit=1&prop=extracts&exintro=1&explaintext=1' +
    `&exsentences=${sentences}&gsrsearch=${encodeURIComponent(query)}`;
  const res = await fetch(url);
  if (!res.ok) return '';
  const data = await res.json();
  const pages = data?.query?.pages;
  if (!pages) return '';
  const first = Object.values(pages)[0] as { extract?: string } | undefined;
  return (first?.extract || '')
    .replace(/\([^)]*\)/g, '') // drop parentheticals (pronunciations, dates in brackets)
    .replace(/\s+/g, ' ')
    .trim();
}

function cityFromSubtitle(place: Place): string {
  const parts = place.subtitle.split(',').map((s) => s.trim());
  return parts.length > 1 ? parts[parts.length - 2].replace(/^\d+\s*/, '') : '';
}

function uniqueSentences(text: string): string[] {
  const seen = new Set<string>();
  return splitSentences(text).filter((s) => {
    const key = s.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Builds a narrated audioguide for a place: greeting, history/description
 * (from Wikipedia when available, otherwise from the place's own tabs),
 * architecture & curiosities, and a practical closing.
 */
export async function buildAudioGuideScript(
  place: Place,
  infoLength: InfoLengthPreference,
  offline: boolean
): Promise<string> {
  const cacheKey = `${place.id}|${infoLength}|${offline}`;
  const cached = scriptCache.get(cacheKey);
  if (cached) return cached;

  const maxSentences = SENTENCES_BY_LENGTH[infoLength];
  let body = '';

  if (!offline) {
    try {
      const city = cityFromSubtitle(place);
      body = await fetchWikipediaExtract(
        `${place.name} ${city}`.trim(),
        maxSentences
      );
      if (!body) body = await fetchWikipediaExtract(place.name, maxSentences);
    } catch {
      body = '';
    }
  }

  const localSentences = uniqueSentences(
    [
      ...place.tabs.historia,
      ...place.tabs.arquitectura,
      ...place.tabs.curiosidades,
    ]
      .filter((t) => !/coordenadas|Google Maps|optimización/i.test(t))
      .join(' ')
  );

  const bodySentences = body
    ? uniqueSentences(body).slice(0, maxSentences)
    : localSentences.slice(0, maxSentences);

  const extras =
    infoLength === 'corta'
      ? []
      : place.tabs.curiosidades
          .filter((t) => !/Google Maps|combinar esta parada/i.test(t))
          .slice(0, infoLength === 'larga' ? 2 : 1);

  const parts = [
    `Bienvenido a ${place.name}.`,
    ...bodySentences,
    extras.length ? `Una curiosidad: ${extras.join(' ')}` : '',
    place.durationLabel
      ? `Te recomendamos dedicar unos ${place.durationLabel} a esta visita.`
      : '',
    'Disfruta del lugar y, cuando quieras, continúa con la siguiente parada de tu ruta.',
  ].filter(Boolean);

  const script = parts.join(' ').replace(/\s+/g, ' ').trim();
  scriptCache.set(cacheKey, script);
  return script;
}

/** Splits text into short sentence chunks (avoids Chrome's ~15s utterance cut-off). */
export function splitSentences(text: string): string[] {
  const raw = text.match(/[^.!?¡¿]+[.!?]+|[^.!?]+$/g) || [];
  const out: string[] = [];
  for (const r of raw) {
    const s = r.trim();
    if (!s) continue;
    if (s.length <= 220) {
      out.push(s);
      continue;
    }
    // Further split very long sentences on commas
    let buf = '';
    for (const piece of s.split(/,\s*/)) {
      if ((buf + ', ' + piece).length > 200 && buf) {
        out.push(buf + ',');
        buf = piece;
      } else {
        buf = buf ? `${buf}, ${piece}` : piece;
      }
    }
    if (buf) out.push(buf);
  }
  return out;
}

const CHARS_PER_SECOND = 14;

function pickSpanishVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang === 'es-ES' && /google|natural|online/i.test(v.name)) ||
    voices.find((v) => v.lang === 'es-ES') ||
    voices.find((v) => v.lang.startsWith('es')) ||
    null
  );
}

export type AudioGuideStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

/** Real speech-synthesis player for a place's audioguide. */
export function useAudioGuide(
  place: Place | null,
  infoLength: InfoLengthPreference,
  offline: boolean
) {
  const supported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [status, setStatus] = useState<AudioGuideStatus>('idle');
  const [chunks, setChunks] = useState<string[]>([]);
  const [chunkIdx, setChunkIdx] = useState(0);
  const [speed, setSpeedState] = useState<1 | 1.25 | 1.5>(1);

  const chunksRef = useRef<string[]>([]);
  const idxRef = useRef(0);
  const speedRef = useRef<number>(1);
  const runIdRef = useRef(0);

  const stopSpeech = () => {
    runIdRef.current += 1; // invalidates pending onend callbacks
    if (supported) window.speechSynthesis.cancel();
  };

  const speakFrom = useCallback(
    (start: number) => {
      if (!supported) return;
      stopSpeech();
      const runId = runIdRef.current;
      const voice = pickSpanishVoice();

      const speakChunk = (i: number) => {
        if (runId !== runIdRef.current) return;
        if (i >= chunksRef.current.length) {
          idxRef.current = 0;
          setChunkIdx(chunksRef.current.length);
          setStatus('idle');
          return;
        }
        idxRef.current = i;
        setChunkIdx(i);
        const u = new SpeechSynthesisUtterance(chunksRef.current[i]);
        u.lang = 'es-ES';
        if (voice) u.voice = voice;
        u.rate = speedRef.current;
        u.onend = () => speakChunk(i + 1);
        u.onerror = (e) => {
          if (runId !== runIdRef.current) return;
          if (e.error === 'interrupted' || e.error === 'canceled') return;
          speakChunk(i + 1);
        };
        window.speechSynthesis.speak(u);
      };

      setStatus('playing');
      speakChunk(start);
    },
    [supported]
  );

  // Reset when the place changes; stop on unmount
  useEffect(() => {
    stopSpeech();
    setStatus('idle');
    setChunks([]);
    chunksRef.current = [];
    idxRef.current = 0;
    setChunkIdx(0);
    return () => stopSpeech();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place?.id, infoLength]);

  // Load voices early (Chrome loads them asynchronously)
  useEffect(() => {
    if (supported) window.speechSynthesis.getVoices();
  }, [supported]);

  const play = useCallback(async () => {
    if (!place) return;
    if (!supported) {
      setStatus('error');
      return;
    }
    if (status === 'paused') {
      speakFrom(idxRef.current);
      return;
    }
    if (chunksRef.current.length === 0) {
      setStatus('loading');
      // iOS requires speak() inside the tap gesture: prime it before awaiting
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(''));
      const script = await buildAudioGuideScript(place, infoLength, offline);
      const parts = splitSentences(script);
      chunksRef.current = parts;
      setChunks(parts);
    }
    speakFrom(idxRef.current >= chunksRef.current.length ? 0 : idxRef.current);
  }, [place, supported, status, infoLength, offline, speakFrom]);

  const pause = useCallback(() => {
    stopSpeech();
    setStatus('paused');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggle = useCallback(() => {
    if (status === 'playing') pause();
    else if (status !== 'loading') void play();
  }, [status, pause, play]);

  const setSpeed = useCallback(
    (s: 1 | 1.25 | 1.5) => {
      speedRef.current = s;
      setSpeedState(s);
      if (status === 'playing') speakFrom(idxRef.current); // apply immediately
    },
    [status, speakFrom]
  );

  const seekToChunk = useCallback(
    (i: number) => {
      const clamped = Math.max(0, Math.min(i, chunksRef.current.length - 1));
      idxRef.current = clamped;
      setChunkIdx(clamped);
      if (status === 'playing') speakFrom(clamped);
    },
    [status, speakFrom]
  );

  // Time estimates based on characters
  const charsBefore = chunks.slice(0, chunkIdx).join(' ').length;
  const totalChars = chunks.join(' ').length;
  const totalSec = Math.round(totalChars / CHARS_PER_SECOND / speed);
  const elapsedSec = Math.min(
    totalSec,
    Math.round(charsBefore / CHARS_PER_SECOND / speed)
  );

  return {
    supported,
    status,
    isPlaying: status === 'playing',
    speed,
    setSpeed,
    toggle,
    play,
    pause,
    seekToChunk,
    chunkIdx,
    chunks,
    currentText: chunks[chunkIdx] || '',
    elapsedSec,
    totalSec,
    progress: totalChars ? charsBefore / totalChars : 0,
  };
}

export function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

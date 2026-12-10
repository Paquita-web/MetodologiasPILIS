import { InterestCategory, Place } from '../data/places';

export interface RouteStopItem {
  place: Place;
  index: number; // 1-based
  arrivalTime: string;
  walkingMinutesToNext: number | null;
  distanceKmToNext: number | null;
}

export interface RouteMetrics {
  stops: RouteStopItem[];
  totalPlaces: number;
  totalDurationMinutes: number;
  totalDurationFormatted: string;
  totalDistanceKmFormatted: string;
  isTooLong: boolean;
}

/**
 * Formats minutes into Spanish human-readable "5 h 20 min" or "45 min"
 */
export function formatDurationSpanish(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours === 0) return `${mins} min`;
  if (mins === 0) return `${hours} h`;
  return `${hours} h ${mins} min`;
}

/**
 * Adds minutes to a "HH:MM" time string
 */
export function addMinutesToTime(baseTime: string, minutesToAdd: number): string {
  const [hh, mm] = baseTime.split(':').map(Number);
  const total = hh * 60 + mm + minutesToAdd;
  const newH = Math.floor((total / 60) % 24);
  const newM = total % 60;
  return `${String(newH).padStart(2, '0')}:${String(newM).padStart(2, '0')}`;
}

/**
 * Computes real Haversine geographical distance in kilometers between two GPS coordinates
 */
export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  // Multiply straight-line distance by 1.28 urban street winding factor
  return Number((R * c * 1.28).toFixed(2));
}

/**
 * Orders places by proximity using Nearest-Neighbor TSP starting from the northernmost stop.
 */
export function sortPlacesByProximity(places: Place[]): Place[] {
  if (places.length <= 1) return [...places];

  const remaining = [...places].sort((a, b) => b.lat - a.lat);
  const ordered: Place[] = [remaining.shift()!];

  while (remaining.length > 0) {
    const current = ordered[ordered.length - 1];
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const d = haversineDistanceKm(
        current.lat,
        current.lng,
        remaining[i].lat,
        remaining[i].lng
      );
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    ordered.push(remaining.splice(bestIdx, 1)[0]);
  }

  return ordered;
}

/**
 * Computes full itinerary schedule, walking intervals, total time and distance from real coordinates.
 */
export function calculateRouteMetrics(
  selectedPlaceIds: string[],
  startTime = '10:00',
  allCatalogPlaces: Place[] = []
): RouteMetrics {
  const rawPlaces = selectedPlaceIds
    .map((id) => allCatalogPlaces.find((p) => p.id === id))
    .filter((p): p is Place => Boolean(p));

  const sorted = sortPlacesByProximity(rawPlaces);

  const walkingTransitions: number[] = [];
  const distanceSegmentsKm: number[] = [];

  for (let i = 0; i < sorted.length - 1; i++) {
    const curr = sorted[i];
    const next = sorted[i + 1];
    const segKm = haversineDistanceKm(curr.lat, curr.lng, next.lat, next.lng);
    distanceSegmentsKm.push(segKm);

    // Average urban walking speed: 4.5 km/h => ~13.3 min per km
    const walkMins = Math.max(4, Math.round(segKm * 13.3));
    walkingTransitions.push(walkMins);
  }

  const stops: RouteStopItem[] = [];
  let currentClock = startTime;

  for (let i = 0; i < sorted.length; i++) {
    const place = sorted[i];
    const walkingNext = i < sorted.length - 1 ? walkingTransitions[i] : null;
    const distNext = i < sorted.length - 1 ? distanceSegmentsKm[i] : null;

    stops.push({
      place,
      index: i + 1,
      arrivalTime: currentClock,
      walkingMinutesToNext: walkingNext,
      distanceKmToNext: distNext,
    });

    if (walkingNext !== null) {
      currentClock = addMinutesToTime(
        currentClock,
        place.durationMinutes + walkingNext
      );
    }
  }

  const totalDurationMinutes =
    sorted.reduce((acc, p) => acc + p.durationMinutes, 0) +
    walkingTransitions.reduce((acc, w) => acc + w, 0);

  const totalDistanceKm =
    sorted.length <= 1
      ? 0
      : Number(distanceSegmentsKm.reduce((acc, d) => acc + d, 0).toFixed(1));

  const totalDistanceKmFormatted = `${totalDistanceKm.toString().replace('.', ',')} km`;
  const totalDurationFormatted = formatDurationSpanish(totalDurationMinutes);
  const isTooLong = sorted.length >= 7 || totalDurationMinutes >= 480;

  return {
    stops,
    totalPlaces: sorted.length,
    totalDurationMinutes,
    totalDurationFormatted,
    totalDistanceKmFormatted,
    isTooLong,
  };
}

/**
 * Normalizes accent marks and casing for search comparisons
 */
export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Computes Levenshtein edit distance between two strings for "Did you mean?" suggestions
 */
export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array(n + 1).fill(0)
  );
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

export interface SearchQueryResult {
  exactMatches: Place[];
  didYouMean: Place | null;
}

/**
 * Searches places; if no direct substring match exists, finds the closest fuzzy match
 */
export function searchPlacesWithSuggestion(
  query: string,
  allCatalogPlaces: Place[] = []
): SearchQueryResult {
  const cleanQuery = normalizeText(query);
  if (!cleanQuery) {
    return { exactMatches: allCatalogPlaces, didYouMean: null };
  }

  const exactMatches = allCatalogPlaces.filter((p) =>
    normalizeText(p.name).includes(cleanQuery)
  );

  if (exactMatches.length > 0) {
    return { exactMatches, didYouMean: null };
  }

  let bestPlace: Place | null = null;
  let bestDist = Infinity;

  for (const place of allCatalogPlaces) {
    const normName = normalizeText(place.name);
    const dist = levenshteinDistance(cleanQuery, normName);
    if (dist < bestDist) {
      bestDist = dist;
      bestPlace = place;
    }
  }

  return {
    exactMatches: [],
    didYouMean: bestPlace,
  };
}

/**
 * Filters suggestions based on selected interests and excludes already added places
 */
export function getNearbySuggestions(
  addedPlaceIds: string[],
  interests: InterestCategory[],
  allCatalogPlaces: Place[] = []
): Place[] {
  const notAdded = allCatalogPlaces.filter(
    (p) => !addedPlaceIds.includes(p.id)
  );
  const matching = notAdded.filter((p) => interests.includes(p.category));
  const others = notAdded.filter((p) => !interests.includes(p.category));
  return [...matching, ...others];
}

/**
 * Converts geographic lat/lng to Web Mercator OSM tile coordinates (z, x, y)
 * Used by the Offline Map Cache downloader
 */
export function latLngToTileXY(
  lat: number,
  lng: number,
  zoom: number
): { x: number; y: number; z: number } {
  const n = Math.pow(2, zoom);
  const x = Math.floor(((lng + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
  );
  return { x, y, z: zoom };
}

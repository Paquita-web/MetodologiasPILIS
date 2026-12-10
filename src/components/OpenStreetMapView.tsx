import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  CollisionBehavior,
  Map as GoogleMap,
  MapMouseEvent,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import L from 'leaflet';
import { InterestCategory, Place } from '../data/places';
import { formatDurationSpanish, latLngToTileXY } from '../utils/routeLogic';

export const MADRID_CENTER: [number, number] = [40.4168, -3.7038];

export interface MapMarkerConfig {
  place: Place;
  label: string; // e.g., "+ Museo del Prado", "✓ Palacio Real", "1 · Parque del Retiro"
  variant: 'selected' | 'unselected' | 'current-stop';
}

export interface PlaceAutocompleteItem {
  id: string;
  mainText: string;
  secondaryText: string;
  fullText: string;
}

interface OpenStreetMapViewProps {
  markers: MapMarkerConfig[];
  polylineCoords?: [number, number][];
  center?: [number, number];
  zoom?: number;
  offlineMode: boolean;
  isDarkMode?: boolean;
  heightClass?: string;
  onMarkerClick?: (place: Place) => void;
  onMapClickAddPlace?: (lat: number, lng: number) => void;
  onExploreAreaAtCenter?: (lat: number, lng: number) => void;
  activeCityLabel?: string;
  interactive?: boolean;
  allowExpand?: boolean;
}

/**
 * Checks if an error from Google Maps Places / Routes is a quota or rate-limit error (Tier 2 Defense)
 */
export function handleGoogleMapsServiceError(err: unknown): void {
  const msg =
    err instanceof Error
      ? `${err.name} ${err.message}`
      : typeof err === 'string'
        ? err
        : JSON.stringify(err ?? '');
  if (
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('QuotaExceeded') ||
    msg.includes('OverQuota')
  ) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

/**
 * Maps Google Maps place types to Pilis interest categories
 */
function inferCategoryFromGoogleTypes(types?: string[]): InterestCategory {
  if (!types || types.length === 0) return 'Arquitectura';
  const joined = types.join(' ').toLowerCase();
  if (
    joined.includes('museum') ||
    joined.includes('art_gallery') ||
    joined.includes('performing_arts') ||
    joined.includes('cultural')
  ) {
    return 'Arte';
  }
  if (
    joined.includes('park') ||
    joined.includes('garden') ||
    joined.includes('observation') ||
    joined.includes('natural_feature')
  ) {
    return 'Miradores';
  }
  if (
    joined.includes('market') ||
    joined.includes('food') ||
    joined.includes('shopping')
  ) {
    return 'Mercados';
  }
  if (
    joined.includes('historical') ||
    joined.includes('monument') ||
    joined.includes('castle') ||
    joined.includes('palace') ||
    joined.includes('landmark')
  ) {
    return 'Historia';
  }
  if (
    joined.includes('neighborhood') ||
    joined.includes('plaza') ||
    joined.includes('square')
  ) {
    return 'Barrios';
  }
  return 'Arquitectura';
}

function inferIllustrationFromCategory(
  category: InterestCategory,
  index: number
): Place['illustrationType'] {
  const pool: Place['illustrationType'][] = [
    'palau-guell',
    'catedral',
    'casa-batllo',
    'palau-musica',
    'sagrada-familia',
    'la-pedrera',
    'boqueria',
    'colom',
  ];
  switch (category) {
    case 'Arte':
      return 'palau-musica';
    case 'Miradores':
      return 'colom';
    case 'Mercados':
      return 'boqueria';
    case 'Historia':
      return 'catedral';
    default:
      return pool[index % pool.length];
  }
}

/**
 * Converts an official google.maps.places.Place instance into a Pilis Place record
 * including real Google Maps photo URI, star rating, review count, and editorial summary.
 */
export function convertGooglePlaceToPilisPlace(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  gPlace: any,
  cityLabel = 'Madrid',
  index = 0
): Place | null {
  if (!gPlace || !gPlace.location) return null;

  const lat =
    typeof gPlace.location.lat === 'function'
      ? Number(gPlace.location.lat())
      : Number(gPlace.location.lat);
  const lng =
    typeof gPlace.location.lng === 'function'
      ? Number(gPlace.location.lng())
      : Number(gPlace.location.lng);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const rawName =
    typeof gPlace.displayName === 'string'
      ? gPlace.displayName
      : gPlace.displayName?.text || 'Destino turístico';
  const name = String(rawName).trim();
  if (!name) return null;

  const placeId = gPlace.id
    ? `gmp-${gPlace.id}`
    : `gmp-${lat.toFixed(4)}-${lng.toFixed(4)}`;
  const types: string[] = Array.isArray(gPlace.types) ? gPlace.types : [];
  const category = inferCategoryFromGoogleTypes(types);

  const numericRating =
    typeof gPlace.rating === 'number' ? gPlace.rating : undefined;
  const userRatingCount =
    typeof gPlace.userRatingCount === 'number'
      ? gPlace.userRatingCount
      : undefined;

  const ratingLabel = numericRating
    ? `★ ${numericRating.toFixed(1)}${
        userRatingCount ? ` (${userRatingCount.toLocaleString('es-ES')})` : ''
      }`
    : 'Destino turístico';

  const address =
    typeof gPlace.formattedAddress === 'string' && gPlace.formattedAddress
      ? gPlace.formattedAddress
      : cityLabel;
  const editorial =
    typeof gPlace.editorialSummary === 'string'
      ? gPlace.editorialSummary
      : gPlace.editorialSummary?.text || '';
  const googleUri =
    typeof gPlace.googleMapsURI === 'string' && gPlace.googleMapsURI
      ? gPlace.googleMapsURI
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${name} ${address}`
        )}`;

  // Extract official Google Maps Place Photo URI if available
  let photoUrl: string | undefined;
  try {
    if (Array.isArray(gPlace.photos) && gPlace.photos.length > 0) {
      const firstPhoto = gPlace.photos[0];
      if (typeof firstPhoto.getURI === 'function') {
        photoUrl = firstPhoto.getURI({ maxWidth: 640, maxHeight: 400 });
      }
    }
  } catch {
    photoUrl = undefined;
  }

  const durationMinutes =
    category === 'Arte' ? 75 : category === 'Historia' ? 60 : 45;

  return {
    id: placeId,
    name,
    category,
    subtitle: `${ratingLabel} · ${address}`,
    durationMinutes,
    durationLabel: formatDurationSpanish(durationMinutes),
    lat,
    lng,
    mapPosition: { x: 50, y: 50 },
    activeMapPosition: { x: 50, y: 50 },
    verified: true,
    sourceLabel: 'Fuente: Google Maps Platform ↗',
    fullSourceLabel: 'Datos y fotografía verificados en Google Maps Platform',
    sourceUrl: googleUri,
    walkingDirectionHint: `Dirígete a ${name} (${address}) siguiendo la ruta en Google Maps`,
    walkingMinutesFromPrev: 12,
    bullets: [
      editorial ||
        `${name} es uno de los destinos turísticos más destacados en ${cityLabel}.`,
      `Dirección verificada en Google Maps: ${address}.`,
      numericRating
        ? `Valoración media en Google Maps: ${numericRating.toFixed(1)} / 5 estrellas${
            userRatingCount
              ? ` basada en ${userRatingCount.toLocaleString('es-ES')} reseñas`
              : ''
          }.`
        : `Categoría principal: ${category}.`,
    ],
    tabs: {
      historia: [
        editorial ||
          `${name} es un enclave turístico y cultural imprescindible situado en ${address}.`,
        `Sus datos geográficos, valoraciones y ficha provienen en tiempo real de Google Maps Platform.`,
      ],
      arquitectura: [
        `Situado en las coordenadas GPS ${lat.toFixed(4)}° N, ${lng.toFixed(
          4
        )}° E (${address}).`,
        `Clasificado dentro de la categoría «${category}» para la optimización por cercanía de tu itinerario.`,
      ],
      curiosidades: [
        numericRating
          ? `Cuenta con una valoración de ${numericRating.toFixed(
              1
            )} estrellas en Google Maps.`
          : `Puedes combinar esta parada con cualquier otro destino del mundo en tu ruta.`,
        `Tiempo recomendado de visita: ${formatDurationSpanish(durationMinutes)}.`,
      ],
    },
    audioScript: `Estás en ${name}, situado en ${address}. ${
      editorial ||
      `Uno de los destinos imprescindibles dentro de tu ruta por ${cityLabel}.`
    }`,
    illustrationType: inferIllustrationFromCategory(category, index),
    isCustom: true,
    photoUrl,
    rating: numericRating,
    userRatingCount,
  };
}

/**
 * Debounced Google Maps Places Autocomplete hook using modern
 * AutocompleteSuggestion.fetchAutocompleteSuggestions (Places API New).
 */
export function useGooglePlacesAutocomplete(
  query: string,
  offlineMode: boolean
): { suggestions: PlaceAutocompleteItem[]; clearSuggestions: () => void } {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const placesLib = useMapsLibrary('places') as any;
  const [suggestions, setSuggestions] = useState<PlaceAutocompleteItem[]>([]);
  const lastKeyRef = useRef<string>('');

  useEffect(() => {
    const trimmed = query.trim();
    if (
      offlineMode ||
      !placesLib?.AutocompleteSuggestion?.fetchAutocompleteSuggestions ||
      trimmed.length < 2
    ) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(() => {
      const reqKey = trimmed.toLowerCase();
      if (lastKeyRef.current === reqKey) return;
      lastKeyRef.current = reqKey;

      placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: trimmed,
        language: 'es',
      })
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .then((res: { suggestions?: any[] }) => {
          const list = (res?.suggestions || [])
            .slice(0, 5)
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .map((s: any, idx: number): PlaceAutocompleteItem | null => {
              const pred = s.placePrediction;
              if (!pred) return null;
              const fullText =
                pred.text?.text ||
                pred.mainText?.text ||
                '';
              const mainText =
                pred.mainText?.text ||
                fullText.split(',')[0] ||
                trimmed;
              const secondaryText =
                pred.secondaryText?.text ||
                fullText.split(',').slice(1).join(',').trim() ||
                '';
              if (!mainText) return null;
              return {
                id: pred.placeId || `ac-${idx}-${mainText}`,
                mainText,
                secondaryText,
                fullText: fullText || mainText,
              };
            })
            .filter(
              (item: PlaceAutocompleteItem | null): item is PlaceAutocompleteItem =>
                Boolean(item)
            );
          setSuggestions(list);
        })
        .catch((err: unknown) => {
          handleGoogleMapsServiceError(err);
          setSuggestions([]);
        });
    }, 300);

    return () => clearTimeout(timer);
  }, [query, placesLib, offlineMode]);

  const clearSuggestions = useCallback(() => {
    setSuggestions([]);
  }, []);

  return { suggestions, clearSuggestions };
}

/**
 * Headless controller that lives inside <APIProvider> and fetches real Google Maps
 * tourist destinations starting in Madrid and for any city or map region worldwide.
 */
interface GooglePlacesControllerProps {
  activeCityQuery: string;
  exploreCoordsRequest: { lat: number; lng: number; nonce: number } | null;
  worldSearchRequest: { query: string; nonce: number } | null;
  offlineMode: boolean;
  onPlacesDiscovered: (
    places: Place[],
    newCenter: [number, number],
    resolvedCityLabel: string,
    autoSelectFirst?: boolean
  ) => void;
  onSinglePlaceFound: (place: Place, newCenter: [number, number]) => void;
  onSearchStatusChange?: (loading: boolean) => void;
  onSearchNoResults?: (query: string) => void;
}

const PLACE_DETAIL_FIELDS = [
  'id',
  'displayName',
  'location',
  'formattedAddress',
  'rating',
  'userRatingCount',
  'types',
  'editorialSummary',
  'googleMapsURI',
  'photos',
];

export function GooglePlacesController({
  activeCityQuery,
  exploreCoordsRequest,
  worldSearchRequest,
  offlineMode,
  onPlacesDiscovered,
  onSinglePlaceFound,
  onSearchStatusChange,
  onSearchNoResults,
}: GooglePlacesControllerProps) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const placesLib = useMapsLibrary('places') as any;

  // Guard refs to prevent duplicate or infinite loop requests
  const lastCityKeyRef = useRef<string | null>(null);
  const inFlightCityRef = useRef<boolean>(false);
  const lastExploreNonceRef = useRef<number>(0);
  const lastWorldSearchNonceRef = useRef<number>(0);

  // 1. Load tourist destinations whenever activeCityQuery changes (starts with "Madrid")
  useEffect(() => {
    if (!placesLib || offlineMode) return;
    const cleanCity = activeCityQuery.trim() || 'Madrid';
    const requestKey = `city:${cleanCity.toLowerCase()}`;

    if (lastCityKeyRef.current === requestKey || inFlightCityRef.current) {
      return;
    }

    inFlightCityRef.current = true;
    onSearchStatusChange?.(true);

    const request = {
      textQuery: `principales atracciones turísticas y monumentos en ${cleanCity}`,
      fields: PLACE_DETAIL_FIELDS,
      language: 'es',
      maxResultCount: 14,
    };

    placesLib.Place.searchByText(request)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .then(({ places }: { places?: any[] }) => {
        lastCityKeyRef.current = requestKey;
        const converted: Place[] = (places || [])
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .map((p: any, idx: number) =>
            convertGooglePlaceToPilisPlace(p, cleanCity, idx)
          )
          .filter((p: Place | null): p is Place => Boolean(p));

        if (converted.length > 0) {
          const first = converted[0];
          const avgLat =
            converted.reduce((acc: number, p: Place) => acc + p.lat, 0) /
            converted.length;
          const avgLng =
            converted.reduce((acc: number, p: Place) => acc + p.lng, 0) /
            converted.length;
          const centerToUse: [number, number] =
            cleanCity.toLowerCase() === 'madrid'
              ? MADRID_CENTER
              : [
                  Number((avgLat || first.lat).toFixed(5)),
                  Number((avgLng || first.lng).toFixed(5)),
                ];
          onPlacesDiscovered(converted, centerToUse, cleanCity, false);
        }
      })
      .catch((err: unknown) => {
        // Latch key on error so it never retries in a loop
        lastCityKeyRef.current = requestKey;
        handleGoogleMapsServiceError(err);
      })
      .finally(() => {
        inFlightCityRef.current = false;
        onSearchStatusChange?.(false);
      });
  }, [placesLib, activeCityQuery, offlineMode]);

  // 2. Discover tourist destinations near arbitrary map coordinates when user clicks "Buscar destinos en esta zona"
  useEffect(() => {
    if (!placesLib || offlineMode || !exploreCoordsRequest) return;
    if (lastExploreNonceRef.current === exploreCoordsRequest.nonce) return;
    lastExploreNonceRef.current = exploreCoordsRequest.nonce;

    onSearchStatusChange?.(true);

    const { lat, lng } = exploreCoordsRequest;
    const nearbyReq = {
      fields: PLACE_DETAIL_FIELDS,
      locationRestriction: {
        center: { lat, lng },
        radius: 4500,
      },
      includedPrimaryTypes: [
        'tourist_attraction',
        'museum',
        'historical_landmark',
        'cultural_landmark',
        'park',
      ],
      maxResultCount: 14,
      language: 'es',
    };

    placesLib.Place.searchNearby(nearbyReq)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .then(({ places }: { places?: any[] }) => {
        const converted: Place[] = (places || [])
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .map((p: any, idx: number) =>
            convertGooglePlaceToPilisPlace(p, 'Zona del mapa', idx)
          )
          .filter((p: Place | null): p is Place => Boolean(p));

        if (converted.length > 0) {
          onPlacesDiscovered(converted, [lat, lng], 'Zona explorada', false);
        }
      })
      .catch((err: unknown) => {
        handleGoogleMapsServiceError(err);
      })
      .finally(() => {
        onSearchStatusChange?.(false);
      });
  }, [placesLib, exploreCoordsRequest, offlineMode]);

  // 3. Worldwide search by city name or landmark/destination name
  useEffect(() => {
    if (!placesLib || offlineMode || !worldSearchRequest) return;
    if (lastWorldSearchNonceRef.current === worldSearchRequest.nonce) return;
    lastWorldSearchNonceRef.current = worldSearchRequest.nonce;

    const rawQuery = worldSearchRequest.query.trim();
    if (!rawQuery) return;

    onSearchStatusChange?.(true);

    const req = {
      textQuery: rawQuery,
      fields: PLACE_DETAIL_FIELDS,
      language: 'es',
      maxResultCount: 10,
    };

    placesLib.Place.searchByText(req)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .then(async ({ places }: { places?: any[] }) => {
        if (!places || places.length === 0) {
          onSearchNoResults?.(rawQuery);
          return;
        }

        const firstHit = places[0];
        const firstTypes: string[] = Array.isArray(firstHit.types)
          ? firstHit.types
          : [];
        const isLocalityOrCity =
          firstTypes.includes('locality') ||
          firstTypes.includes('administrative_area_level_1') ||
          firstTypes.includes('administrative_area_level_2') ||
          firstTypes.includes('country') ||
          firstTypes.includes('postal_town');

        if (isLocalityOrCity) {
          const cityDisplayName =
            typeof firstHit.displayName === 'string'
              ? firstHit.displayName
              : (firstHit.displayName as unknown as { text?: string })?.text ||
                rawQuery;
          const cityLat =
            typeof firstHit.location?.lat === 'function'
              ? firstHit.location.lat()
              : Number(firstHit.location?.lat);
          const cityLng =
            typeof firstHit.location?.lng === 'function'
              ? firstHit.location.lng()
              : Number(firstHit.location?.lng);

          const attractionsReq = {
            textQuery: `principales atracciones turísticas y monumentos en ${cityDisplayName}`,
            fields: PLACE_DETAIL_FIELDS,
            language: 'es',
            maxResultCount: 14,
          };
          const attrRes = await placesLib.Place.searchByText(attractionsReq);
          const cityPlaces: Place[] = (attrRes.places || [])
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .map((p: any, idx: number) =>
              convertGooglePlaceToPilisPlace(p, cityDisplayName, idx)
            )
            .filter((p: Place | null): p is Place => Boolean(p));

          if (cityPlaces.length > 0) {
            onPlacesDiscovered(
              cityPlaces,
              [
                Number.isFinite(cityLat) ? cityLat : cityPlaces[0].lat,
                Number.isFinite(cityLng) ? cityLng : cityPlaces[0].lng,
              ],
              cityDisplayName,
              false
            );
            return;
          }
        }

        const convertedList: Place[] = places
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .map((p: any, idx: number) =>
            convertGooglePlaceToPilisPlace(p, rawQuery, idx)
          )
          .filter((p: Place | null): p is Place => Boolean(p));

        if (convertedList.length === 1) {
          onSinglePlaceFound(convertedList[0], [
            convertedList[0].lat,
            convertedList[0].lng,
          ]);
        } else if (convertedList.length > 1) {
          onPlacesDiscovered(
            convertedList,
            [convertedList[0].lat, convertedList[0].lng],
            rawQuery,
            true
          );
        } else {
          onSearchNoResults?.(rawQuery);
        }
      })
      .catch((err: unknown) => {
        handleGoogleMapsServiceError(err);
      })
      .finally(() => {
        onSearchStatusChange?.(false);
      });
  }, [placesLib, worldSearchRequest, offlineMode]);

  return null;
}

/**
 * Imperative Google Maps Walking Route Polyline (via Routes API) + Camera Synchronizer inside <GoogleMap>
 */
function GoogleMapInnerController({
  center,
  zoom,
  markers,
  polylineCoords,
  recenterNonce,
  onCurrentCenterChange,
}: {
  center: [number, number];
  zoom: number;
  markers: MapMarkerConfig[];
  polylineCoords?: [number, number][];
  recenterNonce: number;
  onCurrentCenterChange?: (lat: number, lng: number) => void;
}) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const map = useMap() as any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const routesLib = useMapsLibrary('routes') as any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const polylineRef = useRef<any>(null);
  const prevCenterKeyRef = useRef<string>(
    `${center[0].toFixed(4)},${center[1].toFixed(4)}`
  );
  const lastRouteKeyRef = useRef<string>('');
  const lastRecenterNonceRef = useRef<number>(0);

  // Pan camera when external `center` prop changes or user taps "Centrar"
  useEffect(() => {
    if (!map) return;
    const key = `${center[0].toFixed(4)},${center[1].toFixed(4)}`;
    if (
      prevCenterKeyRef.current !== key ||
      lastRecenterNonceRef.current !== recenterNonce
    ) {
      prevCenterKeyRef.current = key;
      lastRecenterNonceRef.current = recenterNonce;
      map.panTo({ lat: center[0], lng: center[1] });
      map.setZoom(zoom);
    }
  }, [map, center[0], center[1], zoom, recenterNonce]);

  // Fit bounds when selected route stops change
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const g = (window as any).google;
    if (!map || !g?.maps?.LatLngBounds) return;
    const selectedMarkers = markers.filter(
      (m) => m.variant === 'selected' || m.variant === 'current-stop'
    );
    if (selectedMarkers.length >= 2) {
      const bounds = new g.maps.LatLngBounds();
      selectedMarkers.forEach((m) =>
        bounds.extend({ lat: m.place.lat, lng: m.place.lng })
      );
      map.fitBounds(bounds, 38);
    }
  }, [map, polylineCoords?.length]);

  // Draw route polyline: first render geodesic path immediately, then upgrade to real street-level
  // walking path via Google Maps Routes API (`routesLib.Route.computeRoutes`)
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const g = (window as any).google;
    if (!map || !g?.maps?.Polyline) return;

    if (!polylineCoords || polylineCoords.length < 2) {
      if (polylineRef.current) {
        polylineRef.current.setMap(null);
      }
      lastRouteKeyRef.current = '';
      return;
    }

    const directPath = polylineCoords.map(([lat, lng]) => ({ lat, lng }));
    if (!polylineRef.current) {
      polylineRef.current = new g.maps.Polyline({
        path: directPath,
        geodesic: true,
        strokeColor: '#15804A',
        strokeOpacity: 0.92,
        strokeWeight: 4,
        map,
      });
    } else {
      polylineRef.current.setPath(directPath);
      polylineRef.current.setMap(map);
    }

    // Compute real street-level walking route with Google Maps Routes API if available
    if (routesLib?.Route?.computeRoutes && polylineCoords.length >= 2) {
      const routeKey = polylineCoords
        .map(([lat, lng]) => `${lat.toFixed(4)},${lng.toFixed(4)}`)
        .join('|');
      if (lastRouteKeyRef.current !== routeKey) {
        lastRouteKeyRef.current = routeKey;
        const origin = directPath[0];
        const destination = directPath[directPath.length - 1];
        const intermediates =
          directPath.length > 2
            ? directPath.slice(1, -1).map((loc) => ({ location: loc }))
            : undefined;

        routesLib.Route.computeRoutes({
          origin,
          destination,
          intermediates,
          travelMode: 'WALKING',
          fields: ['path'],
        })
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .then((res: { routes?: any[] }) => {
            const detailedPath = res?.routes?.[0]?.path;
            if (
              Array.isArray(detailedPath) &&
              detailedPath.length >= 2 &&
              polylineRef.current
            ) {
              polylineRef.current.setPath(detailedPath);
            }
          })
          .catch((err: unknown) => {
            // Keep lastRouteKeyRef latched and retain the direct polyline fallback
            handleGoogleMapsServiceError(err);
          });
      }
    }

    return () => {
      if (polylineRef.current) {
        polylineRef.current.setMap(null);
      }
    };
  }, [map, routesLib, polylineCoords]);

  // Track map idle center so user can click "Buscar destinos aquí" anywhere in the world
  useEffect(() => {
    if (!map || !onCurrentCenterChange) return;
    const listener = map.addListener('idle', () => {
      const c = map.getCenter();
      if (c) {
        onCurrentCenterChange(c.lat(), c.lng());
      }
    });
    return () => {
      listener.remove();
    };
  }, [map, onCurrentCenterChange]);

  return null;
}

/**
 * Generates an SVG Vector Tile for offline usage when the user has no internet coverage
 */
function createOfflineVectorTileDataUrl(
  coords: { x: number; y: number; z: number }
): string {
  const bg = '#DCECE3';
  const blockFill = '#CBE2D5';
  const mainAve = '#A5CBB6';
  const gridStreet = '#B8D8C6';
  const coastWater = '#B9DCF0';
  const labelColor = '#4A7360';

  const isRiverSegment = coords.y % 2 === 1 && coords.x % 2 === 1;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
    <rect width="256" height="256" fill="${bg}"/>
    <g fill="${blockFill}">
      <rect x="16" y="16" width="44" height="44" rx="8"/>
      <rect x="76" y="16" width="44" height="44" rx="8"/>
      <rect x="136" y="16" width="44" height="44" rx="8"/>
      <rect x="196" y="16" width="44" height="44" rx="8"/>
      <rect x="16" y="76" width="44" height="44" rx="8"/>
      <rect x="76" y="76" width="44" height="44" rx="8"/>
      <rect x="136" y="76" width="44" height="44" rx="8"/>
      <rect x="196" y="76" width="44" height="44" rx="8"/>
      <rect x="16" y="136" width="44" height="44" rx="8"/>
      <rect x="76" y="136" width="44" height="44" rx="8"/>
      <rect x="136" y="136" width="44" height="44" rx="8"/>
      <rect x="196" y="136" width="44" height="44" rx="8"/>
      <rect x="16" y="196" width="44" height="44" rx="8"/>
      <rect x="76" y="196" width="44" height="44" rx="8"/>
      <rect x="136" y="196" width="44" height="44" rx="8"/>
      <rect x="196" y="196" width="44" height="44" rx="8"/>
    </g>
    <g stroke="${gridStreet}" stroke-width="4" fill="none">
      <line x1="0" y1="68" x2="256" y2="68"/>
      <line x1="0" y1="128" x2="256" y2="128"/>
      <line x1="0" y1="188" x2="256" y2="188"/>
      <line x1="68" y1="0" x2="68" y2="256"/>
      <line x1="128" y1="0" x2="128" y2="256"/>
      <line x1="188" y1="0" x2="188" y2="256"/>
    </g>
    <line x1="0" y1="220" x2="256" y2="36" stroke="${mainAve}" stroke-width="8"/>
    <line x1="128" y1="0" x2="128" y2="256" stroke="${mainAve}" stroke-width="6"/>
    ${
      isRiverSegment
        ? `<path d="M0,215 Q90,195 180,220 T256,200 L256,256 L0,256 Z" fill="${coastWater}" opacity="0.7"/>`
        : ''
    }
    <text x="10" y="248" fill="${labelColor}" font-family="sans-serif" font-size="9" font-weight="600" opacity="0.75">
      Mapa Offline Vectorial (${coords.z}/${coords.x}/${coords.y})
    </text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export interface OfflineMapPackStatus {
  downloaded: boolean;
  downloadedAt?: string;
  tilesCount: number;
  sizeLabel: string;
  city: string;
}

export function getOfflineMapPackStatus(): OfflineMapPackStatus {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem('pilis_offline_pack_meta');
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          downloaded: true,
          downloadedAt: parsed.downloadedAt,
          tilesCount: parsed.tilesCount || 43,
          sizeLabel: parsed.sizeMb || '14,8 MB',
          city: parsed.city || 'Madrid y destinos guardados',
        };
      }
    } catch {
      // ignore
    }
  }
  return {
    downloaded: false,
    tilesCount: 43,
    sizeLabel: '14,8 MB',
    city: 'Madrid y tus destinos guardados',
  };
}

export async function downloadBarcelonaOfflineMapPack(
  onProgress: (done: number, total: number) => void
): Promise<OfflineMapPackStatus> {
  const centerLat = MADRID_CENTER[0];
  const centerLng = MADRID_CENTER[1];
  const zooms = [13, 14, 15];
  const tileUrls: string[] = [];

  for (const z of zooms) {
    const centerTile = latLngToTileXY(centerLat, centerLng, z);
    const radius = z === 15 ? 2 : 1;
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dy = -radius; dy <= radius; dy++) {
        const x = centerTile.x + dx;
        const y = centerTile.y + dy;
        tileUrls.push(`https://tile.openstreetmap.org/${z}/${x}/${y}.png`);
      }
    }
  }

  let completed = 0;
  const total = tileUrls.length;
  const hasCacheApi = typeof window !== 'undefined' && 'caches' in window;
  const cache = hasCacheApi
    ? await window.caches.open('pilis-osm-offline-v1')
    : null;

  for (const url of tileUrls) {
    try {
      const req = new Request(url, { mode: 'cors' });
      const res = await fetch(req);
      if (res.ok && cache) {
        await cache.put(req, res.clone());
      }
    } catch {
      // Offline fallback covers missing tiles
    }
    completed++;
    onProgress(completed, total);
  }

  const meta = {
    downloadedAt: new Date().toISOString(),
    tilesCount: total,
    sizeMb: '14,8 MB',
    city: 'Madrid y tus destinos guardados',
  };

  try {
    window.localStorage.setItem('pilis_offline_pack_meta', JSON.stringify(meta));
  } catch {
    // ignore storage errors
  }

  return {
    downloaded: true,
    downloadedAt: meta.downloadedAt,
    tilesCount: total,
    sizeLabel: meta.sizeMb,
    city: meta.city,
  };
}

/**
 * Offline Leaflet Vector Map Fallback (used strictly when offlineMode is enabled or no network)
 */
function OfflineVectorLeafletMap({
  markers,
  polylineCoords,
  center = MADRID_CENTER,
  zoom = 13,
  heightClass = 'h-[195px]',
  onMarkerClick,
  onMapClickAddPlace,
  interactive = true,
}: OpenStreetMapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const onMarkerClickRef = useRef(onMarkerClick);
  onMarkerClickRef.current = onMarkerClick;

  const onMapClickAddPlaceRef = useRef(onMapClickAddPlace);
  onMapClickAddPlaceRef.current = onMapClickAddPlace;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      zoomControl: false,
      attributionControl: false,
      dragging: interactive,
      touchZoom: interactive,
      scrollWheelZoom: interactive,
      doubleClickZoom: interactive,
    });

    const CustomOfflineTileLayer = L.TileLayer.extend({
      createTile: function (
        coords: { x: number; y: number; z: number },
        done: (err: Error | null, tile: HTMLElement) => void
      ) {
        const tile = document.createElement('img');
        tile.alt = '';
        tile.setAttribute('role', 'presentation');
        tile.src = createOfflineVectorTileDataUrl(coords);
        done(null, tile);
        return tile;
      },
    });

    const layer = new (CustomOfflineTileLayer as unknown as new (
      url: string,
      opts: L.TileLayerOptions
    ) => L.TileLayer)('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      minZoom: 3,
    });
    layer.addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = layerGroup;

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (onMapClickAddPlaceRef.current) {
        onMapClickAddPlaceRef.current(
          Number(e.latlng.lat.toFixed(5)),
          Number(e.latlng.lng.toFixed(5))
        );
      }
    });

    setTimeout(() => {
      map.invalidateSize();
    }, 100);

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();

    if (polylineCoords && polylineCoords.length >= 2) {
      L.polyline(polylineCoords, {
        color: '#5BE39B',
        weight: 4,
        opacity: 0.92,
        dashArray: '8, 6',
      }).addTo(layerGroup);
    }

    markers.forEach((m) => {
      let pillStyle = '';
      if (m.variant === 'current-stop') {
        pillStyle =
          'background:#DEC0AC;color:#111F19;border:2px solid #FFFFFF;font-weight:800;box-shadow:0 4px 12px rgba(0,0,0,0.38);';
      } else if (m.variant === 'selected') {
        pillStyle =
          'background:#5BE39B;color:#0B1F17;border:2px solid #FFFFFF;font-weight:800;box-shadow:0 3px 10px rgba(0,0,0,0.28);';
      } else {
        pillStyle =
          'background:rgba(255,255,255,0.96);color:#0F241C;border:1.5px solid #1E8E54;font-weight:700;box-shadow:0 2px 8px rgba(0,0,0,0.18);';
      }

      const html = `<div style="display:inline-block;max-width:140px;overflow:hidden;text-overflow:ellipsis;padding:4px 10px;border-radius:9999px;font-size:11.5px;white-space:nowrap;cursor:pointer;${pillStyle}">${m.label}</div>`;
      const icon = L.divIcon({
        className: 'pilis-leaflet-pin',
        html,
        iconSize: [130, 28],
        iconAnchor: [65, 14],
      });

      const marker = L.marker([m.place.lat, m.place.lng], { icon });
      marker.on('click', (ev) => {
        L.DomEvent.stopPropagation(ev);
        onMarkerClickRef.current?.(m.place);
      });
      marker.addTo(layerGroup);
    });

    if (markers.length > 1) {
      const bounds = L.latLngBounds(
        markers.map((m) => [m.place.lat, m.place.lng] as [number, number])
      );
      map.fitBounds(bounds, { padding: [26, 26], maxZoom: 15 });
    } else if (markers.length === 1) {
      map.setView([markers[0].place.lat, markers[0].place.lng], 15);
    } else {
      map.setView(center, zoom);
    }
  }, [markers, polylineCoords, center[0], center[1], zoom]);

  return (
    <div
      className={`w-full ${heightClass} rounded-[16px] border border-[#B5D1C1] relative overflow-hidden bg-[#DCECE3]`}
    >
      <div
        ref={containerRef}
        data-testid="osm-leaflet-map"
        className="w-full h-full z-0"
      />
      <div className="absolute top-2 left-2 z-[400] pointer-events-none flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/95 border border-[#B5D1C1] text-[10.5px] font-bold text-[#0F241C] shadow-xs">
        <span aria-hidden="true">📡</span>
        <span>Mapa Offline Activo</span>
      </div>
    </div>
  );
}

/**
 * Primary Map View:
 * - Online: Uses official Google Maps Platform (@vis.gl/react-google-maps) starting in Madrid
 *   with worldwide search, collision-aware AdvancedMarker pills, real walking route geometry,
 *   expandable map height, and GPS location recentering.
 * - Offline: Uses the Offline Vector Map so routes remain viewable without coverage.
 */
export function OpenStreetMapView(props: OpenStreetMapViewProps) {
  const {
    markers,
    polylineCoords,
    center = MADRID_CENTER,
    zoom = 13,
    offlineMode,
    isDarkMode = false,
    heightClass = 'h-[195px]',
    onMarkerClick,
    onMapClickAddPlace,
    onExploreAreaAtCenter,
    activeCityLabel = 'Madrid',
    interactive = true,
    allowExpand = true,
  } = props;

  const [pannedCenter, setPannedCenter] = useState<[number, number] | null>(
    null
  );
  const [isExpanded, setIsExpanded] = useState(false);
  const [recenterNonce, setRecenterNonce] = useState(0);
  const [gpsOverrideCenter, setGpsOverrideCenter] = useState<
    [number, number] | null
  >(null);

  // Reset GPS override when external city center changes
  useEffect(() => {
    setGpsOverrideCenter(null);
  }, [center[0], center[1]]);

  const effectiveCenter = gpsOverrideCenter || center;
  const effectiveHeightClass = isExpanded ? 'h-[330px]' : heightClass;

  const hasGoogleApiKey = Boolean(
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY &&
      import.meta.env.VITE_GOOGLE_MAPS_API_KEY !== 'YOUR_API_KEY'
  );

  const handleMapClick = useCallback(
    (ev: MapMouseEvent) => {
      if (!onMapClickAddPlace || !ev.detail.latLng) return;
      onMapClickAddPlace(
        Number(ev.detail.latLng.lat.toFixed(5)),
        Number(ev.detail.latLng.lng.toFixed(5))
      );
    },
    [onMapClickAddPlace]
  );

  const handleCurrentCenterChange = useCallback(
    (lat: number, lng: number) => {
      const dist =
        Math.abs(lat - effectiveCenter[0]) + Math.abs(lng - effectiveCenter[1]);
      if (dist > 0.012) {
        setPannedCenter([lat, lng]);
      } else {
        setPannedCenter(null);
      }
    },
    [effectiveCenter[0], effectiveCenter[1]]
  );

  const handleRecenterOrGps = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPannedCenter(null);
    setRecenterNonce((n) => n + 1);
    if (
      typeof navigator !== 'undefined' &&
      'geolocation' in navigator &&
      onExploreAreaAtCenter
    ) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = Number(pos.coords.latitude.toFixed(5));
          const lng = Number(pos.coords.longitude.toFixed(5));
          setGpsOverrideCenter([lat, lng]);
          setRecenterNonce((n) => n + 1);
          onExploreAreaAtCenter(lat, lng);
        },
        () => {
          // If user denies browser geolocation or in headless browser, recenter on active city
          setGpsOverrideCenter(null);
          setRecenterNonce((n) => n + 1);
        },
        { timeout: 3500 }
      );
    }
  };

  if (offlineMode || !hasGoogleApiKey) {
    return (
      <OfflineVectorLeafletMap
        {...props}
        center={effectiveCenter}
        heightClass={effectiveHeightClass}
      />
    );
  }

  return (
    <div
      className={`w-full ${effectiveHeightClass} rounded-[16px] border border-[#B5D1C1] dark:border-[#355E4B] relative overflow-hidden bg-[#DCECE3] dark:bg-[#11241C] transition-all duration-200`}
      data-testid="google-world-map"
    >
      <GoogleMap
        defaultCenter={{ lat: effectiveCenter[0], lng: effectiveCenter[1] }}
        defaultZoom={zoom}
        mapId="DEMO_MAP_ID"
        colorScheme={isDarkMode ? 'DARK' : 'LIGHT'}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        gestureHandling={interactive ? 'greedy' : 'none'}
        disableDefaultUI={true}
        zoomControl={interactive}
        clickableIcons={false}
        onClick={handleMapClick}
        className="w-full h-full"
      >
        <GoogleMapInnerController
          center={effectiveCenter}
          zoom={zoom}
          markers={markers}
          polylineCoords={polylineCoords}
          recenterNonce={recenterNonce}
          onCurrentCenterChange={handleCurrentCenterChange}
        />

        {markers.map((m) => {
          const isCurrent = m.variant === 'current-stop';
          const isSelected = m.variant === 'selected';
          return (
            <AdvancedMarker
              key={m.place.id}
              position={{ lat: m.place.lat, lng: m.place.lng }}
              onClick={() => onMarkerClick?.(m.place)}
              zIndex={isCurrent ? 40 : isSelected ? 30 : 10}
              collisionBehavior={
                isCurrent || isSelected
                  ? CollisionBehavior.REQUIRED
                  : CollisionBehavior.OPTIONAL_AND_HIDES_LOWER_PRIORITY
              }
            >
              <div
                title={m.place.name}
                className={`max-w-[148px] truncate px-2.5 py-1 rounded-full text-[11px] whitespace-nowrap cursor-pointer select-none transition-transform hover:scale-105 ${
                  isCurrent
                    ? 'bg-[#DEC0AC] text-[#111F19] border-2 border-white font-extrabold shadow-md scale-105'
                    : isSelected
                      ? 'bg-[#5BE39B] text-[#0B1F17] border-2 border-white font-extrabold shadow-md'
                      : 'bg-white/95 dark:bg-[#162C23]/95 text-[#0F241C] dark:text-white border-[1.5px] border-[#1E8E54] dark:border-[#5BE39B] font-bold shadow-sm'
                }`}
              >
                {m.label}
              </div>
            </AdvancedMarker>
          );
        })}
      </GoogleMap>

      {/* Top-left Google Maps status + active city badge */}
      <div className="absolute top-2 left-2 z-10 pointer-events-none flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/95 dark:bg-[#14271F]/95 border border-[#B5D1C1] dark:border-[#355E4B] text-[10.5px] font-bold text-[#0F241C] dark:text-white shadow-xs">
        <span aria-hidden="true">🌍</span>
        <span className="truncate max-w-[155px]">
          Google Maps · {activeCityLabel}
        </span>
      </div>

      {/* Top-right Map Actions: Recenter / GPS & Expand Map */}
      {interactive && (
        <div className="absolute top-2 right-2 z-10 flex items-center gap-1">
          <button
            type="button"
            onClick={handleRecenterOrGps}
            title="Centrar mapa / Mi ubicación GPS"
            className="px-2 py-1 rounded-full bg-white/95 dark:bg-[#14271F]/95 hover:bg-[#E3F2EA] dark:hover:bg-[#1F3A2F] border border-[#B5D1C1] dark:border-[#355E4B] text-[10.5px] font-bold text-[#0F241C] dark:text-white shadow-xs cursor-pointer transition-colors"
          >
            🎯 Centrar
          </button>
          {allowExpand && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsExpanded((prev) => !prev);
              }}
              title={isExpanded ? 'Reducir mapa' : 'Ampliar mapa'}
              className="px-2 py-1 rounded-full bg-white/95 dark:bg-[#14271F]/95 hover:bg-[#E3F2EA] dark:hover:bg-[#1F3A2F] border border-[#B5D1C1] dark:border-[#355E4B] text-[10.5px] font-bold text-[#15804A] dark:text-[#5BE39B] shadow-xs cursor-pointer transition-colors"
            >
              {isExpanded ? '🗕 Reducir' : '⛶ Ampliar'}
            </button>
          )}
        </div>
      )}

      {/* Button to load Google Maps tourist attractions in the newly panned area anywhere in the world */}
      {pannedCenter && onExploreAreaAtCenter && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            const [lat, lng] = pannedCenter;
            setPannedCenter(null);
            onExploreAreaAtCenter(lat, lng);
          }}
          className="absolute bottom-2.5 left-2.5 z-10 px-3 py-1.5 rounded-full bg-[#0F241C]/90 hover:bg-[#15804A] text-white font-bold text-[11px] shadow-md cursor-pointer transition-colors flex items-center gap-1"
        >
          <span>🔍 Buscar destinos turísticos en esta zona</span>
        </button>
      )}
    </div>
  );
}

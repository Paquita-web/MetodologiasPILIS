export type InterestCategory =
  | 'Historia'
  | 'Arquitectura'
  | 'Arte'
  | 'Miradores'
  | 'Barrios'
  | 'Mercados';

export type InfoLengthPreference = 'corta' | 'media' | 'larga';

export interface Place {
  id: string;
  name: string;
  category: InterestCategory;
  subtitle: string;
  durationMinutes: number;
  durationLabel: string;
  lat: number;
  lng: number;
  mapPosition: { x: number; y: number };
  activeMapPosition: { x: number; y: number };
  verified: boolean;
  sourceLabel: string;
  fullSourceLabel: string;
  sourceUrl: string;
  walkingDirectionHint: string;
  walkingMinutesFromPrev: number;
  bullets: string[];
  tabs: {
    historia: string[];
    arquitectura: string[];
    curiosidades: string[];
  };
  audioScript: string;
  illustrationType:
    | 'sagrada-familia'
    | 'casa-batllo'
    | 'palau-guell'
    | 'catedral'
    | 'la-pedrera'
    | 'canaletes'
    | 'boqueria'
    | 'palau-musica'
    | 'colom';
  isCustom?: boolean;
  photoUrl?: string;
  rating?: number;
  userRatingCount?: number;
}

export interface SavedRoute {
  id: string;
  title: string;
  placeIds: string[];
  status: 'en-curso' | 'guardada' | 'completada';
  completedStopsCount: number;
  dayName: string;
  createdAt?: string;
}

export type ScreenId =
  | '0.1-welcome'
  | '0.2-register'
  | '0.3-login'
  | '0.4-onboarding-interests'
  | '0.5-onboarding-location'
  | '1.0-home'
  | '1.1-create-route'
  | '1.2-search-no-results'
  | '1.3-itinerary'
  | '1.4-route-too-long'
  | '2.1-active-route'
  | '2.2-no-location-offline'
  | '2.3-summary-verified'
  | '2.4-summary-unverified'
  | '2.5-place-detail'
  | '2.6-route-completed'
  | '3.0-camera-scan'
  | '3.1-camera-identifying'
  | '3.2-camera-error'
  | '4.0-profile'
  | '4.1-preferences'
  | '4.2-history'
  | '4.3-permissions';

export const ALL_INTERESTS: InterestCategory[] = [
  'Historia',
  'Arquitectura',
  'Arte',
  'Miradores',
  'Barrios',
  'Mercados',
];

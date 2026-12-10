/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import {
  InfoLengthPreference,
  InterestCategory,
  Place,
  SavedRoute,
  ScreenId,
} from './data/places';
import {
  BottomTabBar,
  getActiveTabForScreen,
  StatusBar,
} from './components/PhoneFrame';
import {
  GooglePlacesController,
  MADRID_CENTER,
} from './components/OpenStreetMapView';
import { OnboardingScreens } from './screens/OnboardingScreens';
import { HomeAndRouteScreens } from './screens/HomeAndRouteScreens';
import { ActiveRouteScreens } from './screens/ActiveRouteScreens';
import { CameraAndProfileScreens } from './screens/CameraAndProfileScreens';

interface StoredUserAccount {
  userName: string;
  userEmail: string;
  interests: InterestCategory[];
  infoLength: InfoLengthPreference;
  savedRoutes: SavedRoute[];
  selectedPlaceIds: string[];
  visitedPlaceIds: string[];
  customPlaces: Place[];
}

const SCREEN_CATALOG: {
  id: ScreenId;
  code: string;
  title: string;
  section: string;
}[] = [
  { id: '0.1-welcome', code: '0.1', title: 'Bienvenida', section: 'Acceso' },
  { id: '0.2-register', code: '0.2', title: 'Crea tu cuenta', section: 'Acceso' },
  { id: '0.3-login', code: '0.3', title: 'Iniciar sesión', section: 'Acceso' },
  {
    id: '0.4-onboarding-interests',
    code: '0.4',
    title: '¿Qué te interesa? (Paso 1/2)',
    section: 'Acceso',
  },
  {
    id: '0.5-onboarding-location',
    code: '0.5',
    title: 'Ubicación en ruta (Paso 2/2)',
    section: 'Acceso',
  },
  { id: '1.0-home', code: '1.0', title: 'Inicio', section: 'Rutas' },
  {
    id: '1.1-create-route',
    code: '1.1',
    title: 'Nueva ruta (Google Maps)',
    section: 'Rutas',
  },
  {
    id: '1.2-search-no-results',
    code: '1.2',
    title: 'Búsqueda con sugerencia',
    section: 'Rutas',
  },
  {
    id: '1.3-itinerary',
    code: '1.3',
    title: 'Tu día (Itinerario)',
    section: 'Rutas',
  },
  {
    id: '1.4-route-too-long',
    code: '1.4',
    title: 'Alerta ruta > 9 h',
    section: 'Rutas',
  },
  {
    id: '2.1-active-route',
    code: '2.1',
    title: 'Ruta en curso (Navegación)',
    section: 'En ruta',
  },
  {
    id: '2.2-no-location-offline',
    code: '2.2',
    title: 'Sin conexión / Mapa Offline',
    section: 'En ruta',
  },
  {
    id: '2.3-summary-verified',
    code: '2.3',
    title: 'Resumen rápido verificado',
    section: 'En ruta',
  },
  {
    id: '2.4-summary-unverified',
    code: '2.4',
    title: 'Aviso sin verificar',
    section: 'En ruta',
  },
  {
    id: '2.5-place-detail',
    code: '2.5',
    title: 'Ficha + Audio 1 min',
    section: 'En ruta',
  },
  {
    id: '2.6-route-completed',
    code: '2.6',
    title: '¡Ruta completada!',
    section: 'En ruta',
  },
  {
    id: '3.0-camera-scan',
    code: '3.0',
    title: 'Escanear monumento',
    section: 'Cámara IA',
  },
  {
    id: '3.1-camera-identifying',
    code: '3.1',
    title: 'Identificando...',
    section: 'Cámara IA',
  },
  {
    id: '3.2-camera-error',
    code: '3.2',
    title: 'Lugar no reconocido',
    section: 'Cámara IA',
  },
  { id: '4.0-profile', code: '3.0', title: 'Perfil principal', section: 'Perfil' },
  {
    id: '4.1-preferences',
    code: '',
    title: 'Preferencias',
    section: 'Perfil',
  },
  {
    id: '4.2-history',
    code: '',
    title: 'Historial de lugares',
    section: 'Perfil',
  },
  {
    id: '4.3-permissions',
    code: '',
    title: 'Permisos y ajustes',
    section: 'Perfil',
  },
];

function loadFromStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const activeSessionEmail = useMemo(() => {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem('pilis_active_session');
  }, []);

  const initialAccount = useMemo<StoredUserAccount | null>(() => {
    if (!activeSessionEmail) return null;
    const accounts = loadFromStorage<Record<string, StoredUserAccount>>(
      'pilis_accounts_v2',
      {}
    );
    return accounts[activeSessionEmail.toLowerCase()] || null;
  }, [activeSessionEmail]);

  const getInitialScreen = (): ScreenId => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return '1.0-home';
      const sc = params.get('screen') as ScreenId | null;
      if (sc && SCREEN_CATALOG.some((s) => s.id === sc)) return sc;
    }
    return initialAccount ? '1.0-home' : '0.1-welcome';
  };

  // Tema claro por defecto; el usuario puede activar el Tema Oscuro en Perfil > Permisos y ajustes
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('pilis_theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', isDarkMode);
      try {
        window.localStorage.setItem(
          'pilis_theme',
          isDarkMode ? 'dark' : 'light'
        );
      } catch {
        // ignore
      }
    }
  }, [isDarkMode]);

  // Google Maps Quota Exceeded Banner State (Tier 1 & Tier 2 Quota Defense)
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  useEffect(() => {
    const onQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  const [screen, setScreen] = useState<ScreenId>(getInitialScreen);
  const [userName, setUserName] = useState<string>(
    () => initialAccount?.userName ?? ''
  );
  const [userEmail, setUserEmail] = useState<string>(
    () => initialAccount?.userEmail ?? ''
  );
  const [interests, setInterests] = useState<InterestCategory[]>(
    () => initialAccount?.interests ?? []
  );
  const [infoLength, setInfoLength] = useState<InfoLengthPreference>(
    () => initialAccount?.infoLength ?? 'media'
  );
  const [locationPermission, setLocationPermission] = useState(true);
  const [offlineMode, setOfflineMode] = useState<boolean>(() => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
    return false;
  });

  // Google Maps Worldwide City & Tourist Places State (starts in Madrid!)
  const [activeCity, setActiveCity] = useState<string>('Madrid');
  const [mapCenter, setMapCenter] = useState<[number, number]>(MADRID_CENTER);
  const [currentCityPlaces, setCurrentCityPlaces] = useState<Place[]>([]);
  const [isLoadingGooglePlaces, setIsLoadingGooglePlaces] =
    useState<boolean>(false);
  const [exploreCoordsRequest, setExploreCoordsRequest] = useState<{
    lat: number;
    lng: number;
    nonce: number;
  } | null>(null);
  const [worldSearchRequest, setWorldSearchRequest] = useState<{
    query: string;
    nonce: number;
  } | null>(null);

  // Listen to real browser connectivity changes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOffline = () => {
      setOfflineMode(true);
      setToastMessage(
        'Sin cobertura: Mapa Offline activado con tus destinos guardados.'
      );
    };
    const handleOnline = () => {
      setOfflineMode(false);
      setToastMessage('Conexión restablecida: Google Maps en vivo activo.');
    };
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  // Discovered Google Maps places + user-created pins
  const [customPlaces, setCustomPlaces] = useState<Place[]>(
    () => initialAccount?.customPlaces ?? []
  );

  const allPlaces = useMemo(() => {
    const mergedMap = new Map<string, Place>();
    for (const p of currentCityPlaces) {
      mergedMap.set(p.id, p);
    }
    for (const p of customPlaces) {
      mergedMap.set(p.id, p);
    }
    return Array.from(mergedMap.values());
  }, [currentCityPlaces, customPlaces]);

  const [selectedPlaceIds, setSelectedPlaceIds] = useState<string[]>(
    () => initialAccount?.selectedPlaceIds ?? []
  );

  const [savedRoutes, setSavedRoutes] = useState<SavedRoute[]>(
    () => initialAccount?.savedRoutes ?? []
  );
  const [routeDayLabel, setRouteDayLabel] = useState('Sábado');
  const [routeTitle, setRouteTitle] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [activeStopIndex, setActiveStopIndex] = useState(0);
  const [activePlace, setActivePlace] = useState<Place | null>(null);

  const [visitedPlaceIds, setVisitedPlaceIds] = useState<string[]>(
    () => initialAccount?.visitedPlaceIds ?? []
  );

  // Sync current authenticated user's profile & data to localStorage
  useEffect(() => {
    if (!userEmail.trim()) return;
    try {
      const key = userEmail.trim().toLowerCase();
      const accounts = loadFromStorage<Record<string, StoredUserAccount>>(
        'pilis_accounts_v2',
        {}
      );
      accounts[key] = {
        userName,
        userEmail,
        interests,
        infoLength,
        savedRoutes,
        selectedPlaceIds,
        visitedPlaceIds,
        customPlaces,
      };
      window.localStorage.setItem(
        'pilis_accounts_v2',
        JSON.stringify(accounts)
      );
      window.localStorage.setItem('pilis_active_session', key);
    } catch {
      // ignore storage quota errors
    }
  }, [
    userName,
    userEmail,
    interests,
    infoLength,
    savedRoutes,
    selectedPlaceIds,
    visitedPlaceIds,
    customPlaces,
  ]);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 2800);
    return () => clearTimeout(t);
  }, [toastMessage]);

  // Handlers for GooglePlacesController callbacks
  const handlePlacesDiscovered = useCallback(
    (
      discovered: Place[],
      newCenter: [number, number],
      resolvedCityLabel: string,
      autoSelectFirst = false
    ) => {
      setCurrentCityPlaces(discovered);
      setCustomPlaces((prev) => {
        const map = new Map<string, Place>();
        prev.forEach((p) => map.set(p.id, p));
        discovered.forEach((p) => map.set(p.id, p));
        return Array.from(map.values());
      });
      setMapCenter(newCenter);
      setActiveCity(resolvedCityLabel);
      if (discovered.length > 0) {
        setActivePlace(discovered[0]);
      }
      if (autoSelectFirst && discovered.length > 0) {
        const first = discovered[0];
        setSelectedPlaceIds((prev) =>
          prev.includes(first.id) ? prev : [...prev, first.id]
        );
        setToastMessage(`Añadido desde Google Maps: ${first.name}`);
      } else if (resolvedCityLabel.toLowerCase() !== 'madrid') {
        setToastMessage(
          `Cargados ${discovered.length} destinos turísticos de Google Maps en ${resolvedCityLabel}.`
        );
      }
    },
    []
  );

  const handleSinglePlaceFound = useCallback(
    (foundPlace: Place, newCenter: [number, number]) => {
      setCustomPlaces((prev) => {
        if (prev.some((p) => p.id === foundPlace.id)) return prev;
        return [...prev, foundPlace];
      });
      setCurrentCityPlaces((prev) => {
        if (prev.some((p) => p.id === foundPlace.id)) return prev;
        return [foundPlace, ...prev];
      });
      setSelectedPlaceIds((prev) =>
        prev.includes(foundPlace.id) ? prev : [...prev, foundPlace.id]
      );
      setMapCenter(newCenter);
      setActivePlace(foundPlace);
      setToastMessage(`Añadido desde Google Maps: ${foundPlace.name}`);
    },
    []
  );

  const handleSelectWorldCity = useCallback((cityName: string) => {
    const clean = cityName.trim();
    if (!clean) return;
    setActiveCity(clean);
  }, []);

  const handleTriggerWorldSearch = useCallback((query: string) => {
    setWorldSearchRequest({ query, nonce: Date.now() });
  }, []);

  const handleExploreMapArea = useCallback((lat: number, lng: number) => {
    setExploreCoordsRequest({ lat, lng, nonce: Date.now() });
  }, []);

  // Register a brand-new user with a clean, empty account
  const handleRegisterNewUser = (name: string, email: string) => {
    setUserName(name);
    setUserEmail(email);
    setInterests([]);
    setInfoLength('media');
    setSavedRoutes([]);
    setSelectedPlaceIds([]);
    setVisitedPlaceIds([]);
    setRouteTitle('');
    setActiveStopIndex(0);
    setActiveCity('Madrid');
    setMapCenter(MADRID_CENTER);
    setScreen('0.4-onboarding-interests');
    setToastMessage(`¡Bienvenido/a a Pilis, ${name.split(' ')[0]}!`);
  };

  // Log in an existing user or create a clean profile for their email
  const handleLoginUser = (email: string) => {
    const key = email.trim().toLowerCase();
    const accounts = loadFromStorage<Record<string, StoredUserAccount>>(
      'pilis_accounts_v2',
      {}
    );

    const existing = accounts[key];
    if (existing) {
      setUserName(existing.userName);
      setUserEmail(existing.userEmail);
      setInterests(existing.interests || []);
      setInfoLength(existing.infoLength || 'media');
      setSavedRoutes(existing.savedRoutes || []);
      setSelectedPlaceIds(existing.selectedPlaceIds || []);
      setVisitedPlaceIds(existing.visitedPlaceIds || []);
      setCustomPlaces(existing.customPlaces || []);
      setScreen('1.0-home');
      setToastMessage(`Hola de nuevo, ${existing.userName.split(' ')[0]}.`);
    } else {
      const derivedName =
        email
          .split('@')[0]
          .replace(/[._-]/g, ' ')
          .replace(/\b\w/g, (l) => l.toUpperCase()) || 'Viajero';
      setUserName(derivedName);
      setUserEmail(email);
      setInterests([]);
      setInfoLength('media');
      setSavedRoutes([]);
      setSelectedPlaceIds([]);
      setVisitedPlaceIds([]);
      setScreen('1.0-home');
      setToastMessage(`Sesión iniciada como ${derivedName}.`);
    }
  };

  const handleLogout = () => {
    try {
      window.localStorage.removeItem('pilis_active_session');
    } catch {
      // ignore
    }
    setUserName('');
    setUserEmail('');
    setSavedRoutes([]);
    setSelectedPlaceIds([]);
    setVisitedPlaceIds([]);
    setRouteTitle('');
    setScreen('0.1-welcome');
    setToastMessage('Has cerrado sesión.');
  };

  const handleToggleInterest = (category: InterestCategory) => {
    setInterests((prev) => {
      if (prev.includes(category)) {
        return prev.filter((c) => c !== category);
      }
      return [...prev, category];
    });
  };

  const handleTogglePlaceId = (placeId: string) => {
    setSelectedPlaceIds((prev) =>
      prev.includes(placeId)
        ? prev.filter((id) => id !== placeId)
        : [...prev, placeId]
    );
  };

  const handleAddCustomPlace = (newPlace: Place, alsoSelect = true) => {
    setCustomPlaces((prev) => {
      if (prev.some((p) => p.id === newPlace.id)) return prev;
      return [...prev, newPlace];
    });
    setCurrentCityPlaces((prev) => {
      if (prev.some((p) => p.id === newPlace.id)) return prev;
      return [newPlace, ...prev];
    });
    if (alsoSelect) {
      setSelectedPlaceIds((prev) =>
        prev.includes(newPlace.id) ? prev : [...prev, newPlace.id]
      );
    }
  };

  const handleStartNewRouteFromZero = () => {
    setSelectedPlaceIds([]);
    setRouteTitle('');
    setRouteDayLabel('Sábado');
    setSearchQuery('');
    setScreen('1.1-create-route');
  };

  const handleSaveNewRoute = (
    title: string,
    dayName: string,
    placeIds: string[]
  ) => {
    const cleanTitle =
      title.trim() || `${dayName} · Ruta por ${activeCity} (${placeIds.length})`;
    setSavedRoutes((prev) => {
      const existingIdx = prev.findIndex(
        (r) => r.title.toLowerCase() === cleanTitle.toLowerCase()
      );
      if (existingIdx !== -1) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          dayName,
          placeIds,
        };
        return updated;
      }
      const newRoute: SavedRoute = {
        id: `ruta-${Date.now()}`,
        title: cleanTitle,
        dayName,
        placeIds,
        completedStopsCount: 0,
        status: 'guardada',
        createdAt: new Date().toISOString(),
      };
      return [newRoute, ...prev];
    });
    setRouteTitle(cleanTitle);
    setToastMessage(`Ruta «${cleanTitle}» guardada en Mis rutas.`);
  };

  const handleStartActiveRoute = (
    title: string,
    dayName: string,
    placeIds: string[]
  ) => {
    const cleanTitle =
      title.trim() || `${dayName} · Ruta por ${activeCity} (${placeIds.length})`;
    setSavedRoutes((prev) => {
      const demoted = prev.map((r) =>
        r.status === 'en-curso' ? { ...r, status: 'guardada' as const } : r
      );
      const matchIdx = demoted.findIndex(
        (r) =>
          r.title.toLowerCase() === cleanTitle.toLowerCase() ||
          r.placeIds.join(',') === placeIds.join(',')
      );
      if (matchIdx !== -1) {
        const current = demoted[matchIdx];
        const updatedRoute: SavedRoute = {
          ...current,
          title: cleanTitle,
          dayName,
          placeIds,
          status: 'en-curso',
        };
        const rest = demoted.filter((_, i) => i !== matchIdx);
        return [updatedRoute, ...rest];
      }
      const newActive: SavedRoute = {
        id: `ruta-${Date.now()}`,
        title: cleanTitle,
        dayName,
        placeIds,
        completedStopsCount: 0,
        status: 'en-curso',
        createdAt: new Date().toISOString(),
      };
      return [newActive, ...demoted];
    });

    setSelectedPlaceIds(placeIds);
    setRouteTitle(cleanTitle);
    setActiveStopIndex(0);
    const firstPlace =
      allPlaces.find((p) => p.id === placeIds[0]) ||
      currentCityPlaces[0] ||
      null;
    setActivePlace(firstPlace);
    setScreen('2.1-active-route');
  };

  const handleDeleteSavedRoute = (routeId: string) => {
    setSavedRoutes((prev) => prev.filter((r) => r.id !== routeId));
    setToastMessage('Ruta eliminada de Mis rutas.');
  };

  const handleSwapStops = (indexA: number, indexB: number) => {
    setSelectedPlaceIds((prev) => {
      const base = [...prev];
      if (
        indexA < 0 ||
        indexB < 0 ||
        indexA >= base.length ||
        indexB >= base.length
      ) {
        return base;
      }
      const temp = base[indexA];
      base[indexA] = base[indexB];
      base[indexB] = temp;
      return base;
    });
    setToastMessage('Orden de paradas actualizado.');
  };

  const handleSelectSavedRoute = (route: SavedRoute) => {
    setSelectedPlaceIds(route.placeIds);
    setRouteDayLabel(route.dayName);
    setRouteTitle(route.title);
    setActiveStopIndex(
      Math.min(route.completedStopsCount, Math.max(0, route.placeIds.length - 1))
    );
    if (route.status === 'completada') {
      setScreen('2.6-route-completed');
    } else {
      setScreen('1.3-itinerary');
    }
  };

  const handleOpenPlaceDetail = (place: Place) => {
    setActivePlace(place);
    setScreen('2.5-place-detail');
  };

  const handleMarkPlaceVisited = (
    placeId: string,
    nextStopIdx: number,
    isCompleted: boolean
  ) => {
    setVisitedPlaceIds((prev) =>
      prev.includes(placeId) ? prev : [...prev, placeId]
    );
    setSavedRoutes((prev) =>
      prev.map((r) => {
        if (r.status !== 'en-curso') return r;
        return {
          ...r,
          completedStopsCount: nextStopIdx,
          status: isCompleted ? 'completada' : 'en-curso',
        };
      })
    );
  };

  const handleSelectTab = (
    tab: 'inicio' | 'itinerario' | 'crear' | 'camara' | 'perfil'
  ) => {
    switch (tab) {
      case 'inicio':
        setScreen('1.0-home');
        break;
      case 'itinerario':
        setScreen('1.3-itinerary');
        break;
      case 'crear':
        setScreen('1.1-create-route');
        break;
      case 'camara':
        setScreen('3.0-camera-scan');
        break;
      case 'perfil':
        setScreen('4.0-profile');
        break;
    }
  };

  const activeBottomTab = getActiveTabForScreen(screen);

  return (
    <APIProvider
      apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''}
      language="es"
    >
      <GooglePlacesController
        activeCityQuery={activeCity}
        exploreCoordsRequest={exploreCoordsRequest}
        worldSearchRequest={worldSearchRequest}
        offlineMode={offlineMode}
        onPlacesDiscovered={handlePlacesDiscovered}
        onSinglePlaceFound={handleSinglePlaceFound}
        onSearchStatusChange={setIsLoadingGooglePlaces}
        onSearchNoResults={() => setScreen('1.2-search-no-results')}
      />

      {quotaExceeded && (
        <div
          role="alert"
          className="sticky top-0 z-50 flex items-center justify-between gap-3 bg-amber-50 border-b border-amber-300 px-4 py-2.5 text-sm text-amber-900"
        >
          <span>
            <strong>Google Maps free key quota reached.</strong> Provide your
            own API key in AI Studio Secrets (
            <code>VITE_GOOGLE_MAPS_API_KEY</code>) or attach a billing account
            to your Google Cloud project.
          </span>
          <button
            type="button"
            onClick={() => setQuotaExceeded(false)}
            className="text-amber-700 hover:text-amber-950 font-medium"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="min-h-screen w-full bg-[#DFECE4] dark:bg-[#0B1712] text-[#0F241C] dark:text-white flex flex-col lg:flex-row items-center justify-center lg:gap-10 p-0 sm:p-4 lg:p-6 transition-colors">
        {/* Main Mobile Phone Frame (Light & Dark Mode) */}
        <main
          aria-label="Aplicación móvil Pilis"
          className="w-full sm:w-[390px] h-screen sm:h-[844px] sm:rounded-[44px] bg-gradient-to-b from-[#F4FAF6] via-[#EDF6F0] to-[#E3F0E8] dark:from-[#152B22] dark:via-[#12241C] dark:to-[#0E1C16] sm:border-[5px] sm:border-[#BDD4C7] dark:sm:border-[#243E33] shadow-[0_24px_70px_rgba(15,36,28,0.16)] dark:shadow-[0_24px_70px_rgba(0,0,0,0.55)] flex flex-col overflow-hidden relative shrink-0 transition-colors"
        >
          <StatusBar />

          {/* Toast Notification Overlay */}
          {toastMessage && (
            <div
              role="status"
              className="absolute bottom-[74px] left-4 right-4 z-[600] px-3.5 py-2.5 rounded-[12px] bg-white/95 dark:bg-[#173026]/95 backdrop-blur-xs border border-[#1E8E54] dark:border-[#5BE39B] text-[#0F241C] dark:text-white text-[12.5px] font-semibold shadow-lg flex items-center justify-between"
            >
              <span>{toastMessage}</span>
              <button
                type="button"
                onClick={() => setToastMessage(null)}
                className="ml-2 text-[#15804A] dark:text-[#5BE39B] font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {/* Screen Content Router */}
          {(screen === '0.1-welcome' ||
            screen === '0.2-register' ||
            screen === '0.3-login' ||
            screen === '0.4-onboarding-interests' ||
            screen === '0.5-onboarding-location') && (
            <OnboardingScreens
              screen={screen}
              onNavigate={setScreen}
              onRegisterNewUser={handleRegisterNewUser}
              onLoginUser={handleLoginUser}
              interests={interests}
              onToggleInterest={handleToggleInterest}
              infoLength={infoLength}
              setInfoLength={setInfoLength}
              setLocationPermission={setLocationPermission}
              onShowToast={setToastMessage}
            />
          )}

          {(screen === '1.0-home' ||
            screen === '1.1-create-route' ||
            screen === '1.2-search-no-results' ||
            screen === '1.3-itinerary' ||
            screen === '1.4-route-too-long') && (
            <HomeAndRouteScreens
              screen={screen}
              onNavigate={setScreen}
              userName={userName}
              interests={interests}
              allPlaces={allPlaces}
              currentCityPlaces={currentCityPlaces}
              activeCity={activeCity}
              mapCenter={mapCenter}
              isLoadingGooglePlaces={isLoadingGooglePlaces}
              onSelectWorldCity={handleSelectWorldCity}
              onTriggerWorldSearch={handleTriggerWorldSearch}
              onExploreMapArea={handleExploreMapArea}
              onAddCustomPlace={handleAddCustomPlace}
              selectedPlaceIds={selectedPlaceIds}
              onTogglePlaceId={handleTogglePlaceId}
              onSetSelectedPlaceIds={setSelectedPlaceIds}
              onSwapStops={handleSwapStops}
              savedRoutes={savedRoutes}
              onSelectSavedRoute={handleSelectSavedRoute}
              onSaveNewRoute={handleSaveNewRoute}
              onStartActiveRoute={handleStartActiveRoute}
              onDeleteSavedRoute={handleDeleteSavedRoute}
              onStartNewRouteFromZero={handleStartNewRouteFromZero}
              onOpenPlaceDetail={handleOpenPlaceDetail}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              routeDayLabel={routeDayLabel}
              setRouteDayLabel={setRouteDayLabel}
              routeTitle={routeTitle}
              setRouteTitle={setRouteTitle}
              offlineMode={offlineMode}
              isDarkMode={isDarkMode}
              onShowToast={setToastMessage}
            />
          )}

          {(screen === '2.1-active-route' ||
            screen === '2.2-no-location-offline' ||
            screen === '2.3-summary-verified' ||
            screen === '2.4-summary-unverified' ||
            screen === '2.5-place-detail' ||
            screen === '2.6-route-completed') && (
            <ActiveRouteScreens
              screen={screen}
              onNavigate={setScreen}
              allPlaces={allPlaces}
              selectedPlaceIds={selectedPlaceIds}
              onTogglePlaceId={handleTogglePlaceId}
              activeStopIndex={activeStopIndex}
              setActiveStopIndex={setActiveStopIndex}
              activePlace={activePlace}
              setActivePlace={setActivePlace}
              onMarkPlaceVisited={handleMarkPlaceVisited}
              locationPermission={locationPermission}
              setLocationPermission={setLocationPermission}
              offlineMode={offlineMode}
              isDarkMode={isDarkMode}
              infoLength={infoLength}
              onShowToast={setToastMessage}
            />
          )}

          {(screen === '3.0-camera-scan' ||
            screen === '3.1-camera-identifying' ||
            screen === '3.2-camera-error' ||
            screen === '4.0-profile' ||
            screen === '4.1-preferences' ||
            screen === '4.2-history' ||
            screen === '4.3-permissions') && (
            <CameraAndProfileScreens
              screen={screen}
              onNavigate={setScreen}
              userName={userName}
              userEmail={userEmail}
              onLogout={handleLogout}
              interests={interests}
              onToggleInterest={handleToggleInterest}
              infoLength={infoLength}
              setInfoLength={setInfoLength}
              visitedPlaceIds={visitedPlaceIds}
              savedRoutes={savedRoutes}
              allPlaces={allPlaces}
              locationPermission={locationPermission}
              setLocationPermission={setLocationPermission}
              offlineMode={offlineMode}
              setOfflineMode={setOfflineMode}
              isDarkMode={isDarkMode}
              setIsDarkMode={setIsDarkMode}
              selectedPlaceIds={selectedPlaceIds}
              onTogglePlaceId={handleTogglePlaceId}
              onOpenPlaceDetail={handleOpenPlaceDetail}
              onShowToast={setToastMessage}
            />
          )}

          {/* Bottom 5-Tab Navigation Bar when applicable */}
          {activeBottomTab && (
            <BottomTabBar
              activeTab={activeBottomTab}
              onSelectTab={handleSelectTab}
            />
          )}
        </main>

        {/* Desktop Companion Screen Explorer (visible on large screens >= 1024px) */}
        <aside
          aria-label="Explorador de pantallas del diseño Figma"
          className="hidden lg:flex flex-col w-[340px] max-h-[844px] rounded-[24px] bg-white dark:bg-[#14271F] border border-[#CBE0D4] dark:border-[#2B483B] p-5 overflow-y-auto no-scrollbar shrink-0 shadow-sm transition-colors"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#DFECE4] dark:border-[#254034]">
            <div>
              <h2 className="text-[17px] font-extrabold text-[#0F241C] dark:text-white tracking-tight">
                Pilis · App Completa
              </h2>
              <p className="text-[12px] text-[#4E6E61] dark:text-[#9AB1A7] mt-0.5">
                Google Maps Mundial · Madrid · Offline
              </p>
            </div>
            <span className="text-[12px] font-bold text-[#15804A] dark:text-[#5BE39B] tabular-nums">
              {SCREEN_CATALOG.findIndex((s) => s.id === screen) + 1} / 23
            </span>
          </div>

          {/* Quick Market Actions: Ruta desde 0 & Toggle Mapa Offline */}
          <div className="mt-3 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={handleStartNewRouteFromZero}
              className="py-1.5 px-2.5 rounded-[10px] bg-[#5BE39B] hover:bg-[#4CD48C] text-[#0B1F17] text-[11.5px] font-extrabold flex items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <span>✨ Ruta desde 0</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOfflineMode((prev) => {
                  const next = !prev;
                  setToastMessage(
                    next
                      ? 'Modo sin cobertura activado (Mapa Offline).'
                      : 'Modo online restablecido (Google Maps).'
                  );
                  return next;
                });
              }}
              className={`py-1.5 px-2.5 rounded-[10px] text-[11.5px] font-extrabold flex items-center justify-center gap-1 border transition-colors cursor-pointer ${
                offlineMode
                  ? 'bg-[#FFF3D6] dark:bg-[#3A2E14] border-[#F59E0B] text-[#9A6700] dark:text-[#FCD34D]'
                  : 'bg-[#EBF4EE] dark:bg-[#1D352B] border-[#CBE0D4] dark:border-[#345949] text-[#0F241C] dark:text-white'
              }`}
            >
              <span>{offlineMode ? '📡 Offline ON' : '🌍 Google Maps'}</span>
            </button>
          </div>

          <div className="mt-3.5 flex flex-col gap-3">
            {['Acceso', 'Rutas', 'En ruta', 'Cámara IA', 'Perfil'].map(
              (sectionName) => {
                const items = SCREEN_CATALOG.filter(
                  (s) => s.section === sectionName
                );
                return (
                  <div key={sectionName}>
                    <p className="text-[11.5px] font-bold text-[#5E7D70] dark:text-[#8CA399] mb-1.5">
                      {sectionName}
                    </p>
                    <div className="flex flex-col gap-1">
                      {items.map((item) => {
                        const active = screen === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setScreen(item.id)}
                            className={`w-full px-3 py-1.5 rounded-[10px] text-left text-[12.5px] flex items-center justify-between transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#5BE39B] text-[#0B1F17] font-bold'
                                : 'text-[#2B473C] dark:text-[#D5E3DC] hover:bg-[#E8F4EE] dark:hover:bg-[#1E382E] font-medium'
                            }`}
                          >
                            <span className="truncate">{item.title}</span>
                            {item.code && (
                              <span
                                className={`text-[11px] tabular-nums ml-2 shrink-0 ${
                                  active
                                    ? 'text-[#0B1F17]/80'
                                    : 'text-[#5E7D70] dark:text-[#8CA399]'
                                }`}
                              >
                                {item.code}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              }
            )}
          </div>
        </aside>
      </div>
    </APIProvider>
  );
}

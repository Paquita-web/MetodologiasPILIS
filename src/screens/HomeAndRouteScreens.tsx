import React, { useState } from 'react';
import {
  ALL_INTERESTS,
  InterestCategory,
  Place,
  SavedRoute,
  ScreenId,
} from '../data/places';
import {
  calculateRouteMetrics,
  formatDurationSpanish,
  getNearbySuggestions,
  searchPlacesWithSuggestion,
} from '../utils/routeLogic';
import { FoldedMapIcon, PlaceIllustration } from '../components/PlaceIllustration';
import {
  MADRID_CENTER,
  MapMarkerConfig,
  OpenStreetMapView,
  useGooglePlacesAutocomplete,
} from '../components/OpenStreetMapView';

const POPULAR_WORLD_CITIES = [
  'Madrid',
  'París',
  'Roma',
  'Londres',
  'Tokio',
  'Nueva York',
  'Barcelona',
];

interface HomeAndRouteProps {
  screen: ScreenId;
  onNavigate: (target: ScreenId) => void;
  userName: string;
  interests: InterestCategory[];
  allPlaces: Place[];
  currentCityPlaces: Place[];
  activeCity: string;
  mapCenter: [number, number];
  isLoadingGooglePlaces: boolean;
  onSelectWorldCity: (cityName: string) => void;
  onTriggerWorldSearch: (query: string) => void;
  onExploreMapArea: (lat: number, lng: number) => void;
  onAddCustomPlace: (place: Place, alsoSelect?: boolean) => void;
  selectedPlaceIds: string[];
  onTogglePlaceId: (placeId: string) => void;
  onSetSelectedPlaceIds: (ids: string[]) => void;
  onSwapStops: (indexA: number, indexB: number) => void;
  savedRoutes: SavedRoute[];
  onSaveNewRoute: (title: string, dayName: string, placeIds: string[]) => void;
  onStartActiveRoute: (title: string, dayName: string, placeIds: string[]) => void;
  onDeleteSavedRoute: (routeId: string) => void;
  onSelectSavedRoute: (route: SavedRoute) => void;
  onStartNewRouteFromZero: () => void;
  onOpenPlaceDetail: (place: Place) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  routeTitle: string;
  setRouteTitle: (title: string) => void;
  routeDayLabel: string;
  setRouteDayLabel: (day: string) => void;
  offlineMode: boolean;
  isDarkMode: boolean;
  onShowToast: (msg: string) => void;
}

export function HomeAndRouteScreens({
  screen,
  onNavigate,
  userName,
  interests,
  allPlaces,
  currentCityPlaces,
  activeCity,
  mapCenter,
  isLoadingGooglePlaces,
  onSelectWorldCity,
  onTriggerWorldSearch,
  onExploreMapArea,
  onAddCustomPlace,
  selectedPlaceIds,
  onTogglePlaceId,
  onSetSelectedPlaceIds,
  onSwapStops,
  savedRoutes,
  onSaveNewRoute,
  onStartActiveRoute,
  onDeleteSavedRoute,
  onSelectSavedRoute,
  onStartNewRouteFromZero,
  onOpenPlaceDetail,
  searchQuery,
  setSearchQuery,
  routeTitle,
  setRouteTitle,
  routeDayLabel,
  setRouteDayLabel,
  offlineMode,
  isDarkMode,
  onShowToast,
}: HomeAndRouteProps) {
  const [isEditingItinerary, setIsEditingItinerary] = useState(false);
  const [showCustomStopModal, setShowCustomStopModal] = useState(false);
  const [customStopName, setCustomStopName] = useState('');
  const [customStopCategory, setCustomStopCategory] =
    useState<InterestCategory>('Arquitectura');
  const [customStopDuration, setCustomStopDuration] = useState(45);
  const [customStopLat, setCustomStopLat] = useState(MADRID_CENTER[0]);
  const [customStopLng, setCustomStopLng] = useState(MADRID_CENTER[1]);
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>(
    {}
  );

  const {
    suggestions: autocompleteSuggestions,
    clearSuggestions: clearAutocomplete,
  } = useGooglePlacesAutocomplete(
    screen === '1.1-create-route' ? searchQuery : '',
    offlineMode
  );

  const placesForSuggestions =
    currentCityPlaces.length > 0 ? currentCityPlaces : allPlaces;

  // 1.0 - Inicio (frame-111-2)
  if (screen === '1.0-home') {
    const firstName = userName.trim().split(' ')[0];
    const activeInProgressRoute = savedRoutes.find(
      (r) => r.status === 'en-curso'
    );
    const totalActiveStops = activeInProgressRoute
      ? Math.max(1, activeInProgressRoute.placeIds.length)
      : 1;
    const completedActiveStops = activeInProgressRoute
      ? Math.min(activeInProgressRoute.completedStopsCount, totalActiveStops)
      : 0;
    const activeProgressPct = Math.max(
      12,
      Math.round((completedActiveStops / totalActiveStops) * 100)
    );

    const homeSuggestions = getNearbySuggestions(
      selectedPlaceIds,
      interests,
      placesForSuggestions
    ).slice(0, 5);

    return (
      <div className="flex-1 flex flex-col justify-between px-5 pt-3 pb-4 overflow-y-auto no-scrollbar">
        <div>
          <h1 className="text-[28px] font-extrabold text-[#0F241C] dark:text-white tracking-tight leading-tight">
            {firstName ? `Hola, ${firstName}` : 'Hola'}
          </h1>
          <p className="text-[14.5px] text-[#3E5C50] dark:text-[#C8D8D0] mt-0.5">
            ¿Qué te apetece descubrir hoy?
          </p>

          {/* Ruta en curso card */}
          {activeInProgressRoute && (
            <div className="w-full rounded-[18px] bg-white dark:bg-[#1F3D31] border border-[#CBE0D4] dark:border-[#3B6252] p-4 mt-4 shadow-xs dark:shadow-none">
              <div className="flex items-center justify-between text-[13.5px]">
                <div>
                  <span className="font-bold text-[#0F241C] dark:text-white">
                    Ruta en curso
                  </span>
                  <span className="text-[#4A6B5D] dark:text-[#B5C8BF]">
                    {' '}
                    · {activeInProgressRoute.title}
                  </span>
                </div>
                <span className="font-semibold text-[#15804A] dark:text-[#5BE39B] text-[12.5px] tabular-nums">
                  {completedActiveStops} de {activeInProgressRoute.placeIds.length} paradas
                </span>
              </div>

              <div className="w-full h-2.5 rounded-full bg-[#DCECE3] dark:bg-[#2E4D40] mt-2.5 overflow-hidden">
                <div
                  style={{ width: `${activeProgressPct}%` }}
                  className="h-full rounded-full bg-[#5BE39B] transition-all"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  onSetSelectedPlaceIds(activeInProgressRoute.placeIds);
                  setRouteTitle(activeInProgressRoute.title);
                  setRouteDayLabel(activeInProgressRoute.dayName);
                  onNavigate('2.1-active-route');
                }}
                className="w-full mt-3.5 py-3 rounded-[12px] bg-[#F1E7DF] hover:bg-[#E7D8CC] text-[#111F19] font-bold text-[15px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-[#DECFC2] dark:border-transparent"
              >
                <span>Continuar ruta →</span>
              </button>
            </div>
          )}

          {/* Mis rutas */}
          <h2 className="text-[17px] font-bold text-[#0F241C] dark:text-white mt-4 mb-2">
            Mis rutas
          </h2>

          {savedRoutes.length === 0 ? (
            <div className="w-full rounded-[18px] bg-white dark:bg-[#1F3D31] border border-dashed border-[#96C7AE] dark:border-[#3B6252] p-4 text-center shadow-xs dark:shadow-none">
              <p className="text-[14px] font-bold text-[#0F241C] dark:text-white">
                Todavía no tienes rutas guardadas
              </p>
              <p className="text-[12.5px] text-[#4E6E61] dark:text-[#B5C8BF] mt-1 leading-snug">
                Pulsa «Crear ruta» abajo para elegir tus sitios en el mapa y
                ordenarlos por cercanía.
              </p>
            </div>
          ) : (
            <div className="w-full rounded-[18px] bg-white dark:bg-[#1F3D31] border border-[#CBE0D4] dark:border-[#3B6252] divide-y divide-[#DFECE4] dark:divide-[#2D4D40] overflow-hidden shadow-xs dark:shadow-none">
              {savedRoutes.map((route) => {
                const isCompleted = route.status === 'completada';
                const isEnCurso = route.status === 'en-curso';
                return (
                  <button
                    key={route.id}
                    type="button"
                    onClick={() => onSelectSavedRoute(route)}
                    className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#EDF7F1] dark:hover:bg-[#264A3C] transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-[9px] flex items-center justify-center shrink-0 ${
                          isCompleted
                            ? 'bg-[#D9F3E5] dark:bg-[#25543E] text-[#15804A] dark:text-[#5BE39B]'
                            : 'bg-[#E5F0EA] dark:bg-[#264639]'
                        }`}
                      >
                        {isCompleted ? (
                          <span className="text-[14px] font-bold">✓</span>
                        ) : (
                          <FoldedMapIcon size="sm" />
                        )}
                      </div>
                      <div className="text-[14px] truncate">
                        <span className="font-bold text-[#0F241C] dark:text-white">
                          {route.title}
                        </span>
                        <span className="text-[#4A6B5D] dark:text-[#B5C8BF]">
                          {' '}
                          · {route.placeIds.length} sitios ·{' '}
                        </span>
                        <span
                          className={
                            isCompleted
                              ? 'text-[#15804A] dark:text-[#5BE39B] font-semibold'
                              : isEnCurso
                                ? 'text-[#1E8E54] dark:text-[#5BE39B] font-semibold'
                                : 'text-[#A0613A] dark:text-[#E5B89B] font-semibold'
                          }
                        >
                          {isEnCurso ? 'en curso' : route.status}
                        </span>
                      </div>
                    </div>

                    <span className="text-[#5E7D70] dark:text-[#9AB2A7] text-[16px] font-bold ml-2">
                      ›
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Para ti cerca */}
          <div className="flex items-center justify-between mt-4 mb-2">
            <h2 className="text-[16px] font-bold text-[#0F241C] dark:text-white">
              Para ti cerca · {activeCity}
            </h2>
            {isLoadingGooglePlaces && (
              <span className="text-[11.5px] font-semibold text-[#15804A] dark:text-[#5BE39B]">
                Cargando...
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {homeSuggestions.map((place) => (
              <button
                key={place.id}
                type="button"
                onClick={() => onOpenPlaceDetail(place)}
                className="px-3.5 py-2 rounded-full bg-[#F1E7DF] hover:bg-[#E5D6C9] border border-[#DECFC2] dark:border-transparent text-[#111F19] font-semibold text-[13px] transition-colors cursor-pointer"
              >
                {place.name}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('1.1-create-route')}
          className="w-full mt-4 py-3.5 rounded-[14px] bg-[#5BE39B] hover:bg-[#4CD48C] text-[#0B1F17] font-bold text-[16px] transition-colors cursor-pointer shrink-0"
        >
          Crear ruta
        </button>
      </div>
    );
  }

  // 1.1 - Nueva ruta / Crear ruta (frame-112-2)
  if (screen === '1.1-create-route') {
    const addedPlaces = selectedPlaceIds
      .map((id) => allPlaces.find((p) => p.id === id))
      .filter((p): p is Place => Boolean(p));

    const suggestions = getNearbySuggestions(
      selectedPlaceIds,
      interests,
      placesForSuggestions
    ).slice(0, 6);

    const handleSearchSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      const q = searchQuery.trim();
      if (!q) return;
      clearAutocomplete();

      const localResult = searchPlacesWithSuggestion(q, placesForSuggestions);
      if (localResult.exactMatches.length === 1) {
        const match = localResult.exactMatches[0];
        if (!selectedPlaceIds.includes(match.id)) {
          onTogglePlaceId(match.id);
        }
        setSearchQuery('');
        onShowToast(`Añadido: ${match.name}`);
        return;
      }

      if (!offlineMode) {
        onTriggerWorldSearch(q);
        setSearchQuery('');
        return;
      }

      onNavigate('1.2-search-no-results');
    };

    const handleMapClickCreatePlace = (lat: number, lng: number) => {
      setCustomStopLat(lat);
      setCustomStopLng(lng);
      setCustomStopName(
        `Destino en ${activeCity} (${lat.toFixed(3)}, ${lng.toFixed(3)})`
      );
      setShowCustomStopModal(true);
    };

    const handleConfirmCustomStop = (e: React.FormEvent) => {
      e.preventDefault();
      const finalName = customStopName.trim() || 'Parada personalizada';
      const newPlace: Place = {
        id: `custom-${Date.now()}`,
        name: finalName,
        category: customStopCategory,
        subtitle: `${customStopCategory} · Pin en Google Maps (${customStopLat.toFixed(
          4
        )}, ${customStopLng.toFixed(4)})`,
        durationMinutes: customStopDuration,
        durationLabel: formatDurationSpanish(customStopDuration),
        lat: customStopLat,
        lng: customStopLng,
        mapPosition: { x: 50, y: 50 },
        activeMapPosition: { x: 50, y: 50 },
        verified: true,
        sourceLabel: 'Fuente: Ubicación en Google Maps ↗',
        fullSourceLabel: 'Punto seleccionado en Google Maps',
        sourceUrl: `https://www.google.com/maps/search/?api=1&query=${customStopLat},${customStopLng}`,
        walkingDirectionHint: `Camina hacia ${finalName} siguiendo el mapa GPS`,
        walkingMinutesFromPrev: 10,
        bullets: [
          `Parada personalizada creada en el mapa: ${finalName}.`,
          `Tiempo estimado de visita asignado: ${formatDurationSpanish(
            customStopDuration
          )}.`,
          'Guardada en tu ruta y disponible en modo sin conexión.',
        ],
        tabs: {
          historia: [
            `${finalName} forma parte de tu itinerario personalizado en ${activeCity}.`,
          ],
          arquitectura: [
            `Categoría seleccionada: ${customStopCategory}. Coordenadas: ${customStopLat.toFixed(
              4
            )}° N, ${customStopLng.toFixed(4)}° E.`,
          ],
          curiosidades: [
            'Puedes reordenar esta parada o combinarla con cualquier destino de Google Maps.',
          ],
        },
        audioScript: `Parada personalizada: ${finalName}. Tiempo estimado de visita: ${formatDurationSpanish(
          customStopDuration
        )}.`,
        illustrationType: 'palau-guell',
        isCustom: true,
      };

      onAddCustomPlace(newPlace, true);
      setShowCustomStopModal(false);
      setCustomStopName('');
      onShowToast(`«${finalName}» añadido a tu ruta.`);
    };

    const handleOptimizeRoute = () => {
      if (selectedPlaceIds.length < 2) {
        onShowToast('Añade al menos 2 sitios para crear la ruta.');
        return;
      }
      const metrics = calculateRouteMetrics(
        selectedPlaceIds,
        '10:00',
        allPlaces
      );
      if (metrics.isTooLong) {
        onNavigate('1.4-route-too-long');
      } else {
        onSetSelectedPlaceIds(metrics.stops.map((s) => s.place.id));
        onNavigate('1.3-itinerary');
      }
    };

    const unselectedPinIds = suggestions.slice(0, 8).map((s) => s.id);
    const mapVisiblePlaces = [
      ...addedPlaces,
      ...placesForSuggestions.filter(
        (p) =>
          !selectedPlaceIds.includes(p.id) && unselectedPinIds.includes(p.id)
      ),
    ];

    const mapMarkers: MapMarkerConfig[] = mapVisiblePlaces.map((p) => {
      const isSelected = selectedPlaceIds.includes(p.id);
      return {
        place: p,
        label: isSelected ? `✓ ${p.name}` : `+ ${p.name}`,
        variant: isSelected ? 'selected' : 'unselected',
      };
    });

    const selectedPolyline: [number, number][] = addedPlaces.map((p) => [
      p.lat,
      p.lng,
    ]);

    return (
      <div className="flex-1 flex flex-col justify-between px-5 pt-2 pb-4 overflow-y-auto no-scrollbar relative">
        <div>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onNavigate('1.0-home')}
              className="px-3.5 py-1.5 rounded-[11px] bg-white dark:bg-[#213E32] border border-[#BFD6C8] dark:border-[#426657] text-[#0F241C] dark:text-white font-bold text-[15px] flex items-center gap-1.5 hover:bg-[#E3F2EA] dark:hover:bg-[#294B3D] transition-colors cursor-pointer shrink-0"
            >
              <span>← Nueva ruta</span>
            </button>

            {selectedPlaceIds.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onStartNewRouteFromZero();
                  onShowToast('Sitios vaciados.');
                }}
                className="text-[12.5px] font-semibold text-[#3E5C50] dark:text-[#B5C8BF] hover:text-[#15804A] dark:hover:text-[#5BE39B] underline underline-offset-4 cursor-pointer"
              >
                Vaciar
              </button>
            )}
          </div>

          {/* Single unified Search Bar (cities or monuments worldwide) */}
          <div className="relative mt-2.5">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center">
              <span
                className="absolute left-3.5 text-[14px] pointer-events-none"
                aria-hidden="true"
              >
                🔍
              </span>
              <input
                type="text"
                aria-label="Busca un sitio para añadir"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Busca un sitio o ciudad (ej. Prado, Roma, Tokio)..."
                className="w-full pl-9 pr-14 py-2.5 rounded-[12px] bg-white dark:bg-[#173026] border border-[#B5D1C1] dark:border-[#396253] text-[#0F241C] dark:text-white text-[13.5px] placeholder-[#6E8D80] dark:placeholder-[#89A297] focus:outline-none focus:border-[#249A5E] dark:focus:border-[#5BE39B]"
              />
              {searchQuery.trim() && (
                <button
                  type="submit"
                  className="absolute right-2 px-2.5 py-1 rounded-[8px] bg-[#5BE39B] text-[#0B1F17] font-bold text-[11.5px] cursor-pointer"
                >
                  Ir
                </button>
              )}
            </form>

            {/* Live Google Maps Autocomplete Suggestions Dropdown */}
            {autocompleteSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 z-[400] rounded-[12px] bg-white dark:bg-[#173026] border border-[#96C7AE] dark:border-[#3E6F5C] shadow-lg divide-y divide-[#E4F0E9] dark:divide-[#2A4A3D] overflow-hidden">
                {autocompleteSuggestions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      clearAutocomplete();
                      setSearchQuery('');
                      onTriggerWorldSearch(item.fullText);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-[#EDF7F1] dark:hover:bg-[#224436] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-bold text-[#0F241C] dark:text-white truncate">
                        📍 {item.mainText}
                      </p>
                      {item.secondaryText && (
                        <p className="text-[11px] text-[#4E6E61] dark:text-[#A9C0B5] truncate">
                          {item.secondaryText}
                        </p>
                      )}
                    </div>
                    <span className="text-[11px] font-bold text-[#15804A] dark:text-[#5BE39B] shrink-0">
                      Añadir ↗
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quick World Cities Strip (1-click city switch, starts in Madrid) */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar mt-2 pb-0.5">
            {POPULAR_WORLD_CITIES.map((city) => {
              const isCurrent =
                activeCity.toLowerCase() === city.toLowerCase();
              return (
                <button
                  key={city}
                  type="button"
                  onClick={() => onSelectWorldCity(city)}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-colors cursor-pointer shrink-0 ${
                    isCurrent
                      ? 'bg-[#15804A] dark:bg-[#5BE39B] text-white dark:text-[#0B1F17]'
                      : 'bg-white dark:bg-[#1A3329] border border-[#B5D1C1] dark:border-[#396253] text-[#0F241C] dark:text-white hover:border-[#15804A] dark:hover:border-[#5BE39B]'
                  }`}
                >
                  {city}
                </button>
              );
            })}
          </div>

          {/* Interactive Google Maps starting in Madrid */}
          <div className="mt-2">
            <OpenStreetMapView
              markers={mapMarkers}
              polylineCoords={selectedPolyline}
              center={mapCenter}
              zoom={13}
              offlineMode={offlineMode}
              isDarkMode={isDarkMode}
              heightClass="h-[195px]"
              activeCityLabel={activeCity}
              onMarkerClick={(place) => onTogglePlaceId(place.id)}
              onMapClickAddPlace={handleMapClickCreatePlace}
              onExploreAreaAtCenter={onExploreMapArea}
            />
          </div>

          {/* Modal when user taps a point on the map to create a custom stop */}
          {showCustomStopModal && (
            <div className="mt-2.5 p-3.5 rounded-[14px] bg-white dark:bg-[#1A3329] border-2 border-[#1E8E54] dark:border-[#5BE39B] shadow-md">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[13.5px] font-extrabold text-[#0F241C] dark:text-white">
                  📍 Nuevo destino en el mapa
                </span>
                <button
                  type="button"
                  onClick={() => setShowCustomStopModal(false)}
                  className="text-xs font-bold text-[#4E6E61] dark:text-[#A9C0B5] cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <form onSubmit={handleConfirmCustomStop} className="flex flex-col gap-2">
                <input
                  type="text"
                  value={customStopName}
                  onChange={(e) => setCustomStopName(e.target.value)}
                  placeholder="Nombre del sitio"
                  className="w-full px-3 py-2 rounded-[10px] bg-[#F4FAF6] dark:bg-[#12241C] border border-[#B5D1C1] dark:border-[#396253] text-[13px] text-[#0F241C] dark:text-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="w-full py-2 rounded-[10px] bg-[#5BE39B] text-[#0B1F17] font-bold text-[13px] cursor-pointer"
                >
                  Añadir a la ruta
                </button>
              </form>
            </div>
          )}

          {/* Sitios añadidos list */}
          <h2 className="text-[15px] font-bold text-[#0F241C] dark:text-white mt-3 mb-1.5">
            Sitios añadidos ({addedPlaces.length})
          </h2>

          {addedPlaces.length === 0 ? (
            <p className="text-[12.5px] text-[#4E6E61] dark:text-[#B5C8BF] py-1">
              Toca un marcador en el mapa o elige una sugerencia abajo.
            </p>
          ) : (
            <div className="divide-y divide-[#CBE0D4] dark:divide-[#2D4D40] border-b border-[#CBE0D4] dark:border-[#2D4D40]">
              {addedPlaces.map((place) => (
                <div
                  key={place.id}
                  className="py-1.5 flex items-center justify-between text-[13.5px]"
                >
                  <button
                    type="button"
                    onClick={() => onOpenPlaceDetail(place)}
                    className="flex items-center gap-2 min-w-0 text-left flex-1 cursor-pointer hover:text-[#15804A] dark:hover:text-[#5BE39B]"
                  >
                    <span
                      className="text-[#E83C67] text-[13px] shrink-0"
                      aria-hidden="true"
                    >
                      📍
                    </span>
                    <span className="font-semibold text-[#0F241C] dark:text-white truncate">
                      {place.name}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Quitar ${place.name}`}
                    onClick={() => onTogglePlaceId(place.id)}
                    className="w-6 h-6 rounded-md text-[#4E6E61] dark:text-[#9CB2A8] hover:text-[#0F241C] dark:hover:text-white hover:bg-[#DCECE3] dark:hover:bg-[#264A3C] flex items-center justify-center transition-colors cursor-pointer font-bold shrink-0"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Sugerencias según tus gustos */}
          <p className="text-[12.5px] text-[#3E5C50] dark:text-[#C8D8D0] font-semibold mt-2.5 mb-1.5">
            Sugerencias según tus gustos
          </p>

          <div className="flex flex-wrap gap-1.5">
            {suggestions.map((place) => (
              <button
                key={place.id}
                type="button"
                onClick={() => onTogglePlaceId(place.id)}
                className="px-3 py-1.5 rounded-full bg-white dark:bg-[#1A3329] border border-[#B5D1C1] dark:border-[#396253] hover:border-[#249A5E] dark:hover:border-[#5BE39B] text-[#0F241C] dark:text-white font-semibold text-[12.5px] transition-colors cursor-pointer"
              >
                + {place.name}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handleOptimizeRoute}
          className="w-full mt-3 py-3.5 rounded-[14px] bg-[#5BE39B] hover:bg-[#4CD48C] text-[#0B1F17] font-bold text-[16px] transition-colors cursor-pointer shrink-0"
        >
          Optimizar ruta
        </button>
      </div>
    );
  }

  // 1.2 - Búsqueda sin resultados / ¿Quizá quisiste decir? (frame-113-2)
  if (screen === '1.2-search-no-results') {
    const queryToShow = searchQuery.trim();
    const searchRes = searchPlacesWithSuggestion(queryToShow, allPlaces);
    const suggestedPlace = searchRes.didYouMean || allPlaces[0] || null;

    return (
      <div className="flex-1 flex flex-col justify-between px-5 pt-2 pb-6">
        <div className="flex-1 flex flex-col">
          <div>
            <button
              type="button"
              onClick={() => onNavigate('1.1-create-route')}
              className="px-3.5 py-1.5 rounded-[11px] bg-white dark:bg-[#213E32] border border-[#BFD6C8] dark:border-[#426657] text-[#0F241C] dark:text-white font-bold text-[15px] flex items-center gap-1.5 hover:bg-[#E3F2EA] dark:hover:bg-[#294B3D] transition-colors cursor-pointer"
            >
              <span>← Nueva ruta</span>
            </button>
          </div>

          <div className="mt-3">
            <input
              type="text"
              aria-label="Término buscado"
              value={searchQuery}
              placeholder="Escribe el nombre de un lugar..."
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-3 rounded-[12px] bg-white dark:bg-[#14231D] border border-[#B5D1C1] dark:border-[#3B5B4D] text-[#0F241C] dark:text-white text-[14.5px] focus:outline-none focus:border-[#249A5E] dark:focus:border-[#5BE39B]"
            />
          </div>

          {/* Empty state container */}
          <div className="flex-1 rounded-[18px] bg-white dark:bg-[#1F3D31] border border-[#CBE0D4] dark:border-[#385E4F] p-5 mt-3.5 flex flex-col justify-center shadow-xs dark:shadow-none">
            <div className="w-12 h-12 rounded-[14px] bg-[#E3F2EA] dark:bg-[#3C5249] flex items-center justify-center mx-auto mb-3.5">
              <span className="text-[22px]" aria-hidden="true">
                🔍
              </span>
            </div>

            <h1 className="text-[17px] font-extrabold text-[#0F241C] dark:text-white text-center">
              {queryToShow
                ? `No encontramos «${queryToShow}»`
                : 'No encontramos resultados'}
            </h1>
            <p className="text-[13.5px] text-[#3E5C50] dark:text-[#B7C9C0] text-center mt-1">
              Prueba con otro nombre o tócalo en el mapa.
            </p>

            {suggestedPlace && (
              <div className="mt-5">
                <p className="text-[12.5px] font-bold text-[#15804A] dark:text-[#5BE39B] mb-2">
                  ¿Quizá quisiste decir?
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (!selectedPlaceIds.includes(suggestedPlace.id)) {
                      onTogglePlaceId(suggestedPlace.id);
                    }
                    setSearchQuery('');
                    onNavigate('1.1-create-route');
                  }}
                  className="px-4 py-2 rounded-full bg-[#5BE39B] hover:bg-[#4CD48C] text-[#0B1F17] font-bold text-[14px] shadow-[0_0_16px_rgba(91,227,155,0.28)] transition-all cursor-pointer"
                >
                  {suggestedPlace.name}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                onNavigate('1.1-create-route');
              }}
              className="w-full mt-4 py-3 rounded-[12px] bg-[#EBF5EF] dark:bg-[#183127] border border-[#96C7AE] dark:border-[#3E765E] text-[#0F241C] dark:text-white font-bold text-[15px] hover:bg-[#DCECE3] dark:hover:bg-[#203F33] transition-colors cursor-pointer"
            >
              Buscar en el mapa
            </button>
          </div>
        </div>

        <div className="mt-3 text-center">
          <p className="text-[12.5px] font-bold text-[#8F532E] dark:text-[#F3DEC9] mb-2">
            Añade al menos 2 sitios para crear la ruta.
          </p>
          <button
            type="button"
            disabled
            className="w-full py-3.5 rounded-[14px] bg-[#C6DFD1] dark:bg-[#244D3B] text-[#4E6E61] dark:text-[#0D2018] font-bold text-[16px] opacity-80 cursor-not-allowed"
          >
            Optimizar ruta
          </button>
        </div>
      </div>
    );
  }

  // 1.3 - Tu día · Sábado (Itinerario ordenado) (frame-114-2)
  if (screen === '1.3-itinerary') {
    if (selectedPlaceIds.length === 0) {
      return (
        <div className="flex-1 flex flex-col justify-between px-5 pt-2 pb-4">
          <div>
            <button
              type="button"
              onClick={() => onNavigate('1.1-create-route')}
              className="px-3.5 py-1.5 rounded-[11px] bg-white dark:bg-[#213E32] border border-[#BFD6C8] dark:border-[#426657] text-[#0F241C] dark:text-white font-bold text-[15px] flex items-center gap-1.5 hover:bg-[#E3F2EA] dark:hover:bg-[#294B3D] transition-colors cursor-pointer"
            >
              <span>← Tu día · {routeDayLabel}</span>
            </button>
          </div>

          <div className="my-auto rounded-[18px] bg-white dark:bg-[#1F3D31] border border-dashed border-[#96C7AE] dark:border-[#3B6252] p-6 text-center shadow-xs dark:shadow-none">
            <div className="w-12 h-12 rounded-full bg-[#E3F2EA] dark:bg-[#274B3C] flex items-center justify-center mx-auto mb-3">
              <FoldedMapIcon size="sm" />
            </div>
            <h1 className="text-[17px] font-extrabold text-[#0F241C] dark:text-white">
              Tu itinerario está vacío
            </h1>
            <p className="text-[13.5px] text-[#4E6E61] dark:text-[#B5C8BF] mt-1.5 leading-snug">
              Añade al menos 2 destinos en el mapa para calcular los tiempos y
              ordenarlos por cercanía.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('1.1-create-route')}
              className="w-full mt-4 py-3 rounded-[12px] bg-[#5BE39B] hover:bg-[#4CD48C] text-[#0B1F17] font-bold text-[14.5px] transition-colors cursor-pointer"
            >
              Elegir destinos en el mapa →
            </button>
          </div>

          <div />
        </div>
      );
    }

    const metrics = calculateRouteMetrics(selectedPlaceIds, '10:00', allPlaces);

    return (
      <div className="flex-1 flex flex-col justify-between px-5 pt-2 pb-4 overflow-y-auto no-scrollbar">
        <div>
          {/* Top header */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigate('1.1-create-route')}
              className="px-3.5 py-1.5 rounded-[11px] bg-white dark:bg-[#213E32] border border-[#BFD6C8] dark:border-[#426657] text-[#0F241C] dark:text-white font-bold text-[15px] flex items-center gap-1.5 hover:bg-[#E3F2EA] dark:hover:bg-[#294B3D] transition-colors cursor-pointer"
            >
              <span>← Tu día · {routeDayLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsEditingItinerary(!isEditingItinerary)}
              className="text-[14px] font-semibold text-[#0F241C] dark:text-white underline underline-offset-4 hover:text-[#15804A] dark:hover:text-[#5BE39B] transition-colors cursor-pointer"
            >
              {isEditingItinerary ? 'Listo' : 'Editar'}
            </button>
          </div>

          {/* Metrics line */}
          <p className="text-[13.5px] font-bold text-[#0F241C] dark:text-white mt-3 tabular-nums">
            {metrics.totalPlaces} sitios · {metrics.totalDurationFormatted} ·{' '}
            {metrics.totalDistanceKmFormatted} a pie
          </p>

          {/* Ordenada por cercanía pill */}
          <div className="mt-2.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#5BE39B] text-[#0B1F17] font-bold text-[12px] shadow-[0_0_16px_rgba(91,227,155,0.22)]">
              <span className="w-3.5 h-3.5 rounded-[4px] bg-[#7CEBB0] flex items-center justify-center text-[#0B1F17] text-[10px]">
                ✓
              </span>
              <span>Ordenada por cercanía</span>
            </div>
          </div>

          {/* Timeline list */}
          <div className="mt-4 flex flex-col">
            {metrics.stops.map((stop, idx) => {
              const showPhoto =
                Boolean(stop.place.photoUrl) &&
                !failedThumbIds[stop.place.id] &&
                !offlineMode;
              return (
                <React.Fragment key={stop.place.id}>
                  <div className="flex items-start gap-3">
                    <span className="w-11 pt-3 text-[13px] font-semibold text-[#3E5C50] dark:text-[#DCE7E2] tabular-nums shrink-0">
                      {stop.arrivalTime}
                    </span>

                    <div className="flex-1 min-w-0 rounded-[16px] bg-white dark:bg-[#1F3D31] border border-[#CBE0D4] dark:border-[#3B6252] p-3 flex items-center justify-between gap-2.5 shadow-xs dark:shadow-none">
                      <button
                        type="button"
                        onClick={() => onOpenPlaceDetail(stop.place)}
                        className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer group"
                      >
                        {showPhoto ? (
                          <img
                            src={stop.place.photoUrl}
                            alt={stop.place.name}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedThumbIds((prev) => ({
                                ...prev,
                                [stop.place.id]: true,
                              }))
                            }
                            className="w-11 h-11 rounded-[12px] object-cover border border-[#CBE0D4] shrink-0"
                          />
                        ) : (
                          <PlaceIllustration
                            type={stop.place.illustrationType}
                            size="sm"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="text-[15px] font-extrabold text-[#0F241C] dark:text-white group-hover:text-[#15804A] dark:group-hover:text-[#5BE39B] transition-colors truncate">
                            {stop.index} · {stop.place.name}
                          </p>
                          <p className="text-[12.5px] text-[#4E6E61] dark:text-[#B8CAC2] mt-0.5 truncate">
                            {stop.place.durationLabel} · {stop.place.category}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        {isEditingItinerary && metrics.stops.length > 2 && (
                          <button
                            type="button"
                            aria-label={`Quitar ${stop.place.name}`}
                            onClick={() => onTogglePlaceId(stop.place.id)}
                            className="w-7 h-8 rounded-[9px] bg-[#FDECEC] dark:bg-[#3B2929] border border-[#E5A0A0] dark:border-[#6E4242] text-[#B83232] dark:text-[#F2A0A0] text-[12px] font-bold flex items-center justify-center cursor-pointer"
                          >
                            ✕
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={`Cambiar orden de ${stop.place.name}`}
                          onClick={() => {
                            const nextIdx = (idx + 1) % metrics.stops.length;
                            onSwapStops(idx, nextIdx);
                          }}
                          className="w-8 h-8 rounded-[9px] bg-[#EBF5EF] dark:bg-[#2A4C3E] border border-[#B5D1C1] dark:border-[#476F5E] hover:border-[#249A5E] dark:hover:border-[#5BE39B] text-[#0F241C] dark:text-white text-[13px] font-bold flex items-center justify-center transition-colors cursor-pointer"
                        >
                          ⇅
                        </button>
                      </div>
                    </div>
                  </div>

                  {stop.walkingMinutesToNext !== null && (
                    <div className="pl-14 py-1.5">
                      <span className="text-[12.5px] font-bold text-[#15804A] dark:text-[#5BE39B] tabular-nums">
                        ↓ {stop.walkingMinutesToNext} min a pie
                      </span>
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            const titleToStart =
              routeTitle.trim() || `Ruta del ${routeDayLabel}`;
            onStartActiveRoute(
              titleToStart,
              routeDayLabel,
              metrics.stops.map((s) => s.place.id)
            );
          }}
          className="w-full mt-4 py-3.5 rounded-[14px] bg-[#5BE39B] hover:bg-[#4CD48C] text-[#0B1F17] font-bold text-[16px] transition-colors cursor-pointer shrink-0"
        >
          Empezar ruta
        </button>
      </div>
    );
  }

  // 1.4 - Sobrecarga de ruta (frame-115-2)
  const overloadMetrics = calculateRouteMetrics(
    selectedPlaceIds,
    '10:00',
    allPlaces
  );
  const overloadPlaces = overloadMetrics.stops.map((s) => s.place);
  const overloadMarkers: MapMarkerConfig[] = overloadPlaces.map((p) => ({
    place: p,
    label: p.name,
    variant: 'selected',
  }));
  const countToMove = Math.min(2, Math.max(1, overloadPlaces.length - 2));

  return (
    <div className="flex-1 flex flex-col justify-between px-5 pt-2 pb-6 overflow-y-auto no-scrollbar">
      <div>
        <button
          type="button"
          onClick={() => onNavigate('1.1-create-route')}
          className="px-3.5 py-1.5 rounded-[11px] bg-white dark:bg-[#213E32] border border-[#BFD6C8] dark:border-[#426657] text-[#0F241C] dark:text-white font-bold text-[15px] flex items-center gap-1.5 hover:bg-[#E3F2EA] dark:hover:bg-[#294B3D] transition-colors cursor-pointer"
        >
          <span>← Tu día · {routeDayLabel}</span>
        </button>

        <p className="text-[13.5px] font-bold text-[#9C572C] dark:text-[#EDD8C4] mt-3 tabular-nums">
          {overloadMetrics.totalPlaces} sitios ·{' '}
          {overloadMetrics.totalDurationFormatted} ·{' '}
          {overloadMetrics.totalDistanceKmFormatted} a pie
        </p>

        {/* Map showing the user's selected stops */}
        <div className="mt-2.5">
          <OpenStreetMapView
            markers={overloadMarkers}
            polylineCoords={overloadPlaces.map((p) => [p.lat, p.lng])}
            center={mapCenter}
            activeCityLabel={activeCity}
            offlineMode={offlineMode}
            isDarkMode={isDarkMode}
            heightClass="h-[145px]"
          />
        </div>
      </div>

      {/* Warning Card */}
      <div className="flex-1 rounded-[18px] bg-white dark:bg-[#1F3D31] border border-[#CBE0D4] dark:border-[#385E4F] p-5 mt-3.5 flex flex-col justify-center items-center text-center shadow-xs dark:shadow-none">
        <div className="w-12 h-12 flex items-center justify-center mb-2">
          <svg viewBox="0 0 48 48" className="w-11 h-11">
            <path d="M8 14 A7 7 0 0 1 18 8 Z" fill="#F5B942" />
            <path d="M40 14 A7 7 0 0 0 30 8 Z" fill="#F5B942" />
            <path d="M14 42 L34 42 L31 38 L17 38 Z" fill="#E3C9DC" />
            <circle cx="24" cy="25" r="14" fill="#F04E78" />
            <circle cx="24" cy="25" r="10.5" fill="#F5EBF0" />
            <line
              x1="24"
              y1="25"
              x2="24"
              y2="18"
              stroke="#4A2130"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <line
              x1="24"
              y1="25"
              x2="29"
              y2="27"
              stroke="#F04E78"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <h1 className="text-[19px] font-extrabold text-[#0F241C] dark:text-white">
          Tu ruta dura {overloadMetrics.totalDurationFormatted}
        </h1>
        <p className="text-[13.5px] text-[#3E5C50] dark:text-[#C8D8D0] mt-1.5 leading-snug">
          Es más de lo que da tiempo en un día. Quita algún sitio o pásalo a
          otro día.
        </p>

        <button
          type="button"
          disabled={overloadPlaces.length <= 2}
          onClick={() => {
            const orderedIds = overloadPlaces.map((p) => p.id);
            const keptIds = orderedIds.slice(0, orderedIds.length - countToMove);
            const movedIds = orderedIds.slice(orderedIds.length - countToMove);
            onSetSelectedPlaceIds(keptIds);
            if (movedIds.length > 0) {
              onSaveNewRoute(
                `Domingo · Continuación en ${activeCity}`,
                'Domingo',
                movedIds
              );
            }
            onShowToast(
              `${movedIds.length} sitios pasados a tu ruta del domingo.`
            );
            onNavigate('1.3-itinerary');
          }}
          className="w-full mt-5 py-3.5 rounded-[14px] bg-[#5BE39B] hover:bg-[#4CD48C] disabled:opacity-50 text-[#0B1F17] font-bold text-[15.5px] transition-colors cursor-pointer"
        >
          Pasar {countToMove} sitios al domingo
        </button>

        <button
          type="button"
          onClick={() => onNavigate('1.1-create-route')}
          className="w-full mt-2.5 py-3 rounded-[14px] bg-[#EBF5EF] dark:bg-[#183127] border border-[#96C7AE] dark:border-[#3E765E] text-[#0F241C] dark:text-white font-bold text-[15px] hover:bg-[#DCECE3] dark:hover:bg-[#203F33] transition-colors cursor-pointer"
        >
          Elegir qué quitar
        </button>

        <button
          type="button"
          onClick={() => onNavigate('1.3-itinerary')}
          className="mt-4 text-[13.5px] font-semibold text-[#0F241C] dark:text-white underline underline-offset-4 hover:text-[#15804A] dark:hover:text-[#5BE39B] transition-colors cursor-pointer"
        >
          Mantener así
        </button>
      </div>
    </div>
  );
}

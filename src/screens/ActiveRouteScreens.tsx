import React, { useEffect, useState } from 'react';
import {
  InfoLengthPreference,
  Place,
  ScreenId,
} from '../data/places';
import { calculateRouteMetrics } from '../utils/routeLogic';
import { formatClock, useAudioGuide } from '../utils/audioGuide';
import { PlaceIllustration } from '../components/PlaceIllustration';
import { MapMarkerConfig, OpenStreetMapView } from '../components/OpenStreetMapView';

interface ActiveRouteProps {
  screen: ScreenId;
  onNavigate: (target: ScreenId) => void;
  allPlaces: Place[];
  selectedPlaceIds: string[];
  onTogglePlaceId: (placeId: string) => void;
  activeStopIndex: number;
  setActiveStopIndex: (idx: number) => void;
  activePlace: Place | null;
  setActivePlace: (p: Place | null) => void;
  onMarkPlaceVisited: (placeId: string, nextStopIdx: number, isCompleted: boolean) => void;
  locationPermission: boolean;
  setLocationPermission: (allowed: boolean) => void;
  offlineMode: boolean;
  isDarkMode: boolean;
  infoLength: InfoLengthPreference;
  onShowToast: (msg: string) => void;
}

export function ActiveRouteScreens({
  screen,
  onNavigate,
  allPlaces,
  selectedPlaceIds,
  onTogglePlaceId,
  activeStopIndex,
  setActiveStopIndex,
  activePlace,
  setActivePlace,
  onMarkPlaceVisited,
  locationPermission,
  setLocationPermission,
  offlineMode,
  isDarkMode,
  infoLength,
  onShowToast,
}: ActiveRouteProps) {
  const [detailTab, setDetailTab] = useState<
    'historia' | 'arquitectura' | 'curiosidades'
  >('historia');
  const [failedPhotoIds, setFailedPhotoIds] = useState<Record<string, boolean>>(
    {}
  );

  const metrics = calculateRouteMetrics(selectedPlaceIds, '10:00', allPlaces);
  const stops = metrics.stops;
  const safeStopIdx = Math.min(
    Math.max(0, activeStopIndex),
    Math.max(0, stops.length - 1)
  );
  const currentStop = stops[safeStopIdx] || stops[0] || null;
  const resolvedPlace = activePlace || currentStop?.place || allPlaces[0] || null;

  const audio = useAudioGuide(resolvedPlace, infoLength, offlineMode);

  // Stop narration when leaving the detail/summary screens
  useEffect(() => {
    if (
      screen !== '2.5-place-detail' &&
      screen !== '2.3-summary-verified' &&
      audio.isPlaying
    ) {
      audio.pause();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  useEffect(() => {
    if (audio.status === 'error') {
      onShowToast('Tu navegador no admite la lectura en voz alta.');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audio.status]);

  const toggleAudioPlayback = (_placeToRead: Place) => {
    audio.toggle();
  };

  const advanceToNextStop = () => {
    const placeIdToMark = resolvedPlace?.id;
    if (safeStopIdx + 1 < stops.length) {
      const nextIdx = safeStopIdx + 1;
      if (placeIdToMark) {
        onMarkPlaceVisited(placeIdToMark, nextIdx, false);
      }
      setActiveStopIndex(nextIdx);
      setActivePlace(stops[nextIdx].place);
      onNavigate('2.1-active-route');
    } else {
      if (placeIdToMark) {
        onMarkPlaceVisited(placeIdToMark, stops.length, true);
      }
      onNavigate('2.6-route-completed');
    }
  };

  const renderEmptyActiveState = (title: string, description: string) => (
    <div className="flex-1 flex flex-col justify-center items-center px-6 text-center">
      <div className="w-full rounded-[20px] bg-white dark:bg-[#1F3D31] border border-dashed border-[#96C7AE] dark:border-[#3B6252] p-6 shadow-xs dark:shadow-none">
        <h1 className="text-[18px] font-extrabold text-[#0F241C] dark:text-white">
          {title}
        </h1>
        <p className="text-[13.5px] text-[#4E6E61] dark:text-[#B5C8BF] mt-1.5 leading-snug">
          {description}
        </p>
        <button
          type="button"
          onClick={() => onNavigate('1.1-create-route')}
          className="w-full mt-4 py-3 rounded-[12px] bg-[#5BE39B] hover:bg-[#4CD48C] text-[#0B1F17] font-bold text-[14.5px] transition-colors cursor-pointer"
        >
          Elegir destinos en el mapa →
        </button>
      </div>
    </div>
  );

  const routeMarkers: MapMarkerConfig[] = stops.map((st, idx) => ({
    place: st.place,
    label: `${st.index} · ${st.place.name}`,
    variant: idx === safeStopIdx ? 'current-stop' : 'selected',
  }));

  const routePolyline: [number, number][] = stops.map((st) => [
    st.place.lat,
    st.place.lng,
  ]);

  // 2.1 - Navegación activa en mapa (frame-116-2)
  if (screen === '2.1-active-route') {
    if (!currentStop) {
      return renderEmptyActiveState(
        'No hay ninguna ruta activa',
        'Añade al menos 2 destinos en el mapa para iniciar la navegación paso a paso.'
      );
    }

    const walkingMins =
      currentStop.walkingMinutesToNext ??
      currentStop.place.walkingMinutesFromPrev ??
      6;

    return (
      <div className="flex-1 flex flex-col justify-between relative overflow-hidden">
        {/* Top bar */}
        <div className="w-full px-5 py-2.5 flex items-center justify-between border-b border-[#CBE0D4] dark:border-[#254236] bg-white/95 dark:bg-[#162C23]/90 z-10">
          <button
            type="button"
            aria-label="Cerrar navegación"
            onClick={() => onNavigate('1.3-itinerary')}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#0F241C] dark:text-white text-[18px] font-bold hover:bg-[#E3F2EA] dark:hover:bg-[#224034] transition-colors cursor-pointer"
          >
            ✕
          </button>

          <span className="text-[15px] font-extrabold text-[#0F241C] dark:text-white tabular-nums">
            Parada {safeStopIdx + 1} de {stops.length}
          </span>

          <button
            type="button"
            aria-label="Ver lista del itinerario"
            onClick={() => onNavigate('1.3-itinerary')}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#0F241C] dark:text-white hover:bg-[#E3F2EA] dark:hover:bg-[#224034] transition-colors cursor-pointer"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            >
              <line x1="4" y1="7" x2="20" y2="7" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="17" x2="20" y2="17" />
            </svg>
          </button>
        </div>

        {offlineMode && (
          <div className="w-full px-4 py-2 bg-[#4A5550] border-b border-[#63706A] flex items-center gap-2.5 text-[12px] text-white z-10">
            <span aria-hidden="true">📡</span>
            <span>
              Sin conexión. Tu ruta sigue disponible en el mapa offline; los
              resúmenes volverán al recuperar la señal.
            </span>
          </div>
        )}

        {/* Google Maps Live / Offline Vector Canvas */}
        <div className="flex-1 relative overflow-hidden p-2">
          <OpenStreetMapView
            markers={routeMarkers}
            polylineCoords={routePolyline}
            offlineMode={offlineMode}
            isDarkMode={isDarkMode}
            heightClass="h-full"
            onMarkerClick={(place) => {
              const foundIdx = stops.findIndex((s) => s.place.id === place.id);
              if (foundIdx !== -1) {
                setActiveStopIndex(foundIdx);
                setActivePlace(place);
              }
            }}
          />
        </div>

        {/* Bottom Sheet */}
        <div className="w-full rounded-t-[24px] bg-white dark:bg-[#162B22] border-t border-[#CBE0D4] dark:border-[#315847] px-5 pt-3 pb-4 shadow-xl z-10">
          <div className="w-9 h-1 rounded-full bg-[#B5C9BE] dark:bg-[#52685E] mx-auto mb-2.5" />

          <div className="flex items-center justify-between text-[12.5px] font-bold text-[#15804A] dark:text-[#5BE39B]">
            <span className="tabular-nums">
              {safeStopIdx} de {stops.length} visitados
            </span>
            <span>Siguiente parada</span>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-2.5 rounded-full bg-[#DCECE3] dark:bg-[#3E554B] mt-2 overflow-hidden">
            <div
              style={{
                width: `${Math.max(
                  25,
                  Math.round(((safeStopIdx || 1) / stops.length) * 100)
                )}%`,
              }}
              className="h-full rounded-full bg-[#5BE39B] transition-all"
            />
          </div>

          <h2 className="text-[18.5px] font-extrabold text-[#0F241C] dark:text-white mt-2.5">
            {currentStop.place.name} · {walkingMins} min a pie
          </h2>
          <p className="text-[13px] text-[#3E5C50] dark:text-[#C8D8D0] mt-0.5">
            {currentStop.place.walkingDirectionHint}
          </p>

          <div className="grid grid-cols-2 gap-2 mt-3">
            <button
              type="button"
              onClick={() => {
                setActivePlace(currentStop.place);
                if (currentStop.place.verified) {
                  onNavigate('2.3-summary-verified');
                } else {
                  onNavigate('2.4-summary-unverified');
                }
              }}
              className="py-2.5 rounded-[12px] bg-[#F1E7DF] hover:bg-[#E5D6C9] border border-[#DECFC2] dark:border-transparent text-[#111F19] font-extrabold text-[14px] transition-colors cursor-pointer"
            >
              Ver resumen
            </button>

            <button
              type="button"
              onClick={() => {
                if (!locationPermission) {
                  onNavigate('2.2-no-location-offline');
                } else {
                  onShowToast(
                    `Añadidos 15 min extra en ${currentStop.place.name}.`
                  );
                }
              }}
              className="py-2.5 rounded-[12px] bg-[#EBF5EF] dark:bg-[#182E25] border border-[#96C7AE] dark:border-[#3E6A58] hover:border-[#249A5E] dark:hover:border-[#5BE39B] text-[#0F241C] dark:text-white font-bold text-[14px] transition-colors cursor-pointer"
            >
              Me quedo más
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2.2 - Sin conexión y Sin ubicación no podemos guiarte (frame-117-2)
  if (screen === '2.2-no-location-offline') {
    return (
      <div className="flex-1 flex flex-col justify-between relative overflow-hidden">
        {/* Offline Banner at Top */}
        <div className="w-full px-4 py-2.5 bg-[#46524C] border-b border-[#63716A] flex items-center gap-2.5 text-[12.5px] text-white z-10">
          <span className="text-[15px] shrink-0" aria-hidden="true">
            📡
          </span>
          <p className="leading-snug font-medium">
            Sin conexión. Tu ruta sigue disponible; los resúmenes volverán al
            recuperar la señal.
          </p>
        </div>

        {/* Offline Vector OpenStreetMap Canvas */}
        <div className="flex-1 relative overflow-hidden p-2">
          <OpenStreetMapView
            markers={routeMarkers}
            polylineCoords={routePolyline}
            offlineMode={true}
            isDarkMode={isDarkMode}
            heightClass="h-full"
            onMarkerClick={(place) => {
              const foundIdx = stops.findIndex((s) => s.place.id === place.id);
              if (foundIdx !== -1) {
                setActiveStopIndex(foundIdx);
                setActivePlace(place);
              }
            }}
          />
        </div>

        {/* Bottom Sheet: Sin ubicación no podemos guiarte */}
        <div className="w-full rounded-t-[24px] bg-white dark:bg-[#14271F] border-t border-[#CBE0D4] dark:border-[#315847] px-5 pt-3 pb-6 shadow-xl z-10">
          <div className="w-9 h-1 rounded-full bg-[#B5C9BE] dark:bg-[#52685E] mx-auto mb-3.5" />

          <h1 className="text-[18px] font-extrabold text-[#0F241C] dark:text-white">
            Sin ubicación no podemos guiarte
          </h1>
          <p className="text-[13.5px] text-[#3E5C50] dark:text-[#C8D8D0] mt-1.5 leading-snug">
            Puedes seguir la ruta a mano en el mapa offline: toca «Ya estoy
            aquí» al llegar a cada parada.
          </p>

          <button
            type="button"
            onClick={() => {
              setLocationPermission(true);
              onNavigate('2.1-active-route');
            }}
            className="w-full mt-4 py-3.5 rounded-[14px] bg-[#5BE39B] hover:bg-[#4CD48C] text-[#0B1F17] font-bold text-[15.5px] transition-colors cursor-pointer"
          >
            Activar ubicación
          </button>

          <button
            type="button"
            onClick={() => onNavigate('2.1-active-route')}
            className="w-full mt-2.5 py-3 rounded-[14px] bg-[#EBF5EF] dark:bg-[#162C23] border border-[#96C7AE] dark:border-[#3E765E] text-[#0F241C] dark:text-white font-bold text-[15px] hover:bg-[#DCECE3] dark:hover:bg-[#1E3A2F] transition-colors cursor-pointer"
          >
            Seguir sin ubicación
          </button>
        </div>
      </div>
    );
  }

  // 2.3 - Resumen rápido verificado (frame-118-2)
  if (screen === '2.3-summary-verified') {
    const place = resolvedPlace;
    if (!place) {
      return renderEmptyActiveState(
        'Sin destino seleccionado',
        'Selecciona un lugar en el mapa o inicia una ruta para ver su resumen.'
      );
    }
    const showSummaryPhoto =
      Boolean(place.photoUrl) && !failedPhotoIds[place.id] && !offlineMode;

    return (
      <div className="flex-1 flex flex-col justify-between relative overflow-hidden">
        {/* Top Google Maps preview focused on current monument */}
        <div className="p-2 shrink-0">
          <OpenStreetMapView
            markers={[
              {
                place,
                label: place.name,
                variant: 'current-stop',
              },
            ]}
            center={[place.lat, place.lng]}
            zoom={16}
            offlineMode={offlineMode}
            isDarkMode={isDarkMode}
            heightClass="h-[175px]"
          />
        </div>

        {/* Bottom Sheet Summary */}
        <div className="flex-1 rounded-t-[24px] bg-white dark:bg-[#14271F] border-t border-[#CBE0D4] dark:border-[#315847] px-5 pt-3 pb-6 flex flex-col justify-between z-10 overflow-y-auto no-scrollbar">
          <div>
            <div className="w-9 h-1 rounded-full bg-[#B5C9BE] dark:bg-[#52685E] mx-auto mb-3" />

            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-center gap-3 min-w-0">
                {showSummaryPhoto && (
                  <img
                    src={place.photoUrl}
                    alt={place.name}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedPhotoIds((prev) => ({
                        ...prev,
                        [place.id]: true,
                      }))
                    }
                    className="w-14 h-14 rounded-[14px] object-cover border border-[#CBE0D4] shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <h1 className="text-[22px] font-extrabold text-[#0F241C] dark:text-white tracking-tight leading-tight">
                    {place.name}
                  </h1>
                  <p className="text-[12.5px] font-semibold text-[#9C572C] dark:text-[#DEB89F] mt-0.5">
                    {place.subtitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Cerrar resumen"
                onClick={() => onNavigate('2.1-active-route')}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#0F241C] dark:text-white text-[18px] hover:bg-[#E3F2EA] dark:hover:bg-[#213E32] transition-colors cursor-pointer shrink-0"
              >
                ✕
              </button>
            </div>

            <div className="flex items-center justify-between mt-3.5 mb-2">
              <h2 className="text-[15px] font-extrabold text-[#0F241C] dark:text-white">
                Resumen rápido
              </h2>
            </div>

            <ul className="flex flex-col gap-2 text-[13.5px] text-[#1E3B30] dark:text-[#E5EFEA] leading-snug">
              {place.bullets.map((b, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#15804A] dark:bg-[#5BE39B] mt-2 shrink-0" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>

            {/* Source Verified Badge */}
            <div className="flex items-center gap-2.5 mt-3.5">
              <span className="w-5 h-5 rounded-[5px] bg-[#5BE39B] flex items-center justify-center text-[#0B1F17] dark:text-white text-[12px] font-bold shrink-0">
                ✓
              </span>
              <a
                href={place.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[13px] font-semibold text-[#15804A] dark:text-[#5BE39B] underline underline-offset-4 hover:text-[#0E5E35] dark:hover:text-[#7CEBB0]"
              >
                {place.sourceLabel}
              </a>
            </div>

            {/* Action buttons: Escuchar 1 min | Ver más */}
            <div className="grid grid-cols-2 gap-2.5 mt-3.5">
              <button
                type="button"
                onClick={() => {
                  toggleAudioPlayback(place);
                  onNavigate('2.5-place-detail');
                }}
                className="py-3 rounded-[12px] bg-[#EBF5EF] dark:bg-[#1B3128] border border-[#96C7AE] dark:border-[#3E6253] hover:border-[#249A5E] dark:hover:border-[#5BE39B] text-[#0F241C] dark:text-white font-bold text-[13.5px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>▶ Escuchar audioguía</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('2.5-place-detail')}
                className="py-3 rounded-[12px] bg-[#EBF5EF] dark:bg-[#1B3128] border border-[#96C7AE] dark:border-[#3E6253] hover:border-[#249A5E] dark:hover:border-[#5BE39B] text-[#0F241C] dark:text-white font-bold text-[13.5px] transition-colors cursor-pointer"
              >
                Ver más
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={advanceToNextStop}
            className="w-full mt-3.5 py-3.5 rounded-[14px] bg-[#5BE39B] hover:bg-[#4CD48C] text-[#0B1F17] font-bold text-[16px] transition-colors cursor-pointer"
          >
            Visto · siguiente parada
          </button>
        </div>
      </div>
    );
  }

  // 2.4 - Resumen con aviso de verificación (frame-119-2)
  if (screen === '2.4-summary-unverified') {
    const place = resolvedPlace;
    if (!place) {
      return renderEmptyActiveState(
        'Sin destino seleccionado',
        'Selecciona un lugar en el mapa para consultar su información.'
      );
    }

    return (
      <div className="flex-1 flex flex-col justify-between relative overflow-hidden">
        {/* Top OpenStreetMap preview */}
        <div className="p-2 shrink-0">
          <OpenStreetMapView
            markers={[
              {
                place,
                label: place.name,
                variant: 'current-stop',
              },
            ]}
            center={[place.lat, place.lng]}
            zoom={16}
            offlineMode={offlineMode}
            isDarkMode={isDarkMode}
            heightClass="h-[175px]"
          />
        </div>

        {/* Bottom Sheet */}
        <div className="flex-1 rounded-t-[24px] bg-white dark:bg-[#14271F] border-t border-[#CBE0D4] dark:border-[#315847] px-5 pt-3 pb-6 flex flex-col justify-between z-10">
          <div>
            <div className="w-9 h-1 rounded-full bg-[#B5C9BE] dark:bg-[#52685E] mx-auto mb-3" />

            <div className="flex items-center justify-between">
              <h1 className="text-[24px] font-extrabold text-[#0F241C] dark:text-white tracking-tight">
                {place.name}
              </h1>
              <button
                type="button"
                aria-label="Cerrar resumen"
                onClick={() => onNavigate('2.1-active-route')}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#0F241C] dark:text-white text-[18px] hover:bg-[#E3F2EA] dark:hover:bg-[#213E32] transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Warning box */}
            <div className="w-full rounded-[14px] bg-[#FFF8EB] dark:bg-[#363B35] border border-[#E5C185] dark:border-[#6E726A] p-3.5 mt-3.5 flex items-start gap-3">
              <span className="text-[#F5B041] text-[18px] leading-none mt-0.5 shrink-0">
                ⚠️
              </span>
              <p className="text-[13px] font-bold text-[#4A3208] dark:text-white leading-snug">
                No hemos podido verificar esta información. Te mostramos solo lo
                que sí está confirmado.
              </p>
            </div>

            <ul className="flex flex-col gap-2.5 text-[14px] text-[#1E3B30] dark:text-[#E5EFEA] leading-snug mt-4">
              {place.bullets.map((b, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#15804A] dark:bg-[#5BE39B] mt-2 shrink-0" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>

            <div className="mt-4">
              <a
                href={place.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[13.5px] font-semibold text-[#15804A] dark:text-[#5BE39B] underline underline-offset-4 hover:text-[#0E5E35] dark:hover:text-[#7CEBB0]"
              >
                {place.sourceLabel}
              </a>
            </div>
          </div>

          <button
            type="button"
            onClick={advanceToNextStop}
            className="w-full mt-4 py-3.5 rounded-[14px] bg-[#5BE39B] hover:bg-[#4CD48C] text-[#0B1F17] font-bold text-[16px] transition-colors cursor-pointer"
          >
            Visto · siguiente parada
          </button>
        </div>
      </div>
    );
  }

  // 2.5 - Ficha completa del lugar + Reproductor de audio (frame-120-2)
  if (screen === '2.5-place-detail') {
    const place = resolvedPlace;
    if (!place) {
      return renderEmptyActiveState(
        'Sin lugar seleccionado',
        'Elige cualquier monumento o destino turístico en el mapa para ver su ficha completa.'
      );
    }
    const activeParagraphs = place.tabs[detailTab];
    const displayedParagraphs =
      infoLength === 'corta' ? activeParagraphs.slice(0, 1) : activeParagraphs;
    const showHeroPhoto =
      Boolean(place.photoUrl) && !failedPhotoIds[place.id] && !offlineMode;
    const isPlaceInRoute = selectedPlaceIds.includes(place.id);

    return (
      <div className="flex-1 flex flex-col justify-between overflow-hidden">
        <div className="flex-1 px-5 pt-2 pb-4 overflow-y-auto no-scrollbar flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onNavigate('2.3-summary-verified')}
                className="px-3.5 py-1.5 rounded-[11px] bg-white dark:bg-[#213E32] border border-[#BFD6C8] dark:border-[#426657] text-[#0F241C] dark:text-white font-bold text-[15px] flex items-center gap-1.5 hover:bg-[#E3F2EA] dark:hover:bg-[#294B3D] transition-colors cursor-pointer truncate"
              >
                <span className="truncate">← {place.name}</span>
              </button>

              {place.rating && (
                <span className="px-2.5 py-1 rounded-full bg-[#FFF7E0] border border-[#E5C185] text-[#8F532E] text-[11.5px] font-extrabold shrink-0">
                  ★ {place.rating.toFixed(1)}
                  {place.userRatingCount
                    ? ` (${place.userRatingCount.toLocaleString('es-ES')})`
                    : ''}
                </span>
              )}
            </div>

            {/* Hero Google Maps photo or illustration banner */}
            <div className="mt-3 relative">
              {showHeroPhoto ? (
                <img
                  src={place.photoUrl}
                  alt={place.name}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedPhotoIds((prev) => ({
                      ...prev,
                      [place.id]: true,
                    }))
                  }
                  className="w-full h-[142px] rounded-[16px] object-cover border border-[#CBE0D4] shadow-xs"
                />
              ) : (
                <PlaceIllustration type={place.illustrationType} size="lg" />
              )}
            </div>

            {/* 3 Tabs: Historia | Arquitectura | Curiosidades */}
            <div className="flex items-center justify-around border-b border-[#CBE0D4] dark:border-[#2C473C] mt-3.5 pb-2">
              {(
                [
                  { id: 'historia', label: 'Historia' },
                  { id: 'arquitectura', label: 'Arquitectura' },
                  { id: 'curiosidades', label: 'Curiosidades' },
                ] as const
              ).map((t) => {
                const isActive = detailTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDetailTab(t.id)}
                    className={`text-[14px] font-bold pb-1 transition-colors cursor-pointer ${
                      isActive
                        ? 'text-[#15804A] dark:text-[#5BE39B] underline underline-offset-8 decoration-2'
                        : 'text-[#4E6E61] dark:text-[#D0DFD8] hover:text-[#0F241C] dark:hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            {/* Content paragraphs */}
            <div className="mt-4 flex flex-col gap-3.5 text-[14.5px] text-[#1E3B30] dark:text-[#EBF3EF] leading-relaxed">
              {displayedParagraphs.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>

            {/* Verified sources link */}
            <div className="flex items-center gap-2.5 mt-4">
              <span className="w-5 h-5 rounded-[5px] bg-[#5BE39B] flex items-center justify-center text-[#0B1F17] dark:text-white text-[12px] font-bold shrink-0">
                ✓
              </span>
              <a
                href={place.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[13.5px] font-semibold text-[#15804A] dark:text-[#5BE39B] underline underline-offset-4 hover:text-[#0E5E35] dark:hover:text-[#7CEBB0]"
              >
                {place.fullSourceLabel}
              </a>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              void onTogglePlaceId;
              void isPlaceInRoute;
              advanceToNextStop();
            }}
            className="w-full mt-5 py-3 rounded-[14px] bg-[#F1E7DF] hover:bg-[#E5D6C9] border border-[#DECFC2] dark:border-transparent text-[#111F19] font-extrabold text-[14px] transition-colors cursor-pointer shrink-0"
          >
            Marcar como visto
          </button>
        </div>

        {/* Bottom Audio Player Bar */}
        <div className="w-full bg-white dark:bg-[#10211A] border-t border-[#CBE0D4] dark:border-[#284D3D] px-5 py-3 flex items-center gap-3 shrink-0">
          <button
            type="button"
            aria-label={audio.isPlaying ? 'Pausar audioguía' : 'Reproducir audioguía'}
            onClick={() => toggleAudioPlayback(place)}
            disabled={audio.status === 'loading'}
            className="w-10 h-10 rounded-full bg-[#5BE39B] hover:bg-[#4CD48C] text-[#0B1F17] flex items-center justify-center font-bold text-[15px] transition-colors cursor-pointer shrink-0 disabled:opacity-60"
          >
            {audio.status === 'loading' ? '…' : audio.isPlaying ? '❚❚' : '▶'}
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between text-[12.5px] font-bold">
              <span className="text-[#0F241C] dark:text-white truncate">
                {audio.status === 'loading'
                  ? 'Preparando audioguía…'
                  : `Audioguía · ${place.name}`}
              </span>
              <span className="text-[#15804A] dark:text-[#5BE39B] tabular-nums ml-2 shrink-0">
                {audio.totalSec
                  ? `${formatClock(audio.elapsedSec)} / ${formatClock(audio.totalSec)}`
                  : '--:--'}
              </span>
            </div>
            <div
              className="w-full h-2 rounded-full bg-[#DCECE3] dark:bg-[#3A4F45] mt-1.5 overflow-hidden cursor-pointer"
              onClick={(e) => {
                if (!audio.chunks.length) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = (e.clientX - rect.left) / rect.width;
                audio.seekToChunk(Math.floor(ratio * audio.chunks.length));
              }}
            >
              <div
                style={{ width: `${Math.round(audio.progress * 100)}%` }}
                className="h-full rounded-full bg-[#5BE39B] transition-all"
              />
            </div>
            {audio.currentText && audio.status !== 'idle' && (
              <p className="text-[11.5px] text-[#4E6E61] dark:text-[#B5C8BF] mt-1 line-clamp-2 leading-snug">
                {audio.currentText}
              </p>
            )}
          </div>

          <button
            type="button"
            aria-label="Velocidad de reproducción"
            onClick={() => {
              const nextSpeed =
                audio.speed === 1 ? 1.25 : audio.speed === 1.25 ? 1.5 : 1;
              audio.setSpeed(nextSpeed);
              onShowToast(`Velocidad de audioguía: ${nextSpeed}x`);
            }}
            className="px-2 py-1 rounded-[8px] bg-[#EBF5EF] dark:bg-[#1B3329] border border-[#96C7AE] dark:border-[#3E6A58] text-[#15804A] dark:text-[#5BE39B] text-[11px] font-extrabold tabular-nums shrink-0 cursor-pointer"
          >
            {audio.speed}x
          </button>
        </div>
      </div>
    );
  }

  // 2.6 - ¡Ruta completada! (frame-121-2)
  return (
    <div className="flex-1 flex flex-col justify-between px-5 pt-8 pb-7">
      <div>
        <div className="flex flex-col items-center text-center">
          <div className="w-[58px] h-[58px] rounded-[16px] bg-[#5BE39B] text-[#0B1F17] flex items-center justify-center text-[28px] font-bold shadow-[0_0_24px_rgba(91,227,155,0.28)]">
            ✓
          </div>

          <h1 className="text-[27px] font-extrabold text-[#0F241C] dark:text-white mt-4 tracking-tight">
            ¡Ruta completada!
          </h1>
          <p className="text-[14px] font-bold text-[#9C572C] dark:text-[#DEB89F] mt-1 tabular-nums">
            {metrics.totalPlaces} sitios · {metrics.totalDistanceKmFormatted} ·{' '}
            {metrics.totalDurationFormatted}
          </p>
        </div>

        <div className="h-[1px] w-full bg-[#C4DACD] dark:bg-[#2B473C] my-5" />

        {/* Has visitado card */}
        <div className="w-full rounded-[18px] bg-white dark:bg-[#1F3D31] border border-[#CBE0D4] dark:border-[#3B6252] p-4 shadow-xs dark:shadow-none">
          <h2 className="text-[16px] font-extrabold text-[#0F241C] dark:text-white mb-3">
            Has visitado
          </h2>
          <ul className="flex flex-col gap-2.5">
            {stops.map((st) => (
              <li
                key={st.place.id}
                className="flex items-center gap-2.5 text-[15px] font-bold text-[#0F241C] dark:text-white"
              >
                <span className="text-[#15804A] dark:text-[#5BE39B] font-extrabold">
                  ✓
                </span>
                <span>{st.place.name}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-[12.5px] text-[#4E6E61] dark:text-[#97ACA2] mt-3.5">
          Guardada en Perfil › Historial de lugares visitados.
        </p>
      </div>

      <div className="flex flex-col items-center gap-4">
        <button
          type="button"
          onClick={() => onNavigate('1.0-home')}
          className="w-full py-3.5 rounded-[14px] bg-[#5BE39B] hover:bg-[#4CD48C] text-[#0B1F17] font-bold text-[16px] transition-colors cursor-pointer"
        >
          Volver al inicio
        </button>

        <button
          type="button"
          onClick={() => onNavigate('4.2-history')}
          className="text-[14px] font-semibold text-[#0F241C] dark:text-white underline underline-offset-4 hover:text-[#15804A] dark:hover:text-[#5BE39B] transition-colors cursor-pointer"
        >
          Ver el historial
        </button>
      </div>
    </div>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import {
  ALL_INTERESTS,
  InfoLengthPreference,
  InterestCategory,
  Place,
  SavedRoute,
  ScreenId,
} from '../data/places';
import { FoldedMapIcon } from '../components/PlaceIllustration';
import {
  downloadBarcelonaOfflineMapPack,
  getOfflineMapPackStatus,
  OfflineMapPackStatus,
} from '../components/OpenStreetMapView';

interface CameraAndProfileProps {
  screen: ScreenId;
  onNavigate: (target: ScreenId) => void;
  userName: string;
  userEmail: string;
  onLogout: () => void;
  interests: InterestCategory[];
  onToggleInterest: (interest: InterestCategory) => void;
  infoLength: InfoLengthPreference;
  setInfoLength: (len: InfoLengthPreference) => void;
  visitedPlaceIds: string[];
  savedRoutes: SavedRoute[];
  allPlaces: Place[];
  locationPermission: boolean;
  setLocationPermission: (allowed: boolean) => void;
  offlineMode: boolean;
  setOfflineMode: (offline: boolean) => void;
  isDarkMode: boolean;
  setIsDarkMode: (dark: boolean) => void;
  selectedPlaceIds: string[];
  onTogglePlaceId: (placeId: string) => void;
  onOpenPlaceDetail: (place: Place) => void;
  onShowToast: (msg: string) => void;
}

export function CameraAndProfileScreens({
  screen,
  onNavigate,
  userName,
  userEmail,
  onLogout,
  interests,
  onToggleInterest,
  infoLength,
  setInfoLength,
  visitedPlaceIds,
  savedRoutes,
  allPlaces,
  locationPermission,
  setLocationPermission,
  offlineMode,
  setOfflineMode,
  isDarkMode,
  setIsDarkMode,
  selectedPlaceIds,
  onTogglePlaceId,
  onOpenPlaceDetail,
  onShowToast,
}: CameraAndProfileProps) {
  const [scanProgress, setScanProgress] = useState(52);
  const [cameraNextOutcome, setCameraNextOutcome] = useState<
    'success' | 'unrecognized'
  >('success');
  const [targetPlaceId, setTargetPlaceId] = useState<string>('');
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState<string | null>(
    null
  );
  const [isLiveWebcamActive, setIsLiveWebcamActive] = useState(false);
  const [cameraZoom, setCameraZoom] = useState<1 | 2>(1);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  // Offline Map Pack state
  const [offlinePack, setOfflinePack] = useState<OfflineMapPackStatus>(() =>
    getOfflineMapPackStatus()
  );
  const [isDownloadingMap, setIsDownloadingMap] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);

  useEffect(() => {
    setOfflinePack(getOfflineMapPackStatus());
  }, [screen]);

  const stopWebcamStream = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setIsLiveWebcamActive(false);
  };

  useEffect(() => {
    if (screen !== '3.0-camera-scan') {
      stopWebcamStream();
    }
    return () => {
      stopWebcamStream();
    };
  }, [screen]);

  const toggleLiveWebcam = async () => {
    if (isLiveWebcamActive) {
      stopWebcamStream();
      return;
    }
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      onShowToast(
        'Cámara en vivo no detectada en este dispositivo. Usa el visor IA o sube una foto.'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      mediaStreamRef.current = stream;
      setIsLiveWebcamActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      onShowToast(
        'Permiso de cámara no disponible. Visor IA interactivo activo.'
      );
    }
  };

  const captureFrameAndIdentify = () => {
    if (isLiveWebcamActive && videoRef.current) {
      try {
        const videoEl = videoRef.current;
        if (videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
          const canvas = document.createElement('canvas');
          canvas.width = videoEl.videoWidth;
          canvas.height = videoEl.videoHeight;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
            setUploadedPreviewUrl(canvas.toDataURL('image/jpeg', 0.85));
          }
        }
      } catch {
        // Fallback to direct scan
      }
    }
    onNavigate('3.1-camera-identifying');
  };

  useEffect(() => {
    if (screen !== '3.1-camera-identifying') {
      setScanProgress(52);
      return;
    }
    const timer = setInterval(() => {
      setScanProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          return 100;
        }
        return prev + 16;
      });
    }, 450);

    const doneTimeout = setTimeout(() => {
      if (cameraNextOutcome === 'unrecognized') {
        onNavigate('3.2-camera-error');
      } else {
        const matched =
          (targetPlaceId
            ? allPlaces.find((p) => p.id === targetPlaceId)
            : undefined) ||
          allPlaces.find((p) => selectedPlaceIds.includes(p.id)) ||
          allPlaces[0];
        if (matched) {
          onOpenPlaceDetail(matched);
        } else {
          onNavigate('3.2-camera-error');
        }
      }
    }, 1800);

    return () => {
      clearInterval(timer);
      clearTimeout(doneTimeout);
    };
  }, [
    screen,
    cameraNextOutcome,
    targetPlaceId,
    allPlaces,
    selectedPlaceIds,
  ]);

  const handleDownloadOfflineMap = async () => {
    if (isDownloadingMap) return;
    setIsDownloadingMap(true);
    setDownloadProgress(5);
    try {
      const status = await downloadBarcelonaOfflineMapPack((done, total) => {
        setDownloadProgress(Math.round((done / Math.max(1, total)) * 100));
      });
      setOfflinePack(status);
      onShowToast(
        'Mapa offline descargado. Disponible sin cobertura.'
      );
    } catch {
      onShowToast('Mapa vectorial offline activado para uso sin cobertura.');
    } finally {
      setIsDownloadingMap(false);
    }
  };

  // 3.0 - Escanear un monumento (Cámara IA) (frame-122-2)
  if (screen === '3.0-camera-scan') {
    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      setUploadedPreviewUrl(url);
      const cleanName = file.name.toLowerCase();
      const matched = allPlaces.find((p) =>
        cleanName.includes(p.name.toLowerCase().split(' ')[0])
      );
      if (matched) {
        setTargetPlaceId(matched.id);
      }
      setCameraNextOutcome('success');
      onNavigate('3.1-camera-identifying');
    };

    return (
      <div className="flex-1 flex flex-col justify-between px-5 pt-2 pb-4">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileUpload}
          className="hidden"
        />

        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-[19px] font-extrabold text-[#0F241C] dark:text-white tracking-tight">
            Escanear un monumento
          </h1>

          <button
            type="button"
            aria-label="Cambiar cámara"
            onClick={toggleLiveWebcam}
            className="w-9 h-9 rounded-[11px] bg-white dark:bg-[#213B30] border border-[#BFD6C8] dark:border-[#446758] flex items-center justify-center hover:bg-[#E3F2EA] dark:hover:bg-[#2A4A3C] transition-colors cursor-pointer"
          >
            <span className="w-5 h-5 rounded-[4px] bg-[#4299F2] text-white text-[11px] font-bold flex items-center justify-center">
              🔄
            </span>
          </button>
        </div>

        {/* Pro AR Viewfinder Box */}
        <div className="flex flex-col items-center my-auto">
          <div
            onClick={() => {
              setCameraNextOutcome('success');
              captureFrameAndIdentify();
            }}
            role="button"
            tabIndex={0}
            aria-label="Visor IA para escanear monumento"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setCameraNextOutcome('success');
                captureFrameAndIdentify();
              }
            }}
            className="w-[248px] h-[248px] rounded-[26px] bg-gradient-to-b from-[#132920] via-[#173327] to-[#0F221A] border-2 border-[#1E8E54] dark:border-[#5BE39B] flex flex-col items-center justify-between p-3.5 hover:border-[#5BE39B] transition-all cursor-pointer shadow-md overflow-hidden relative group"
          >
            {/* Subtle AR grid overlay */}
            <div
              className="absolute inset-0 opacity-20 pointer-events-none"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(91,227,155,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(91,227,155,0.28) 1px, transparent 1px)',
                backgroundSize: '28px 28px',
              }}
            />

            {/* Corner AR Framing Brackets */}
            <span className="absolute top-3 left-3 w-5 h-5 border-t-[3px] border-l-[3px] border-[#5BE39B] rounded-tl-[6px] pointer-events-none z-20" />
            <span className="absolute top-3 right-3 w-5 h-5 border-t-[3px] border-r-[3px] border-[#5BE39B] rounded-tr-[6px] pointer-events-none z-20" />
            <span className="absolute bottom-3 left-3 w-5 h-5 border-b-[3px] border-l-[3px] border-[#5BE39B] rounded-bl-[6px] pointer-events-none z-20" />
            <span className="absolute bottom-3 right-3 w-5 h-5 border-b-[3px] border-r-[3px] border-[#5BE39B] rounded-br-[6px] pointer-events-none z-20" />

            {/* Sweeping Laser Scan Line */}
            <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 h-[2px] bg-gradient-to-r from-transparent via-[#5BE39B] to-transparent shadow-[0_0_12px_#5BE39B] animate-pulse pointer-events-none z-20" />

            {/* Live Webcam or Uploaded Photo Background */}
            {isLiveWebcamActive && (
              <video
                ref={videoRef}
                muted
                playsInline
                className={`absolute inset-0 w-full h-full object-cover transition-transform duration-200 ${
                  cameraZoom === 2 ? 'scale-150' : 'scale-100'
                }`}
              />
            )}

            {!isLiveWebcamActive && uploadedPreviewUrl && (
              <img
                src={uploadedPreviewUrl}
                alt="Vista previa captura"
                className={`absolute inset-0 w-full h-full object-cover opacity-90 transition-transform duration-200 ${
                  cameraZoom === 2 ? 'scale-125' : 'scale-100'
                }`}
              />
            )}

            {/* Top HUD Status Bar inside Viewfinder */}
            <div className="w-full flex items-center justify-between z-20 px-1">
              <span className="px-2 py-0.5 rounded-full bg-[#0A1812]/80 border border-[#5BE39B]/50 text-[#5BE39B] text-[10px] font-extrabold tracking-wide flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#5BE39B] animate-ping" />
                {isLiveWebcamActive
                  ? 'CÁMARA EN VIVO'
                  : uploadedPreviewUrl
                  ? 'FOTO CARGADA'
                  : 'VISOR IA · AR'}
              </span>

              <div className="flex items-center gap-1">
                {uploadedPreviewUrl && !isLiveWebcamActive && (
                  <button
                    type="button"
                    aria-label="Quitar foto cargada"
                    onClick={(e) => {
                      e.stopPropagation();
                      setUploadedPreviewUrl(null);
                    }}
                    className="px-1.5 py-0.5 rounded-full bg-[#0A1812]/85 border border-white/25 text-white text-[10px] font-bold hover:bg-black cursor-pointer"
                  >
                    ✕
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Cambiar zoom óptico"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCameraZoom((z) => (z === 1 ? 2 : 1));
                  }}
                  className="px-2 py-0.5 rounded-full bg-[#0A1812]/80 border border-white/20 text-white text-[10px] font-extrabold tabular-nums hover:border-[#5BE39B] cursor-pointer"
                >
                  {cameraZoom}.0x
                </button>
              </div>
            </div>

            {/* Center Architectural AR Reticle */}
            <div className="relative z-20 flex flex-col items-center justify-center my-auto">
              {!isLiveWebcamActive && !uploadedPreviewUrl ? (
                <>
                  {/* Architectural SVG wireframe + AR keypoints */}
                  <div className="relative flex items-center justify-center">
                    <svg
                      viewBox="0 0 120 100"
                      className="w-[116px] h-[94px] text-[#5BE39B]/85"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    >
                      {/* Classical pediment & columns wireframe */}
                      <polygon
                        points="60,10 16,34 104,34"
                        strokeDasharray="3 2"
                      />
                      <rect x="22" y="34" width="76" height="6" />
                      <line x1="30" y1="40" x2="30" y2="82" />
                      <line x1="46" y1="40" x2="46" y2="82" />
                      <line x1="74" y1="40" x2="74" y2="82" />
                      <line x1="90" y1="40" x2="90" y2="82" />
                      <path d="M50 82 V56 A10 10 0 0 1 70 56 V82" />
                      <rect x="16" y="82" width="88" height="6" />
                      {/* AR keypoint nodes */}
                      <circle cx="60" cy="10" r="3" fill="#5BE39B" />
                      <circle cx="30" cy="56" r="2.5" fill="#5BE39B" />
                      <circle cx="90" cy="56" r="2.5" fill="#5BE39B" />
                      <circle cx="60" cy="46" r="2.5" fill="#5BE39B" />
                    </svg>

                    {/* Center targeting ring */}
                    <div className="absolute w-10 h-10 rounded-full border border-[#5BE39B]/70 flex items-center justify-center">
                      <div className="w-2 h-2 rounded-full bg-[#5BE39B]" />
                    </div>
                  </div>

                  <span className="text-[12.5px] font-extrabold text-white mt-1.5 tracking-tight">
                    Escáner Arquitectónico IA
                  </span>
                  <span className="text-[10.5px] font-medium text-[#B8D8C8] text-center px-2 leading-tight mt-0.5">
                    Toca para analizar fachada, estilo o subir foto
                  </span>
                </>
              ) : (
                <div className="w-14 h-14 rounded-full border-2 border-[#5BE39B]/80 flex items-center justify-center shadow-[0_0_16px_rgba(91,227,155,0.35)]">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#5BE39B]" />
                </div>
              )}
            </div>

            {/* Bottom HUD Telemetry inside Viewfinder */}
            <div className="w-full flex items-center justify-between text-[10px] font-bold text-[#B8D8C8] z-20 px-1">
              <span>MONUMENTO</span>
              <span className="text-[#5BE39B]">GPS + VISIÓN</span>
            </div>
          </div>

          <p className="text-[13.5px] font-bold text-[#0F241C] dark:text-white mt-3.5 text-center">
            Encuadra el monumento dentro del marco
          </p>
        </div>

        {/* Bottom Camera Controls: Gallery | Shutter | Search */}
        <div className="flex items-center justify-around px-4 pt-1">
          <button
            type="button"
            aria-label="Elegir foto de la galería"
            onClick={() => fileInputRef.current?.click()}
            className="w-11 h-9 rounded-[11px] bg-white dark:bg-[#23382F] border border-[#BFD6C8] dark:border-[#456356] flex items-center justify-center hover:border-[#249A5E] dark:hover:border-[#5BE39B] transition-colors cursor-pointer"
          >
            <span className="text-[16px]" aria-hidden="true">
              🖼️
            </span>
          </button>

          <button
            type="button"
            aria-label="Capturar foto del monumento"
            onClick={captureFrameAndIdentify}
            className="w-[62px] h-[62px] rounded-full border-[2.5px] border-[#1E8E54] dark:border-[#5BE39B] p-1 flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer shadow-sm"
          >
            <span className="w-full h-full rounded-full bg-[#5BE39B]" />
          </button>

          <button
            type="button"
            aria-label="Simular lugar no reconocido"
            onClick={() => onNavigate('3.2-camera-error')}
            className="w-11 h-9 rounded-[11px] bg-white dark:bg-[#23382F] border border-[#BFD6C8] dark:border-[#456356] flex items-center justify-center hover:border-[#249A5E] dark:hover:border-[#5BE39B] transition-colors cursor-pointer"
          >
            <span className="text-[16px]" aria-hidden="true">
              🔍
            </span>
          </button>
        </div>
      </div>
    );
  }

  // 3.1 - Identificando el monumento... (frame-123-2)
  if (screen === '3.1-camera-identifying') {
    const stepText =
      scanProgress < 70
        ? 'Analizando geometría y fachada arquitectónica...'
        : scanProgress < 90
        ? 'Contrastando ubicación GPS y catálogo histórico...'
        : 'Verificando fuentes oficiales y preparando resumen...';

    return (
      <div className="flex-1 flex flex-col justify-center items-center px-6 text-center">
        <div className="w-[238px] h-[238px] rounded-[24px] bg-gradient-to-b from-[#132920] to-[#1A372B] border-2 border-[#1E8E54] dark:border-[#5BE39B] flex items-center justify-center shadow-md relative overflow-hidden">
          {uploadedPreviewUrl && (
            <img
              src={uploadedPreviewUrl}
              alt="Monumento capturado"
              className="absolute inset-0 w-full h-full object-cover opacity-55"
            />
          )}

          {/* Corner AR brackets */}
          <span className="absolute top-3 left-3 w-5 h-5 border-t-[3px] border-l-[3px] border-[#5BE39B] rounded-tl-[6px]" />
          <span className="absolute top-3 right-3 w-5 h-5 border-t-[3px] border-r-[3px] border-[#5BE39B] rounded-tr-[6px]" />
          <span className="absolute bottom-3 left-3 w-5 h-5 border-b-[3px] border-l-[3px] border-[#5BE39B] rounded-bl-[6px]" />
          <span className="absolute bottom-3 right-3 w-5 h-5 border-b-[3px] border-r-[3px] border-[#5BE39B] rounded-br-[6px]" />

          {/* Sweeping laser line */}
          <div className="absolute inset-x-3 top-1/2 h-[2.5px] bg-[#5BE39B] shadow-[0_0_14px_#5BE39B] animate-pulse" />

          <div className="relative z-10 flex flex-col items-center gap-2">
            <div className="w-12 h-12 rounded-[12px] bg-[#4299F2] text-white text-[24px] font-bold flex items-center justify-center animate-pulse shadow-md">
              🔄
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#0A1812]/85 border border-[#5BE39B]/50 text-[#5BE39B] text-[11px] font-extrabold tabular-nums">
              IA · {scanProgress}%
            </span>
          </div>
        </div>

        <div className="w-[244px] mt-5 text-left">
          <div className="flex items-center justify-between">
            <p className="text-[13.5px] font-extrabold text-[#15804A] dark:text-[#5BE39B]">
              Identificando el monumento...
            </p>
            <span className="text-[12px] font-extrabold text-[#15804A] dark:text-[#5BE39B] tabular-nums">
              {scanProgress}%
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-[#DCECE3] dark:bg-[#3E554B] mt-2 overflow-hidden">
            <div
              style={{ width: `${scanProgress}%` }}
              className="h-full rounded-full bg-[#5BE39B] transition-all duration-300"
            />
          </div>
        </div>

        <p className="text-[12.5px] font-semibold text-[#3E5C50] dark:text-[#D8E5DF] mt-3 leading-snug max-w-[240px]">
          {stepText}
        </p>

        <button
          type="button"
          onClick={() => onNavigate('3.0-camera-scan')}
          className="mt-6 text-[14px] font-semibold text-[#0F241C] dark:text-white underline underline-offset-4 hover:text-[#15804A] dark:hover:text-[#5BE39B] transition-colors cursor-pointer"
        >
          Cancelar
        </button>
      </div>
    );
  }

  // 3.2 - No hemos reconocido este lugar (frame-124-2)
  if (screen === '3.2-camera-error') {
    return (
      <div className="flex-1 flex flex-col justify-center items-center px-5 text-center">
        <div className="w-[234px] h-[176px] rounded-[22px] bg-white dark:bg-[#1F3A30] border border-[#CBE0D4] dark:border-[#3E6153] shadow-xs dark:shadow-none flex flex-col items-center justify-center p-4 relative overflow-hidden">
          {uploadedPreviewUrl ? (
            <img
              src={uploadedPreviewUrl}
              alt="Captura sin reconocer"
              className="absolute inset-0 w-full h-full object-cover opacity-35"
            />
          ) : null}
          <span className="text-[32px] relative z-10" aria-hidden="true">
            🏛️
          </span>
          <p className="text-[11.5px] font-bold text-[#4E6E61] dark:text-[#A8C2B6] mt-2 relative z-10">
            Consejo: encuadra la fachada principal con buena iluminación
          </p>
        </div>

        <div className="mt-4 text-[26px]" aria-hidden="true">
          ⚠️
        </div>

        <h1 className="text-[18px] font-extrabold text-[#0F241C] dark:text-white mt-1.5">
          No hemos reconocido este lugar
        </h1>
        <p className="text-[13.5px] text-[#3E5C50] dark:text-[#C8D8D0] mt-1 leading-snug max-w-[260px]">
          Acércate un poco o prueba con otra parte del edificio.
        </p>

        <button
          type="button"
          onClick={() => onNavigate('3.0-camera-scan')}
          className="w-full mt-5 py-3.5 rounded-[14px] bg-[#5BE39B] hover:bg-[#4CD48C] text-[#0B1F17] font-bold text-[15.5px] transition-colors cursor-pointer"
        >
          Repetir foto
        </button>

        <button
          type="button"
          onClick={() => onNavigate('1.1-create-route')}
          className="w-full mt-2.5 py-3 rounded-[14px] bg-[#EBF5EF] dark:bg-[#162C23] border border-[#96C7AE] dark:border-[#3E765E] text-[#0F241C] dark:text-white font-bold text-[15px] hover:bg-[#DCECE3] dark:hover:bg-[#1E3B2F] transition-colors cursor-pointer"
        >
          Buscar por nombre
        </button>
      </div>
    );
  }

  // 4.0 - Perfil principal (frame-125-2)
  if (screen === '4.0-profile') {
    const initials =
      userName
        .trim()
        .split(' ')
        .filter(Boolean)
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2) || 'US';

    const radioOptions: { id: InfoLengthPreference; label: string }[] = [
      { id: 'corta', label: 'Corta · 3 claves' },
      { id: 'media', label: 'Media · 1 minuto' },
      { id: 'larga', label: 'Larga · todo el detalle' },
    ];

    return (
      <div className="flex-1 flex flex-col px-5 pt-4 pb-4 overflow-y-auto no-scrollbar">
        {/* User avatar header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-[50px] h-[50px] rounded-full bg-[#44A876] text-[#0B1F17] font-extrabold text-[17px] flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <h1 className="text-[21px] font-extrabold text-[#0F241C] dark:text-white leading-tight truncate">
                {userName || 'Usuario Pilis'}
              </h1>
              {userEmail && (
                <p className="text-[11.5px] text-[#4E6E61] dark:text-[#9CB2A8] truncate">
                  {userEmail}
                </p>
              )}
              <p className="text-[13px] font-bold text-[#15804A] dark:text-[#5BE39B] tabular-nums mt-0.5">
                {visitedPlaceIds.length} sitios visitados ·{' '}
                {savedRoutes.length} rutas
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="px-2.5 py-1.5 rounded-[10px] bg-white dark:bg-[#1D352B] border border-[#BFD6C8] dark:border-[#3D6353] text-[11.5px] font-bold text-[#9C4234] dark:text-[#F2A396] hover:bg-[#FDECEC] dark:hover:bg-[#2F2323] transition-colors shrink-0 cursor-pointer"
          >
            Cerrar sesión
          </button>
        </div>

        {/* Navigation sub-menu */}
        <div className="w-full rounded-[18px] bg-white dark:bg-[#1F3D31] border border-[#CBE0D4] dark:border-[#3B6252] divide-y divide-[#DFECE4] dark:divide-[#2D4D40] mt-4 overflow-hidden shadow-xs dark:shadow-none">
          <button
            type="button"
            onClick={() => onNavigate('4.1-preferences')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#EDF7F1] dark:hover:bg-[#264A3C] transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <span className="text-[16px]" aria-hidden="true">
                🛠️
              </span>
              <span className="text-[14.5px] font-bold text-[#0F241C] dark:text-white">
                Preferencias
              </span>
            </div>
            <span className="text-[#5E7D70] dark:text-[#9AB2A7] text-[16px] font-bold">
              ›
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('4.2-history')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#EDF7F1] dark:hover:bg-[#264A3C] transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <FoldedMapIcon size="sm" />
              <span className="text-[14.5px] font-bold text-[#0F241C] dark:text-white">
                Historial de lugares visitados
              </span>
            </div>
            <span className="text-[#5E7D70] dark:text-[#9AB2A7] text-[16px] font-bold">
              ›
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('4.3-permissions')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#EDF7F1] dark:hover:bg-[#264A3C] transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <span className="text-[16px]" aria-hidden="true">
                🔒
              </span>
              <span className="text-[14.5px] font-bold text-[#0F241C] dark:text-white">
                Permisos y ajustes
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-[#15804A] dark:text-[#5BE39B]">
                {isDarkMode ? '🌙 Oscuro' : '☀️ Claro'}
              </span>
              <span className="text-[#5E7D70] dark:text-[#9AB2A7] text-[16px] font-bold">
                ›
              </span>
            </div>
          </button>
        </div>

        {/* Cantidad de información radio selector */}
        <h2 className="text-[16px] font-extrabold text-[#0F241C] dark:text-white mt-4 mb-2.5">
          Cantidad de información
        </h2>

        <div className="flex flex-col gap-2">
          {radioOptions.map((opt) => {
            const active = infoLength === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setInfoLength(opt.id);
                  onShowToast(`Preferencia actualizada: ${opt.label}`);
                }}
                className={`w-full px-4 py-3 rounded-[12px] flex items-center gap-3 text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-[#DFF3E7] dark:bg-[#1E4234] border-[1.5px] border-[#1E8E54] dark:border-[#5BE39B]'
                    : 'bg-white dark:bg-[#1D3028] border border-[#CBE0D4] dark:border-[#345446] hover:border-[#7BB598]'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    active
                      ? 'border-[#1E8E54] dark:border-[#5BE39B]'
                      : 'border-[#7C998B] dark:border-[#8CA097]'
                  }`}
                >
                  {active && (
                    <span className="w-2.5 h-2.5 rounded-full bg-[#1E8E54] dark:bg-[#5BE39B]" />
                  )}
                </span>
                <span className="text-[15px] font-semibold text-[#0F241C] dark:text-white">
                  {opt.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // 4.1 - Preferencias (frame-126-2)
  if (screen === '4.1-preferences') {
    return (
      <div className="flex-1 flex flex-col justify-between px-5 pt-2 pb-4">
        <div>
          <div>
            <button
              type="button"
              onClick={() => onNavigate('4.0-profile')}
              className="px-3.5 py-1.5 rounded-[11px] bg-white dark:bg-[#213E32] border border-[#BFD6C8] dark:border-[#426657] text-[#0F241C] dark:text-white font-bold text-[15px] flex items-center gap-1.5 hover:bg-[#E3F2EA] dark:hover:bg-[#294B3D] transition-colors cursor-pointer"
            >
              <span>← Preferencias</span>
            </button>
          </div>

          <p className="text-[14px] text-[#3E5C50] dark:text-[#C8D8D0] mt-4 leading-snug">
            Modifica tus temas favoritos para personalizar las sugerencias de
            rutas en cualquier ciudad del mundo.
          </p>

          <div className="flex flex-wrap gap-2.5 mt-4">
            {ALL_INTERESTS.map((item) => {
              const selected = interests.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => onToggleInterest(item)}
                  className={`px-4 py-2 rounded-full text-[14px] font-semibold transition-all cursor-pointer ${
                    selected
                      ? 'bg-[#5BE39B] text-[#0B1F17] shadow-xs'
                      : 'bg-white dark:bg-[#1F3D31] border border-[#B5D1C1] dark:border-[#3E6A5A] text-[#0F241C] dark:text-white hover:border-[#249A5E] dark:hover:border-[#5BE39B]'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onShowToast('Preferencias guardadas correctamente.');
            onNavigate('4.0-profile');
          }}
          className="w-full py-3.5 rounded-[14px] bg-[#5BE39B] hover:bg-[#4CD48C] text-[#0B1F17] font-bold text-[16px] transition-colors cursor-pointer"
        >
          Guardar preferencias
        </button>
      </div>
    );
  }

  // 4.2 - Historial de lugares (frame-127-2)
  if (screen === '4.2-history') {
    const historyPlaces = visitedPlaceIds
      .map((id) => allPlaces.find((p) => p.id === id))
      .filter((p): p is Place => Boolean(p));

    const totalVisitedMinutes = historyPlaces.reduce(
      (acc, p) => acc + (p.durationMinutes || 45),
      0
    );
    const totalHours = Math.floor(totalVisitedMinutes / 60);
    const remMins = totalVisitedMinutes % 60;
    const culturalTimeLabel =
      totalHours > 0
        ? `${totalHours} h${remMins > 0 ? ` ${remMins} min` : ''}`
        : `${remMins} min`;
    const uniqueCategories = Array.from(
      new Set(historyPlaces.map((p) => p.category))
    );

    return (
      <div className="flex-1 flex flex-col px-5 pt-2 pb-4 overflow-y-auto no-scrollbar">
        <div>
          <button
            type="button"
            onClick={() => onNavigate('4.0-profile')}
            className="px-3.5 py-1.5 rounded-[11px] bg-white dark:bg-[#213E32] border border-[#BFD6C8] dark:border-[#426657] text-[#0F241C] dark:text-white font-bold text-[15px] flex items-center gap-1.5 hover:bg-[#E3F2EA] dark:hover:bg-[#294B3D] transition-colors cursor-pointer"
          >
            <span>← Historial de lugares</span>
          </button>
        </div>

        <p className="text-[14px] text-[#3E5C50] dark:text-[#C8D8D0] mt-3.5 mb-2.5">
          Lugares que has marcado como vistos en tus rutas.
        </p>

        {historyPlaces.length > 0 && (
          <div className="mb-3 rounded-[15px] bg-[#E3F2EA] dark:bg-[#19352A] border border-[#96C7AE] dark:border-[#35634F] px-3.5 py-2.5 flex items-center justify-between text-[12px]">
            <div>
              <span className="font-extrabold text-[#0F241C] dark:text-white">
                {historyPlaces.length} monumentos
              </span>
              <span className="text-[#3E5C50] dark:text-[#A9C2B7]">
                {' '}
                · {culturalTimeLabel} de cultura
              </span>
            </div>
            <span className="font-bold text-[#15804A] dark:text-[#5BE39B]">
              {uniqueCategories.length} categorías
            </span>
          </div>
        )}

        {historyPlaces.length === 0 ? (
          <div className="my-auto rounded-[18px] bg-white dark:bg-[#1F3D31] border border-dashed border-[#96C7AE] dark:border-[#3B6252] p-5 text-center shadow-xs dark:shadow-none">
            <p className="text-[14.5px] font-bold text-[#0F241C] dark:text-white">
              Tu historial está vacío
            </p>
            <p className="text-[12.5px] text-[#4E6E61] dark:text-[#A9C0B5] mt-1 leading-snug">
              A medida que marques paradas como vistas durante tus rutas,
              quedarán guardadas aquí con acceso a sus fichas y audios.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('1.1-create-route')}
              className="mt-3.5 px-4 py-2 rounded-[11px] bg-[#5BE39B] hover:bg-[#4CD48C] text-[#0B1F17] font-bold text-[13px] transition-colors cursor-pointer"
            >
              Explorar y crear ruta →
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {historyPlaces.map((place) => {
              const inRoute = selectedPlaceIds.includes(place.id);
              return (
                <div
                  key={place.id}
                  className="w-full rounded-[15px] bg-white dark:bg-[#1F3D31] border border-[#CBE0D4] dark:border-[#3B6252] px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-xs dark:shadow-none"
                >
                  <button
                    type="button"
                    onClick={() => onOpenPlaceDetail(place)}
                    className="text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <p className="text-[14.5px] font-extrabold text-[#0F241C] dark:text-white flex items-center gap-1.5 truncate">
                      <span className="text-[#15804A] dark:text-[#5BE39B]">
                        ✓
                      </span>
                      <span className="truncate">{place.name}</span>
                    </p>
                    <p className="text-[12px] text-[#4E6E61] dark:text-[#A9C0B5] mt-0.5 truncate">
                      {place.subtitle}
                    </p>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onTogglePlaceId(place.id);
                        onShowToast(
                          inRoute
                            ? `«${place.name}» quitado de tu ruta actual.`
                            : `«${place.name}» añadido a tu ruta actual.`
                        );
                      }}
                      className={`px-2.5 py-1 rounded-[9px] text-[11px] font-bold border transition-colors cursor-pointer ${
                        inRoute
                          ? 'bg-[#E3F2EA] dark:bg-[#244A3B] border-[#96C7AE] text-[#15804A] dark:text-[#5BE39B]'
                          : 'bg-[#F4FAF6] dark:bg-[#162C23] border-[#B5D1C1] dark:border-[#3E6A58] text-[#0F241C] dark:text-white hover:border-[#1E8E54]'
                      }`}
                    >
                      {inRoute ? '✓ En ruta' : '+ Ruta'}
                    </button>

                    <button
                      type="button"
                      aria-label={`Ver ficha de ${place.name}`}
                      onClick={() => onOpenPlaceDetail(place)}
                      className="text-[#5E7D70] dark:text-[#9AB2A7] text-[16px] font-bold px-1 cursor-pointer"
                    >
                      ›
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // 4.3 - Permisos y ajustes (frame-128-2)
  return (
    <div className="flex-1 flex flex-col justify-between px-5 pt-2 pb-4 overflow-y-auto no-scrollbar">
      <div>
        <div>
          <button
            type="button"
            onClick={() => onNavigate('4.0-profile')}
            className="px-3.5 py-1.5 rounded-[11px] bg-white dark:bg-[#213E32] border border-[#BFD6C8] dark:border-[#426657] text-[#0F241C] dark:text-white font-bold text-[15px] flex items-center gap-1.5 hover:bg-[#E3F2EA] dark:hover:bg-[#294B3D] transition-colors cursor-pointer"
          >
            <span>← Permisos y ajustes</span>
          </button>
        </div>

        <p className="text-[13.5px] text-[#3E5C50] dark:text-[#C8D8D0] mt-3 leading-snug">
          Configura el tema visual de la app, el acceso a tu ubicación GPS y el
          mapa offline para cuando no tengas cobertura.
        </p>

        <div className="w-full rounded-[18px] bg-white dark:bg-[#1F3D31] border border-[#CBE0D4] dark:border-[#3B6252] divide-y divide-[#DFECE4] dark:divide-[#2D4D40] mt-3.5 overflow-hidden shadow-xs dark:shadow-none">
          <label className="px-4 py-3 flex items-center justify-between cursor-pointer select-none hover:bg-[#EDF7F1] dark:hover:bg-[#264A3C] transition-colors">
            <div className="flex items-center gap-3">
              <span className="text-[15px]" aria-hidden="true">
                📍
              </span>
              <span className="text-[14px] font-semibold text-[#0F241C] dark:text-white">
                Permitir ubicación en ruta
              </span>
            </div>
            <input
              type="checkbox"
              checked={locationPermission}
              onChange={(e) => setLocationPermission(e.target.checked)}
              className="sr-only"
            />
            <span
              className={`w-5 h-5 rounded-[4px] flex items-center justify-center border transition-colors ${
                locationPermission
                  ? 'bg-[#5BE39B] border-[#1E8E54] text-[#0B1F17]'
                  : 'bg-white dark:bg-[#14271F] border-[#8AA096] dark:border-[#4E6E61]'
              }`}
            >
              {locationPermission && (
                <svg
                  viewBox="0 0 16 16"
                  className="w-3.5 h-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <polyline points="3 8.5 6.5 12 13 4.5" />
                </svg>
              )}
            </span>
          </label>

          <label className="px-4 py-3 flex items-center justify-between cursor-pointer select-none hover:bg-[#EDF7F1] dark:hover:bg-[#264A3C] transition-colors">
            <div className="flex items-center gap-3">
              <span className="text-[15px]" aria-hidden="true">
                📡
              </span>
              <span className="text-[14px] font-semibold text-[#0F241C] dark:text-white">
                Modo sin conexión (Mapa Offline)
              </span>
            </div>
            <input
              type="checkbox"
              checked={offlineMode}
              onChange={(e) => setOfflineMode(e.target.checked)}
              className="sr-only"
            />
            <span
              className={`w-5 h-5 rounded-[4px] flex items-center justify-center border transition-colors ${
                offlineMode
                  ? 'bg-[#5BE39B] border-[#1E8E54] text-[#0B1F17]'
                  : 'bg-white dark:bg-[#14271F] border-[#8AA096] dark:border-[#4E6E61]'
              }`}
            >
              {offlineMode && (
                <svg
                  viewBox="0 0 16 16"
                  className="w-3.5 h-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <polyline points="3 8.5 6.5 12 13 4.5" />
                </svg>
              )}
            </span>
          </label>

          {/* Tema oscuro de la app (Modo oscuro) */}
          <label
            data-testid="dark-mode-toggle-row"
            className="px-4 py-3 flex items-center justify-between cursor-pointer select-none hover:bg-[#EDF7F1] dark:hover:bg-[#264A3C] transition-colors"
          >
            <div className="flex items-center gap-3">
              <span className="text-[15px]" aria-hidden="true">
                {isDarkMode ? '🌙' : '☀️'}
              </span>
              <div>
                <span className="text-[14px] font-semibold text-[#0F241C] dark:text-white block">
                  Tema oscuro de la app
                </span>
                <span className="text-[11px] text-[#4E6E61] dark:text-[#9CB2A8] block">
                  {isDarkMode
                    ? 'Modo oscuro esmeralda activo'
                    : 'Modo claro por defecto activo'}
                </span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={isDarkMode}
              onChange={(e) => {
                const next = e.target.checked;
                setIsDarkMode(next);
                onShowToast(
                  next
                    ? 'Tema oscuro activado en toda la app.'
                    : 'Tema claro activado en toda la app.'
                );
              }}
              className="sr-only"
            />
            <span
              className={`w-10 h-6 rounded-full p-0.5 flex items-center transition-colors ${
                isDarkMode
                  ? 'bg-[#5BE39B] justify-end'
                  : 'bg-[#CBE0D4] dark:bg-[#2C4B3E] justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
            </span>
          </label>
        </div>

        {/* Paquete de Mapa Offline */}
        <div
          data-testid="offline-map-pack-card"
          className="mt-3 rounded-[16px] bg-white dark:bg-[#1F3D31] border border-[#CBE0D4] dark:border-[#3B6252] p-3.5 shadow-xs dark:shadow-none"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[13.5px] font-extrabold text-[#0F241C] dark:text-white flex items-center gap-1.5">
                <span aria-hidden="true">🗺️</span>
                <span>Mapa Offline · Madrid y destinos guardados</span>
              </p>
              <p className="text-[11.5px] text-[#4E6E61] dark:text-[#A9C0B5] mt-0.5 leading-snug">
                {offlinePack.downloaded
                  ? `Descargado (${offlinePack.sizeLabel}) · Calles y destinos disponibles sin cobertura.`
                  : 'Descarga el paquete de mapa offline para ver tus destinos sin cobertura.'}
              </p>
            </div>
            <span
              className={`px-2 py-0.5 rounded-md text-[10.5px] font-extrabold shrink-0 ${
                offlinePack.downloaded
                  ? 'bg-[#DFF5E8] dark:bg-[#244B3A] text-[#15804A] dark:text-[#5BE39B]'
                  : 'bg-[#FFF3D6] dark:bg-[#3B2E12] text-[#9A6700] dark:text-[#FCD34D]'
              }`}
            >
              {offlinePack.downloaded ? 'LISTO OFFLINE' : '14,8 MB'}
            </span>
          </div>

          {isDownloadingMap && (
            <div className="mt-2.5">
              <div className="w-full h-2 rounded-full bg-[#DCECE3] dark:bg-[#2B483B] overflow-hidden">
                <div
                  style={{ width: `${downloadProgress}%` }}
                  className="h-full bg-[#5BE39B] transition-all duration-200"
                />
              </div>
              <p className="text-[11px] font-bold text-[#15804A] dark:text-[#5BE39B] mt-1">
                Guardando mapa en caché local... {downloadProgress}%
              </p>
            </div>
          )}

          <button
            type="button"
            data-testid="download-offline-map-btn"
            disabled={isDownloadingMap}
            onClick={handleDownloadOfflineMap}
            className="w-full mt-2.5 py-2 rounded-[10px] bg-[#E8F6EE] dark:bg-[#173026] hover:bg-[#D5EFE0] dark:hover:bg-[#214235] border border-[#96C7AE] dark:border-[#3E6A58] text-[#0F241C] dark:text-white font-bold text-[12.5px] transition-colors cursor-pointer"
          >
            {isDownloadingMap
              ? 'Descargando paquete offline...'
              : offlinePack.downloaded
                ? '↻ Actualizar paquete de mapa offline'
                : '⬇ Descargar mapa offline'}
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          if (!locationPermission || offlineMode) {
            onNavigate('2.2-no-location-offline');
          } else {
            onNavigate('4.0-profile');
          }
        }}
        className="w-full mt-3 py-3.5 rounded-[14px] bg-[#5BE39B] hover:bg-[#4CD48C] text-[#0B1F17] font-bold text-[15.5px] transition-colors cursor-pointer"
      >
        Listo
      </button>
    </div>
  );
}

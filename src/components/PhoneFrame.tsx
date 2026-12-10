import React from 'react';
import { ScreenId } from '../data/places';

interface BottomTabBarProps {
  activeTab: 'inicio' | 'itinerario' | 'crear' | 'camara' | 'perfil';
  onSelectTab: (tab: 'inicio' | 'itinerario' | 'crear' | 'camara' | 'perfil') => void;
}

interface StatusBarProps {
  isDarkMode: boolean;
  onToggleTheme: () => void;
}

export function StatusBar() {
  return (
    <div className="w-full px-6 pt-3 pb-2 flex items-center justify-between select-none shrink-0 z-20">
      <div className="flex items-center gap-2">
        <span className="text-[15px] font-semibold tracking-tight text-[#0F241C] dark:text-white tabular-nums">
          9:41
        </span>
      </div>

      {/* Dynamic Island pill */}
      <div className="w-[100px] h-[28px] bg-[#0B1410] rounded-full flex items-center justify-end pr-3 border border-white/5 shrink-0">
        <div className="w-2.5 h-2.5 rounded-full bg-[#152920] border border-[#244235]" />
      </div>

      {/* Signal, Wi-Fi, Battery */}
      <div className="flex items-center gap-1.5 text-[#0F241C] dark:text-white">
        <div className="flex items-end gap-[2px] h-3" aria-hidden="true">
          <span className="w-[2px] h-2 bg-[#0F241C] dark:bg-white rounded-xs" />
          <span className="w-[2px] h-2.5 bg-[#0F241C] dark:bg-white rounded-xs" />
          <span className="w-[2px] h-3 bg-[#0F241C] dark:bg-white rounded-xs" />
        </div>
        <span className="text-[12px] font-semibold tracking-tight">Wi-Fi</span>
        <div
          className="w-[22px] h-[11px] rounded-[3px] border border-[#0F241C]/80 dark:border-white/80 p-[1.5px] flex items-center relative"
          aria-hidden="true"
        >
          <div className="w-full h-full bg-[#0F241C] dark:bg-white rounded-[1px]" />
          <div className="w-[1.5px] h-1 bg-[#0F241C]/80 dark:bg-white/80 rounded-r-xs absolute -right-[2.5px]" />
        </div>
      </div>
    </div>
  );
}

export function BottomTabBar({ activeTab, onSelectTab }: BottomTabBarProps) {
  const tabs: {
    id: 'inicio' | 'itinerario' | 'crear' | 'camara' | 'perfil';
    label: string;
    icon: (active: boolean) => React.ReactNode;
  }[] = [
    {
      id: 'inicio',
      label: 'Inicio',
      icon: (active) => (
        <svg
          viewBox="0 0 24 24"
          className="w-[22px] h-[22px]"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 10.5L12 3l9 7.5v10a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1v-10z" />
        </svg>
      ),
    },
    {
      id: 'itinerario',
      label: 'Itinerario',
      icon: () => (
        <svg
          viewBox="0 0 24 24"
          className="w-[22px] h-[22px]"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <circle cx="5" cy="6" r="1.2" fill="currentColor" />
          <line x1="9" y1="6" x2="20" y2="6" />
          <circle cx="5" cy="12" r="1.2" fill="currentColor" />
          <line x1="9" y1="12" x2="20" y2="12" />
          <circle cx="5" cy="18" r="1.2" fill="currentColor" />
          <line x1="9" y1="18" x2="20" y2="18" />
        </svg>
      ),
    },
    {
      id: 'crear',
      label: 'Crear ruta',
      icon: () => (
        <svg
          viewBox="0 0 24 24"
          className="w-[22px] h-[22px]"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <circle cx="12" cy="12" r="9" />
          <line x1="12" y1="8" x2="12" y2="16" />
          <line x1="8" y1="12" x2="16" y2="12" />
        </svg>
      ),
    },
    {
      id: 'camara',
      label: 'Cámara',
      icon: () => (
        <svg
          viewBox="0 0 24 24"
          className="w-[22px] h-[22px]"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 8V6a2 2 0 0 1 2-2h2" />
          <path d="M4 16v2a2 2 0 0 0 2 2h2" />
          <path d="M16 4h2a2 2 0 0 1 2 2v2" />
          <path d="M16 20h2a2 2 0 0 0 2-2v-2" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      ),
    },
    {
      id: 'perfil',
      label: 'Perfil',
      icon: () => (
        <svg
          viewBox="0 0 24 24"
          className="w-[22px] h-[22px]"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <circle cx="12" cy="8" r="4" />
          <path d="M5 20c1.5-4 12.5-4 14 0" />
        </svg>
      ),
    },
  ];

  return (
    <nav
      aria-label="Navegación principal"
      className="w-full bg-white dark:bg-[#0E1914] border-t border-[#CBE0D4] dark:border-[#263E34] px-2 pt-2.5 pb-4 flex items-center justify-around shrink-0 z-20 transition-colors"
    >
      {tabs.map((t) => {
        const isActive = activeTab === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onSelectTab(t.id)}
            className={`flex flex-col items-center justify-center gap-1 px-2 py-0.5 rounded-lg transition-colors cursor-pointer ${
              isActive
                ? 'text-[#15804A] dark:text-[#5BE39B] font-bold'
                : 'text-[#527062] dark:text-[#9EB1A8] hover:text-[#0F241C] dark:hover:text-white font-medium'
            }`}
          >
            {t.icon(isActive)}
            <span className="text-[11px] leading-tight whitespace-nowrap">
              {t.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}

/**
 * Helper to determine if a screen displays the bottom 5-tab bar and which tab is active
 */
export function getActiveTabForScreen(
  screen: ScreenId
): 'inicio' | 'itinerario' | 'crear' | 'camara' | 'perfil' | null {
  switch (screen) {
    case '1.0-home':
      return 'inicio';
    case '1.1-create-route':
      return 'crear';
    case '1.3-itinerary':
    case '2.1-active-route':
      return 'itinerario';
    case '3.0-camera-scan':
      return 'camara';
    case '4.0-profile':
    case '4.1-preferences':
    case '4.2-history':
    case '4.3-permissions':
      return 'perfil';
    default:
      return null;
  }
}

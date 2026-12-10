import React, { useState } from 'react';
import {
  ALL_INTERESTS,
  InfoLengthPreference,
  InterestCategory,
  ScreenId,
} from '../data/places';
import { FoldedMapIcon, PilisHeroCompass } from '../components/PlaceIllustration';

interface OnboardingProps {
  screen: ScreenId;
  onNavigate: (target: ScreenId) => void;
  onRegisterNewUser: (name: string, email: string) => void;
  onLoginUser: (email: string) => void;
  interests: InterestCategory[];
  onToggleInterest: (interest: InterestCategory) => void;
  infoLength: InfoLengthPreference;
  setInfoLength: (length: InfoLengthPreference) => void;
  setLocationPermission: (allowed: boolean) => void;
  onShowToast: (msg: string) => void;
}

export function OnboardingScreens({
  screen,
  onNavigate,
  onRegisterNewUser,
  onLoginUser,
  interests,
  onToggleInterest,
  infoLength,
  setInfoLength,
  setLocationPermission,
  onShowToast,
}: OnboardingProps) {
  // Clean, empty form states for real App Store registration & login
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Social OAuth modal state for Continuar con Apple / Continuar con Google
  const [socialProvider, setSocialProvider] = useState<'Apple' | 'Google' | null>(
    null
  );
  const [socialName, setSocialName] = useState('');
  const [socialEmail, setSocialEmail] = useState('');

  const handleInstantSocialAuth = (
    provider: 'Apple' | 'Google',
    name: string,
    email: string,
    isLoginScreen: boolean
  ) => {
    setSocialProvider(null);
    setSocialName('');
    setSocialEmail('');
    if (isLoginScreen) {
      onLoginUser(email);
    } else {
      onRegisterNewUser(name, email);
    }
    onShowToast(`Sesión iniciada con ${provider} (${email})`);
  };

  const renderSocialAuthModal = (isLoginScreen: boolean) => {
    if (!socialProvider) return null;
    const isGoogle = socialProvider === 'Google';

    // Load only real previously registered accounts from this browser (no dummy accounts)
    let savedAccounts: { userName: string; userEmail: string }[] = [];
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem('pilis_accounts_v2');
        if (raw) {
          const parsed = JSON.parse(raw) as Record<
            string,
            { userName?: string; userEmail?: string }
          >;
          savedAccounts = Object.values(parsed)
            .filter((acc) => Boolean(acc?.userEmail))
            .map((acc) => ({
              userName: acc.userName || acc.userEmail!.split('@')[0],
              userEmail: acc.userEmail!,
            }));
        }
      } catch {
        savedAccounts = [];
      }
    }

    return (
      <div
        className="fixed sm:absolute inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end justify-center p-3"
        onClick={() => setSocialProvider(null)}
      >
        <div
          className="w-full rounded-[22px] bg-white dark:bg-[#162C23] border border-[#CBE0D4] dark:border-[#385E4F] p-4 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="w-9 h-1 rounded-full bg-[#B5C9BE] dark:bg-[#4E6E61] mx-auto mb-3" />

          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              {isGoogle ? (
                <span className="w-7 h-7 rounded-full bg-white border border-[#DCE6E0] flex items-center justify-center shadow-2xs">
                  <svg viewBox="0 0 24 24" className="w-4 h-4">
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                    />
                  </svg>
                </span>
              ) : (
                <span className="w-7 h-7 rounded-full bg-[#0F241C] dark:bg-white text-white dark:text-[#0F241C] flex items-center justify-center">
                  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                    <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
                  </svg>
                </span>
              )}
              <div>
                <p className="text-[14px] font-extrabold text-[#0F241C] dark:text-white leading-tight">
                  Continuar con {socialProvider}
                </p>
                <p className="text-[11px] text-[#4E6E61] dark:text-[#9CB2A8]">
                  Introduce tu cuenta de {socialProvider}
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label="Cerrar selector de cuenta"
              onClick={() => setSocialProvider(null)}
              className="w-7 h-7 rounded-full bg-[#EBF5EF] dark:bg-[#213E32] text-[#0F241C] dark:text-white text-[12px] font-bold flex items-center justify-center cursor-pointer"
            >
              ✕
            </button>
          </div>

          {savedAccounts.length > 0 && (
            <div className="flex flex-col gap-2 mb-3">
              {savedAccounts.map((acc) => {
                const initials =
                  acc.userName
                    .split(' ')
                    .filter(Boolean)
                    .map((w) => w[0])
                    .join('')
                    .toUpperCase()
                    .slice(0, 2) || 'US';
                return (
                  <button
                    key={acc.userEmail}
                    type="button"
                    onClick={() =>
                      handleInstantSocialAuth(
                        socialProvider,
                        acc.userName,
                        acc.userEmail,
                        isLoginScreen
                      )
                    }
                    className="w-full p-2.5 rounded-[14px] bg-[#F4FAF6] dark:bg-[#1E3B30] hover:bg-[#E3F2EA] dark:hover:bg-[#274B3D] border border-[#96C7AE] dark:border-[#3E6F5C] flex items-center justify-between transition-colors cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-[#5BE39B] text-[#0B1F17] font-extrabold text-[12px] flex items-center justify-center shrink-0">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold text-[#0F241C] dark:text-white truncate">
                          {acc.userName}
                        </p>
                        <p className="text-[11px] text-[#4E6E61] dark:text-[#A6B9B0] truncate">
                          {acc.userEmail}
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#5BE39B] text-[#0B1F17] text-[11px] font-extrabold shrink-0">
                      Entrar →
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!socialEmail.trim()) return;
              const finalName =
                socialName.trim() ||
                socialEmail.split('@')[0] ||
                `Usuario ${socialProvider}`;
              handleInstantSocialAuth(
                socialProvider,
                finalName,
                socialEmail.trim(),
                isLoginScreen
              );
            }}
            className="flex flex-col gap-2"
          >
            {!isLoginScreen && (
              <input
                type="text"
                value={socialName}
                onChange={(e) => setSocialName(e.target.value)}
                placeholder="Tu nombre"
                className="w-full px-3 py-2.5 rounded-[10px] bg-[#F4FAF6] dark:bg-[#12241C] border border-[#B5D1C1] dark:border-[#385E4F] text-[13px] text-[#0F241C] dark:text-white focus:outline-none"
              />
            )}
            <input
              type="email"
              required
              value={socialEmail}
              onChange={(e) => setSocialEmail(e.target.value)}
              placeholder={
                isGoogle ? 'tucorreo@gmail.com' : 'tucorreo@icloud.com'
              }
              className="w-full px-3 py-2.5 rounded-[10px] bg-[#F4FAF6] dark:bg-[#12241C] border border-[#B5D1C1] dark:border-[#385E4F] text-[13px] text-[#0F241C] dark:text-white focus:outline-none"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-[10px] bg-[#5BE39B] hover:bg-[#4CD48C] text-[#0B1F17] font-bold text-[13.5px] cursor-pointer"
            >
              Continuar con {socialProvider}
            </button>
          </form>
        </div>
      </div>
    );
  };

  // 0.1 - Bienvenida (frame-106-2)
  if (screen === '0.1-welcome') {
    return (
      <div className="flex-1 flex flex-col justify-between px-5 pt-10 pb-7">
        <div className="flex flex-col items-center text-center mt-2">
          <PilisHeroCompass />
          <h1 className="text-[36px] font-extrabold tracking-tight text-[#0F241C] dark:text-white mt-6 leading-none">
            Pilis
          </h1>
          <p className="text-[15px] text-[#3E5C50] dark:text-[#C8D8D0] mt-3 font-normal">
            Tu ruta del día, ordenada y explicada.
          </p>
        </div>

        {/* Feature checklist box */}
        <div className="w-full rounded-[18px] bg-white dark:bg-[#1E3B30]/90 border border-[#CBE0D4] dark:border-[#385E4F] p-4 flex flex-col gap-3.5 my-auto shadow-xs dark:shadow-none">
          <div className="flex items-center gap-3.5">
            <div className="w-9 h-9 rounded-[10px] bg-[#E3F2EA] dark:bg-[#295544] border border-[#BDE0CD] dark:border-[#3E6F5C] flex items-center justify-center shrink-0">
              <FoldedMapIcon size="sm" />
            </div>
            <span className="text-[15px] font-semibold text-[#0F241C] dark:text-white">
              Junta tus sitios en un solo lugar
            </span>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-9 h-9 rounded-[10px] bg-[#E8F0EC] dark:bg-[#3A4D45] border border-[#C5D8CE] dark:border-[#4D645B] flex items-center justify-center shrink-0">
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
                <rect x="5" y="4" width="14" height="17" rx="2" fill="#D59B6A" />
                <rect x="7" y="6" width="10" height="13" rx="1" fill="#F2EDE7" />
                <rect x="8.5" y="2.5" width="7" height="3" rx="1" fill="#A5ABB0" />
                <line x1="9" y1="10" x2="15" y2="10" stroke="#7E8B96" strokeWidth="1.5" />
                <line x1="9" y1="13" x2="15" y2="13" stroke="#7E8B96" strokeWidth="1.5" />
                <line x1="9" y1="16" x2="13" y2="16" stroke="#7E8B96" strokeWidth="1.5" />
              </svg>
            </div>
            <span className="text-[15px] font-semibold text-[#0F241C] dark:text-white">
              Te los ordenamos por cercanía
            </span>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-9 h-9 rounded-[10px] bg-[#E8F0EC] dark:bg-[#3A4D45] border border-[#C5D8CE] dark:border-[#4D645B] flex items-center justify-center shrink-0">
              <div className="w-5 h-5 rounded-[5px] bg-[#5BE39B] flex items-center justify-center">
                <svg
                  viewBox="0 0 20 20"
                  className="w-3.5 h-3.5 text-[#0B1F17] dark:text-white"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="4 10.5 8 14.5 16 6" />
                </svg>
              </div>
            </div>
            <span className="text-[15px] font-semibold text-[#0F241C] dark:text-white">
              Información breve y con fuente
            </span>
          </div>
        </div>

        <div className="flex flex-col items-center gap-4">
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              onNavigate('0.2-register');
            }}
            className="w-full py-3.5 rounded-[14px] bg-[#5BE39B] hover:bg-[#4CD48C] active:scale-[0.99] text-[#0B1F17] font-bold text-[16px] transition-all cursor-pointer shadow-xs"
          >
            Empezar
          </button>

          <button
            type="button"
            onClick={() => {
              setFormError(null);
              onNavigate('0.3-login');
            }}
            className="text-[14px] font-semibold text-[#0F241C] dark:text-white underline underline-offset-4 hover:text-[#15804A] dark:hover:text-[#5BE39B] transition-colors cursor-pointer"
          >
            Ya tengo cuenta · Iniciar sesión
          </button>
        </div>
      </div>
    );
  }

  // 0.2 - Crea tu cuenta (frame-107-2)
  if (screen === '0.2-register') {
    const handleRegister = (e: React.FormEvent) => {
      e.preventDefault();
      if (!regName.trim()) {
        setFormError('Introduce tu nombre para crear la cuenta.');
        return;
      }
      if (!regEmail.trim() || !regEmail.includes('@')) {
        setFormError('Introduce un email válido.');
        return;
      }
      if (regPassword.length < 6) {
        setFormError('La contraseña debe tener al menos 6 caracteres.');
        return;
      }
      if (!termsAccepted) {
        setFormError('Debes aceptar los términos y la política de privacidad.');
        return;
      }
      setFormError(null);
      onRegisterNewUser(regName.trim(), regEmail.trim());
    };

    return (
      <div className="flex-1 flex flex-col justify-between px-5 pt-2 pb-7 overflow-y-auto no-scrollbar relative">
        {renderSocialAuthModal(false)}
        <div>
          <button
            type="button"
            aria-label="Volver a Bienvenida"
            onClick={() => onNavigate('0.1-welcome')}
            className="w-10 h-9 rounded-[10px] bg-white dark:bg-[#213A30] border border-[#BFD6C8] dark:border-[#426657] flex items-center justify-center text-[#0F241C] dark:text-white hover:bg-[#E3F2EA] dark:hover:bg-[#2A4A3D] transition-colors cursor-pointer"
          >
            ←
          </button>

          <h1 className="text-[26px] font-extrabold text-[#0F241C] dark:text-white mt-4 tracking-tight">
            Crea tu cuenta
          </h1>
          <p className="text-[14px] text-[#3E5C50] dark:text-[#B7C9C0] mt-1 leading-snug">
            Así guardamos tus rutas y tu historial aunque cambies de móvil.
          </p>

          <div className="flex flex-col gap-2.5 mt-4">
            <button
              type="button"
              onClick={() => setSocialProvider('Apple')}
              className="w-full py-3 rounded-[14px] bg-white dark:bg-[#162C23] border border-[#96C7AE] dark:border-[#3E765E] text-[#0F241C] dark:text-white font-semibold text-[15px] hover:bg-[#E8F4EE] dark:hover:bg-[#1E3B2F] transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current shrink-0">
                <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
              </svg>
              <span>Continuar con Apple</span>
            </button>
            <button
              type="button"
              onClick={() => setSocialProvider('Google')}
              className="w-full py-3 rounded-[14px] bg-white dark:bg-[#162C23] border border-[#96C7AE] dark:border-[#3E765E] text-[#0F241C] dark:text-white font-semibold text-[15px] hover:bg-[#E8F4EE] dark:hover:bg-[#1E3B2F] transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              <span>Continuar con Google</span>
            </button>
          </div>

          <div className="flex items-center gap-3 my-4">
            <div className="h-[1px] flex-1 bg-[#C4DACD] dark:bg-[#2D4B3F]" />
            <span className="text-[12px] text-[#4E6E61] dark:text-[#97ACA2] font-medium">
              o con tu email
            </span>
            <div className="h-[1px] flex-1 bg-[#C4DACD] dark:bg-[#2D4B3F]" />
          </div>

          <form id="register-form" onSubmit={handleRegister} className="flex flex-col gap-3">
            <div>
              <label
                htmlFor="reg-name"
                className="block text-[13px] font-medium text-[#3E5C50] dark:text-[#A6B9B0] mb-1"
              >
                Nombre
              </label>
              <input
                id="reg-name"
                type="text"
                autoComplete="name"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="Escribe tu nombre"
                className="w-full px-4 py-3 rounded-[12px] bg-white dark:bg-[#214237] border border-[#B5D1C1] dark:border-[#396253] text-[#0F241C] dark:text-white text-[15px] placeholder-[#6E8D80] dark:placeholder-[#89A297] focus:outline-none focus:border-[#249A5E] dark:focus:border-[#5BE39B]"
              />
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-[13px] font-medium text-[#3E5C50] dark:text-[#A6B9B0] mb-1"
              >
                Email
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="tu@email.com"
                className="w-full px-4 py-3 rounded-[12px] bg-white dark:bg-[#214237] border border-[#B5D1C1] dark:border-[#396253] text-[#0F241C] dark:text-white text-[15px] placeholder-[#6E8D80] dark:placeholder-[#89A297] focus:outline-none focus:border-[#249A5E] dark:focus:border-[#5BE39B]"
              />
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="block text-[13px] font-medium text-[#3E5C50] dark:text-[#A6B9B0] mb-1"
              >
                Contraseña
              </label>
              <input
                id="reg-password"
                type="password"
                autoComplete="new-password"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full px-4 py-3 rounded-[12px] bg-white dark:bg-[#214237] border border-[#B5D1C1] dark:border-[#396253] text-[#0F241C] dark:text-white text-[15px] placeholder-[#6E8D80] dark:placeholder-[#89A297] focus:outline-none focus:border-[#249A5E] dark:focus:border-[#5BE39B]"
              />
            </div>

            <label className="flex items-center gap-2.5 mt-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="sr-only"
              />
              <span
                className={`w-4 h-4 rounded-[4px] flex items-center justify-center border transition-colors ${
                  termsAccepted
                    ? 'bg-[#5BE39B] border-[#249A5E] dark:border-[#5BE39B] text-[#0D2119]'
                    : 'bg-white dark:bg-[#173026] border-[#96B8A6] dark:border-[#426657]'
                }`}
              >
                {termsAccepted && (
                  <svg
                    viewBox="0 0 16 16"
                    className="w-3 h-3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  >
                    <polyline points="3 8.5 6.5 12 13 4.5" />
                  </svg>
                )}
              </span>
              <span className="text-[12.5px] font-semibold text-[#0F241C] dark:text-white">
                Acepto los términos y la política de privacidad
              </span>
            </label>

            {formError && (
              <p className="text-[12px] text-[#C86D00] dark:text-[#F4B350] font-medium mt-1">
                {formError}
              </p>
            )}
          </form>
        </div>

        <div className="flex flex-col items-center gap-3.5 mt-5">
          <button
            type="submit"
            form="register-form"
            className="w-full py-3.5 rounded-[14px] bg-[#5BE39B] hover:bg-[#4CD48C] text-[#0B1F17] font-bold text-[16px] transition-colors cursor-pointer"
          >
            Crear cuenta
          </button>

          <button
            type="button"
            onClick={() => {
              setFormError(null);
              onNavigate('0.3-login');
            }}
            className="text-[14px] font-semibold text-[#0F241C] dark:text-white underline underline-offset-4 hover:text-[#15804A] dark:hover:text-[#5BE39B] transition-colors cursor-pointer"
          >
            Ya tengo cuenta · Iniciar sesión
          </button>
        </div>
      </div>
    );
  }

  // 0.3 - Hola de nuevo / Iniciar sesión (frame-108-2)
  if (screen === '0.3-login') {
    const handleLogin = (e: React.FormEvent) => {
      e.preventDefault();
      if (!loginEmail.trim() || !loginEmail.includes('@')) {
        setFormError('Introduce tu email para iniciar sesión.');
        return;
      }
      if (!loginPassword.trim()) {
        setFormError('Introduce tu contraseña.');
        return;
      }
      setFormError(null);
      onLoginUser(loginEmail.trim());
    };

    return (
      <div className="flex-1 flex flex-col justify-between px-5 pt-2 pb-7 overflow-y-auto no-scrollbar relative">
        {renderSocialAuthModal(true)}
        <div>
          <button
            type="button"
            aria-label="Volver"
            onClick={() => onNavigate('0.1-welcome')}
            className="w-10 h-9 rounded-[10px] bg-white dark:bg-[#213A30] border border-[#BFD6C8] dark:border-[#426657] flex items-center justify-center text-[#0F241C] dark:text-white hover:bg-[#E3F2EA] dark:hover:bg-[#2A4A3D] transition-colors cursor-pointer"
          >
            ←
          </button>

          <h1 className="text-[26px] font-extrabold text-[#0F241C] dark:text-white mt-5 tracking-tight">
            Hola de nuevo
          </h1>
          <p className="text-[14px] text-[#3E5C50] dark:text-[#B7C9C0] mt-1.5">
            Inicia sesión para recuperar tus rutas y tu historial.
          </p>

          <div className="flex flex-col gap-3 mt-5">
            <button
              type="button"
              onClick={() => setSocialProvider('Apple')}
              className="w-full py-3.5 rounded-[14px] bg-white dark:bg-[#162C23] border border-[#96C7AE] dark:border-[#3E765E] text-[#0F241C] dark:text-white font-semibold text-[15px] hover:bg-[#E8F4EE] dark:hover:bg-[#1E3B2F] transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current shrink-0">
                <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
              </svg>
              <span>Continuar con Apple</span>
            </button>
            <button
              type="button"
              onClick={() => setSocialProvider('Google')}
              className="w-full py-3.5 rounded-[14px] bg-white dark:bg-[#162C23] border border-[#96C7AE] dark:border-[#3E765E] text-[#0F241C] dark:text-white font-semibold text-[15px] hover:bg-[#E8F4EE] dark:hover:bg-[#1E3B2F] transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              <span>Continuar con Google</span>
            </button>
          </div>

          <div className="flex items-center gap-3 my-5">
            <div className="h-[1px] flex-1 bg-[#C4DACD] dark:bg-[#2D4B3F]" />
            <span className="text-[12px] text-[#4E6E61] dark:text-[#97ACA2] font-medium">
              o con tu email
            </span>
            <div className="h-[1px] flex-1 bg-[#C4DACD] dark:bg-[#2D4B3F]" />
          </div>

          <form id="login-form" onSubmit={handleLogin} className="flex flex-col gap-3.5">
            <div>
              <label
                htmlFor="login-email"
                className="block text-[13px] font-medium text-[#3E5C50] dark:text-[#A6B9B0] mb-1.5"
              >
                Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="tu@email.com"
                className="w-full px-4 py-3.5 rounded-[12px] bg-white dark:bg-[#214237] border border-[#B5D1C1] dark:border-[#396253] text-[#0F241C] dark:text-white text-[15px] placeholder-[#6E8D80] dark:placeholder-[#89A297] focus:outline-none focus:border-[#249A5E] dark:focus:border-[#5BE39B]"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-[13px] font-medium text-[#3E5C50] dark:text-[#A6B9B0] mb-1.5"
              >
                Contraseña
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Tu contraseña"
                className="w-full px-4 py-3.5 rounded-[12px] bg-white dark:bg-[#214237] border border-[#B5D1C1] dark:border-[#396253] text-[#0F241C] dark:text-white text-[15px] placeholder-[#6E8D80] dark:placeholder-[#89A297] focus:outline-none focus:border-[#249A5E] dark:focus:border-[#5BE39B]"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() =>
                  onShowToast(
                    loginEmail
                      ? `Hemos enviado un enlace de recuperación a ${loginEmail}.`
                      : 'Escribe tu email arriba para enviarte el enlace de recuperación.'
                  )
                }
                className="text-[12.5px] font-semibold text-[#0F241C] dark:text-white underline underline-offset-4 hover:text-[#15804A] dark:hover:text-[#5BE39B] transition-colors cursor-pointer"
              >
                ¿Has olvidado tu contraseña?
              </button>
            </div>

            {formError && (
              <p className="text-[12px] text-[#C86D00] dark:text-[#F4B350] font-medium">
                {formError}
              </p>
            )}
          </form>
        </div>

        <div className="flex flex-col items-center gap-3.5 mt-4">
          <button
            type="submit"
            form="login-form"
            className="w-full py-3.5 rounded-[14px] bg-[#5BE39B] hover:bg-[#4CD48C] text-[#0B1F17] font-bold text-[16px] transition-colors cursor-pointer"
          >
            Iniciar sesión
          </button>

          <button
            type="button"
            onClick={() => {
              setFormError(null);
              onNavigate('0.2-register');
            }}
            className="text-[14px] font-semibold text-[#0F241C] dark:text-white underline underline-offset-4 hover:text-[#15804A] dark:hover:text-[#5BE39B] transition-colors cursor-pointer"
          >
            ¿No tienes cuenta? · Crear cuenta
          </button>
        </div>
      </div>
    );
  }

  // 0.4 - Onboarding Paso 1 de 2: ¿Qué te interesa? (frame-109-2)
  if (screen === '0.4-onboarding-interests') {
    const radioOptions: { id: InfoLengthPreference; label: string }[] = [
      { id: 'corta', label: 'Corta · 3 claves' },
      { id: 'media', label: 'Media · 1 minuto' },
      { id: 'larga', label: 'Larga · todo el detalle' },
    ];

    return (
      <div className="flex-1 flex flex-col justify-between px-5 pt-2 pb-7">
        <div>
          <div className="flex items-center justify-between">
            <button
              type="button"
              aria-label="Volver"
              onClick={() => onNavigate('0.2-register')}
              className="w-10 h-9 rounded-[10px] bg-white dark:bg-[#213A30] border border-[#BFD6C8] dark:border-[#426657] flex items-center justify-center text-[#0F241C] dark:text-white hover:bg-[#E3F2EA] dark:hover:bg-[#2A4A3D] transition-colors cursor-pointer"
            >
              ←
            </button>

            <span className="px-3 py-1 rounded-full bg-[#D9EFE3] dark:bg-[#1C3B2E] border border-[#96C7AE] dark:border-[#2F5B48] text-[#11693C] dark:text-[#5BE39B] text-[12px] font-semibold">
              Paso 1 de 2
            </span>
          </div>

          <h1 className="text-[26px] font-extrabold text-[#0F241C] dark:text-white mt-5 tracking-tight">
            ¿Qué te interesa?
          </h1>
          <p className="text-[14px] text-[#3E5C50] dark:text-[#B7C9C0] mt-1">
            Elige al menos uno. Lo usamos para sugerirte sitios.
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
                      : 'bg-white dark:bg-[#214237] border border-[#B5D1C1] dark:border-[#3E6A5A] text-[#0F241C] dark:text-white hover:border-[#249A5E] dark:hover:border-[#5BE39B]'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>

          <div className="h-[1px] w-full bg-[#C4DACD] dark:bg-[#2A453A] my-6" />

          <h2 className="text-[17px] font-bold text-[#0F241C] dark:text-white">
            ¿Cuánta información quieres de cada sitio?
          </h2>

          <div className="flex flex-col gap-2.5 mt-3.5">
            {radioOptions.map((opt) => {
              const active = infoLength === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setInfoLength(opt.id)}
                  className={`w-full px-4 py-3.5 rounded-[12px] flex items-center gap-3 text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-[#DFF3E7] dark:bg-[#1E4234] border-[1.5px] border-[#1E8E54] dark:border-[#5BE39B]'
                      : 'bg-white dark:bg-[#1D3028] border border-[#CBE0D4] dark:border-transparent hover:border-[#7BB598] dark:hover:border-[#395B4D]'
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

          <p className="text-[12.5px] text-[#4E6E61] dark:text-[#8FA59B] mt-3.5">
            Puedes cambiarlo cuando quieras en Perfil.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (interests.length === 0) {
              onShowToast('Elige al menos un tema de interés para continuar.');
              return;
            }
            onNavigate('0.5-onboarding-location');
          }}
          className="w-full py-3.5 rounded-[14px] bg-[#5BE39B] hover:bg-[#4CD48C] text-[#0B1F17] font-bold text-[16px] transition-colors cursor-pointer"
        >
          Continuar
        </button>
      </div>
    );
  }

  // 0.5 - Onboarding Paso 2 de 2: Te llevamos de parada en parada (frame-110-2)
  return (
    <div className="flex-1 flex flex-col justify-between px-5 pt-2 pb-7">
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Volver al paso 1"
          onClick={() => onNavigate('0.4-onboarding-interests')}
          className="w-10 h-9 rounded-[10px] bg-white dark:bg-[#213A30] border border-[#BFD6C8] dark:border-[#426657] flex items-center justify-center text-[#0F241C] dark:text-white hover:bg-[#E3F2EA] dark:hover:bg-[#2A4A3D] transition-colors cursor-pointer"
        >
          ←
        </button>

        <span className="px-3 py-1 rounded-full bg-[#D9EFE3] dark:bg-[#1C3B2E] border border-[#96C7AE] dark:border-[#2F5B48] text-[#11693C] dark:text-[#5BE39B] text-[12px] font-semibold">
          Paso 2 de 2
        </span>
      </div>

      <div className="flex flex-col items-center text-center px-2 my-auto">
        <div className="w-[74px] h-[74px] rounded-[20px] bg-[#DFF3E7] dark:bg-[#234B3B] border border-[#96C7AE] dark:border-[#477A65] flex items-center justify-center shadow-xs">
          <FoldedMapIcon size="lg" />
        </div>

        <h1 className="text-[25px] font-extrabold text-[#0F241C] dark:text-white mt-5 leading-tight tracking-tight">
          Te llevamos de parada en parada
        </h1>

        <p className="text-[14.5px] text-[#2F4E42] dark:text-[#D0DFD8] mt-3 leading-relaxed">
          Usamos tu ubicación solo mientras sigues una ruta, para mostrarte la
          siguiente parada y cuánto te falta.
        </p>

        <p className="text-[12.5px] text-[#527062] dark:text-[#8DA298] mt-4">
          No la usamos en segundo plano ni la compartimos.
        </p>
      </div>

      <div className="flex flex-col items-center gap-4">
        <button
          type="button"
          onClick={() => {
            setLocationPermission(true);
            onNavigate('1.0-home');
          }}
          className="w-full py-3.5 rounded-[14px] bg-[#5BE39B] hover:bg-[#4CD48C] text-[#0B1F17] font-bold text-[16px] transition-colors cursor-pointer"
        >
          Permitir ubicación
        </button>

        <button
          type="button"
          onClick={() => {
            setLocationPermission(false);
            onNavigate('1.0-home');
          }}
          className="text-[14px] font-semibold text-[#0F241C] dark:text-white underline underline-offset-4 hover:text-[#15804A] dark:hover:text-[#5BE39B] transition-colors cursor-pointer"
        >
          Ahora no
        </button>
      </div>
    </div>
  );
}

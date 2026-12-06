import { useCallback, useEffect, useState } from 'react';

function estaEnModoStandalone() {
  if (typeof window === 'undefined') return false;
  const mediaStandalone =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  const iosStandalone = window.navigator?.standalone === true;
  return Boolean(mediaStandalone || iosStandalone);
}

function detectarTipoSafari() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return null;
  const ua = navigator.userAgent || '';
  const esOtroNavegador = /Chrome|Chromium|CriOS|FxiOS|Firefox|Edg|EdgiOS|OPR|OPiOS/.test(ua);
  const esSafari = /Safari/.test(ua) && !esOtroNavegador;
  if (!esSafari) return null;

  const esIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (esIos) return 'ios';

  const esMacos = /Macintosh|Mac OS X/.test(ua);
  return esMacos ? 'macos' : null;
}

/**
 * Hook web para gestionar la instalación de NutriTrack como PWA.
 * - Captura `beforeinstallprompt` (incluso si se disparó antes del montaje de React).
 * - Detecta si ya está instalada en modo `standalone`.
 * - Detecta Safari en iOS y macOS para mostrar instrucciones manuales de instalación.
 */
export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState(() =>
    typeof window !== 'undefined' ? window.__NUTRITRACK_INSTALL_PROMPT__ || null : null
  );
  const [instalada, setInstalada] = useState(() => estaEnModoStandalone());
  const [tipoSafari] = useState(() => detectarTipoSafari());
  const [instalando, setInstalando] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const sincronizarPromptGlobal = () => {
      if (window.__NUTRITRACK_INSTALL_PROMPT__) {
        setDeferredPrompt(window.__NUTRITRACK_INSTALL_PROMPT__);
      }
    };

    const onBeforeInstallPrompt = (event) => {
      event.preventDefault();
      window.__NUTRITRACK_INSTALL_PROMPT__ = event;
      setDeferredPrompt(event);
    };

    const onInstalled = () => {
      window.__NUTRITRACK_INSTALL_PROMPT__ = null;
      setDeferredPrompt(null);
      setInstalada(true);
    };

    sincronizarPromptGlobal();

    window.addEventListener('nutritrack-pwa-installable', sincronizarPromptGlobal);
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('nutritrack-pwa-installed', onInstalled);
    window.addEventListener('appinstalled', onInstalled);

    const media =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(display-mode: standalone)')
        : null;
    const onDisplayModeChange = (e) => {
      if (e.matches) onInstalled();
    };
    media?.addEventListener?.('change', onDisplayModeChange);

    return () => {
      window.removeEventListener('nutritrack-pwa-installable', sincronizarPromptGlobal);
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('nutritrack-pwa-installed', onInstalled);
      window.removeEventListener('appinstalled', onInstalled);
      media?.removeEventListener?.('change', onDisplayModeChange);
    };
  }, []);

  const instalar = useCallback(async () => {
    const evento = deferredPrompt || window.__NUTRITRACK_INSTALL_PROMPT__;
    if (!evento) return false;

    setInstalando(true);
    try {
      await evento.prompt();
      const { outcome } = await evento.userChoice;
      window.__NUTRITRACK_INSTALL_PROMPT__ = null;
      setDeferredPrompt(null);
      if (outcome === 'accepted') {
        setInstalada(true);
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      setInstalando(false);
    }
  }, [deferredPrompt]);

  return {
    puedeInstalar: !instalada && Boolean(deferredPrompt),
    esIosSafari: !instalada && tipoSafari === 'ios',
    esSafariMacos: !instalada && tipoSafari === 'macos',
    instalada,
    instalando,
    instalar,
  };
}

// En Android/iOS nativos la app ya corre instalada; la instalación PWA solo aplica en web.
export function usePwaInstall() {
  return {
    puedeInstalar: false,
    esIosSafari: false,
    esSafariMacos: false,
    instalada: true,
    instalando: false,
    instalar: async () => false,
  };
}

import * as qz from 'qz-tray';

let isConfigured = false;

/**
 * Configura QZ Tray con el flujo estándar de solicitud de permiso al usuario.
 */
export function configureQZSecurity(): void {
  try {
    qz.security.setCertificatePromise((resolve: (cert: string) => void) => {
      resolve("");
    });

    qz.security.setSignaturePromise(() => {
      return (resolve: (sig: string) => void) => {
        resolve("");
      };
    });

    isConfigured = true;
  } catch (err) {
    console.warn('[QZ Security] Error configurando QZ Tray:', err);
  }
}

/**
 * Conecta con QZ Tray utilizando el flujo estándar de permisos.
 */
export async function ensureQZConnected(options?: { retries?: number; delay?: number }): Promise<boolean> {
  configureQZSecurity();

  if (qz.websocket.isActive()) {
    return true;
  }

  const retries = options?.retries ?? 2;
  const delay = options?.delay ?? 1;

  await qz.websocket.connect({
    retries,
    delay
  } as any);

  return qz.websocket.isActive();
}

export function isQZSecurityConfigured(): boolean {
  return isConfigured;
}

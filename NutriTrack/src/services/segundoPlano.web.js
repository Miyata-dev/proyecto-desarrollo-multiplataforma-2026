// En web no hay tareas en segundo plano nativas.
export const TAREA_SYNC = 'nutritrack-sync-segundo-plano';
export async function registrarSyncSegundoPlano() { return false; }
export async function cancelarSyncSegundoPlano() {}
export async function probarSegundoPlano() { return false; }

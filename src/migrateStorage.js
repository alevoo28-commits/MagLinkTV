// Migra las preferencias guardadas con el nombre anterior de la app (maglinktv_*)
// a las claves nuevas (xukitv_*): favoritos, recientes, último canal, listas agregadas, etc.
// Corre una sola vez por navegador/dispositivo, antes de que arranque la app.
const OLD_PREFIX = 'maglinktv_'
const NEW_PREFIX = 'xukitv_'

export function migrateStorage() {
  try {
    const oldKeys = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith(OLD_PREFIX)) oldKeys.push(key)
    }
    for (const oldKey of oldKeys) {
      const newKey = NEW_PREFIX + oldKey.slice(OLD_PREFIX.length)
      if (localStorage.getItem(newKey) === null) {
        localStorage.setItem(newKey, localStorage.getItem(oldKey))
      }
      localStorage.removeItem(oldKey)
    }
  } catch {
    // Sin acceso a localStorage (modo privado, etc.): no hay nada que migrar
  }
}

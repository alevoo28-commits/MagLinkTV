// Integración con Android (solo cuando la app corre como APK vía Capacitor).
import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'

export function setupNative() {
  if (!Capacitor.isNativePlatform()) return

  // Botón "Atrás" del control remoto / del celular:
  // se envía como Escape para cerrar la guía, menús o ventanas abiertas.
  // Si nada lo usó (no había nada abierto), se cierra la app.
  App.addListener('backButton', () => {
    const ev = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    window.dispatchEvent(ev)
    if (!ev.defaultPrevented) App.exitApp()
  })
}

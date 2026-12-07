# Xuki TV

Reproductor de TV en vivo para navegador, celular y Android TV, pensado para usarse con control remoto. Hecho con React, Vite, Tailwind y Shaka Player.

## Requisitos

- [Node.js](https://nodejs.org) (versión LTS)
- Para generar el APK: [Android Studio](https://developer.android.com/studio)

## Uso

```bash
npm install      # una sola vez
npm run dev      # abre la app en http://localhost:5173
```

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Levanta la app en modo desarrollo |
| `npm run build` | Genera la versión optimizada en `dist/` |
| `npm run android` | Compila, copia la app al proyecto Android y lo abre en Android Studio |
| `npm run m3u -- <enlace-o-archivo> [--pais CL] [--probar]` | Agrega los canales de una lista M3U, omitiendo los que ya están |
| `npm run epg:cl` | Actualiza la guía de programación de los canales de Chile |

## Canales

- La lista de canales está en `src/data/demoChannels.json`.
- Desde la app, el botón **Lista** permite cargar listas M3U. Esos canales se guardan en el navegador del usuario.
- La guía de programación (XMLTV) está en `public/data/`.

Usá solo señales que tengas permiso de reproducir y distribuir.

## Estructura

- `src/components/` — pantallas y componentes de la interfaz
- `src/hooks/` — canales, guía de programación y reproductor (Shaka)
- `src/utils/` — filtros de canales y lectura de listas M3U
- `scripts/` — comandos de mantenimiento (listas M3U, guía)
- `android/` — proyecto Android (Capacitor)

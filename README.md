# 🌸 Her Garden: "she loves flowers… so I coded her a garden that never wilts"

A 20-second 3D reel made **entirely with code**: React + Three.js (React Three Fiber).

- The camera spirals down from the sky into a valley of flowers.
- Golden hour turns into sunset, then a blue night with stars and a rising moon.
- 950 real flowers (rose, peony, tulip, ranunculus, marigold, lotus, lavender, mogra) each turn into a **glowing night twin**.
- 200,000 blades of grass grow in tufts.
- At the end the **fireflies fly in and write "for you"** in the air, with little glowing hearts.

Made by **[@arpita_techai](https://instagram.com/arpita_techai)**

## Run it (VS Code)
You need **Node.js 18+** (https://nodejs.org).

```bash
npm install
npm run dev
```

Then open one of these in Chrome:

| Link | What you see |
|---|---|
| http://localhost:5173/?reel&code | the reel exactly as posted: garden on top, code typing below |
| http://localhost:5173/?reel | the reel full screen, no code editor |
| http://localhost:5173/ | the interactive garden: scroll to walk, click a flower |

The reel plays by itself and loops every 20 seconds.
Add `&q=medium` or `&q=low` to the link if your laptop is slow, for example `http://localhost:5173/?reel&code&q=medium`.

## Make it yours ✏️
| What to change | Where |
|---|---|
| The words the fireflies write | `src/night/FireflyHearts.jsx`, `text = 'for you'` (try her name!) |
| The POV text at the start | `src/night/Reel.jsx`, `ReelOverlay` |
| Day/night timing, colours | `src/night/tod.js` (`todAt`) |
| The camera move (spiral, orbits) | `src/night/Reel.jsx`, `camPose` |
| The code that types under the video | `src/night/CodeEditor.jsx`, `SNIPS` |
| The flowers | `public/night/daynight-atlas.png` (each flower: day image + night twin) |

## Export it as an MP4 (optional)
Keep `npm run dev` running, then in a second terminal:
```bash
pip install playwright imageio-ffmpeg
playwright install chromium
python render.py
```
You get `her_garden_reel.mp4` (1080×1920, 30 fps).

## Files
- `src/night/`: the reel
  - `Reel.jsx`: camera, timeline and titles
  - `tod.js`: time of day
  - `DayNightFlowers.jsx`: the day flowers and their night twins
  - `RealGrass.jsx`: the grass
  - `FireflyHearts.jsx`: the fireflies, hearts and "for you"
  - `NightGrade.jsx`: the moonlight colour grade
  - `CodeEditor.jsx`: the typing code
- `src/world/`, `src/garden/`: the valley (terrain, sky, sprites, photo flowers)

## Prototipo de invitación · Elías & Génesis

La ruta principal muestra la invitación 3D del 22 de enero de 2027, con seis
recuerdos por un sendero reversible. Rueda hacia abajo para avanzar y hacia
arriba para regresar; en móvil mantener pulsado los botones Caminar/Regresar.
Arrastrar el jardín permite mirar a los lados y hacia atrás. Cada llegada
detiene el desplazamiento y centra la burbuja; Enfocar recuerdo restablece la
orientación. El recorrido comienza desde una vista aérea y vuelve a ella
cuando se cierra el recuerdo final o se pulsa Vista final.
La foto inicial del jardín aparece desde el HTML; una flor SVG indica la carga
mientras se prepara WebGL. Tras dos fotogramas renderizados, el jardín 3D aparece
con una transición suave. La opción **Vista con foto** conserva los recuerdos y
el recorrido sin WebGL: las capturas reales de cada parada se encuentran en
`public/wedding/posters/`. La vista fotográfica se selecciona automáticamente
si se solicita movimiento reducido, falla WebGL, se pierde su contexto o no
carga en 25 segundos; el botón permite volver a intentar el jardín 3D.
No requiere vídeo ni audio para cargar. Sin una primera conexión no se garantiza
la apertura offline de toda la aplicación. El sonido ambiental es opcional.

- `/?garden`: jardín interactivo original
- `/?reel` y `/?reel&code`: reel original
- `/?q=low`: reduce la densidad del jardín en la invitación

La confirmación de asistencia es exclusivamente una demostración en memoria,
sin envío ni persistencia de datos. Los horarios se basan en el borrador de la
boda; las direcciones, fotografías, asignaciones e integración con Boda-EyG
quedan pendientes. Se conserva el crédito original de Her Garden.

### Videos de la invitación de prueba
Configura `VITE_WEDDING_VIDEO_INICIO` y `VITE_WEDDING_VIDEO_HISTORIA` en `.env.local` con las rutas o URLs autorizadas de cada video. Vuelve a iniciar Vite después de cambiar variables. El reproductor intenta iniciar automáticamente y permite reproducción manual si el navegador la restringe.

Para probar con un clip temporal local, coloca los archivos `recuerdo-demo.mp4` y opcionalmente `recuerdo-demo.webm` en `public/wedding/video/` y define `VITE_WEDDING_DEMO=true` en `.env.local`. No publiques videos personales sin autorización.

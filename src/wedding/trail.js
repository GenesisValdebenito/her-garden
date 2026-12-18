// Temporary silent garden clip for playback testing; replace with the couple’s approved videos.
const demo = {video: import.meta.env.BASE_URL+'wedding/video/recuerdo-demo.mp4', webm: import.meta.env.BASE_URL+'wedding/video/recuerdo-demo.webm', videoDemo:true}
const memory = url => url ? {video:url} : import.meta.env.VITE_WEDDING_DEMO==='true' ? demo : {video:null}
export const STOPS = [
  { p: .15, key: 'inicio', title: 'Nuestro comienzo', action: 'Ver recuerdo', icon: 'video', ...memory(import.meta.env.VITE_WEDDING_VIDEO_INICIO) },
  { p: .176, key: 'historia', title: 'Nuestra historia', action: 'Ver recuerdo', icon: 'video', ...memory(import.meta.env.VITE_WEDDING_VIDEO_HISTORIA) },
  { p: .207, key: 'eventos', title: 'El gran día', action: 'Ver horarios', icon: 'calendar' },
  { p: .234, key: 'detalles', title: 'Detalles de la boda', action: 'Descubrir', icon: 'flower' },
  { p: .26, key: 'confirmar', title: '¿Nos acompañas?', action: 'Confirmar asistencia', icon: 'letter' },
  { p: .282, key: 'final', title: 'Nos vemos el 22 de enero', action: 'Leer despedida', icon: 'star' },
]
export const FIRST = STOPS[0].p
export const LAST = STOPS.at(-1).p
export const nextStop = p => STOPS.findIndex(s => s.p > p + .00001)
export const previousStop = p => STOPS.findLastIndex(s => s.p < p - .00001)
export const stopInDirection = (p, direction) => direction > 0 ? nextStop(p) : previousStop(p)

// Clamp every gesture to a single stop; a reversal immediately discards queued movement.
export function moveTrail(s, direction, amount, whole = false) {
  const index = stopInDirection(s.p, direction)
  if(index < 0) return -1
  const dest = STOPS[index].p
  if ((s.target-s.p)*direction < 0) s.target=s.p
  s.target = whole ? dest : direction > 0 ? Math.min(dest,s.target+amount) : Math.max(dest,s.target-amount)
  return index
}

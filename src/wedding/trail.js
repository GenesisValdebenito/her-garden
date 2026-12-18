// Relative paths in public/wedding/ can be added once the couple supplies the clips.
export const STOPS = [
  { p: .15, key: 'inicio', title: 'Nuestro comienzo', action: 'Ver recuerdo', icon: 'video', video: null },
  { p: .176, key: 'historia', title: 'Nuestra historia', action: 'Ver recuerdo', icon: 'video', video: null },
  { p: .207, key: 'eventos', title: 'El gran día', action: 'Ver horarios', icon: 'calendar' },
  { p: .234, key: 'detalles', title: 'Detalles de la boda', action: 'Descubrir', icon: 'flower' },
  { p: .26, key: 'confirmar', title: '¿Nos acompañas?', action: 'Confirmar asistencia', icon: 'letter' },
  { p: .282, key: 'final', title: 'Nos vemos el 22 de enero', action: 'Leer despedida', icon: 'star' },
]
export const FIRST = STOPS[0].p
export const LAST = STOPS.at(-1).p
export const nextStop = p => STOPS.findIndex(s => s.p > p + 0.00001)

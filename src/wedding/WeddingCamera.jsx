import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { applyTime, camPose } from '../night/Reel'
import { reel, MOON, sm, DUR } from '../night/tod'

export const CHAPTER_TIMES = [0.7, 5.2, 7.7, 10.1, 13.3, 19.9]

export default function WeddingCamera({ chapter, reduced, onReady }) {
  const time = useRef(CHAPTER_TIMES[chapter])
  const move = useRef({ from: time.current, to: time.current, started: performance.now() })
  const ready = useRef(false)
  const v = useMemo(() => {
    const f = camPose(DUR, new THREE.Vector3(), new THREE.Vector3())
    return { p: new THREE.Vector3(), l: new THREE.Vector3(), f: f.applyAxisAngle(new THREE.Vector3(0,1,0), -0.2) }
  }, [])
  useFrame(({ camera, scene }, delta) => {
    const target = CHAPTER_TIMES[chapter]
    if (target !== move.current.to) move.current = { from: time.current, to: target, started: performance.now() }
    const m = move.current
    const elapsed = (performance.now() - m.started) / 1000
    const duration = Math.min(5, Math.max(1.7, Math.abs(m.to - m.from) * .75))
    const w = reduced ? 1 : sm(0, duration, elapsed)
    time.current = THREE.MathUtils.lerp(m.from, m.to, w)
    const t = time.current
    const el = .05 + .44 * sm(10, 17, t)
    MOON.set(v.f.x * Math.cos(el), Math.sin(el), v.f.z * Math.cos(el)).normalize()
    reel.t = t
    applyTime(t, scene)
    camPose(t, v.p, v.l)
    camera.position.copy(v.p)
    camera.lookAt(v.l)
    if (!ready.current) { ready.current = true; onReady?.() }
  }, -20)
  return null
}

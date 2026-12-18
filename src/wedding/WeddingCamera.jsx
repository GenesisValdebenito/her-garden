import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { PATH, heightAt } from '../world/terrain'
import { applyTime, walkPose } from '../night/Reel'
import { reel, MOON, sm, DUR } from '../night/tod'
import { STOPS, FIRST, LAST } from './trail'

export default function WeddingCamera({ trail, marker, onArrive, onReady }) {
  const ready = useRef(0)
  const v = useMemo(() => {
    const f = walkPose(DUR, new THREE.Vector3(), new THREE.Vector3())
    return { a: new THREE.Vector3(), b: new THREE.Vector3(), look: new THREE.Vector3(), dir: new THREE.Vector3(), anchor: new THREE.Vector3(), anchorDir: new THREE.Vector3(), axis: new THREE.Vector3(0,1,0), f: f.applyAxisAngle(new THREE.Vector3(0,1,0), -.2) }
  }, [])
  useFrame(({ camera, scene, size }, delta) => {
    const s = trail.current
    const dt = Math.min(delta, .1)
    // Continuous, monotonic progress; opening a memory never changes the camera.
    const before = s.p
    s.p = Math.min(s.target, THREE.MathUtils.damp(s.p, s.target, 4.5, dt))
    if (s.target - s.p < .000025) s.p = s.target
    const u = (s.p - FIRST) / (LAST - FIRST)
    const t = 1.5 + (DUR - 1.5) * u
    const el = .05 + .44 * sm(10, 17, t)
    MOON.set(v.f.x * Math.cos(el), Math.sin(el), v.f.z * Math.cos(el)).normalize()
    reel.t = t
    applyTime(t, scene)
    PATH.getPointAt(s.p, v.a)
    v.dir.copy(PATH.getPointAt(Math.min(s.p + .03, 1), v.b)).sub(v.a).setY(0).normalize()
    const yaw = -.12 + .3 * sm(.78, 1, u)
    v.dir.applyAxisAngle(v.axis, -yaw)
    const walking = Math.min(1, (s.p - before) * 3000)
    const eye = heightAt(v.a.x,v.a.z) + .88 + Math.sin(s.p * 1900) * .014 * walking
    camera.position.set(v.a.x, eye, v.a.z)
    camera.lookAt(v.look.set(v.a.x + v.dir.x * 6, eye - .14 + .59 * sm(.85,1,u), v.a.z + v.dir.z * 6))
    camera.updateMatrixWorld()
    const landed = STOPS.findIndex(stop => Math.abs(stop.p - s.p) < .00006 && s.target === stop.p)
    if (landed >= 0 && s.arrived !== landed) {
      s.arrived = landed
      s.holdUntil = performance.now() + 550
      onArrive(landed)
    }
    if (marker.current) {
      const stop = STOPS[s.arrived]
      if (stop && s.target === stop.p && Math.abs(s.p-stop.p) < .0027) {
        // A fixed point in the landscape. Its screen position is projected each frame.
        PATH.getPointAt(stop.p, v.anchor)
        v.anchorDir.copy(PATH.getPointAt(stop.p + .03, v.b)).sub(v.anchor).setY(0).normalize()
        const stopU = (stop.p-FIRST)/(LAST-FIRST)
        v.anchorDir.applyAxisAngle(v.axis, .12-.3*sm(.78,1,stopU))
        const side = s.arrived % 2 ? -1 : 1
        v.anchor.addScaledVector(v.anchorDir, 3.5)
        v.anchor.x += v.anchorDir.z * .35 * side
        v.anchor.z -= v.anchorDir.x * .35 * side
        v.anchor.y = heightAt(v.anchor.x,v.anchor.z) + 1.20
        v.anchor.project(camera)
        const x = (v.anchor.x*.5+.5)*size.width, y = (-v.anchor.y*.5+.5)*size.height
        const visible = v.anchor.z > -1 && v.anchor.z < 1 && x > 42 && x < size.width-42 && y > 65 && y < size.height-140
        marker.current.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`
        marker.current.style.visibility = visible ? 'visible' : 'hidden'
      } else marker.current.style.visibility = 'hidden'
    }
    // Allow the renderer to finish two frames before revealing the live scene.
    if (ready.current < 3 && ++ready.current === 3) onReady?.()
  }, -20)
  return null
}

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { PATH, heightAt } from '../world/terrain'
import { applyTime, walkPose } from '../night/Reel'
import { reel, MOON, sm, DUR } from '../night/tod'
import { STOPS, FIRST, LAST } from './trail'

const Y = new THREE.Vector3(0,1,0)
const damp = THREE.MathUtils.damp
const smooth = x => x*x*(3-2*x)
const turn = (a,b,dt) => a + Math.atan2(Math.sin(b-a),Math.cos(b-a))*(1-Math.exp(-5*dt))
function tangent(p,a,b,out) {
  PATH.getPointAt(p,a)
  return out.copy(PATH.getPointAt(Math.min(p+.03,1),b)).sub(a).setY(0).normalize()
}
function anchorAt(stop, index, v) {
  tangent(stop.p,v.anchor,v.b,v.anchorDir)
  const u=(stop.p-FIRST)/(LAST-FIRST)
  v.anchorDir.applyAxisAngle(Y,.12-.3*sm(.78,1,u))
  const side=index%2?-1:1
  v.anchor.addScaledVector(v.anchorDir,3.5)
  v.anchor.x+=v.anchorDir.z*.35*side
  v.anchor.z-=v.anchorDir.x*.35*side
  v.anchor.y=heightAt(v.anchor.x,v.anchor.z)+1.2
  return v.anchor
}

export default function WeddingCamera({ trail, marker, onArrive, onReady, onPhase }) {
  const ready=useRef(0)
  const v=useMemo(()=>{
    const f=walkPose(DUR,new THREE.Vector3(),new THREE.Vector3()).applyAxisAngle(Y,-.2)
    const vec=()=>new THREE.Vector3()
    return {a:vec(),b:vec(),dir:vec(),anchor:vec(),anchorDir:vec(),eye:vec(),look:vec(),air:vec(),airLook:vec(),mid:vec(),f,angle:0,pitch:0,pace:0,walkTime:0,clock:0,blend:1,phase:null,transition:0,transitionFrom:1}
  },[])
  useFrame(({camera,scene,size},delta)=>{
    const s=trail.current,dt=Math.min(delta,.085)
    v.clock+=dt
    if(v.phase!==s.phase){
      v.phase=s.phase
      v.transition=0;v.transitionFrom=v.blend
      if(ready.current===0)v.blend=s.phase==='welcome'||s.phase==='ended'?1:0
      v.transitionFrom=v.blend
    }
    if(s.phase==='entering'||s.phase==='outro'){
      v.transition=Math.min(1,v.transition+Math.min(delta,.25)/(s.phase==='entering'?4.2:5.2))
      v.blend=THREE.MathUtils.lerp(v.transitionFrom,s.phase==='outro'?1:0,smooth(v.transition))
      if(v.transition===1){s.phase=s.phase==='outro'?'ended':'walk';onPhase(s.phase)}
    } else v.blend=s.phase==='welcome'||s.phase==='ended'?1:0

    const before=s.p
    s.p=damp(s.p,s.target,4.1,dt)
    if(Math.abs(s.target-s.p)<.000025)s.p=s.target
    const u=THREE.MathUtils.clamp((s.p-FIRST)/(LAST-FIRST),0,1)
    const t=1.5+(DUR-1.5)*u
    const el=.05+.44*sm(10,17,t)
    MOON.set(v.f.x*Math.cos(el),Math.sin(el),v.f.z*Math.cos(el)).normalize()
    reel.t=t;applyTime(t,scene)

    // Stop, turn naturally towards the memory and require a new gesture to continue.
    const landed=STOPS.findIndex(stop=>Math.abs(stop.p-s.p)<.000025&&s.target===stop.p)
    if(landed>=0&&(s.arrived!==landed||s.inTransit)){
      s.arrived=landed;s.inTransit=false;s.holdUntil=performance.now()+850
      s.yaw=0;s.pitch=0;s.exploring=false
      onArrive(landed)
    }
    tangent(s.p,v.a,v.b,v.dir)
    v.dir.applyAxisAngle(Y,.12-.3*sm(.78,1,u))
    const speed=Math.abs(s.p-before)/Math.max(dt,.001)
    v.pace=damp(v.pace,Math.min(1,speed/.012),5,dt)
    v.walkTime+=dt*(1.4+v.pace*1.8)*Math.PI*2
    const bob=Math.sin(v.walkTime)*.024*v.pace
    const sway=Math.cos(v.walkTime*.5)*.018*v.pace
    const breath=Math.sin(v.clock*.65)*.012
    const eye=heightAt(v.a.x,v.a.z)+.88+bob+breath
    v.eye.set(v.a.x+v.dir.z*sway,eye,v.a.z-v.dir.x*sway)
    const near=!s.inTransit&&s.phase==='walk'
    if(near){
      // The active bubble stays fixed in the world while its view follows the camera.
      anchorAt(STOPS[s.arrived],s.arrived,v)
      v.dir.copy(v.anchor).sub(v.eye).setY(0).normalize()
    }
    v.angle=turn(v.angle,s.yaw||0,dt)
    v.pitch=damp(v.pitch,s.pitch||0,6,dt)
    v.dir.applyAxisAngle(Y,v.angle)
    const basePitch=near ? Math.atan2(v.anchor.y-eye-.12,3.5) : -.025
    const pitch=THREE.MathUtils.clamp(basePitch+v.pitch,-1.1,1.1)
    v.look.copy(v.eye).addScaledVector(v.dir,6*Math.cos(pitch));v.look.y+=6*Math.sin(pitch)
    // A shared panoramic composition at the beginning and the end; drift rather than cut.
    const mid=PATH.getPointAt((FIRST+LAST)/2,v.mid)
    const drift=Math.sin(v.clock*.22)*1.15
    const distance=24+Math.sin(v.clock*.16)*1.15
    v.air.set(mid.x+12+drift,mid.y+16+Math.sin(v.clock*.19)*.7,mid.z+distance)
    v.airLook.set(mid.x,mid.y-.1,mid.z-16)
    camera.position.copy(v.eye).lerp(v.air,v.blend)
    v.look.lerp(v.airLook,v.blend)
    camera.fov=55+6*v.blend
    camera.updateProjectionMatrix()
    camera.lookAt(v.look);camera.updateMatrixWorld()

    if(marker.current){
      const show=near && v.blend<.02
      if(show){
        anchorAt(STOPS[s.arrived],s.arrived,v).project(camera)
        const x=(v.anchor.x*.5+.5)*size.width,y=(-v.anchor.y*.5+.5)*size.height
        const visible=v.anchor.z>-1&&v.anchor.z<1&&x>42&&x<size.width-42&&y>65&&y<size.height-155
        marker.current.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%)`
        marker.current.style.visibility=visible?'visible':'hidden'
      } else marker.current.style.visibility='hidden'
    }
    if(ready.current<3&&++ready.current===3)onReady?.()
  },-20)
  return null
}

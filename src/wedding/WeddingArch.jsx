import { useMemo } from 'react'
import * as THREE from 'three'
import { camPose } from '../night/Reel'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { heightAt, rng } from '../world/terrain'

// A small botanical ceremony arch placed in the original camera's daytime sightline.
export default function WeddingArch() {
  const { position, rotation, curve, groups } = useMemo(() => {
    const p = new THREE.Vector3(), l = new THREE.Vector3()
    camPose(7.7, p, l)
    const f = l.sub(p).setY(0).normalize()
    const center = p.clone().addScaledVector(f, 6.4).addScaledVector(new THREE.Vector3(-f.z,0,f.x), -1.55)
    center.y = heightAt(center.x, center.z)
    const pts = [new THREE.Vector3(-1.28, 0, 0), new THREE.Vector3(-1.28, 1.45, 0)]
    for (let i = 0; i <= 24; i++) { const a = Math.PI - i / 24 * Math.PI; pts.push(new THREE.Vector3(1.28*Math.cos(a), 1.45+1.28*Math.sin(a),0)) }
    pts.push(new THREE.Vector3(1.28,0,0))
    const curve = new THREE.CatmullRomCurve3(pts)
    const r = rng(49), blooms = [], leaves = []
    for (let i=0; i<85; i++) {
      const t = .15 + r()*.7, base = curve.getPointAt(t)
      const at = [base.x+(r()-.5)*.34, base.y+(r()-.5)*.23, (r()-.5)*.32]
      const s = .07+r()*.09
      blooms.push({at,s, color:['#fff2d7','#f6d4d1','#f9eee4','#e9b5b8'][i%4]})
      leaves.push({at:[at[0]+(r()-.5)*.22,at[1]+(r()-.5)*.24,at[2]-.09],rot:[r()*3,r()*3,r()*3]})
    }
    const palette = ['#fff2d7','#f6d4d1','#f9eee4','#e9b5b8']
    const sphere = new THREE.SphereGeometry(1,8,6)
    const matrix = new THREE.Matrix4(), dummy = new THREE.Object3D()
    const make = (positions) => mergeGeometries(positions.map(({p,s,r})=>{
      dummy.position.set(...p); dummy.scale.set(...s); dummy.rotation.set(...r); dummy.updateMatrix()
      return sphere.clone().applyMatrix4(matrix.copy(dummy.matrix))
    }))
    const groups = palette.map(color=>({color,geometry:make(blooms.filter(b=>b.color===color).flatMap(b=>Array.from({length:5},(_,j)=>({p:[b.at[0]+Math.cos(j*1.256)*b.s*.56,b.at[1]+Math.sin(j*1.256)*b.s*.56,b.at[2]],s:[b.s*.58,b.s*.58,b.s*.28],r:[0,0,0]}))))}))
    groups.push({color:'#e0c38d',geometry:make(blooms.map(b=>({p:[b.at[0],b.at[1],b.at[2]+b.s*.24],s:[b.s*.36,b.s*.36,b.s*.25],r:[0,0,0]})))})
    groups.push({color:'#758950',geometry:make(leaves.map(l=>({p:l.at,s:[.085,.16,.025],r:l.rot})))})
    sphere.dispose()
    return {position:center.toArray(), rotation:Math.atan2(f.x,f.z), curve,groups}
  }, [])
  return <group position={position} rotation={[0,rotation,0]}>
    <mesh><tubeGeometry args={[curve,80,.035,8,false]}/><meshStandardMaterial color="#c3a36e" metalness={.35} roughness={.45}/></mesh>
    {groups.map(({color,geometry})=><mesh key={color} geometry={geometry}><meshStandardMaterial color={color} roughness={.85}/></mesh>)}
  </group>
}

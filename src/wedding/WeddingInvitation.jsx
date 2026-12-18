import { useCallback, useEffect, useRef, useState, Component, Suspense } from 'react'
import { Canvas, useThree, useFrame } from '@react-three/fiber'
import { useProgress } from '@react-three/drei'
import * as THREE from 'three'
import World from '../World'
import { setAmbience } from '../audio/ambience'
import { STOPS, FIRST, LAST, moveTrail, stopInDirection } from './trail'
import './wedding.css'

const events = [['Ceremonia civil','10:00'],['Ceremonia religiosa','15:15'],['Recepción','17:20']]
const query = new URLSearchParams(location.search)
const quality = ['low','medium','high'].includes(query.get('q')) ? query.get('q') : window.innerWidth < 700 ? 'low' : 'medium'
const initial = Math.max(0, STOPS.findIndex(s=>s.key===query.get('seccion')))
class GardenBoundary extends Component {
  state = {failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  componentDidCatch(){this.props.onError()}
  render(){return this.state.failed ? null : this.props.children}
}
const poster = key => `${import.meta.env.BASE_URL}wedding/posters/${key}.webp`

function GardenContext({onError, ready, onSlow}) {
  const sample=useRef({start:0,frames:0,slow:0,warm:0})
  useFrame(()=>{
    const now=performance.now(),s=sample.current
    if(!ready||document.hidden){s.start=0;s.frames=0;s.slow=0;s.warm=0;return}
    if(!s.warm){s.warm=now;return}
    if(now-s.warm<1500)return
    if(!s.start){s.start=now;s.frames=0;return}
    s.frames++
    if(now-s.start>=3500){
      s.slow=s.frames*1000/(now-s.start)<22?s.slow+1:0
      if(s.slow>=2)onSlow()
      s.start=now;s.frames=0
    }
  })
  const gl=useThree(state=>state.gl)
  useEffect(()=>{
    const canvas=gl.domElement
    const lost=e=>{e.preventDefault();onError()}
    canvas.addEventListener('webglcontextlost',lost)
    return ()=>canvas.removeEventListener('webglcontextlost',lost)
  },[gl,onError])
  return null
}

function WelcomeGate({ready,simple,posterReady,failed,slow,onSimple,onEnter}){
  const {progress,total}=useProgress()
  const complete=simple?posterReady:ready
  const value=complete?100:simple?35:Math.min(90,25+Math.round((total?progress:0)*.65))
  return <section className="w-gate" aria-label="Bienvenida" aria-busy={!complete}>
    <div className="w-gate-stars" aria-hidden="true">{Array.from({length:15},(_,i)=><i key={i} style={{'--x':(i*37+9)%100+'%','--y':(i*23+7)%100+'%','--delay':-(i%7)+'s'}}/>)}</div>
    <div className="w-gate-content">
      <span className="w-gate-star" aria-hidden="true">✦</span>
      <h1>Elías &amp; Génesis</h1>
      <p className="w-gate-sub">{simple?'Preparando la vista simple':'Preparando el sendero'} · 22 de enero de 2027</p>
      <div className="w-gate-track" role="progressbar" aria-label="Carga de la invitación" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}><span style={{width:value+'%'}}/></div>
      <p className="w-gate-percent" aria-live="polite">{value}%</p>
      <button className="w-gate-enter" onClick={onEnter} disabled={!complete}>Entrar al jardín</button>
      {failed?<p className="w-gate-advice" role="status">El jardín 3D no está disponible. Puedes recorrerlo en vista simple.</p>:!simple&&<><p className="w-gate-advice" role="status">{slow?'Tu dispositivo podría tener dificultades con el jardín 3D. Te recomendamos la vista simple.':''}</p><button className="w-gate-simple" onClick={onSimple}>Usar vista simple</button></>}
    </div>
  </section>
}

function GardenLoading(){
  return <div className="w-loading" role="status" aria-live="polite">
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path className="w-grow-ground" d="M15 55h34" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
      <path className="w-grow-stem" d="M32 54C31 43 35 32 32 22M32 43C23 43 17 38 17 31C25 31 31 35 32 43M33 37C41 37 47 31 47 25C39 25 34 30 33 37" stroke="#c2d2a2" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
      <g className="w-grow-flower" fill="#f3d8bd" stroke="#f9e7c6" strokeWidth=".65"><path d="M32 22C21 20 20 10 26 9 29 8 31 11 32 14 33 10 36 7 40 10 45 14 41 20 32 22Z"/><path d="M32 22C40 13 48 16 45 22 43 27 37 26 32 22ZM32 22C24 13 16 16 19 22 21 27 27 26 32 22Z"/><circle cx="32" cy="22" r="2.5" fill="#e7bc77"/></g>
      <g className="w-grow-spark" fill="#f7e3aa"><path d="M49 11l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/><circle cx="14" cy="17" r="1.5"/></g>
    </svg>
    <span>Preparando nuestro jardín del amor<span className="w-loading-dots" aria-hidden="true">…</span></span>
  </div>
}

function Glyph({type}) {
  const paths = {
    video:<><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/></>,
    calendar:<><rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4m8-4v4M4 10h16m-12 5h2m4 0h2"/></>,
    flower:<><path d="M12 12c-8-1-7-8-3-8 2 0 3 2 3 4 0-6 7-5 7-1 0 2-2 4-7 5 8 1 7 8 3 8-2 0-3-2-3-4 0 6-7 5-7 1 0-2 2-4 7-5Z"/><circle cx="12" cy="12" r="2"/></>,
    letter:<><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></>,
    star:<path d="M12 2c0 6 4 10 10 10-6 0-10 4-10 10 0-6-4-10-10-10 6 0 10-4 10-10Z"/>,
    sound:<><path d="M4 9h4l5-4v14l-5-4H4zM16 9c2 2 2 4 0 6m2-9c4 4 4 8 0 12"/></>,
    mute:<><path d="M4 9h4l5-4v14l-5-4H4zM17 10l4 4m0-4-4 4"/></>,
    arrow:<path d="M4 12h15m-6-6 6 6-6 6"/>,
    back:<path d="M20 12H5m6-6-6 6 6 6"/>,
    focus:<><circle cx="12" cy="12" r="4"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/></>,
    hand:<><path d="M8 13V6a2 2 0 0 1 4 0v5-2a2 2 0 0 1 4 0v2-1a2 2 0 0 1 4 0v5c0 4-3 6-6 6h-2c-3 0-5-3-7-6l-1-2a2 2 0 0 1 3-2l1 2Z"/><path d="M4 5c0-2 2-4 4-4m7 4c0-2-2-4-4-4"/></>,
    wheel:<><rect x="7" y="2" width="10" height="17" rx="5"/><path d="M12 6v4m-3 12 3 2 3-2"/></>,
    compass:<><circle cx="12" cy="12" r="9"/><path d="m15 9-2 5-4 1 2-5z"/></>,
    close:<path d="m6 6 12 12M18 6 6 18"/>,
  }
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">{paths[type]}</svg>
}
function RSVP(){
  const [name,setName]=useState('')
  const [choice,setChoice]=useState('yes')
  const [selected,setSelected]=useState([])
  const [diet,setDiet]=useState('')
  const [transport,setTransport]=useState(false)
  const [saved,setSaved]=useState(false)
  const [error,setError]=useState('')
  if(saved) return <div className="w-success" role="status"><h3>¡Gracias, {name.trim()}!</h3><p>Tu respuesta de prueba está lista. No se ha enviado a los novios.</p><button className="w-link" onClick={()=>setSaved(false)}>Editar mi respuesta</button></div>
  return <form className="w-form" onSubmit={e=>{e.preventDefault(); if(choice==='yes'&&!selected.length){setError('Selecciona al menos un evento.');return} setError('');setSaved(true)}}>
    <label>Tu nombre<input value={name} required onChange={e=>setName(e.target.value)} autoComplete="name" placeholder="Nombre y apellido"/></label>
    <fieldset><legend>¿Podrás acompañarnos?</legend><div className="w-choices">
      <label><input type="radio" name="attendance" checked={choice==='yes'} onChange={()=>setChoice('yes')}/> Sí, asistiré</label>
      <label><input type="radio" name="attendance" checked={choice==='no'} onChange={()=>{setChoice('no');setError('')}}/> No podré</label>
    </div></fieldset>
    {choice==='yes'&&<><fieldset><legend>Selecciona los eventos</legend><div className="w-checks">{events.map(([event])=><label key={event}><input type="checkbox" checked={selected.includes(event)} onChange={e=>{setSelected(s=>e.target.checked?[...s,event]:s.filter(x=>x!==event));setError('')}}/>{event}</label>)}</div></fieldset>
      <label>Restricciones alimentarias <input value={diet} onChange={e=>setDiet(e.target.value)} placeholder="Opcional"/></label>
      <label className="w-inline"><input type="checkbox" checked={transport} onChange={e=>setTransport(e.target.checked)}/> Necesito transporte</label></>}
    {error&&<p role="alert" className="w-error">{error}</p>}
    <button className="w-primary" type="submit">Guardar respuesta de prueba</button>
    <small className="w-demo">Demostración local · no envía datos.</small>
  </form>
}
function Memory({stop}){
  const video=useRef(null)
  const [blocked,setBlocked]=useState(false)
  const [unavailable,setUnavailable]=useState(false)
  useEffect(()=>{
    const el=video.current
    if(!el)return
    let mounted=true
    el.play().catch(()=>{if(!mounted)return;el.muted=true;return el.play().catch(()=>{if(mounted)setBlocked(true)})})
    return ()=>{mounted=false;el.pause()}
  },[stop])
  return stop.video&&!unavailable
    ? <div className="w-memory-player"><video ref={video} className="w-memory-video" controls autoPlay playsInline preload="auto" poster={poster(stop.key)} onPlay={()=>setBlocked(false)} onError={()=>setUnavailable(true)}>
      <source src={stop.video} type="video/mp4"/>{stop.webm&&<source src={stop.webm} type="video/webm"/>}
      Tu navegador no puede reproducir este video.
      </video>{blocked&&<button className="w-return" onClick={()=>video.current?.play().catch(()=>{})}>Reproducir video</button>}{stop.videoDemo&&<p className="w-note">Video de prueba del jardín · recuerdo definitivo pendiente.</p>}</div>
    : <div className="w-memory-empty"><p>Este recuerdo está reservado para nuestro video.</p><small>{unavailable?'No se pudo reproducir el video.':'El video se añadirá en la invitación definitiva.'}</small></div>
}
function StopDialog({index,onClose}){
  const ref=useRef(null),stop=STOPS[index]
  useEffect(()=>{
    let el=ref.current; el.showModal()
    return ()=>{if(el.open)el.close()}
  },[])
  return <dialog aria-label={stop.title} className={'w-dialog'+(stop.icon==='video'?' w-dialog-video':'')} ref={ref} onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
    <div className="w-dialog-inner">
      <button className="w-close" aria-label="Cerrar recuerdo" onClick={onClose}><Glyph type="close"/></button>
      <h2>{stop.title}</h2>
      {stop.icon==='video'&&<Memory stop={stop}/>}
      {index===2&&<><p className="w-note">Viernes, 22 de enero de 2027</p><div className="w-events">{events.map(([name,time])=><div key={name}><time>{time}</time><span>{name}</span></div>)}</div><p className="w-note">Las direcciones se añadirán en la invitación definitiva.</p></>}
      {index===3&&<dl className="w-details"><div><dt>Vestimenta formal</dt><dd>Adultos y niños. Los colores por familia se compartirán en tu invitación personalizada.</dd></div><div><dt>Regalos</dt><dd>Tu presencia es nuestro mejor regalo.</dd></div><div><dt>Transporte y alimentación</dt><dd>Cuéntanos tus necesidades al confirmar.</dd></div></dl>}
      {index===4&&<RSVP/>}
      {index===5&&<><p className="w-letter">Todo lo hizo hermoso en su tiempo.</p><p className="w-note">Eclesiastés 3:11</p><p className="w-letter">Con cariño, Elías y Génesis.</p></>}
      <button className="w-return" onClick={onClose}>Volver al jardín <Glyph type="arrow"/></button>
    </div>
  </dialog>
}

export default function WeddingInvitation(){
  const [chapter,setChapter]=useState(initial), [near,setNear]=useState(true)
  const [ready,setReady]=useState(false), [simple,setSimple]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [entered,setEntered]=useState(false), [posterReady,setPosterReady]=useState(false)
  const [slow,setSlow]=useState(()=>Boolean((navigator.deviceMemory && navigator.deviceMemory<=2)||(navigator.hardwareConcurrency && navigator.hardwareConcurrency<=2)))
  const [dismissed,setDismissed]=useState(false)
  const onSlow=useCallback(()=>setSlow(true),[])
  const [failed,setFailed]=useState(false), [sound,setSound]=useState(false), [dialog,setDialog]=useState(null)
  const [phase,setPhase]=useState(initial===0?'welcome':'walk')
  const [holding,setHolding]=useState(0), [exploring,setExploring]=useState(false)
  const [coach,setCoach]=useState(initial===0), [atStart,setAtStart]=useState(initial===0), [atEnd,setAtEnd]=useState(initial===STOPS.length-1)
  const trail=useRef({p:STOPS[initial].p,target:STOPS[initial].p,arrived:initial,holdUntil:0,phase:initial===0?'welcome':'walk',yaw:0,pitch:0,exploring:false,inTransit:false})
  const marker=useRef(null), drag=useRef(null), hold=useRef(null), wheel=useRef({locked:false,timer:0,active:false}), touched=useRef(false)
  const cancelHold=useCallback(()=>{
    if(hold.current){cancelAnimationFrame(hold.current.raf);hold.current=null}
    setHolding(0)
  },[])
  const onPhase=useCallback(p=>{trail.current.phase=p;setPhase(p)},[])
  const focus=useCallback(()=>{
    const s=trail.current;s.yaw=0;s.pitch=0;s.exploring=false;setExploring(false)
  },[])
  const onArrive=useCallback(i=>{
    cancelHold();if(wheel.current.active)wheel.current.locked=true
    setChapter(i);setNear(true);setAtStart(i===0);setAtEnd(i===STOPS.length-1);focus()
  },[cancelHold,focus])
  const onReady=useCallback(()=>setReady(true),[])
  const onError=useCallback(()=>{
    const s=trail.current
    s.p=s.target=STOPS[s.arrived].p;s.inTransit=false
    if(s.phase==='entering')onPhase('walk')
    if(s.phase==='outro')onPhase('ended')
    onArrive(s.arrived)
    setFailed(true);setSimple(true);setReady(false)
  },[onArrive,onPhase])
  const toggleMode=()=>{
    cancelHold()
    if(simple){setFailed(false);setReady(false);setSimple(false);setDismissed(false)}
    else{const s=trail.current;s.p=s.target=STOPS[s.arrived].p;s.inTransit=false;onArrive(s.arrived);if(s.phase==='entering')onPhase('walk');if(s.phase==='outro')onPhase('ended');setReady(false);setSimple(true)}
  }
  useEffect(()=>{
    if(simple)return
    try{
      const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2')
      if(!gl){onError();return}
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }catch{onError()}
  },[simple,onError])
  useEffect(()=>{
    const image=new Image()
    const done=()=>setPosterReady(true)
    image.onload=done;image.onerror=done
    image.src=poster(initial===0?'panorama-dia':STOPS[initial].key)
    return ()=>{image.onload=image.onerror=null}
  },[])
  useEffect(()=>{setAmbience(sound&&!(dialog!==null&&STOPS[dialog].icon==='video'))},[sound,dialog])
  useEffect(()=>{
    if(ready||simple)return
    const timeout=setTimeout(onError,25000)
    return ()=>clearTimeout(timeout)
  },[ready,simple,onError])
  useEffect(()=>{
    if(!ready&&!simple)return
    const timer=setTimeout(()=>[...STOPS.map(stop=>stop.key),'panorama-dia','panorama-noche'].forEach(key=>{const image=new Image();image.src=poster(key)}),800)
    return ()=>clearTimeout(timer)
  },[ready,simple])
  useEffect(()=>{document.documentElement.removeAttribute('data-wedding-boot')},[])
  const begin=useCallback(()=>{
    if(!entered||(!ready&&!simple))return
    if(trail.current.phase==='welcome'){focus();onPhase(simple?'walk':'entering');setCoach(true)}
  },[entered,ready,simple,onPhase,focus])
  const finalView=useCallback(()=>{
    cancelHold();focus();onPhase(simple?'ended':'outro')
  },[cancelHold,focus,onPhase,simple])
  const returnToEnd=useCallback(()=>{
    focus();onPhase(simple?'walk':'entering')
  },[focus,onPhase,simple])
  const move=useCallback((direction,amount,whole=false)=>{
    const s=trail.current
    if(!entered||dialog!==null||(!ready&&!simple))return false
    if(s.phase==='welcome'){if(direction>0)begin();return false}
    if(s.phase==='ended'){if(direction<0)returnToEnd();return false}
    if(s.phase!=='walk'||performance.now()<s.holdUntil&&!whole)return false
    if(direction>0&&s.p>=LAST-.00001)return false
    if(direction<0&&s.p<=FIRST+.00001)return false
    const next=stopInDirection(s.p,direction)
    if(next<0)return false
    setCoach(false)
    if(simple){s.p=s.target=STOPS[next].p;s.arrived=next;s.inTransit=false;onArrive(next);return false}
    if(!s.inTransit){s.inTransit=true;focus()}
    moveTrail(s,direction,amount,whole)
    setNear(false);setAtStart(false);setAtEnd(false)
    return true
  },[entered,dialog,ready,simple,begin,returnToEnd,onArrive,focus])
  const moveRef=useRef(move);moveRef.current=move
  const startHold=(event,direction)=>{
    if(event.pointerType!=='touch'&&event.pointerType!=='pen')return
    touched.current=true
    event.preventDefault();try{event.currentTarget.setPointerCapture?.(event.pointerId)}catch{}
    cancelHold()
    if(!moveRef.current(direction,.0007))return
    setHolding(direction)
    const state={raf:0,prev:performance.now()};hold.current=state
    const tick=now=>{
      if(hold.current!==state)return
      if(!moveRef.current(direction,Math.min(now-state.prev,50)*.0000115)){cancelHold();return}
      state.prev=now;state.raf=requestAnimationFrame(tick)
    }
    state.raf=requestAnimationFrame(tick)
  }
  const moveClick=(e,direction)=>{
    if(touched.current&&e.detail!==0){touched.current=false;return}
    touched.current=false
    move(direction,LAST,true)
  }
  const wheelMove=e=>{
    if(control(e)||Math.abs(e.deltaY)<1)return
    const w=wheel.current;w.active=true;clearTimeout(w.timer)
    w.timer=setTimeout(()=>{w.active=false;w.locked=false},220)
    if(w.locked)return
    if(trail.current.phase==='welcome'||trail.current.phase==='ended')w.locked=true
    move(Math.sign(e.deltaY),Math.min(Math.abs(e.deltaY)*(e.deltaMode===1?18:1),180)*.000045)
  }
  useEffect(()=>{
    document.title='Elías & Génesis · 22 de enero de 2027';document.documentElement.lang='es'
    const stop=()=>cancelHold()
    window.addEventListener('blur',stop);document.addEventListener('visibilitychange',stop)
    return ()=>{setAmbience(false);cancelHold();clearTimeout(wheel.current.timer);window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',stop)}
  },[cancelHold])
  useEffect(()=>{
    const key=e=>{
      if(!entered||dialog!==null||e.target.closest('input, textarea, select, button, video'))return
      if(['ArrowDown','ArrowUp',' '].includes(e.key)){e.preventDefault();if(!e.repeat)move(e.key==='ArrowUp'?-1:1,LAST,true)}
      if(['ArrowLeft','ArrowRight'].includes(e.key)&&trail.current.phase==='walk'&&!simple){e.preventDefault();trail.current.yaw+=(e.key==='ArrowLeft'?1:-1)*.25;trail.current.exploring=true;setExploring(true)}
      if(e.key==='Home'){e.preventDefault();focus()}
    }
    window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)
  },[entered,move,dialog,simple,focus])
  const stop=STOPS[chapter], active=ready||simple, walking=phase==='walk'
  const overview=phase==='welcome'?'panorama-dia':phase==='ended'?'panorama-noche':null
  const control=e=>e.target.closest('button, input, video, dialog, a, label')
  const endDrag=()=>{drag.current=null}
  const openMemory=()=>{cancelHold();setDialog(chapter);focus()}
  const closeMemory=()=>{const final=dialog===STOPS.length-1;setDialog(null);if(final)finalView()}
  return <main className={'w-invite w-chapter-'+chapter+(simple?' w-simple':'')+' w-phase-'+phase+(dialog!==null?' w-reading':'')} onWheel={wheelMove}
    onPointerDown={e=>{if(entered&&!simple&&walking&&!control(e)&&e.isPrimary&&(e.pointerType!=='mouse'||e.button===0)){drag.current={x:e.clientX,y:e.clientY,id:e.pointerId};try{e.target.setPointerCapture?.(e.pointerId)}catch{}}}}
    onPointerMove={e=>{
      if(drag.current?.id!==e.pointerId)return
      const d=drag.current,s=trail.current
      s.yaw=THREE.MathUtils.euclideanModulo(s.yaw+(e.clientX-d.x)*.006+Math.PI,2*Math.PI)-Math.PI;s.pitch=THREE.MathUtils.clamp(s.pitch+(e.clientY-d.y)*.004,-.85,.85)
      d.x=e.clientX;d.y=e.clientY;s.exploring=true;setExploring(true);setCoach(false)
    }}
    onPointerUp={endDrag} onPointerCancel={endDrag}>
    <div className="w-scene" aria-hidden="true">
      <div className="w-poster-stack">
        {STOPS.slice(Math.max(0,chapter-1),chapter+1).map(s=><img key={s.key} data-stop={s.key} className={'w-poster'+(s.key===stop.key?' active':'')} src={poster(s.key)} alt="" draggable="false" fetchPriority={s.key===stop.key?'high':'low'}/>)}
        {overview&&<img key={overview} className="w-poster active w-panorama" src={poster(overview)} alt="" draggable="false" fetchPriority="high"/>}
      </div>
      {!simple&&!failed&&<div className={'w-live'+(ready?' is-ready':'')}><GardenBoundary onError={onError}><Canvas dpr={[1,quality==='high'?1.5:1]} gl={{antialias:false,powerPreference:'high-performance',toneMapping:THREE.ACESFilmicToneMapping,toneMappingExposure:1.05}} camera={{fov:55,near:.05,far:2000,position:[26,46,118]}} shadows><GardenContext onError={onError} ready={ready} onSlow={onSlow}/><Suspense fallback={null}><World quality={quality} wedding chapter={chapter} trail={trail} marker={marker} onArrive={onArrive} onReady={onReady} onPhase={onPhase}/></Suspense></Canvas></GardenBoundary></div>}
    </div>
    <div className="w-shade" aria-hidden="true"/>
    <div className="w-interface" hidden={!entered}>
    <header className="w-top"><div className="w-names"><h1>Elías <i>&</i> Génesis</h1><p>22 de enero de 2027</p></div>
      <div className="w-top-actions"><button aria-label={sound?'Silenciar jardín':'Activar sonido'} onClick={()=>setSound(!sound)} aria-pressed={sound}><Glyph type={sound?'sound':'mute'}/></button><button onClick={toggleMode} aria-pressed={simple}>{failed?'Reintentar jardín 3D':simple?'Activar jardín 3D':'Vista simple'}</button></div>
    </header>
    {entered&&slow&&!simple&&!dismissed&&<aside className="w-performance" role="status"><p>¿El jardín va lento? Te recomendamos la vista simple.</p><button onClick={toggleMode}>Usar vista simple</button><button onClick={()=>setDismissed(true)} aria-label="Seguir en 3D">Continuar en 3D</button></aside>}
    {entered&&!ready&&!simple&&<GardenLoading/>}
    {active&&walking&&near&&chapter===STOPS.length-1&&!exploring&&<div className="w-final-signature" aria-hidden="true">Elías &amp; Génesis</div>}
    {!simple&&walking&&<div className={'w-marker'+(!ready?' w-marker-loading':'')} ref={marker} style={{visibility:'hidden'}}><button key={chapter} className="w-orb" aria-label={stop.action+': '+stop.title} tabIndex={near&&ready?0:-1} onClick={openMemory}><Glyph type={stop.icon}/><span className="w-orb-glint"/><span className="w-orb-spark one"/><span className="w-orb-spark two"/></button></div>}
    {active&&phase==='welcome'&&<div className="w-overview-card">
      <p>Bienvenidos a nuestro jardín</p><h2>El amor florece</h2>
      <button className="w-primary" onClick={begin}>Comenzar recorrido <Glyph type="arrow"/></button>
      <div className="w-start-guide"><Glyph type="wheel"/><span className="w-desktop-hint">Rueda hacia abajo para comenzar</span><Glyph type="hand"/><span className="w-mobile-hint">Pulsa para entrar al jardín</span></div>
    </div>}
    {active&&walking&&<footer className="w-bottom">
      {coach&&<div className="w-coach" role="status"><span className="w-coach-desktop"><Glyph type="wheel"/> Rueda hacia abajo para avanzar · arrastra para mirar</span><span className="w-coach-mobile"><Glyph type="hand"/> Mantén pulsado para caminar · arrastra para mirar</span></div>}
      <div className={'w-discovery'+(near?' visible':'')} aria-hidden={!near}>
        <button className="w-discovery-button" tabIndex={near?0:-1} onClick={openMemory}><span className="w-discovery-icon"><Glyph type={stop.icon}/></span><span><strong>{stop.title}</strong><small>{stop.action}</small></span><Glyph type="arrow"/></button>
      </div>
      {!simple&&exploring&&<button className="w-refocus" onClick={focus}><Glyph type="focus"/> Enfocar {near?'recuerdo':'sendero'}</button>}
      <div className="w-walk-row">
        <button className={'w-walk w-back'+(holding===-1?' holding':'')} disabled={atStart} onPointerDown={e=>startHold(e,-1)} onPointerUp={cancelHold} onPointerCancel={cancelHold} onLostPointerCapture={cancelHold} onClick={e=>moveClick(e,-1)}><Glyph type="back"/> Regresar</button>
        {atEnd&&near?<button className="w-walk w-finish" onClick={finalView}>Vista final <Glyph type="arrow"/></button>:<button className={'w-walk w-forward'+(holding===1?' holding':'')+(coach?' w-prompt':'')} disabled={atEnd} onPointerDown={e=>startHold(e,1)} onPointerUp={cancelHold} onPointerCancel={cancelHold} onLostPointerCapture={cancelHold} onClick={e=>moveClick(e,1)}>Caminar <Glyph type="arrow"/></button>}
      </div>
      <div className="w-hint"><span className="w-desktop-hint">Rueda ↓ avanzar · ↑ regresar · arrastra para mirar</span><span className="w-mobile-hint">{simple?'Pulsa para avanzar o regresar':'Mantén pulsado · desliza para mirar alrededor'}</span></div>
      <div className="w-progress" aria-label={'Recuerdo '+(chapter+1)+' de '+STOPS.length}>{STOPS.map((s,i)=><span key={s.key} className={i<=chapter?'seen':''}/>)}</div>
    </footer>}
    {active&&phase==='ended'&&<div className="w-overview-card w-end-card"><p>Gracias por recorrer nuestro jardín</p><h2>Elías &amp; Génesis</h2><button className="w-primary" onClick={returnToEnd}><Glyph type="back"/> Volver al sendero</button></div>}
    <span className="w-visually-hidden" aria-live="polite">{near?stop.title:''}</span>
    </div>
    {!entered&&<WelcomeGate ready={ready} simple={simple} posterReady={posterReady} failed={failed} slow={slow} onSimple={toggleMode} onEnter={()=>setEntered(true)}/>}
    {dialog!==null&&<StopDialog index={dialog} onClose={closeMemory}/>}
  </main>
}

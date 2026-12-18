import { useCallback, useEffect, useRef, useState, Component, Suspense } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import World from '../World'
import { setAmbience } from '../audio/ambience'
import { STOPS, LAST, nextStop } from './trail'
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

function GardenContext({onError}) {
  const gl=useThree(state=>state.gl)
  useEffect(()=>{
    const canvas=gl.domElement
    const lost=e=>{e.preventDefault();onError()}
    canvas.addEventListener('webglcontextlost',lost)
    return ()=>canvas.removeEventListener('webglcontextlost',lost)
  },[gl,onError])
  return null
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
  return stop.video
    ? <video className="w-memory-video" controls playsInline preload="metadata" src={stop.video}/>
    : <div className="w-memory-empty"><span className="w-orb miniature"><Glyph type="video"/></span><p>Este recuerdo está reservado para nuestro video.</p><small>El video se añadirá en la próxima versión.</small></div>
}
function StopDialog({index,onClose}){
  const ref=useRef(null),stop=STOPS[index]
  useEffect(()=>{
    let el=ref.current; el.showModal()
    return ()=>{if(el.open)el.close()}
  },[])
  return <dialog className="w-dialog" ref={ref} onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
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
  const [failed,setFailed]=useState(false), [sound,setSound]=useState(false), [dialog,setDialog]=useState(null)
  const trail=useRef({p:STOPS[initial].p,target:STOPS[initial].p,arrived:initial,holdUntil:0})
  const marker=useRef(null), drag=useRef(null)
  const onArrive=useCallback(i=>{setChapter(i);setNear(true)},[])
  const onReady=useCallback(()=>setReady(true),[])
  const onError=useCallback(()=>{
    const s=trail.current
    s.p=s.target=STOPS[s.arrived].p
    setChapter(s.arrived);setNear(true)
    setFailed(true);setSimple(true);setReady(false)
  },[])
  const toggleMode=()=>{
    if(simple){setFailed(false);setReady(false);setSimple(false)}
    else{const s=trail.current;s.p=s.target=STOPS[s.arrived].p;setChapter(s.arrived);setNear(true);setReady(false);setSimple(true)}
  }
  useEffect(()=>{
    if(ready||simple)return
    const timeout=setTimeout(onError,25000)
    return ()=>clearTimeout(timeout)
  },[ready,simple,onError])
  useEffect(()=>{
    // Warm the next photo so the photo-only walk remains immediate.
    if(chapter+1<STOPS.length){const image=new Image();image.src=poster(STOPS[chapter+1].key)}
  },[chapter])
  useEffect(()=>{
    if(!ready&&!simple)return
    // Download the small static views after the renderer is ready, not during its critical load.
    const timer=setTimeout(()=>STOPS.forEach(stop=>{const image=new Image();image.src=poster(stop.key)}),800)
    return ()=>clearTimeout(timer)
  },[ready,simple])
  useEffect(()=>{
    document.documentElement.removeAttribute('data-wedding-boot')
  },[])
  const advance=useCallback((amount,whole=false)=>{
    if(dialog!==null||(!ready&&!simple))return
    const s=trail.current, next=nextStop(s.p)
    if(next===-1||performance.now()<s.holdUntil&&!whole)return
    if(simple){s.p=s.target=STOPS[next].p;s.arrived=next;onArrive(next);return}
    s.target=Math.min(STOPS[next].p,s.target+amount)
    if(s.target-s.p>.00006)setNear(false)
  },[dialog,ready,simple,onArrive])
  useEffect(()=>{document.title='Elías & Génesis · 22 de enero de 2027';document.documentElement.lang='es';return()=>setAmbience(false)},[])
  useEffect(()=>{
    const key=e=>{if(dialog!==null||e.target.closest('input, textarea, select, button, video'))return;if(['ArrowRight','ArrowDown',' '].includes(e.key)){e.preventDefault();advance(.005)}}
    window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)
  },[advance,dialog])
  const stop=STOPS[chapter]
  const control=e=>e.target.closest('button, input, video, dialog, a, label')
  const endDrag=()=>{drag.current=null}
  return <main className={'w-invite w-chapter-'+chapter+(simple?' w-simple':'')} onWheel={e=>{if(!control(e)&&e.deltaY>0)advance(Math.min(e.deltaMode===1?e.deltaY*18:e.deltaY,180)*.000045)}}
    onPointerDown={e=>{if(!control(e)&&e.isPrimary){drag.current={y:e.clientY,id:e.pointerId};e.target.setPointerCapture?.(e.pointerId)}}}
    onPointerMove={e=>{if(drag.current?.id!==e.pointerId)return;const d=e.clientY-drag.current.y;drag.current.y=e.clientY;if(d>0)advance(Math.min(d,80)*.000075)}}
    onPointerUp={endDrag} onPointerCancel={endDrag}>
    <div className="w-scene" aria-hidden="true">
      <div className="w-poster-stack">
        {STOPS.slice(Math.max(0,chapter-1),chapter+1).map(s=><img key={s.key} data-stop={s.key} className={'w-poster'+(s.key===stop.key?' active':'')} src={poster(s.key)} alt="" draggable="false" fetchPriority={s.key===stop.key?'high':'low'}/>)}
      </div>
      {!simple&&!failed&&<div className={'w-live'+(ready?' is-ready':'')}><GardenBoundary onError={onError}><Canvas dpr={[1,quality==='high'?1.5:1]} gl={{antialias:false,powerPreference:'high-performance',toneMapping:THREE.ACESFilmicToneMapping,toneMappingExposure:1.05}} camera={{fov:55,near:.05,far:2000,position:[26,46,118]}} shadows><GardenContext onError={onError}/><Suspense fallback={null}><World quality={quality} wedding chapter={chapter} trail={trail} marker={marker} onArrive={onArrive} onReady={onReady}/></Suspense></Canvas></GardenBoundary></div>}
    </div>
    <div className="w-shade" aria-hidden="true"/>
    <header className="w-top"><div className="w-names"><h1>Elías <i>&</i> Génesis</h1><p>22 de enero de 2027</p></div>
      <div className="w-top-actions"><button aria-label={sound?'Silenciar jardín':'Activar sonido'} onClick={()=>{setAmbience(!sound);setSound(!sound)}} aria-pressed={sound}><Glyph type={sound?'sound':'mute'}/></button><button onClick={toggleMode} aria-pressed={simple}>{failed?'Reintentar jardín 3D':simple?'Activar jardín 3D':'Vista con foto'}</button></div>
    </header>
    {!ready&&!simple&&<GardenLoading/>}
    {!simple&&<div className={'w-marker'+(!ready?' w-marker-loading':'')} ref={marker} style={{visibility:'hidden'}}><button key={chapter} className="w-orb" aria-label={stop.action+': '+stop.title} tabIndex={near&&ready?0:-1} onClick={()=>setDialog(chapter)}><Glyph type={stop.icon}/><span className="w-orb-glint"/><span className="w-orb-spark one"/><span className="w-orb-spark two"/></button></div>}
    <footer className="w-bottom">
      <div className={'w-discovery'+(near&&(ready||simple)?' visible':'')} aria-hidden={!near||(!ready&&!simple)}>
        <button className="w-discovery-button" tabIndex={near&&(ready||simple)?0:-1} onClick={()=>setDialog(chapter)}><span className="w-discovery-icon"><Glyph type={stop.icon}/></span><span><strong>{stop.title}</strong><small>{stop.action}</small></span><Glyph type="arrow"/></button>
      </div>
      <div className="w-walk-row"><div className="w-hint">{chapter===STOPS.length-1&&near?'Fin del sendero':<><span className="w-desktop-hint">Rueda del mouse para avanzar</span><span className="w-mobile-hint">Desliza el dedo hacia abajo</span></>}</div>
      <button className="w-walk" disabled={chapter===STOPS.length-1&&near||(!ready&&!simple)} onClick={()=>advance(LAST,true)}>Caminar <Glyph type="arrow"/></button></div>
      <div className="w-progress" aria-label={'Recuerdo '+(chapter+1)+' de '+STOPS.length}>{STOPS.map((s,i)=><span key={s.key} className={i<=chapter?'seen':''}/>)}</div>
    </footer>
    <span className="w-visually-hidden" aria-live="polite">{near?stop.title:''}</span>
    {dialog!==null&&<StopDialog index={dialog} onClose={()=>setDialog(null)}/>}
  </main>
}

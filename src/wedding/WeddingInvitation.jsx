import { useCallback, useEffect, useRef, useState, Component } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { Suspense } from 'react'
import World from '../World'
import { setAmbience } from '../audio/ambience'
import './wedding.css'

const chapters = ['Portada','Nuestra historia','El gran día','Detalles','Confirmar','Bajo las estrellas']
const events = [['Ceremonia civil','10:00'],['Ceremonia religiosa','15:15'],['Recepción','17:20']]
const query = new URLSearchParams(location.search)
const chapterKeys = ['inicio','historia','eventos','detalles','confirmar','final']
const quality = ['low','medium','high'].includes(query.get('q')) ? query.get('q') : window.innerWidth < 700 ? 'low' : 'medium'

class GardenBoundary extends Component {
  state = {failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  componentDidCatch(){this.props.onError()}
  render(){return this.state.failed ? null : this.props.children}
}
function Arrow({back=false}) { return <span aria-hidden="true" className={back?'w-arrow backward':'w-arrow'}>→</span> }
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
export default function WeddingInvitation(){
  const [chapter,setChapter]=useState(()=>Math.max(0,chapterKeys.indexOf(query.get('seccion'))))
  const [ready,setReady]=useState(false)
  const [simple,setSimple]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [failed,setFailed]=useState(false)
  const [sound,setSound]=useState(false)
  const [menu,setMenu]=useState(false)
  const panel=useRef(null), lastWheel=useRef(0), touch=useRef(null)
  const navigate=useCallback((to)=>{setChapter(i=>Math.max(0,Math.min(chapters.length-1,typeof to==='function'?to(i):to)));setMenu(false)},[])
  useEffect(()=>{document.title='Elías & Génesis · 22 de enero de 2027';document.documentElement.lang='es';return()=>setAmbience(false)},[])
  useEffect(()=>{if(panel.current) panel.current.scrollTop=0},[chapter])
  useEffect(()=>{
    const key=e=>{if(e.target.closest('input, textarea, select, button'))return;if(e.key==='ArrowRight'||e.key==='ArrowDown'){e.preventDefault();navigate(i=>i+1)}if(e.key==='ArrowLeft'||e.key==='ArrowUp'){e.preventDefault();navigate(i=>i-1)}}
    window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)
  },[navigate])
  const onWheel=e=>{if(simple || menu || e.target.closest('.w-card, .w-top, .w-bottom'))return;if(Math.abs(e.deltaY)<18||Date.now()-lastWheel.current<950)return;lastWheel.current=Date.now();navigate(i=>i+Math.sign(e.deltaY))}
  const onReady=useCallback(()=>setReady(true),[])
  const onError=useCallback(()=>{setFailed(true);setSimple(true);setReady(true)},[])
  return <main className={'w-invite w-chapter-'+chapter+(simple?' w-simple':'')} onWheel={onWheel} onTouchStart={e=>{if(!e.target.closest('.w-card,button,.w-top,.w-bottom'))touch.current=e.touches[0].clientY;else touch.current=null}} onTouchEnd={e=>{if(touch.current===null||simple)return;const d=touch.current-e.changedTouches[0].clientY;touch.current=null;if(Math.abs(d)>65)navigate(i=>i+Math.sign(d))}}>
    <div className="w-scene" aria-hidden="true">
      {!simple&&!failed&&<GardenBoundary onError={onError}><Canvas dpr={[1,quality==='high'?1.5:1]} gl={{antialias:false,powerPreference:'high-performance',toneMapping:THREE.ACESFilmicToneMapping,toneMappingExposure:1.05}} camera={{fov:55,near:.05,far:2000,position:[26,46,118]}} shadows><Suspense fallback={null}><World quality={quality} wedding chapter={chapter} reduced={simple} onReady={onReady}/></Suspense></Canvas></GardenBoundary>}
    </div>
    <div className="w-shade" aria-hidden="true"/>
    <header className="w-top"><button className="w-brand" onClick={()=>navigate(0)} aria-label="Volver al inicio">E <i>&</i> G</button>
      <div className="w-top-actions"><button onClick={()=>{setAmbience(!sound);setSound(!sound)}} aria-pressed={sound}>{sound?'Sonido activado':'Sonido'}</button><button onClick={()=>{setSimple(s=>!s);setReady(false)}} disabled={failed} aria-pressed={simple}>{simple?'Activar jardín':'Vista sencilla'}</button><button onClick={()=>setMenu(!menu)} aria-expanded={menu}>Menú <span aria-hidden>☰</span></button></div>
      {menu&&<nav className="w-menu" aria-label="Secciones">{chapters.map((name,i)=><button key={name} aria-current={i===chapter?'step':undefined} onClick={()=>navigate(i)}>{name}</button>)}</nav>}
    </header>
    {!ready&&!simple&&<div className="w-loading" role="status">Preparando el jardín…</div>}
    <section className={'w-stage '+(chapter===0?'w-hero':chapter===5?'w-finale':'w-content')} aria-label={chapters[chapter]}>
      {chapter===0?<div className="w-hero-text"><p className="w-kicker">Nos casamos</p><h1>Elías <i>&</i> Génesis</h1><div className="w-ornament" aria-hidden="true"><span/>✧<span/></div><p className="w-date">22 de enero de 2027</p><p className="w-verse">Una historia escrita por Dios.</p><button className="w-primary" onClick={()=>navigate(1)}>Abrir invitación <Arrow/></button></div>
      :chapter===5?<div className="w-final-text"><p className="w-kicker">Nos vemos en nuestro gran día</p><h2>Todo lo hizo hermoso<br/>en su tiempo.</h2><p>Eclesiastés 3:11</p><button className="w-primary" onClick={()=>navigate(0)}>Volver al inicio</button></div>
      :<article key={chapter} className="w-card" ref={panel}>
        {chapter===1&&<><p className="w-kicker">Nuestra historia</p><h2>Donde florece nuestro amor</h2><div className="w-ornament" aria-hidden><span/>✧<span/></div><p className="w-letter">Con mucha alegría y gratitud a Dios, queremos compartir contigo el comienzo de una nueva etapa de nuestras vidas.</p><p className="w-letter">Nos encantaría que nos acompañaras a celebrar nuestro matrimonio y a ser parte de este recuerdo tan especial.</p><p className="w-signature">Con cariño, Elías y Génesis</p></>}
        {chapter===2&&<><p className="w-kicker">Viernes, 22 de enero de 2027</p><h2>Nuestro gran día</h2><div className="w-events">{events.map(([name,time])=><div key={name}><time>{time}</time><span>{name}</span></div>)}</div><p className="w-note">Las direcciones y el programa definitivo se incorporarán en la invitación final.</p></>}
        {chapter===3&&<><h2>Detalles de la celebración</h2><dl className="w-details"><div><dt>Vestimenta formal</dt><dd>Adultos y niños. La asignación de colores por familia se compartirá en la invitación personalizada.</dd></div><div><dt>Regalos</dt><dd>Tu presencia es nuestro mejor regalo. Compartiremos los detalles más adelante.</dd></div><div><dt>Transporte y alimentación</dt><dd>Indícanos tus necesidades al confirmar tu asistencia.</dd></div></dl></>}
        {chapter===4&&<><h2>Confirma tu asistencia</h2><p className="w-note">Queremos celebrar este día contigo.</p><RSVP/></>}
      </article>}
    </section>
    <footer className="w-bottom"><button className="w-nav-btn" disabled={chapter===0} onClick={()=>navigate(i=>i-1)}><Arrow back/><span>Anterior</span></button><nav className="w-steps" aria-label="Recorrido">{chapters.map((name,i)=><button key={name} title={name} aria-label={name} aria-current={chapter===i?'step':undefined} onClick={()=>navigate(i)}><span/></button>)}</nav><button className="w-nav-btn" disabled={chapter===5} onClick={()=>navigate(i=>i+1)}><span>Siguiente</span><Arrow/></button></footer>
    <span className="w-visually-hidden" aria-live="polite">{chapters[chapter]}, sección {chapter+1} de {chapters.length}</span>
  </main>
}

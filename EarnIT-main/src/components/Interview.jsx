import { useState, useRef, useEffect, useCallback } from 'react'

const ACCENT_COLORS = {
  'Indian':'#f4a261','British':'#c8b87a','Toronto':'#e87040',
  'Nigerian':'#4ecdc4','Latino':'#d4a0c8','Australian':'#a8d4a0',
}

// ─── TTS voice loading — async, Chrome fires voiceschanged ───────────────────
let cachedVoices = []
function loadVoices() {
  return new Promise(res => {
    const v = window.speechSynthesis.getVoices()
    if (v.length > 2) { cachedVoices = v; res(v); return }
    const handler = () => { cachedVoices = window.speechSynthesis.getVoices(); res(cachedVoices) }
    window.speechSynthesis.addEventListener('voiceschanged', handler, { once: true })
    setTimeout(() => { cachedVoices = window.speechSynthesis.getVoices(); res(cachedVoices) }, 2000)
  })
}

async function getBestVoice(lang) {
  const voices = cachedVoices.length > 2 ? cachedVoices : await loadVoices()
  if (!voices.length) return null
  const [base, region] = lang.split('-')  // e.g. 'en','AU' or 'es','US'

  // Special strategy for Latino: look for Spanish voices that will speak with Latino accent
  if (lang === 'es-US' || lang === 'es-MX' || lang === 'es-419') {
    return voices.find(v => v.lang === 'es-US')
        || voices.find(v => v.lang === 'es-419')
        || voices.find(v => v.lang.startsWith('es'))
        || voices.find(v => v.name.toLowerCase().includes('spanish'))
        || voices.find(v => v.lang.startsWith('en'))
        || null
  }

  // Special strategy for Australian — scan by name too
  if (lang === 'en-AU') {
    return voices.find(v => v.lang === 'en-AU')
        || voices.find(v => v.name.toLowerCase().includes('australian'))
        || voices.find(v => v.name.toLowerCase().includes('australia'))
        || voices.find(v => v.lang === 'en-GB')  // British as fallback — at least not American
        || voices.find(v => v.lang.startsWith('en'))
        || null
  }

  // Standard: exact → region → base language
  return voices.find(v => v.lang === lang)
      || voices.find(v => v.lang.startsWith(lang))
      || voices.find(v => v.lang.startsWith(base + '-' + region))
      || voices.find(v => v.lang.startsWith(base))
      || null
}

// Pre-load voices immediately
if (typeof window !== 'undefined' && window.speechSynthesis) loadVoices()

function parseMeasurements(text) {
  const t = text.toLowerCase(); const r = {}
  const h = text.match(/(\d)['']\s*(\d{1,2})["]?/) || text.match(/(\d+)\s*cm\b/i)
  if (h) r.height = h[0].trim()
  const w = text.match(/(\d+)\s*(lbs?|kg)/i)
  if (w) r.weight = w[0].trim()
  const s = text.match(/\b(xxl|xl|xs|large|medium|small)\b/i)
  if (s) r.size = s[0].toUpperCase()
  return r
}

// ─── Waveform ─────────────────────────────────────────────────────────────────
function Waveform({ active, color, bars=16 }) {
  const hs=[4,12,7,20,10,26,8,22,14,18,6,24,9,16,11,20]
  return (
    <div style={{display:'flex',gap:3,alignItems:'center',height:30}}>
      {hs.slice(0,bars).map((h,i)=>(
        <div key={i} style={{width:3,borderRadius:2,height:active?`${h}px`:'3px',background:color,
          opacity:active?0.7:0.1,
          animation:active?`wave-bar ${0.2+(i%6)*0.08}s ease-in-out infinite alternate`:'none',
          animationDelay:`${i*0.04}s`,transition:'height 0.15s,opacity 0.3s'}}/>
      ))}
    </div>
  )
}

// ─── Face overlay ─────────────────────────────────────────────────────────────
const FACE={
  hoodie: {cx:50,cy:44,sep:12,rx:4.5,ry:5.2,brow:1.8,mw:10,lash:false,ec:'#7a5010',pc:'#1a0800'},
  suit:   {cx:50,cy:38,sep:13,rx:5.5,ry:3.8,brow:1.4,mw:9, lash:false,ec:'#2a1a0a',pc:'#080402'},
  tee:    {cx:50,cy:52,sep:11,rx:4.2,ry:4.8,brow:1.5,mw:9, lash:false,ec:'#5a2008',pc:'#100500'},
  shorts: {cx:50,cy:36,sep:12,rx:4.0,ry:5.5,brow:1.6,mw:10,lash:false,ec:'#063835',pc:'#010b0a'},
  dress:  {cx:50,cy:43,sep:12,rx:4.5,ry:6.0,brow:1.2,mw:9, lash:true, ec:'#501838',pc:'#100408'},
  sneaker:{cx:50,cy:56,sep:14,rx:5.0,ry:4.2,brow:1.5,mw:11,lash:false,ec:'#0f2510',pc:'#020602'},
}

function FaceOverlay({svg,speaking,listening,verdict,accentColor}) {
  const f=FACE[svg]||FACE.hoodie
  const [mouth,setMouth]=useState(0),[blink,setBlink]=useState(false),[browY,setBrowY]=useState(0)
  const raf=useRef(null),cur=useRef(0),tgt=useRef(0),nxt=useRef(0)

  useEffect(()=>{
    cancelAnimationFrame(raf.current)
    if(!speaking){const d=()=>{cur.current*=0.75;setMouth(cur.current);if(cur.current>0.3)raf.current=requestAnimationFrame(d);else{cur.current=0;setMouth(0)}};raf.current=requestAnimationFrame(d);return()=>cancelAnimationFrame(raf.current)}
    const go=t=>{if(t>nxt.current){tgt.current=Math.random()<0.2?Math.random()*2:4+Math.random()*12;nxt.current=t+70+Math.random()*120}
      cur.current+=(tgt.current-cur.current)*(cur.current<tgt.current?0.5:0.3);setMouth(cur.current);raf.current=requestAnimationFrame(go)}
    raf.current=requestAnimationFrame(go)
    return()=>{cancelAnimationFrame(raf.current);cur.current=0;tgt.current=0}
  },[speaking])

  useEffect(()=>{let t;const b=()=>{setBlink(true);setTimeout(()=>setBlink(false),110)};const s=()=>{t=setTimeout(()=>{b();s()},1800+Math.random()*3000)};s();return()=>clearTimeout(t)},[])
  useEffect(()=>{if(verdict==='pass')setBrowY(-3);else if(verdict==='fail')setBrowY(3);else if(listening)setBrowY(-2);else setBrowY(0)},[verdict,listening])

  const{cx,cy,sep,rx,ry,brow,mw,lash,ec,pc}=f,ey=cy-7,my=cy+7,eyeH=blink?ry*0.06:ry,open=mouth>1.5
  const lc=verdict==='pass'?accentColor:verdict==='fail'?'#662222':ec

  return(
    <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet"
      style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none',zIndex:10}}>
      {[{dx:-sep},{dx:sep}].map(({dx},ei)=>(
        <g key={ei} transform={`translate(${cx+dx},${ey})`}>
          <ellipse rx={rx} ry={eyeH} fill="white" stroke={ec} strokeWidth="0.6"/>
          {!blink&&<ellipse rx={rx*0.6} ry={Math.min(eyeH*0.8,rx*0.6)} fill={ec}/>}
          {!blink&&<ellipse rx={rx*0.28} ry={Math.min(eyeH*0.38,rx*0.28)} fill={pc}/>}
          {!blink&&<ellipse rx={rx*0.1} ry={rx*0.1} cx={-rx*0.14} cy={-ry*0.18} fill="white" opacity="0.9"/>}
          {lash&&!blink&&[-rx*.5,-rx*.15,rx*.15,rx*.5].map((lx,i)=>(
            <line key={i} x1={lx} y1={-eyeH} x2={lx+(lx<0?-1.2:1.2)} y2={-eyeH-3} stroke={ec} strokeWidth="0.7" strokeLinecap="round"/>
          ))}
          {svg==='suit'&&ei===1
            ?<path d={`M${-rx-1} ${-eyeH-6+browY} Q0 ${-eyeH-4+browY} ${rx+1} ${-eyeH-5+browY}`} fill="none" stroke={ec} strokeWidth={brow} strokeLinecap="round"/>
            :<path d={`M${-rx-1} ${-eyeH-4+browY} Q0 ${-eyeH-6+browY} ${rx+1} ${-eyeH-4+browY}`} fill="none" stroke={ec} strokeWidth={brow} strokeLinecap="round"/>
          }
        </g>
      ))}
      <g transform={`translate(${cx},${my})`}>
        {!open?(
          verdict==='pass'?<path d={`M${-mw*.5} 0 Q0 ${mw*.35} ${mw*.5} 0`} fill="none" stroke={lc+'bb'} strokeWidth="1.2" strokeLinecap="round"/>
          :verdict==='fail'?<path d={`M${-mw*.4} ${mw*.25} Q0 ${-mw*.2} ${mw*.4} ${mw*.25}`} fill="none" stroke={lc+'bb'} strokeWidth="1.2" strokeLinecap="round"/>
          :<path d={`M${-mw*.35} 0 Q0 ${mw*.18} ${mw*.35} 0`} fill="none" stroke={lc+'99'} strokeWidth="1" strokeLinecap="round"/>
        ):(
          <>
            <ellipse rx={mw*.48} ry={mouth*.5} fill="#160606" stroke={lc+'88'} strokeWidth="0.6"/>
            <path d={`M${-mw*.48} 0 Q${-mw*.18} ${-mouth*.28} 0 ${-mouth*.22} Q${mw*.18} ${-mouth*.28} ${mw*.48} 0`} fill={lc+'cc'}/>
            <path d={`M${-mw*.48} 0 Q0 ${mouth*.55} ${mw*.48} 0`} fill={lc+'aa'}/>
            {mouth>5&&<ellipse rx={mw*.28} ry={Math.min(mouth*.24,4)} cy={-mouth*.06} fill="white" opacity="0.85"/>}
          </>
        )}
      </g>
      {verdict==='pass'&&[0,60,120,180,240,300].map((deg,i)=>{
        const r=deg*Math.PI/180;return<circle key={i} cx={cx+Math.cos(r)*38} cy={cy+Math.sin(r)*38} r="1.2" fill={accentColor} opacity="0.7"
          style={{animation:`sparkle-pulse 1s ease-in-out ${i*0.15}s infinite alternate`}}/>
      })}
    </svg>
  )
}

// ─── Mic button with silence countdown ring ───────────────────────────────────
function MicButton({listening,disabled,color,onClick,countdown=0}) {
  const r = 32  // circle radius
  const circ = 2 * Math.PI * r
  const dash = circ - (countdown / 100) * circ

  return(
    <div style={{position:'relative',display:'flex',alignItems:'center',justifyContent:'center',width:130,height:130}}>
      {listening&&[80,104,128].map((s,i)=>(
        <div key={i} style={{position:'absolute',width:s,height:s,borderRadius:'50%',border:`1px solid ${color}`,opacity:0,animation:`ripple-out 2s ease-out ${i*0.5}s infinite`}}/>
      ))}

      {/* Countdown progress ring */}
      {listening && countdown > 0 && (
        <svg style={{position:'absolute',top:0,left:0,width:'100%',height:'100%',transform:'rotate(-90deg)'}} viewBox="0 0 130 130">
          <circle cx="65" cy="65" r={r} fill="none" stroke={color+'30'} strokeWidth="2"/>
          <circle cx="65" cy="65" r={r} fill="none" stroke={color} strokeWidth="2.5"
            strokeDasharray={circ} strokeDashoffset={dash} strokeLinecap="round"
            style={{transition:'stroke-dashoffset 0.04s linear'}}/>
        </svg>
      )}

      <button onClick={onClick} disabled={disabled}
        className={`iv-big-mic-btn${listening?' iv-big-mic-listening':''}`}
        style={{background:listening?color+'1e':'transparent',borderColor:listening?color:'#222',color:listening?color:'#333',boxShadow:listening?`0 0 40px ${color}28`:'none'}}>
        <span style={{fontSize:28,lineHeight:1,userSelect:'none'}}>{listening?'⏹':'🎤'}</span>
      </button>
    </div>
  )
}

// ─── Bubble ───────────────────────────────────────────────────────────────────
function Bubble({msg,name,color}) {
  return(
    <div className={`iv-bubble iv-bubble-${msg.role==='assistant'?'ai':'user'}`}>
      <div className="iv-bubble-text" style={msg.role==='assistant'?{borderLeftColor:color+'55'}:{}}>
        {msg.text}
      </div>
      <div className="iv-bubble-label">{msg.role==='assistant'?(msg.sys?'👁 VISION':name):'YOU'}</div>
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function Interview({product,onClose,onVerdict}) {
  const [msgs,      setMsgs]      = useState([{role:'assistant',text:product.opening}])
  const [loading,   setLoading]   = useState(false)
  const [done,      setDone]      = useState(false)
  const [verdict,   setVerdict]   = useState(null)
  const [speaking,  setSpeaking]  = useState(false)
  const [listening, setListening] = useState(false)
  const [transcript,setTranscript]= useState('')
  const [voiceOn,   setVoiceOn]   = useState(true)
  const [mounted,   setMounted]   = useState(false)
  const [textMode,  setTextMode]  = useState(false)
  const [textIn,    setTextIn]    = useState('')
  const [meas,      setMeas]      = useState({})
  const [hint,      setHint]      = useState('') // "YOUR TURN" hint text
  const [countdown, setCountdown] = useState(0)   // silence countdown 0-100%

  // Refs — never stale in callbacks
  const logRef      = useRef(null)
  const audioRef    = useRef(null)
  const recRef      = useRef(null)
  const silRef      = useRef(null)
  const doneRef     = useRef(false)
  const loadRef     = useRef(false)
  const voiceRef    = useRef(true)
  const openRef     = useRef(false)
  const mountRef    = useRef(true)
  const exchangeRef = useRef(0)   // counts completed AI→user exchanges
  const apiMsgsRef  = useRef([])  // always-fresh message history for API

  useEffect(()=>{ voiceRef.current = voiceOn },[voiceOn])

  const ac = ACCENT_COLORS[product.accent] || '#e8e4dc'

  useEffect(()=>{
    mountRef.current = true
    setTimeout(()=>{ if(mountRef.current) setMounted(true) },40)
    return()=>{ mountRef.current = false }
  },[])

  useEffect(()=>{
    if(logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight
  },[msgs,loading,transcript])

  useEffect(()=>()=>{
    audioRef.current?.pause()
    try{recRef.current?.stop()}catch{}
    window.speechSynthesis?.cancel()
    clearTimeout(silRef.current)
  },[])

  const imgAnimClass = verdict==='pass'?'iv-img-pass'
    :verdict==='fail'?'iv-img-fail'
    :speaking?`iv-img-speak-${product.svg}`
    :listening?'iv-img-listen'
    :'iv-img-idle'

  // ── playVoice ─────────────────────────────────────────────────────────────
  const playVoice = useCallback(async(text,cb)=>{
    if(!voiceRef.current){cb?.();return}
    const clean = text.replace(/VERDICT:(PASS|FAIL)/g,'').trim()
    if(!clean){cb?.();return}

    // Stop mic completely before playing
    clearTimeout(silRef.current); silRef.current=null
    try{recRef.current?.stop()}catch{}; recRef.current=null
    if(mountRef.current){setListening(false);setTranscript('');setHint('')}
    audioRef.current?.pause(); window.speechSynthesis?.cancel()

    try{
      const r = await fetch('/api/voice',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({text:clean,voice_id:product.voiceId,...(product.voiceSettings||{})})
      })
      if(!r.ok||r.status===204) throw new Error('no-key')
      const blob=await r.blob(), url=URL.createObjectURL(blob), a=new Audio(url)
      audioRef.current=a
      if(mountRef.current) setSpeaking(true)
      a.onended=()=>{if(mountRef.current) setSpeaking(false);URL.revokeObjectURL(url);cb?.()}
      a.onerror=()=>{if(mountRef.current) setSpeaking(false);cb?.()}
      a.play().catch(()=>{if(mountRef.current) setSpeaking(false);cb?.()})
    }catch{
      if('speechSynthesis' in window){
        const u=new SpeechSynthesisUtterance(clean)
        u.lang  = product.ttsLang  || 'en-US'
        u.rate  = product.ttsRate  || 1.0
        u.pitch = product.ttsPitch || 1.0
        getBestVoice(u.lang).then(v=>{
          if(v) u.voice=v
          u.onstart=()=>{if(mountRef.current) setSpeaking(true)}
          u.onend  =()=>{if(mountRef.current) setSpeaking(false);cb?.()}
          u.onerror=()=>{if(mountRef.current) setSpeaking(false);cb?.()}
          window.speechSynthesis.speak(u)
        })
      }else cb?.()
    }
  },[product])

  // ── startListen — only called by manual mic tap ───────────────────────────
  const startListen = useCallback(()=>{
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition
    if(!SR||doneRef.current||loadRef.current||!mountRef.current) return
    if(recRef.current) return  // already running

    audioRef.current?.pause(); window.speechSynthesis?.cancel()
    clearTimeout(silRef.current); silRef.current=null
    if(mountRef.current){setSpeaking(false);setTranscript('');setListening(true);setHint('')}

    const r=new SR(); recRef.current=r
    r.continuous=false; r.interimResults=true; r.lang='en-US'

    r.onresult=e=>{
      const fin=e.results[e.results.length-1].isFinal
      const text=Array.from(e.results).map(x=>x[0].transcript).join('')
      if(mountRef.current) setTranscript(text)
      if(fin&&text.trim()){
        clearTimeout(silRef.current)
        // Animate countdown ring over 2500ms
        let startTime = Date.now()
        const countInterval = setInterval(() => {
          const pct = Math.min(100, ((Date.now() - startTime) / 2500) * 100)
          if(mountRef.current) setCountdown(pct)
          if(pct >= 100) clearInterval(countInterval)
        }, 40)
        silRef.current=setTimeout(()=>{
          clearInterval(countInterval)
          if(mountRef.current) setCountdown(0)
          silRef.current=null; recRef.current=null
          if(!mountRef.current||doneRef.current) return
          setListening(false); setTranscript('')
          // Only send if transcript has enough content (at least 2 words)
          if(text.trim().split(' ').length >= 2) send(text.trim())
          else { setHint('YOUR TURN — TAP 🎤') } // too short, ignore
        },2500)
      }
    }
    r.onerror=()=>{ recRef.current=null; if(mountRef.current){setListening(false);setTranscript('');setHint('TAP 🎤 TO SPEAK')} }
    r.onend  =()=>{ recRef.current=null; if(!silRef.current&&mountRef.current){setListening(false)} }
    try{r.start()}catch{recRef.current=null;if(mountRef.current) setListening(false)}
  },[]) // eslint-disable-line

  const stopListen = useCallback(()=>{
    clearTimeout(silRef.current); silRef.current=null
    if(mountRef.current) setCountdown(0)
    const cur=transcript; setTranscript('')
    try{recRef.current?.stop()}catch{}; recRef.current=null
    if(mountRef.current) setListening(false)
    if(cur.trim()) send(cur.trim())
  },[transcript]) // eslint-disable-line

  // ── send ─────────────────────────────────────────────────────────────────
  const send = useCallback(async(text)=>{
    if(!text?.trim()||loadRef.current||doneRef.current) return

    const m=parseMeasurements(text)
    if(Object.keys(m).length) setMeas(p=>({...p,...m}))
    setTextIn(''); setTranscript('')

    // Build fresh history and save to ref
    const newUserMsg={role:'user',text}
    const history=[...apiMsgsRef.current, {role:'user',content:text}]
    apiMsgsRef.current = history

    setMsgs(p=>[...p,newUserMsg])
    loadRef.current=true; setLoading(true); setHint('')

    const exchangeNum = exchangeRef.current

    try{
      const res=await fetch('/api/interview',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({
          model:'claude-sonnet-4-20250514', max_tokens:130,
          system:product.sys+`\n\nOpening already delivered: "${product.opening}"`,
          messages:history, productSvg:product.svg,
          exchangeNum  // tells server which exchange this is
        })
      })
      const data  = await res.json()
      const reply = data.content?.[0]?.text||'...'
      const pass  = reply.includes('VERDICT:PASS')
      const fail  = reply.includes('VERDICT:FAIL')
      const clean = reply.replace(/VERDICT:(PASS|FAIL)/g,'').trim()

      loadRef.current=false
      if(!mountRef.current) return
      setLoading(false)

      if(clean){
        // Save AI reply to history ref
        apiMsgsRef.current=[...apiMsgsRef.current,{role:'assistant',content:clean}]
        setMsgs(p=>[...p,{role:'assistant',text:clean}])
      }

      if(pass||fail){
        const v=pass?'pass':'fail'
        doneRef.current=true; setVerdict(v); setDone(true)
        const close=()=>setTimeout(()=>onVerdict(v,product.id),2500)
        if(clean) playVoice(clean,close); else close()
      } else if(clean){
        exchangeRef.current += 1  // increment AFTER successful exchange
        // Play voice, then show "YOUR TURN" — NO auto-listen
        playVoice(clean,()=>{
          if(!mountRef.current||doneRef.current) return
          setSpeaking(false)
          setHint('YOUR TURN — TAP 🎤')
        })
      }
    }catch{
      loadRef.current=false
      if(!mountRef.current) return
      setLoading(false)
      const fb="Didn't catch that — tap the mic and try again."
      apiMsgsRef.current=[...apiMsgsRef.current,{role:'assistant',content:fb}]
      setMsgs(p=>[...p,{role:'assistant',text:fb}])
      playVoice(fb,()=>{ if(mountRef.current) setHint('YOUR TURN — TAP 🎤') })
    }
  },[product,onVerdict,playVoice])

  // ── Opening: plays once, then shows YOUR TURN ─────────────────────────────
  useEffect(()=>{
    if(openRef.current) return
    openRef.current=true
    const t=setTimeout(()=>{
      if(!mountRef.current) return
      playVoice(product.opening,()=>{
        if(!mountRef.current||doneRef.current) return
        setSpeaking(false)
        setHint('YOUR TURN — TAP 🎤')
      })
    },700)
    return()=>{ clearTimeout(t); openRef.current=false }
  },[product.id]) // eslint-disable-line

  const hasSR = !!(window.SpeechRecognition||window.webkitSpeechRecognition)
  const canRetry = !done&&!loading&&!speaking&&!listening&&msgs.some(m=>m.role==='user')

  function retry(){
    clearTimeout(silRef.current); silRef.current=null
    try{recRef.current?.stop()}catch{}; recRef.current=null
    audioRef.current?.pause(); window.speechSynthesis?.cancel()
    setSpeaking(false); setListening(false); setTranscript('')
    loadRef.current=false; setLoading(false)
    // Remove last user message + AI reply after it
    setMsgs(p=>{
      let i=p.length-1
      while(i>0&&p[i].role!=='user') i--
      const sliced = i>0?p.slice(0,i):p
      // Also remove from apiMsgsRef
      apiMsgsRef.current = apiMsgsRef.current.slice(0,-(p.length-sliced.length)*2||undefined)
      return sliced
    })
    if(exchangeRef.current>0) exchangeRef.current--
    setHint('YOUR TURN — TAP 🎤')
  }

  const statusLabel = verdict?(verdict==='pass'?'✓ APPROVED':'✗ DENIED')
    :loading?'THINKING...'
    :speaking?'SPEAKING...'
    :listening?'LISTENING...'
    :'READY'
  const statusColor = verdict==='pass'?ac:verdict==='fail'?'#ff4444'
    :listening?ac:speaking?'#88ccff':'#282828'

  return(
    <div className={`iv-modal${mounted?' iv-modal-on':''}`}>
      {/* LEFT */}
      <div className="iv-left-panel">
        <div className="iv-ghost">{product.bg}</div>
        <div className="iv-left-top">
          <div className="iv-accent-badge" style={{color:ac,borderColor:ac+'35'}}>{product.accent}</div>
          <div style={{display:'flex',gap:7,alignItems:'center',fontFamily:'DM Mono,monospace',fontSize:8,letterSpacing:'0.22em',textTransform:'uppercase',color:statusColor,transition:'color 0.4s'}}>
            <div style={{width:5,height:5,borderRadius:'50%',background:statusColor,flexShrink:0,animation:verdict?'none':'dotblink 1.5s ease-in-out infinite'}}/>
            {statusLabel}
          </div>
        </div>

        <div className="iv-stage">
          <div className="iv-stage-glow" style={{background:`radial-gradient(circle, ${ac}${speaking?'22':listening?'18':'0e'} 0%, transparent 68%)`,transition:'background 0.5s'}}/>
          <div className={`iv-product-wrap ${imgAnimClass}`} style={{'--ac':ac}}>
            <img src={product.img} alt={product.name} className="iv-product-img"/>
            <FaceOverlay svg={product.svg} speaking={speaking} listening={listening} verdict={verdict} accentColor={ac}/>
          </div>
          {verdict&&(
            <div className="iv-verdict-overlay">
              <div className="iv-verdict-word" style={{color:verdict==='pass'?ac:'#ff4444'}}>
                {verdict==='pass'?'APPROVED.':'DENIED.'}
              </div>
            </div>
          )}
        </div>

        <div style={{padding:'0 44px'}}><Waveform active={speaking||listening} color={ac}/></div>

        {Object.keys(meas).length>0&&(
          <div className="iv-measurements">
            <div className="iv-meas-title">CUSTOMER PROFILE</div>
            {Object.entries(meas).map(([k,v])=>(
              <div key={k} className="iv-meas-row">
                <span className="iv-meas-key">{k}</span><span className="iv-meas-val">{v}</span>
              </div>
            ))}
          </div>
        )}

        <div className="iv-product-info">
          <div className="iv-product-name">{product.name.toUpperCase()}</div>
          <div className="iv-product-meta">{product.cat.toUpperCase()} — ${product.price}</div>
          <div className="iv-personality-tag" style={{color:ac+'70'}}>{product.personality}</div>
        </div>
      </div>

      {/* RIGHT */}
      <div className="iv-right-panel">
        <div className="iv-right-header">
          <div>
            <div className="iv-interview-label">VOICE INTERVIEW IN PROGRESS</div>
            <div className="iv-product-tagline">{product.tagline}</div>
          </div>
          <div style={{display:'flex',gap:10,alignItems:'center'}}>
            <button className={`iv-voice-btn${voiceOn?' iv-voice-on':''}`}
              onClick={()=>{const n=!voiceOn;setVoiceOn(n);voiceRef.current=n;if(!n){audioRef.current?.pause();setSpeaking(false);window.speechSynthesis?.cancel()}}}>
              {voiceOn?'🔊':'🔇'}
            </button>
            <button className="iv-close-btn" onClick={onClose}>✕</button>
          </div>
        </div>

        <div className="iv-chat-log" ref={logRef}>
          {msgs.map((m,i)=><Bubble key={i} msg={m} name={product.name.toUpperCase()} color={ac}/>)}
          {listening&&transcript&&(
            <div className="iv-live-transcript" style={{borderColor:ac+'35'}}>
              <span style={{color:ac,fontSize:7,letterSpacing:'0.2em',fontFamily:'DM Mono,monospace',textTransform:'uppercase',display:'block',marginBottom:5}}>Hearing...</span>
              {transcript}
            </div>
          )}
          {loading&&(
            <div className="iv-bubble iv-bubble-ai">
              <div className="iv-bubble-text" style={{borderLeftColor:ac+'55'}}>
                <div style={{display:'flex',gap:7,padding:'6px 0'}}>
                  {[0,1,2].map(i=><div key={i} style={{width:5,height:5,borderRadius:'50%',background:'#2a2a2a',animation:`thinking-dot 1.2s ease-in-out ${i*0.2}s infinite`}}/>)}
                </div>
              </div>
              <div className="iv-bubble-label">{product.name.toUpperCase()}</div>
            </div>
          )}
        </div>

        {verdict&&(
          <div className="iv-verdict-banner" style={{borderColor:verdict==='pass'?ac+'55':'#ff444438',color:verdict==='pass'?ac:'#ff5555',background:verdict==='pass'?ac+'09':'#ff444409'}}>
            {verdict==='pass'?'✓ APPROVED — You earned it.':'✗ DENIED — Save your money.'}
          </div>
        )}

        {!done&&(
          <div className="iv-voice-area">
            {/* YOUR TURN hint */}
            {hint&&!listening&&!loading&&!speaking&&(
              <div style={{fontFamily:'DM Mono,monospace',fontSize:10,letterSpacing:'0.3em',color:ac,textTransform:'uppercase',animation:'bubble-in 0.4s ease forwards'}}>
                {hint}
              </div>
            )}

            <div className="iv-voice-status-label" style={{color:statusColor}}>
              {loading?'THINKING...'
                :speaking?'SPEAKING...'
                :listening?'LISTENING — SPEAK NOW'
                :hint?'':' '}
            </div>

            {listening&&<Waveform active color={ac} bars={20}/>}

            <div style={{display:'flex',alignItems:'center',gap:18}}>
              {hasSR
                ?<MicButton listening={listening} disabled={loading||speaking} color={ac} onClick={listening?stopListen:startListen} countdown={countdown}/>
                :<div style={{fontFamily:'DM Mono,monospace',fontSize:9,color:'#333',letterSpacing:'0.2em'}}>Use Chrome for voice</div>
              }
              {canRetry&&(
                <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:5}}>
                  <button className="iv-retry-btn" onClick={retry} style={{borderColor:ac+'40',color:ac+'99'}}>🔁</button>
                  <span style={{fontFamily:'DM Mono,monospace',fontSize:7,color:'#222',letterSpacing:'0.14em',textTransform:'uppercase'}}>retry</span>
                </div>
              )}
            </div>

            {!listening&&!loading&&!speaking&&(
              <div className="iv-voice-hint">Tap 🎤 to speak · Tap ⏹ to send · 🔁 redo last answer</div>
            )}

            <button className="iv-text-toggle" onClick={()=>setTextMode(t=>!t)}>
              {textMode?'🎤 Back to voice':'⌨ Type instead'}
            </button>
            {textMode&&(
              <div className="iv-text-fallback">
                <input value={textIn} onChange={e=>setTextIn(e.target.value)}
                  onKeyDown={e=>e.key==='Enter'&&textIn.trim()&&send(textIn.trim())}
                  placeholder="Type your answer..." className="iv-fallback-input" autoFocus/>
                <button onClick={()=>textIn.trim()&&send(textIn.trim())} disabled={!textIn.trim()||loading}
                  className="iv-fallback-send" style={{background:ac,color:'#0a0a0a'}}>SEND</button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

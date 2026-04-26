import { useState, useEffect } from 'react'
import AuthButton from './AuthButton'

export default function Topbar({ cartCount, onCartOpen }) {
  const [time, setTime] = useState('')
  const [apiStatus, setApiStatus] = useState(null)

  useEffect(() => {
    const tick = () => {
      const n = new Date()
      let h = n.getHours(), m = n.getMinutes(), s = n.getSeconds()
      const ap = h >= 12 ? 'PM' : 'AM'
      h = h % 12 || 12
      setTime(`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')} ${ap}`)
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    fetch('/api/health')
      .then(r => r.json())
      .then(d => setApiStatus(d))
      .catch(() => setApiStatus({ status: 'offline' }))
  }, [])

  const demoMode = apiStatus && !apiStatus.anthropic

  return (
    <div className="topbar">
      <div className="topbar-left">
        <div className="topbar-item"><span className="topbar-dot"/>MISSISSAUGA, CA</div>
        <div className="topbar-item">{time}</div>
        <div className="topbar-item">43.5890° N, 79.6441° W</div>
        {apiStatus && (
          <div className="topbar-item" style={{ color: demoMode ? '#555' : '#3a6a3a', fontSize: 8, letterSpacing: '0.15em' }}>
            {demoMode ? '◦ DEMO MODE' : '● LIVE AI'}
          </div>
        )}
      </div>
      <div className="topbar-right">
        <AuthButton />
        <button className="topbar-nav on">STORE</button>
        <button className="topbar-nav" onClick={onCartOpen}>
          CART {cartCount > 0 && `(${cartCount})`}
        </button>
        <button className="topbar-nav">BEARHACKS 2026</button>
      </div>
    </div>
  )
}

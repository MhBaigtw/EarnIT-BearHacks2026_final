import { useRef } from 'react'

export default function Card({ product, isActive, onClick, height }) {
  const imgRef = useRef(null)
  const cardRef = useRef(null)

  const handleMouseMove = (e) => {
    if (!imgRef.current || !cardRef.current) return
    const rect = cardRef.current.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width - 0.5
    const y = (e.clientY - rect.top) / rect.height - 0.5
    imgRef.current.style.transform = `perspective(600px) rotateY(${x * 22}deg) rotateX(${-y * 14}deg) scale(1.07)`
  }

  const handleMouseLeave = () => {
    if (!imgRef.current) return
    imgRef.current.style.transform = `perspective(600px) rotateY(0deg) rotateX(0deg) scale(1)`
  }

  const isDenied = product.status === 'denied'

  return (
    <div
      ref={cardRef}
      className={`card${isActive ? ' active' : ''}${isDenied ? ' card-denied' : ''}`}
      style={{ height, cursor: isDenied ? 'not-allowed' : 'pointer' }}
      onClick={() => onClick(product.id)}
      onMouseMove={isDenied ? undefined : handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div className="card-frame" />

      {/* Accent line */}
      {isActive && !isDenied && (
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: 1,
          background: `linear-gradient(90deg, transparent, ${product.accentColor || '#e8e4dc'}60, transparent)`,
          zIndex: 8
        }} />
      )}

      <div className="card-img-inner" style={{ opacity: isDenied ? 0.25 : 1 }}>
        <img
          ref={imgRef}
          src={product.img}
          alt={product.name}
          style={{
            width: '75%', height: '75%', objectFit: 'contain',
            transition: 'transform 0.4s cubic-bezier(0.23,1,0.32,1)',
            transformStyle: 'preserve-3d', willChange: 'transform',
            filter: isDenied ? 'grayscale(1)' : 'none'
          }}
        />
      </div>

      <div className="card-label">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <span className="card-label-name">{product.name}</span>
          <span style={{
            fontFamily: 'DM Mono, monospace', fontSize: 7,
            letterSpacing: '0.15em', color: '#222', textTransform: 'uppercase'
          }}>{product.personality}</span>
        </div>
        <span className="card-label-price">${product.price}</span>
      </div>

      <div className={`card-badge badge-${product.status}`}>
        {product.status === 'available' ? 'LOCKED'
          : product.status === 'earned' ? '✓ EARNED'
          : '✗ DENIED'}
      </div>
    </div>
  )
}

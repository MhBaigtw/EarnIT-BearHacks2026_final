import { useAuth0 } from '@auth0/auth0-react'

const hasAuth = !!(
  import.meta.env.VITE_AUTH0_DOMAIN &&
  import.meta.env.VITE_AUTH0_CLIENT_ID
)

export default function AuthButton() {
  if (!hasAuth) return null
  return <AuthInner />
}

function AuthInner() {
  const { isAuthenticated, isLoading, user, loginWithRedirect, logout } = useAuth0()

  const baseStyle = {
    fontFamily: 'DM Mono, monospace',
    fontSize: 8,
    letterSpacing: '0.2em',
    textTransform: 'uppercase',
  }

  if (isLoading) return <span style={{ ...baseStyle, color: '#1e1e1e' }}>...</span>

  if (isAuthenticated && user) return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      {user.picture && (
        <img src={user.picture} alt="" style={{ width: 22, height: 22, borderRadius: '50%', border: '1px solid #2a2a2a' }}/>
      )}
      <span style={{ ...baseStyle, color: '#3a3a3a' }}>
        {(user.name || user.email || '').split(' ')[0].toUpperCase()}
      </span>
      <button
        onClick={() => logout({ logoutParams: { returnTo: window.location.origin } })}
        style={{ ...baseStyle, color: '#222', background: 'none', border: 'none', cursor: 'pointer', transition: 'color 0.2s' }}
        onMouseEnter={e => e.target.style.color = '#e8e4dc'}
        onMouseLeave={e => e.target.style.color = '#222'}
      >OUT</button>
    </div>
  )

  return (
    <button
      onClick={() => loginWithRedirect()}
      style={{ ...baseStyle, color: '#2a2a2a', background: 'none', border: '1px solid #1e1e1e', padding: '5px 12px', cursor: 'pointer', transition: 'all 0.2s' }}
      onMouseEnter={e => { e.currentTarget.style.color = '#e8e4dc'; e.currentTarget.style.borderColor = '#333' }}
      onMouseLeave={e => { e.currentTarget.style.color = '#2a2a2a'; e.currentTarget.style.borderColor = '#1e1e1e' }}
    >SIGN IN</button>
  )
}

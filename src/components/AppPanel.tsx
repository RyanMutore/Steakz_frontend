import React, { useEffect, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { clearCart, readCart } from '../lib/cart'

type Role = 'CUSTOMER' | 'CHEF' | 'WAITER' | 'BRANCH_MANAGER' | 'HQ_MANAGER' | 'ADMIN'

interface PanelLink {
  to: string
  label: string
  icon?: string
  end?: boolean
  badge?: number
}

const PANEL_WIDTH = 264
const STORAGE_KEY = 'panel:open'

export default function AppPanel() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === '1'
    } catch {
      return false
    }
  })
  const [cartCount, setCartCount] = useState(() =>
    readCart().reduce((n, l) => n + l.qty, 0)
  )

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, open ? '1' : '0')
  }, [open])

  useEffect(() => {
    const refresh = () => setCartCount(readCart().reduce((n, l) => n + l.qty, 0))
    window.addEventListener('cart:change', refresh)
    return () => window.removeEventListener('cart:change', refresh)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const links = buildLinks((user?.role as Role) || null, cartCount)

  const handleLogout = () => {
    clearCart()
    logout()
    setOpen(false)
    navigate('/login')
  }

  const handleNav = () => {
    // Close on mobile for better UX, leave it open on desktop
    if (window.innerWidth < 900) setOpen(false)
  }

  // Highlight Sign in only when actually on /login
  const onLogin = location.pathname === '/login'

  return (
    <>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close menu' : 'Open menu'}
        title={open ? 'Close menu' : 'Open menu'}
        style={{
          position: 'fixed',
          top: 16,
          left: open ? PANEL_WIDTH + 16 : 16,
          zIndex: 60,
          background: 'var(--bg-surface)',
          border: '1px solid var(--border)',
          color: 'var(--text-primary)',
          width: 40,
          height: 40,
          borderRadius: 'var(--radius-md)',
          cursor: 'pointer',
          fontSize: 18,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'left 0.22s ease',
          boxShadow: '0 2px 8px rgba(0,0,0,0.4)',
        }}
      >
        {open ? '×' : '≡'}
      </button>

      {open && (
        <div
          onClick={() => setOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.55)',
            zIndex: 40,
            backdropFilter: 'blur(2px)',
          }}
        />
      )}

      <aside
        aria-hidden={!open}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          width: PANEL_WIDTH,
          background: 'var(--bg-surface)',
          borderRight: '1px solid var(--border)',
          transform: `translateX(${open ? 0 : -PANEL_WIDTH - 8}px)`,
          transition: 'transform 0.22s ease',
          zIndex: 50,
          display: 'flex',
          flexDirection: 'column',
          padding: '20px 16px',
          boxShadow: open ? '8px 0 32px rgba(0,0,0,0.35)' : 'none',
        }}
      >
        <div
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: 3,
            color: 'var(--accent)',
            marginBottom: 28,
            paddingLeft: 12,
          }}
        >
          STEAKZ
        </div>

        {user && (
          <div
            style={{
              padding: '10px 12px',
              marginBottom: 16,
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border)',
            }}
          >
            <div style={{ fontSize: 13, color: 'var(--text-primary)' }}>{user.name}</div>
            <div
              style={{
                fontSize: 10,
                color: 'var(--accent-hover)',
                fontFamily: 'var(--font-mono)',
                marginTop: 2,
                letterSpacing: 1,
              }}
            >
              {user.role}
            </div>
          </div>
        )}

        <nav style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1, overflowY: 'auto' }}>
          {links.map((l) => (
            <NavLink
              key={l.to + l.label}
              to={l.to}
              end={l.end}
              onClick={handleNav}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 12px',
                borderRadius: 'var(--radius-md)',
                color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                background: isActive ? 'var(--accent-soft)' : 'transparent',
                textDecoration: 'none',
                fontSize: 14,
                transition: 'background 0.12s',
              })}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {l.icon && (
                  <span
                    style={{
                      width: 18,
                      display: 'inline-block',
                      textAlign: 'center',
                      opacity: 0.85,
                    }}
                  >
                    {l.icon}
                  </span>
                )}
                {l.label}
              </span>
              {l.badge ? (
                <span
                  style={{
                    fontSize: 11,
                    fontFamily: 'var(--font-mono)',
                    background: 'var(--accent)',
                    color: '#fff',
                    padding: '2px 8px',
                    borderRadius: 999,
                  }}
                >
                  {l.badge}
                </span>
              ) : null}
            </NavLink>
          ))}

          {!user && (
            <NavLink
              to="/login"
              end
              onClick={handleNav}
              style={{
                display: 'block',
                marginTop: 8,
                padding: '10px 12px',
                borderRadius: 'var(--radius-md)',
                background: onLogin ? 'var(--accent-hover)' : 'var(--accent)',
                color: '#fff',
                textDecoration: 'none',
                fontSize: 14,
                fontWeight: 500,
                textAlign: 'center',
              }}
            >
              Sign in
            </NavLink>
          )}
        </nav>

        {user && (
          <button
            onClick={handleLogout}
            style={{
              marginTop: 12,
              padding: '10px 12px',
              background: 'transparent',
              border: '1px solid var(--border)',
              color: 'var(--text-secondary)',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
              fontSize: 13,
            }}
          >
            Sign out
          </button>
        )}
      </aside>
    </>
  )
}

function buildLinks(role: Role | null, cartCount: number): PanelLink[] {
  const PUBLIC: PanelLink[] = [
    { to: '/', label: 'Home', icon: '⌂', end: true },
    { to: '/menu', label: 'Menu', icon: '☰' },
    { to: '/order', label: 'Cart', icon: '◉', badge: cartCount || undefined },
  ]

  if (!role) {
    return [
      ...PUBLIC,
      { to: '/register', label: 'Create account', icon: '+' },
    ]
  }

  switch (role) {
    case 'CUSTOMER':
      return [
        ...PUBLIC,
        { to: '/reservations', label: 'Reservations', icon: '◷' },
      ]
    case 'CHEF':
      return [
        { to: '/kitchen', label: 'Kitchen', icon: '◉', end: true },
        ...PUBLIC,
      ]
    case 'WAITER':
      return [
        { to: '/waiter', label: 'Ready orders', icon: '◉', end: true },
        ...PUBLIC,
      ]
    case 'BRANCH_MANAGER':
      return [
        { to: '/branch?tab=overview', label: 'Overview', icon: '▦' },
        { to: '/branch?tab=orders', label: 'Orders', icon: '◉' },
        { to: '/branch?tab=expenses', label: 'Expenses', icon: '–' },
        { to: '/branch?tab=reservations', label: 'Reservations', icon: '◷' },
        ...PUBLIC,
      ]
    case 'HQ_MANAGER':
      return [
        { to: '/hq', label: 'HQ overview', icon: '▦', end: true },
        ...PUBLIC,
      ]
    case 'ADMIN':
      return [
        { to: '/admin?tab=users', label: 'User management', icon: '⚙' },
        { to: '/admin?tab=branches', label: 'Branches', icon: '◫' },
        { to: '/admin?tab=menu', label: 'Menu items', icon: '☰' },
        { to: '/hq', label: 'HQ overview', icon: '▦' },
        ...PUBLIC,
      ]
    default:
      return PUBLIC
  }
}

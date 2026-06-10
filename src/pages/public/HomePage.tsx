import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getBranches } from '../../api/branches'
import { clearCart } from '../../lib/cart'
import type { Branch } from '../../types'

function unwrap<T>(res: any): T {
  return (res?.data?.data ?? res?.data ?? []) as T
}

export default function HomePage() {
  const [branches, setBranches] = useState<Branch[]>([])
  const [selected, setSelected] = useState<number>(
    Number(localStorage.getItem('selectedBranch') || 0)
  )
  const [email, setEmail] = useState('')
  const [subStatus, setSubStatus] = useState<string | null>(null)
  const [backendError, setBackendError] = useState<string | null>(null)

  useEffect(() => {
    getBranches()
      .then((r) => {
        setBranches(unwrap<Branch[]>(r))
        setBackendError(null)
      })
      .catch((err) => {
        setBranches([])
        if (err?.code === 'ERR_NETWORK' || !err?.response) {
          setBackendError(
            'Cannot reach backend at http://localhost:4000. Start it and make sure CORS allows http://localhost:5173.'
          )
        } else {
          setBackendError(`Backend error: ${err.response.status}.`)
        }
      })
  }, [])

  const selectBranch = (id: number) => {
    localStorage.setItem('selectedBranch', String(id))
    clearCart()
    setSelected(id)
  }

  const subscribe = (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) return
    setSubStatus('Welcome to the inner circle.')
    setEmail('')
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-base)' }}>
      <style>
        {`
          @keyframes steakz-hero-text-in {
            from {
              opacity: 0;
              transform: translateY(18px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          @keyframes steakz-hero-ken-burns {
            from {
              transform: scale(1);
            }
            to {
              transform: scale(1.08);
            }
          }
        `}
      </style>
      {backendError && (
        <div
          style={{
            background: 'rgba(239,68,68,0.08)',
            borderBottom: '1px solid rgba(239,68,68,0.3)',
            color: 'var(--danger)',
            padding: '12px 24px',
            fontSize: 13,
            textAlign: 'center',
          }}
        >
          {backendError}
        </div>
      )}

      {/* Hero */}
      <section
        style={{
          position: 'relative',
          overflow: 'hidden',
          background: 'var(--bg-base)',
          padding: '96px 24px',
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          textAlign: 'center',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'url(https://images.unsplash.com/photo-1600891964092-4316c288032e?w=1600)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            animation: 'steakz-hero-ken-burns 18s ease-out forwards',
            transformOrigin: 'center',
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(180deg, rgba(13,15,26,0.68) 0%, rgba(13,15,26,0.78) 55%, rgba(13,15,26,0.92) 100%)',
          }}
        />
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            maxWidth: 800,
            margin: '0 auto',
            animation: 'steakz-hero-text-in 0.75s ease both',
          }}
        >
          <div
            style={{
              fontSize: 12,
              letterSpacing: 4,
              color: 'var(--accent-hover)',
              marginBottom: 16,
              textTransform: 'uppercase',
            }}
          >
            Dark luxury dining
          </div>
          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(40px, 7vw, 72px)',
              margin: 0,
              fontWeight: 700,
              lineHeight: 1.05,
              color: 'var(--text-primary)',
            }}
          >
            Steakz. Crafted with intention.
          </h1>
          <p
            style={{
              fontSize: 17,
              color: 'var(--text-secondary)',
              margin: '20px auto 32px',
              maxWidth: 560,
              lineHeight: 1.5,
            }}
          >
            From sourcing to searing, every cut is a study in restraint. Order online, book a
            table, or visit the closest branch tonight.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link
              to="/menu"
              style={{
                padding: '14px 28px',
                background: 'var(--accent)',
                color: '#fff',
                borderRadius: 'var(--radius-md)',
                textDecoration: 'none',
                fontSize: 14,
                fontWeight: 500,
                letterSpacing: 1,
              }}
            >
              ORDER NOW
            </Link>
            <Link
              to="/reservations"
              style={{
                padding: '14px 28px',
                background: 'transparent',
                color: 'var(--text-primary)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                textDecoration: 'none',
                fontSize: 14,
                fontWeight: 500,
                letterSpacing: 1,
              }}
            >
              RESERVE
            </Link>
          </div>
        </div>
      </section>

      {/* Branches */}
      <section style={{ maxWidth: 1200, margin: '0 auto', padding: '72px 24px' }}>
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <h2
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 36,
              margin: '0 0 8px',
              fontWeight: 600,
            }}
          >
            Find your branch
          </h2>
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
            Select a location to browse its menu and place an order.
          </p>
        </div>

        {branches.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', textAlign: 'center' }}>
            No branches available yet.
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: 18,
            }}
          >
            {branches.map((b) => {
              const isSelected = selected === b.id
              return (
                <div
                  key={b.id}
                  style={{
                    background: 'var(--bg-surface)',
                    border: isSelected
                      ? '1px solid var(--border-accent)'
                      : '1px solid var(--border)',
                    borderRadius: 'var(--radius-lg)',
                    padding: 24,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <h3
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 20,
                      margin: 0,
                      fontWeight: 600,
                    }}
                  >
                    {b.name}
                  </h3>
                  <p
                    style={{
                      color: 'var(--text-secondary)',
                      fontSize: 13,
                      margin: 0,
                      flex: 1,
                      lineHeight: 1.5,
                    }}
                  >
                    {b.address}
                  </p>
                  <button
                    onClick={() => selectBranch(b.id)}
                    style={{
                      padding: '10px 16px',
                      borderRadius: 'var(--radius-md)',
                      background: isSelected ? 'var(--accent-soft)' : 'var(--accent)',
                      color: '#fff',
                      border: 'none',
                      fontSize: 13,
                      fontWeight: 500,
                      letterSpacing: 1,
                      cursor: 'pointer',
                    }}
                  >
                    {isSelected ? '✓ SELECTED' : 'SELECT BRANCH'}
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Newsletter */}
      <section
        style={{
          background: 'var(--bg-surface)',
          borderTop: '1px solid var(--border)',
          padding: '72px 24px',
        }}
      >
        <div style={{ maxWidth: 600, margin: '0 auto', textAlign: 'center' }}>
          <h2
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 32,
              margin: '0 0 8px',
              fontWeight: 600,
            }}
          >
            Join the Inner Circle
          </h2>
          <p style={{ color: 'var(--text-secondary)', margin: '0 0 28px' }}>
            Tasting events, limited cuts, and quiet invitations. No spam.
          </p>
          <form
            onSubmit={subscribe}
            style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}
          >
            <input
              type="email"
              placeholder="you@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border)',
                color: 'var(--text-primary)',
                borderRadius: 'var(--radius-md)',
                padding: '12px 16px',
                fontSize: 14,
                minWidth: 280,
                outline: 'none',
              }}
            />
            <button
              type="submit"
              style={{
                padding: '12px 24px',
                background: 'var(--accent)',
                color: '#fff',
                border: 'none',
                borderRadius: 'var(--radius-md)',
                cursor: 'pointer',
                fontSize: 14,
                fontWeight: 500,
              }}
            >
              Subscribe
            </button>
          </form>
          {subStatus && (
            <div style={{ marginTop: 16, color: 'var(--success)', fontSize: 13 }}>{subStatus}</div>
          )}
        </div>
      </section>

      <footer
        style={{
          padding: '32px 24px',
          textAlign: 'center',
          color: 'var(--text-muted)',
          fontSize: 12,
          borderTop: '1px solid var(--border)',
        }}
      >
        © {new Date().getFullYear()} Steakz
      </footer>
    </div>
  )
}

import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMenu } from '../../api/menu'
import { getBranches } from '../../api/branches'
import { addToCart, clearCart, readCart } from '../../lib/cart'
import type { Branch, MenuItem } from '../../types'

function unwrap<T>(res: any): T {
  return (res?.data?.data ?? res?.data ?? []) as T
}

type EnrichedItem = MenuItem & { _branchName?: string }

const ALL = 0
const MENU_IMAGES: Record<string, string> = {
  'Ribeye Steak': 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600',
  'Filet Mignon': 'https://images.unsplash.com/photo-1558030006-450675393462?w=600',
  'Wagyu Burger': 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600',
  'Truffle Fries': 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600',
  'Lobster Tail': 'https://images.unsplash.com/photo-1559737558-2f5a35f4523b?w=600',
  'Millies Garlic Grilled Prawns': 'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=600',
}

export default function MenuPage() {
  const [items, setItems] = useState<EnrichedItem[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [branchId, setBranchId] = useState<number>(() =>
    Number(localStorage.getItem('selectedBranch') || ALL)
  )
  const [cartCount, setCartCount] = useState(() =>
    readCart().reduce((n, l) => n + l.qty, 0)
  )
  const [added, setAdded] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getBranches()
      .then((r) => setBranches(unwrap<Branch[]>(r)))
      .catch(() =>
        setError(
          'Could not load branches. Check the backend is running on http://localhost:4000 and CORS allows http://localhost:5173.'
        )
      )
  }, [])

  useEffect(() => {
    setLoading(true)
    setError(null)
    if (branchId === ALL) {
      if (branches.length === 0) {
        setItems([])
        setLoading(false)
        return
      }
      // Fan out menu requests across all branches and merge
      Promise.all(
        branches.map((b) =>
          getMenu(b.id)
            .then((r) =>
              unwrap<MenuItem[]>(r).map((m) => ({ ...m, _branchName: b.name }))
            )
            .catch(() => [] as EnrichedItem[])
        )
      )
        .then((all) => setItems(all.flat()))
        .finally(() => setLoading(false))
    } else {
      getMenu(branchId)
        .then((r) => {
          const branchName = branches.find((b) => b.id === branchId)?.name
          setItems(
            unwrap<MenuItem[]>(r).map((m) => ({ ...m, _branchName: branchName }))
          )
        })
        .catch(() =>
          setError('Could not load menu for this branch.')
        )
        .finally(() => setLoading(false))
    }
  }, [branchId, branches])

  useEffect(() => {
    const refresh = () => setCartCount(readCart().reduce((n, l) => n + l.qty, 0))
    window.addEventListener('cart:change', refresh)
    return () => window.removeEventListener('cart:change', refresh)
  }, [])

  const onAdd = (item: MenuItem) => {
    // Lock the selected branch when adding to cart, so OrderPage knows where to send it
    if (branchId !== ALL) {
      localStorage.setItem('selectedBranch', String(branchId))
    } else {
      const enriched = item as EnrichedItem
      const target = (enriched as any).branchId ?? branches[0]?.id
      if (target) localStorage.setItem('selectedBranch', String(target))
    }
    addToCart(item, 1)
    setAdded(item.id)
    setTimeout(() => setAdded((v) => (v === item.id ? null : v)), 1000)
  }

  const onBranchChange = (id: number) => {
    setBranchId(id)
    if (id === ALL) localStorage.removeItem('selectedBranch')
    else localStorage.setItem('selectedBranch', String(id))
    clearCart()
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-base)' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '40px 24px 40px 80px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: 16,
            marginBottom: 28,
          }}
        >
          <div>
            <h1
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 42,
                margin: 0,
                fontWeight: 600,
              }}
            >
              The Menu
            </h1>
            <p style={{ color: 'var(--text-secondary)', margin: '6px 0 0' }}>
              {branchId === ALL
                ? 'Browsing every branch. Pick one to focus.'
                : 'Selections from our chefs, prepared fresh.'}
            </p>
          </div>
          <div>
            <label style={{ fontSize: 12, color: 'var(--text-secondary)', marginRight: 8 }}>
              Branch
            </label>
            <select
              value={branchId}
              onChange={(e) => onBranchChange(Number(e.target.value))}
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--text-primary)',
                padding: '10px 12px',
                fontSize: 14,
                outline: 'none',
              }}
            >
              <option value={ALL}>All branches</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div
            style={{
              padding: 16,
              borderRadius: 'var(--radius-md)',
              background: 'rgba(239,68,68,0.08)',
              border: '1px solid rgba(239,68,68,0.4)',
              color: 'var(--danger)',
              marginBottom: 20,
              fontSize: 13,
            }}
          >
            {error}
          </div>
        )}

        {loading ? (
          <div style={{ color: 'var(--text-muted)' }}>Loading menu...</div>
        ) : items.length === 0 ? (
          <div style={{ color: 'var(--text-muted)' }}>
            {branches.length === 0
              ? 'No branches available - start the backend and try again.'
              : 'No menu items yet.'}
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: 18,
            }}
          >
            {items.map((it, index) => (
              <article
                key={`${it.id}-${it._branchName || ''}`}
                className="steakz-menu-card"
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-lg)',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  minHeight: '100%',
                  animationDelay: `${Math.min(index * 0.04, 0.28)}s`,
                }}
              >
                <div
                  style={{
                    position: 'relative',
                    height: 184,
                    overflow: 'hidden',
                    background: 'var(--bg-elevated)',
                  }}
                >
                  <img
                    className="steakz-menu-image"
                    src={MENU_IMAGES[it.name]}
                    alt={it.name}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: 'block',
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background:
                        'linear-gradient(180deg, rgba(13,15,26,0.05) 0%, rgba(13,15,26,0.62) 100%)',
                    }}
                  />
                  {branchId === ALL && it._branchName && (
                    <span
                      style={{
                        position: 'absolute',
                        top: 14,
                        left: 14,
                        fontSize: 11,
                        padding: '4px 9px',
                        borderRadius: 999,
                        background: 'rgba(45,33,82,0.86)',
                        color: 'var(--accent-hover)',
                        width: 'fit-content',
                        fontFamily: 'var(--font-mono)',
                        border: '1px solid var(--border-accent)',
                        backdropFilter: 'blur(8px)',
                      }}
                    >
                      {it._branchName}
                    </span>
                  )}
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                    padding: 22,
                    flex: 1,
                  }}
                >
                  <h3
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 22,
                      margin: 0,
                      color: 'var(--text-primary)',
                      fontWeight: 600,
                    }}
                  >
                    {it.name}
                  </h3>
                  <p
                    style={{
                      color: 'var(--text-secondary)',
                      fontSize: 13,
                      margin: 0,
                      flex: 1,
                      lineHeight: 1.6,
                    }}
                  >
                    {it.description}
                  </p>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 14,
                      marginTop: 6,
                    }}
                  >
                    <div
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 18,
                        color: 'var(--accent-hover)',
                      }}
                    >
                      £{Number(it.price).toFixed(2)}
                    </div>
                    <button
                      className="steakz-menu-button"
                      onClick={() => onAdd(it)}
                      style={{
                        background: added === it.id ? 'var(--success)' : 'var(--accent)',
                        color: '#fff',
                        border: 'none',
                        padding: '9px 15px',
                        borderRadius: 'var(--radius-md)',
                        fontSize: 13,
                        fontWeight: 500,
                        cursor: 'pointer',
                      }}
                    >
                      {added === it.id ? 'Added' : 'Add to cart'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {cartCount > 0 && (
          <div style={{ marginTop: 32, textAlign: 'center' }}>
            <Link
              to="/order"
              style={{
                display: 'inline-block',
                padding: '12px 24px',
                background: 'var(--accent)',
                color: '#fff',
                borderRadius: 'var(--radius-md)',
                textDecoration: 'none',
                fontWeight: 500,
              }}
            >
              View cart ({cartCount}) -&gt;
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}

import React, { useEffect, useState } from 'react'
import DashboardShell from '../../components/DashboardShell'
import Tabs from '../../components/Tabs'
import OrderCard from '../../components/OrderCard'
import DataTable, { Column } from '../../components/DataTable'
import { getOrders, updateOrderStatus } from '../../api/orders'
import {
  getMenu,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
} from '../../api/menu'
import { useAuth } from '../../context/AuthContext'
import type { Order, MenuItem } from '../../types'

const TABS = [
  { key: 'orders', label: 'Orders' },
  { key: 'menu', label: 'Menu' },
]

function unwrap<T>(res: any): T {
  return (res?.data?.data ?? res?.data ?? []) as T
}

export default function ChefDashboard() {
  const { user } = useAuth()
  const branchId = user?.branchId ?? 0
  const [tab, setTab] = useState<string>('orders')

  return (
    <DashboardShell
      title="Kitchen"
      subtitle={user?.name ? `Chef: ${user.name}` : undefined}
    >
      <Tabs tabs={TABS} active={tab} onChange={setTab} />
      {tab === 'orders' && <OrdersTab branchId={branchId} />}
      {tab === 'menu' && <MenuTab branchId={branchId} />}
    </DashboardShell>
  )
}

// ---------------------------------------------------------------- Orders

function OrdersTab({ branchId }: { branchId: number }) {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  const fetchOrders = () => {
    getOrders()
      .then((r) => {
        const all = unwrap<Order[]>(r)
        const branchFiltered = branchId
          ? all.filter((o) => o.branchId === branchId)
          : all
        const active = branchFiltered.filter(
          (o) => o.status === 'PENDING' || o.status === 'PREPARING'
        )
        setOrders(active)
      })
      .catch(() => setOrders([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchOrders()
    const interval = setInterval(fetchOrders, 30000)
    return () => clearInterval(interval)
  }, [branchId])

  const advance = async (order: Order) => {
    const next = order.status === 'PENDING' ? 'PREPARING' : 'READY'
    await updateOrderStatus(order.id, next)
    fetchOrders()
  }

  if (loading) return <div style={{ color: 'var(--text-muted)' }}>Loading orders...</div>
  if (orders.length === 0) {
    return (
      <div
        style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-lg)',
          padding: 40,
          textAlign: 'center',
          color: 'var(--text-muted)',
        }}
      >
        All caught up — no active orders.
      </div>
    )
  }

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
        gap: 16,
      }}
    >
      {orders.map((o) => (
        <OrderCard
          key={o.id}
          order={o}
          action={{
            label: o.status === 'PENDING' ? 'Start preparing' : 'Mark as ready',
            tone: o.status === 'PREPARING' ? 'success' : 'primary',
            onClick: () => advance(o),
          }}
        />
      ))}
    </div>
  )
}

// ---------------------------------------------------------------- Menu (F9)

function MenuTab({ branchId }: { branchId: number }) {
  const [items, setItems] = useState<MenuItem[]>([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ name: '', description: '', price: '' })
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [editing, setEditing] = useState<MenuItem | null>(null)

  const load = () => {
    if (!branchId) return
    setLoading(true)
    getMenu(branchId)
      .then((r) => setItems(unwrap<MenuItem[]>(r)))
      .catch(() => setItems([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [branchId])

  const add = async () => {
    if (!form.name.trim() || !form.price) {
      setStatus('Name and price are required.')
      return
    }
    const price = Number(form.price)
    if (!Number.isFinite(price) || price < 0) {
      setStatus('Price must be a non-negative number.')
      return
    }
    setSaving(true)
    setStatus(null)
    try {
      await createMenuItem({
        name: form.name.trim(),
        description: form.description.trim(),
        price,
        branchId,
      })
      setForm({ name: '', description: '', price: '' })
      load()
    } catch {
      setStatus('Failed to add menu item.')
    } finally {
      setSaving(false)
    }
  }

  const remove = async (m: MenuItem) => {
    if (!window.confirm(`Delete menu item "${m.name}"? This cannot be undone.`)) return
    try {
      await deleteMenuItem(m.id)
      load()
    } catch {
      window.alert('Failed to delete menu item.')
    }
  }

  if (!branchId) {
    return <div style={{ color: 'var(--text-muted)' }}>No branch assigned to this account.</div>
  }

  const columns: Column<MenuItem>[] = [
    { key: 'name', header: 'Name' },
    { key: 'description', header: 'Description' },
    {
      key: 'price',
      header: 'Price',
      render: (m) => `£${Number(m.price).toFixed(2)}`,
    },
    {
      key: 'actions',
      header: '',
      width: 100,
      render: (m) => (
        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
          <button
            onClick={() => setEditing(m)}
            title="Edit"
            aria-label={`Edit ${m.name}`}
            style={iconButtonStyle}
          >
            ✎
          </button>
          <button
            onClick={() => remove(m)}
            title="Delete"
            aria-label={`Delete ${m.name}`}
            style={{ ...iconButtonStyle, color: 'var(--danger)' }}
          >
            🗑
          </button>
        </div>
      ),
    },
  ]

  return (
    <div>
      <Card title="Add menu item">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 2fr 120px auto',
            gap: 10,
          }}
        >
          <input
            style={inputStyle}
            placeholder="Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <input
            style={inputStyle}
            placeholder="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <input
            style={inputStyle}
            type="number"
            min={0}
            step="0.01"
            placeholder="Price"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
          />
          <button style={primaryButtonStyle} onClick={add} disabled={saving}>
            {saving ? 'Saving...' : 'Add'}
          </button>
        </div>
        {status && <div style={statusStyle}>{status}</div>}
      </Card>

      {loading ? (
        <div style={{ color: 'var(--text-muted)' }}>Loading menu...</div>
      ) : (
        <DataTable columns={columns} rows={items} empty="No menu items yet." />
      )}

      {editing && (
        <EditMenuModal
          item={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            load()
          }}
        />
      )}
    </div>
  )
}

function EditMenuModal({
  item,
  onClose,
  onSaved,
}: {
  item: MenuItem
  onClose: () => void
  onSaved: () => void
}) {
  const [name, setName] = useState(item.name)
  const [description, setDescription] = useState(item.description || '')
  const [price, setPrice] = useState(String(item.price ?? 0))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const save = async () => {
    if (!name.trim()) {
      setError('Name is required.')
      return
    }
    const parsedPrice = Number(price)
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setError('Enter a valid price.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await updateMenuItem(item.id, {
        name: name.trim(),
        description: description.trim(),
        price: parsedPrice,
      })
      onSaved()
    } catch (e: any) {
      setError(e?.response?.data?.message || 'Failed to save menu item.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <ModalShell title="Edit menu item" onClose={onClose}>
      <label style={labelStyle}>Name</label>
      <input style={inputStyle} value={name} onChange={(e) => setName(e.target.value)} />
      <label style={labelStyle}>Description</label>
      <textarea
        style={{ ...inputStyle, minHeight: 80, fontFamily: 'inherit', resize: 'vertical' }}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <label style={labelStyle}>Price</label>
      <input
        style={inputStyle}
        type="number"
        min={0}
        step="0.01"
        value={price}
        onChange={(e) => setPrice(e.target.value)}
      />
      {error && <div style={errorTextStyle}>{error}</div>}
      <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
        <button style={secondaryButtonStyle} onClick={onClose}>
          Cancel
        </button>
        <button
          style={{ ...primaryButtonStyle, flex: 1, opacity: saving ? 0.6 : 1 }}
          onClick={save}
          disabled={saving}
        >
          {saving ? 'Saving...' : 'Save changes'}
        </button>
      </div>
    </ModalShell>
  )
}

// ---------------------------------------------------------------- Shared UI

function ModalShell({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: React.ReactNode
}) {
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.65)',
        backdropFilter: 'blur(2px)',
        zIndex: 80,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 480,
          background: 'var(--bg-surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-lg)',
          padding: 28,
          boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: 14,
          }}
        >
          <h2
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 20,
              margin: 0,
              fontWeight: 600,
            }}
          >
            {title}
          </h2>
          <button
            aria-label="Close"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              fontSize: 24,
              lineHeight: 1,
              cursor: 'pointer',
              padding: 0,
              width: 28,
              height: 28,
            }}
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section
      style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-lg)',
        padding: 22,
        marginBottom: 20,
      }}
    >
      <h3
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: 15,
          margin: '0 0 14px',
          color: 'var(--text-primary)',
        }}
      >
        {title}
      </h3>
      {children}
    </section>
  )
}

const inputStyle: React.CSSProperties = {
  background: 'var(--bg-elevated)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius-md)',
  padding: '10px 12px',
  color: 'var(--text-primary)',
  fontSize: 14,
  fontFamily: 'inherit',
  outline: 'none',
  width: '100%',
  boxSizing: 'border-box',
}

const primaryButtonStyle: React.CSSProperties = {
  background: 'var(--accent)',
  color: '#fff',
  border: 'none',
  padding: '10px 16px',
  borderRadius: 'var(--radius-md)',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
}

const secondaryButtonStyle: React.CSSProperties = {
  background: 'transparent',
  border: '1px solid var(--border)',
  color: 'var(--text-secondary)',
  padding: '10px 16px',
  borderRadius: 'var(--radius-md)',
  fontSize: 14,
  cursor: 'pointer',
}

const iconButtonStyle: React.CSSProperties = {
  background: 'transparent',
  border: '1px solid var(--border)',
  color: 'var(--text-secondary)',
  width: 30,
  height: 30,
  borderRadius: 'var(--radius-sm)',
  cursor: 'pointer',
  fontSize: 13,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  lineHeight: 1,
}

const statusStyle: React.CSSProperties = {
  marginTop: 10,
  fontSize: 12,
  color: 'var(--text-secondary)',
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 12,
  color: 'var(--text-secondary)',
  marginBottom: 4,
  marginTop: 10,
}

const errorTextStyle: React.CSSProperties = {
  color: 'var(--danger)',
  fontSize: 12,
  marginTop: 10,
}

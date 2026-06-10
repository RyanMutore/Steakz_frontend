import React, { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import DashboardShell from '../../components/DashboardShell'
import BranchSelector, { BranchSelection } from '../../components/BranchSelector'
import Tabs from '../../components/Tabs'
import DataTable, { Column } from '../../components/DataTable'
import {
  getUsers,
  createUser,
  updateUser,
  deleteUser,
} from '../../api/users'
import { getBranches, createBranch, deleteBranch } from '../../api/branches'
import {
  getMenu,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
} from '../../api/menu'
import type { Branch, MenuItem, User } from '../../types'

const TABS = [
  { key: 'users', label: 'User management' },
  { key: 'branches', label: 'Branches' },
  { key: 'menu', label: 'Menu items' },
]

const ROLES = [
  'CUSTOMER',
  'CHEF',
  'WAITER',
  'BRANCH_MANAGER',
  'HQ_MANAGER',
  'ADMIN',
]

function unwrap<T>(res: any): T {
  return (res?.data?.data ?? res?.data ?? []) as T
}

export default function AdminDashboard() {
  const [selection, setSelection] = useState<BranchSelection>('all')
  const [params, setParams] = useSearchParams()
  const tabKeys = TABS.map((t) => t.key)
  const urlTab = params.get('tab') || 'users'
  const tab = tabKeys.includes(urlTab) ? urlTab : 'users'
  const setTab = (next: string) => {
    const updated = new URLSearchParams(params)
    updated.set('tab', next)
    setParams(updated, { replace: true })
  }
  return (
    <DashboardShell
      title="Admin Control"
      subtitle="Manage users, branches, and menu items"
      actions={<BranchSelector value={selection} onChange={setSelection} />}
    >
      <Tabs tabs={TABS} active={tab} onChange={setTab} />
      {tab === 'users' && <UsersTab />}
      {tab === 'branches' && <BranchesTab />}
      {tab === 'menu' && <MenuTab />}
    </DashboardShell>
  )
}

// ---------------------------------------------------------------- Users tab

function UsersTab() {
  const [users, setUsers] = useState<User[]>([])
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'CUSTOMER',
    branchId: '',
  })
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [editing, setEditing] = useState<User | null>(null)

  const load = () =>
    getUsers()
      .then((r) => setUsers(unwrap<User[]>(r)))
      .catch(() => setUsers([]))

  useEffect(() => {
    load()
  }, [])

  const submit = async () => {
    if (!form.email || !form.password || !form.name) {
      setStatus('Name, email, password required.')
      return
    }
    setSaving(true)
    try {
      await createUser({
        name: form.name,
        email: form.email,
        password: form.password,
        role: form.role,
        // F7: ADMIN users have no branchId; otherwise include if set
        ...(form.role !== 'ADMIN' && form.branchId
          ? { branchId: Number(form.branchId) }
          : {}),
      })
      setForm({ name: '', email: '', password: '', role: 'CUSTOMER', branchId: '' })
      setStatus('User created.')
      load()
    } catch {
      setStatus('Failed to create user.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (u: User) => {
    if (!window.confirm(`Delete user "${u.name}" (${u.email})? This cannot be undone.`)) return
    try {
      await deleteUser(u.id)
      load()
    } catch {
      window.alert('Failed to delete user.')
    }
  }

  const columns: Column<User>[] = [
    { key: 'id', header: '#', width: 60 },
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    {
      key: 'role',
      header: 'Role',
      render: (u) => (
        <span
          style={{
            fontSize: 11,
            padding: '3px 8px',
            borderRadius: 999,
            background: 'var(--accent-soft)',
            color: 'var(--accent-hover)',
            fontFamily: 'var(--font-mono)',
          }}
        >
          {u.role}
        </span>
      ),
    },
    { key: 'branchId', header: 'Branch', render: (u) => u.branchId ?? '-' },
    {
      key: 'actions',
      header: '',
      width: 100,
      render: (u) => (
        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
          <button
            onClick={() => setEditing(u)}
            title="Edit"
            aria-label={`Edit ${u.name}`}
            style={iconButtonStyle}
          >
            ✎
          </button>
          <button
            onClick={() => handleDelete(u)}
            title="Delete"
            aria-label={`Delete ${u.name}`}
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
      <Card title="Create user">
        <div style={formGrid}>
          <input style={inputStyle} placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input style={inputStyle} placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input style={inputStyle} type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <select
            style={inputStyle}
            value={form.role}
            onChange={(e) =>
              setForm({
                ...form,
                role: e.target.value,
                // Clear branchId when switching to ADMIN
                ...(e.target.value === 'ADMIN' ? { branchId: '' } : {}),
              })
            }
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          {/* F7: hide branchId field when role is ADMIN */}
          {form.role !== 'ADMIN' && (
            <input
              style={inputStyle}
              placeholder="Branch ID (optional)"
              value={form.branchId}
              onChange={(e) => setForm({ ...form, branchId: e.target.value })}
            />
          )}
          <button style={primaryButtonStyle} onClick={submit} disabled={saving}>
            {saving ? 'Saving...' : 'Create user'}
          </button>
        </div>
        {status && <div style={statusStyle}>{status}</div>}
      </Card>

      <DataTable columns={columns} rows={users} empty="No users yet." />

      {editing && (
        <EditUserModal
          user={editing}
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

function EditUserModal({
  user,
  onClose,
  onSaved,
}: {
  user: User
  onClose: () => void
  onSaved: () => void
}) {
  const [name, setName] = useState(user.name)
  const [email, setEmail] = useState(user.email)
  const [branchId, setBranchId] = useState(
    user.branchId !== undefined && user.branchId !== null ? String(user.branchId) : ''
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const isAdmin = user.role === 'ADMIN'

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const save = async () => {
    if (!name.trim() || !email.trim()) {
      setError('Name and email are required.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const payload: { name?: string; email?: string; branchId?: number } = {
        name: name.trim(),
        email: email.trim(),
      }
      // F7: admins have no branchId; for non-admins, send only when provided
      if (!isAdmin && branchId.trim()) {
        const n = parseInt(branchId, 10)
        if (Number.isFinite(n) && n > 0) payload.branchId = n
      }
      await updateUser(user.id, payload)
      onSaved()
    } catch (e: any) {
      setError(e?.response?.data?.message || 'Failed to save user.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <ModalShell title={`Edit user · ${user.role}`} onClose={onClose}>
      <label style={labelStyle}>Name</label>
      <input style={inputStyle} value={name} onChange={(e) => setName(e.target.value)} />
      <label style={labelStyle}>Email</label>
      <input
        style={inputStyle}
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      {/* F7: hide branchId field when user is ADMIN */}
      {!isAdmin && (
        <>
          <label style={labelStyle}>Branch ID</label>
          <input
            style={inputStyle}
            placeholder="Leave blank to clear"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
          />
        </>
      )}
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

// ---------------------------------------------------------------- Branches

function BranchesTab() {
  const [branches, setBranches] = useState<Branch[]>([])
  const [form, setForm] = useState({ name: '', address: '' })
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<string | null>(null)

  const load = () =>
    getBranches()
      .then((r) => setBranches(unwrap<Branch[]>(r)))
      .catch(() => setBranches([]))

  useEffect(() => {
    load()
  }, [])

  const submit = async () => {
    if (!form.name || !form.address) {
      setStatus('Name and address required.')
      return
    }
    setSaving(true)
    try {
      await createBranch(form)
      setForm({ name: '', address: '' })
      setStatus('Branch created.')
      load()
    } catch {
      setStatus('Failed to create branch.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (branch: Branch) => {
    if (!window.confirm(`This will permanently delete this branch. Delete "${branch.name}"?`)) return
    try {
      await deleteBranch(branch.id)
      load()
    } catch {
      window.alert('Failed to delete branch.')
    }
  }

  const columns: Column<Branch>[] = [
    { key: 'id', header: '#', width: 60 },
    { key: 'name', header: 'Name' },
    { key: 'address', header: 'Address' },
    {
      key: 'actions',
      header: '',
      width: 100,
      render: (branch) => (
        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
          <button
            onClick={() => handleDelete(branch)}
            title="Delete"
            aria-label={`Delete ${branch.name}`}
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
      <Card title="Create branch">
        <div style={{ ...formGrid, gridTemplateColumns: '1fr 2fr auto' }}>
          <input style={inputStyle} placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input style={inputStyle} placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <button style={primaryButtonStyle} onClick={submit} disabled={saving}>
            {saving ? 'Saving...' : 'Create'}
          </button>
        </div>
        {status && <div style={statusStyle}>{status}</div>}
      </Card>

      <DataTable columns={columns} rows={branches} empty="No branches yet." />
    </div>
  )
}

// ---------------------------------------------------------------- Menu tab

function MenuTab() {
  const [branches, setBranches] = useState<Branch[]>([])
  const [branchId, setBranchId] = useState<number>(0)
  const [items, setItems] = useState<MenuItem[]>([])
  const [form, setForm] = useState({ name: '', description: '', price: 0 })
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [editing, setEditing] = useState<MenuItem | null>(null)

  useEffect(() => {
    getBranches()
      .then((r) => {
        const list = unwrap<Branch[]>(r)
        setBranches(list)
        if (list[0]) setBranchId(list[0].id)
      })
      .catch(() => setBranches([]))
  }, [])

  const load = (id: number) => {
    if (!id) return
    getMenu(id)
      .then((r) => setItems(unwrap<MenuItem[]>(r)))
      .catch(() => setItems([]))
  }

  useEffect(() => {
    load(branchId)
  }, [branchId])

  const submit = async () => {
    if (!form.name || !branchId) {
      setStatus('Pick a branch and name the item.')
      return
    }
    setSaving(true)
    try {
      await createMenuItem({ ...form, branchId })
      setForm({ name: '', description: '', price: 0 })
      setStatus('Menu item created.')
      load(branchId)
    } catch {
      setStatus('Failed to create item.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (m: MenuItem) => {
    if (!window.confirm(`Delete menu item "${m.name}"? This cannot be undone.`)) return
    try {
      await deleteMenuItem(m.id)
      load(branchId)
    } catch {
      window.alert('Failed to delete item.')
    }
  }

  const columns: Column<MenuItem>[] = [
    { key: 'id', header: '#', width: 60 },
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
            onClick={() => handleDelete(m)}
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
        <div style={{ marginBottom: 12 }}>
          <label style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Branch</label>
          <select
            style={{ ...inputStyle, marginTop: 4, width: '100%' }}
            value={branchId}
            onChange={(e) => setBranchId(Number(e.target.value))}
          >
            <option value={0}>Select branch</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div style={{ ...formGrid, gridTemplateColumns: '1fr 2fr 120px auto' }}>
          <input style={inputStyle} placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input style={inputStyle} placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <input style={inputStyle} type="number" placeholder="Price" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) || 0 })} />
          <button style={primaryButtonStyle} onClick={submit} disabled={saving}>
            {saving ? 'Saving...' : 'Add'}
          </button>
        </div>
        {status && <div style={statusStyle}>{status}</div>}
      </Card>

      <DataTable columns={columns} rows={items} empty="No menu items for this branch." />

      {editing && (
        <EditMenuModal
          item={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            load(branchId)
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
  const [price, setPrice] = useState<string>(String(item.price ?? 0))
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

const formGrid: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
  gap: 10,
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

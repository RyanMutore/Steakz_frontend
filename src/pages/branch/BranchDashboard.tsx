import React, { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import DashboardShell from '../../components/DashboardShell'
import Tabs from '../../components/Tabs'
import StatCard from '../../components/StatCard'
import OrderCard from '../../components/OrderCard'
import DataTable, { Column } from '../../components/DataTable'
import { useAuth } from '../../context/AuthContext'
import { getBranchReport } from '../../api/reports'
import { getOrders, updateOrderStatus } from '../../api/orders'
import { getUsers } from '../../api/users'
import { createExpense } from '../../api/expenses'
import {
  getReservations,
  updateReservation,
  cancelReservation,
} from '../../api/reservations'
import { getMenu } from '../../api/menu'
import type {
  Order,
  Reservation,
  MenuItem,
  User,
} from '../../types'

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'orders', label: 'Orders' },
  { key: 'expenses', label: 'Expenses' },
  { key: 'reservations', label: 'Reservations' },
]

function unwrap<T>(res: any): T {
  return (res?.data?.data ?? res?.data ?? []) as T
}

export default function BranchDashboard() {
  const { user } = useAuth()
  const branchId = user?.branchId ?? 0
  const [params, setParams] = useSearchParams()
  const tabKeys = TABS.map((t) => t.key)
  const urlTab = params.get('tab') || 'overview'
  const tab = tabKeys.includes(urlTab) ? urlTab : 'overview'

  const setTab = (next: string) => {
    const updated = new URLSearchParams(params)
    updated.set('tab', next)
    setParams(updated, { replace: true })
  }

  return (
    <DashboardShell
      title="Branch Operations"
      subtitle={user?.name ? `Manager: ${user.name}` : undefined}
    >
      <Tabs tabs={TABS} active={tab} onChange={setTab} />
      {tab === 'overview' && <OverviewTab branchId={branchId} />}
      {tab === 'orders' && <OrdersTab branchId={branchId} />}
      {tab === 'expenses' && <ExpensesTab branchId={branchId} />}
      {tab === 'reservations' && <ReservationsTab branchId={branchId} />}
    </DashboardShell>
  )
}

// ---------------------------------------------------------------- Overview (F11)

interface OrderLite {
  id: number
  total: number
  createdAt: string
  items?: { id: number; qty: number }[]
}

function OverviewTab({ branchId }: { branchId: number }) {
  const [report, setReport] = useState<any>(null)
  const [menu, setMenu] = useState<MenuItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!branchId) return
    setLoading(true)
    Promise.all([
      getBranchReport(branchId)
        .then((r) => unwrap<any>(r))
        .catch(() => null),
      getMenu(branchId)
        .then((r) => unwrap<MenuItem[]>(r))
        .catch(() => [] as MenuItem[]),
    ])
      .then(([rep, m]) => {
        setReport(rep)
        setMenu(m)
      })
      .finally(() => setLoading(false))
  }, [branchId])

  const orderList: OrderLite[] = report?.orderList ?? report?.orders ?? []

  // F11: revenue over last 7 days (computed client-side from orderList)
  const trend = useMemo(() => build7DayRevenue(orderList), [orderList])

  // F11: top selling menu items by quantity sold
  const topItems = useMemo(() => buildTopItems(orderList, menu, 5), [orderList, menu])

  if (loading) return <div style={{ color: 'var(--text-muted)' }}>Loading...</div>
  if (!report) return <div style={{ color: 'var(--text-muted)' }}>No report available.</div>

  const revenue = report.revenue ?? report.totalRevenue ?? 0
  const orderCount = report.orders ?? report.orderCount ?? 0
  const expenses = report.expenses ?? report.totalExpenses ?? 0
  const profit = report.profit ?? revenue - expenses
  const reservationCount = report.reservations ?? report.reservationCount ?? 0

  return (
    <div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 16,
          marginBottom: 28,
        }}
      >
        <StatCard label="Revenue" value={fmtMoney(revenue)} />
        <StatCard label="Orders" value={orderCount} />
        <StatCard label="Expenses" value={fmtMoney(expenses)} />
        <StatCard label="Profit" value={fmtMoney(profit)} />
        <StatCard label="Reservations" value={reservationCount} />
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
          gap: 16,
        }}
      >
        <ChartCard title="Revenue · last 7 days">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={trend} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="label" tick={axisTick} stroke="rgba(255,255,255,0.2)" />
              <YAxis tick={axisTick} stroke="rgba(255,255,255,0.2)" width={48} />
              <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: '#fff' }} formatter={(v: any) => `£${Number(v).toFixed(2)}`} />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="var(--accent-hover)"
                strokeWidth={2}
                dot={{ r: 3, fill: 'var(--accent)' }}
                activeDot={{ r: 5 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Top selling menu items">
          {topItems.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', padding: '32px 0', textAlign: 'center' }}>
              No sales data yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={topItems} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="name" tick={axisTick} stroke="rgba(255,255,255,0.2)" interval={0} />
                <YAxis tick={axisTick} stroke="rgba(255,255,255,0.2)" width={36} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: '#fff' }} />
                <Bar dataKey="qty" fill="var(--accent)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- Orders

function OrdersTab({ branchId }: { branchId: number }) {
  const [orders, setOrders] = useState<Order[]>([])

  const load = () =>
    getOrders()
      .then((r) =>
        setOrders(unwrap<Order[]>(r).filter((o) => !branchId || o.branchId === branchId))
      )
      .catch(() => setOrders([]))

  useEffect(() => {
    load()
    const interval = setInterval(load, 30000)
    return () => clearInterval(interval)
  }, [branchId])

  const advance = async (id: number, next: string) => {
    await updateOrderStatus(id, next)
    load()
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
      {orders.length === 0 ? (
        <div style={{ color: 'var(--text-muted)' }}>No orders yet.</div>
      ) : (
        orders.map((o) => {
          const next =
            o.status === 'PENDING'
              ? { label: 'Start preparing', value: 'PREPARING' }
              : o.status === 'PREPARING'
              ? { label: 'Mark ready', value: 'READY' }
              : o.status === 'READY'
              ? { label: 'Mark served', value: 'SERVED' }
              : null
          return <OrderCard key={o.id} order={o} />
        })
      )}
    </div>
  )
}

// ---------------------------------------------------------------- Expenses

function ExpensesTab({ branchId }: { branchId: number }) {
  const [form, setForm] = useState({ description: '', amount: 0, incurredAt: '' })
  const [status, setStatus] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const submit = async () => {
    if (!form.description || !form.amount || !form.incurredAt) {
      setStatus('Fill all fields.')
      return
    }
    setSaving(true)
    try {
      await createExpense({ ...form, branchId })
      setStatus('Expense recorded.')
      setForm({ description: '', amount: 0, incurredAt: '' })
    } catch {
      setStatus('Failed to record expense.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{ maxWidth: 520 }}>
      <FormRow
        stacked
        fields={[
          {
            placeholder: 'Description',
            value: form.description,
            onChange: (v) => setForm({ ...form, description: v }),
          },
          {
            placeholder: 'Amount',
            value: String(form.amount),
            onChange: (v) => setForm({ ...form, amount: Number(v) || 0 }),
            type: 'number',
          },
          {
            placeholder: 'Incurred at',
            value: form.incurredAt,
            onChange: (v) => setForm({ ...form, incurredAt: v }),
            type: 'date',
          },
        ]}
        submitLabel={saving ? 'Saving...' : 'Record expense'}
        onSubmit={submit}
      />
      {status && <div style={{ color: 'var(--text-secondary)', marginTop: 12, fontSize: 13 }}>{status}</div>}
    </div>
  )
}

// ---------------------------------------------------------------- Reservations (F13)

function ReservationsTab({ branchId }: { branchId: number }) {
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Reservation | null>(null)

  const load = () => {
    setLoading(true)
    getReservations()
      .then((r) =>
        setReservations(
          unwrap<Reservation[]>(r).filter((res) => !branchId || res.branchId === branchId)
        )
      )
      .catch(() => setReservations([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [branchId])

  const handleCancel = async (r: Reservation) => {
    const when = r.reservedAt ? new Date(r.reservedAt).toLocaleString() : ''
    if (!window.confirm(`Cancel reservation #${r.id}${when ? ` for ${when}` : ''}?`)) return
    try {
      await cancelReservation(r.id)
      load()
    } catch {
      window.alert('Failed to cancel reservation.')
    }
  }

  const columns: Column<Reservation>[] = [
    { key: 'id', header: '#' },
    { key: 'guests', header: 'Guests' },
    {
      key: 'reservedAt',
      header: 'Reserved at',
      render: (r) => (r.reservedAt ? new Date(r.reservedAt).toLocaleString() : '-'),
    },
    { key: 'userId', header: 'User ID' },
    {
      key: 'actions',
      header: '',
      width: 160,
      render: (r) => (
        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
          <button
            onClick={() => setEditing(r)}
            title="Edit"
            aria-label={`Edit reservation ${r.id}`}
            style={iconButtonStyle}
          >
            ✎
          </button>
          <button
            onClick={() => handleCancel(r)}
            title="Cancel reservation"
            aria-label={`Cancel reservation ${r.id}`}
            style={{ ...iconButtonStyle, color: 'var(--danger)' }}
          >
            🗑
          </button>
        </div>
      ),
    },
  ]

  if (loading) return <div style={{ color: 'var(--text-muted)' }}>Loading reservations...</div>

  return (
    <>
      <DataTable columns={columns} rows={reservations} empty="No reservations." />
      {editing && (
        <EditReservationModal
          reservation={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            load()
          }}
        />
      )}
    </>
  )
}

function EditReservationModal({
  reservation,
  onClose,
  onSaved,
}: {
  reservation: Reservation
  onClose: () => void
  onSaved: () => void
}) {
  const [guests, setGuests] = useState(String(reservation.guests))
  const [reservedAt, setReservedAt] = useState(toLocalInput(reservation.reservedAt))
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
    setError(null)
    const g = parseInt(guests, 10)
    if (!Number.isFinite(g) || g <= 0) {
      setError('Guests must be a positive number.')
      return
    }
    if (!reservedAt) {
      setError('Date and time are required.')
      return
    }
    const parsed = new Date(reservedAt)
    if (Number.isNaN(parsed.getTime())) {
      setError('Invalid date.')
      return
    }
    const iso = parsed.toISOString()
    setSaving(true)
    try {
      await updateReservation(reservation.id, { guests: g, reservedAt: iso })
      onSaved()
    } catch (e: any) {
      setError(e?.response?.data?.message || 'Failed to save reservation.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <ModalShell title={`Edit reservation #${reservation.id}`} onClose={onClose}>
      <label style={labelStyle}>Guests</label>
      <input
        style={inputStyle}
        type="number"
        min={1}
        value={guests}
        onChange={(e) => setGuests(e.target.value)}
      />
      <label style={labelStyle}>Date & time</label>
      <input
        style={inputStyle}
        type="datetime-local"
        value={reservedAt}
        onChange={(e) => setReservedAt(e.target.value)}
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

// ---------------------------------------------------------------- Helpers

function ymd(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function build7DayRevenue(orders: OrderLite[]): { date: string; label: string; revenue: number }[] {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const days: { date: string; label: string; revenue: number }[] = []
  for (let i = 6; i >= 0; i--) {
    const day = new Date(today)
    day.setDate(today.getDate() - i)
    const next = new Date(day)
    next.setDate(day.getDate() + 1)
    const revenue = orders
      .filter((o) => {
        const t = new Date(o.createdAt).getTime()
        return t >= day.getTime() && t < next.getTime()
      })
      .reduce((sum, o) => sum + Number(o.total || 0), 0)
    days.push({
      date: ymd(day),
      label: `${day.getMonth() + 1}/${day.getDate()}`,
      revenue,
    })
  }
  return days
}

function buildTopItems(
  orders: OrderLite[],
  menu: MenuItem[],
  limit: number
): { name: string; qty: number }[] {
  const counts = new Map<number, number>()
  for (const o of orders) {
    if (!Array.isArray(o.items)) continue
    for (const it of o.items) {
      if (!it || typeof it.id !== 'number') continue
      counts.set(it.id, (counts.get(it.id) ?? 0) + Number(it.qty || 0))
    }
  }
  const menuById = new Map(menu.map((m) => [m.id, m]))
  return Array.from(counts.entries())
    .map(([id, qty]) => ({
      name: menuById.get(id)?.name ?? `#${id}`,
      qty,
    }))
    .sort((a, b) => b.qty - a.qty)
    .slice(0, limit)
}

function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function fmtMoney(n: number): string {
  return `£${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`
}

// ---------------------------------------------------------------- Shared UI

interface Field {
  placeholder: string
  value: string
  onChange: (v: string) => void
  type?: string
}

function FormRow({
  fields,
  submitLabel,
  onSubmit,
  stacked,
}: {
  fields: Field[]
  submitLabel: string
  onSubmit: () => void
  stacked?: boolean
}) {
  return (
    <div
      style={{
        display: stacked ? 'flex' : 'grid',
        flexDirection: stacked ? 'column' : undefined,
        gridTemplateColumns: stacked ? undefined : `repeat(${fields.length}, 1fr) auto`,
        gap: 10,
        marginBottom: 20,
      }}
    >
      {fields.map((f, i) => (
        <input
          key={i}
          type={f.type || 'text'}
          placeholder={f.placeholder}
          value={f.value}
          onChange={(e) => f.onChange(e.target.value)}
          style={inputStyle}
        />
      ))}
      <button onClick={onSubmit} style={primaryButtonStyle}>
        {submitLabel}
      </button>
    </div>
  )
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section
      style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-lg)',
        padding: 22,
      }}
    >
      <h3
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: 14,
          margin: '0 0 12px',
          color: 'var(--text-secondary)',
          letterSpacing: 0.5,
        }}
      >
        {title}
      </h3>
      {children}
    </section>
  )
}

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
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 20, margin: 0, fontWeight: 600 }}>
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

const axisTick = { fill: '#8b90a8', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }
const tooltipStyle: React.CSSProperties = {
  background: 'var(--bg-elevated)',
  border: '1px solid var(--border)',
  borderRadius: 8,
  fontSize: 12,
}

import React, { useEffect, useMemo, useState } from 'react'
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
import StatCard from '../../components/StatCard'
import DataTable, { Column } from '../../components/DataTable'
import BranchSelector, { BranchSelection } from '../../components/BranchSelector'
import { getCompanyReport, getBranchReport } from '../../api/reports'
import { getMenu } from '../../api/menu'
import type { MenuItem } from '../../types'

function unwrap<T>(res: any): T {
  return (res?.data?.data ?? res?.data ?? {}) as T
}

interface BranchPerf {
  branchId: number
  name: string
  revenue: number
  orders: number
  expenses: number
  profit: number
  employeeCount: number
  reservations: number
}

interface TrendPoint {
  date: string
  revenue: number
}

interface CompanyReport {
  revenue: number
  orders: number
  expenses: number
  profit: number
  branchCount: number
  employeeCount: number
  reservations: number
  branches: BranchPerf[]
  trend: TrendPoint[]
}

interface OrderLite {
  id: number
  total: number
  createdAt: string
  items?: { id: number; qty: number }[]
}

interface BranchReport {
  branch?: { id: number; name: string }
  revenue: number
  orders: number
  expenses: number
  profit: number
  employeeCount: number
  reservations: number
  orderList?: OrderLite[]
}

export default function HQDashboard() {
  // F12: selector state local to component
  const [selection, setSelection] = useState<BranchSelection>('all')
  const [companyReport, setCompanyReport] = useState<CompanyReport | null>(null)
  const [branchReport, setBranchReport] = useState<BranchReport | null>(null)
  const [branchMenu, setBranchMenu] = useState<MenuItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Company report — only needed when "All Branches" is selected, but we
  // cache it once so flipping back doesn't refetch.
  useEffect(() => {
    if (selection !== 'all' || companyReport) return
    setLoading(true)
    getCompanyReport()
      .then((r) => {
        setCompanyReport(unwrap<CompanyReport>(r))
        setError(null)
      })
      .catch((err) => setError(humaniseError(err, 'company report')))
      .finally(() => setLoading(false))
  }, [selection, companyReport])

  // Branch report + branch menu when a specific branch is selected
  useEffect(() => {
    if (selection === 'all') return
    const branchId = selection
    setLoading(true)
    setBranchReport(null)
    setBranchMenu([])
    Promise.all([
      getBranchReport(branchId)
        .then((r) => unwrap<BranchReport>(r))
        .catch((err) => {
          setError(humaniseError(err, 'branch report'))
          return null
        }),
      getMenu(branchId)
        .then((r) => unwrap<MenuItem[]>(r))
        .catch(() => [] as MenuItem[]),
    ])
      .then(([rep, menu]) => {
        if (rep) {
          setBranchReport(rep)
          setError(null)
        }
        setBranchMenu(menu)
      })
      .finally(() => setLoading(false))
  }, [selection])

  const subtitle =
    selection === 'all'
      ? 'Company-wide performance across all branches'
      : branchReport?.branch?.name
      ? `Viewing ${branchReport.branch.name}`
      : 'Branch view'

  return (
    <DashboardShell
      title="HQ Overview"
      subtitle={subtitle}
      actions={
        <BranchSelector value={selection} onChange={setSelection} />
      }
    >
      {error && (
        <div
          style={{
            padding: 16,
            background: 'rgba(239,68,68,0.08)',
            border: '1px solid rgba(239,68,68,0.4)',
            color: 'var(--danger)',
            borderRadius: 'var(--radius-md)',
            fontSize: 14,
            marginBottom: 16,
          }}
        >
          {error}
        </div>
      )}

      {loading && !companyReport && !branchReport ? (
        <div style={{ color: 'var(--text-muted)' }}>Loading report...</div>
      ) : selection === 'all' ? (
        companyReport ? (
          <CompanyView report={companyReport} />
        ) : (
          <div style={{ color: 'var(--text-muted)' }}>No company data available.</div>
        )
      ) : branchReport ? (
        <SingleBranchView
          report={branchReport}
          menu={branchMenu}
        />
      ) : (
        <div style={{ color: 'var(--text-muted)' }}>No data for this branch.</div>
      )}
    </DashboardShell>
  )
}

// ---------------------------------------------------------------- Company view

function CompanyView({
  report,
}: {
  report: CompanyReport
}) {
  const ordersPerBranch = (report.branches ?? []).map((b) => ({
    name: b.name.replace(/^Steakz\s+/, ''),
    orders: b.orders,
  }))

  const trendData = (report.trend ?? []).map((p) => ({
    ...p,
    label: p.date.slice(5),
  }))

  return (
    <>
      <section style={{ marginBottom: 28 }}>
        <h2 style={sectionHeading}>Revenue & profitability</h2>
        <div style={statsGrid}>
          <StatCard label="Total revenue" value={fmtMoney(report.revenue)} />
          <StatCard label="Total orders" value={report.orders} />
          <StatCard label="Total expenses" value={fmtMoney(report.expenses)} />
          <StatCard
            label="Net profit"
            value={fmtMoney(report.profit)}
            hint={report.profit >= 0 ? 'Profitable' : 'In the red'}
          />
        </div>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={sectionHeading}>Operations</h2>
        <div style={statsGrid}>
          <StatCard label="Active branches" value={report.branchCount} />
          <StatCard label="Total employees" value={report.employeeCount} />
          <StatCard label="Reservations" value={report.reservations} />
        </div>
      </section>

      {/* F11: line chart + bar chart */}
      <section style={{ marginBottom: 28 }}>
        <h2 style={sectionHeading}>Charts</h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
            gap: 16,
          }}
        >
          <ChartCard title="Revenue · last 7 days">
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={trendData} margin={chartMargin}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="label" tick={axisTick} stroke="rgba(255,255,255,0.2)" />
                <YAxis tick={axisTick} stroke="rgba(255,255,255,0.2)" width={48} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  labelStyle={{ color: '#fff' }}
                  formatter={(v: any) => `£${Number(v).toFixed(2)}`}
                />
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

          <ChartCard title="Orders per branch">
            {ordersPerBranch.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', padding: '32px 0', textAlign: 'center' }}>
                No branches.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={ordersPerBranch} margin={chartMargin}>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="name" tick={axisTick} stroke="rgba(255,255,255,0.2)" interval={0} />
                  <YAxis tick={axisTick} stroke="rgba(255,255,255,0.2)" width={36} allowDecimals={false} />
                  <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: '#fff' }} />
                  <Bar dataKey="orders" fill="var(--accent)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </ChartCard>
        </div>
      </section>

      <section>
        <h2 style={sectionHeading}>Branch performance</h2>
        <DataTable
          columns={branchPerfColumns}
          rows={report.branches ?? []}
          empty="No branch data."
          rowKey={(b) => b.branchId}
        />
      </section>
    </>
  )
}

const branchPerfColumns: Column<BranchPerf>[] = [
  { key: 'name', header: 'Branch' },
  { key: 'revenue', header: 'Revenue', render: (r) => fmtMoney(r.revenue) },
  { key: 'orders', header: 'Orders', render: (r) => r.orders },
  { key: 'reservations', header: 'Reservations', render: (r) => r.reservations },
  { key: 'expenses', header: 'Expenses', render: (r) => fmtMoney(r.expenses) },
  { key: 'employeeCount', header: 'Employees', render: (r) => r.employeeCount },
  {
    key: 'profit',
    header: 'Profit',
    render: (r) => (
      <span style={{ color: r.profit >= 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 500 }}>
        {fmtMoney(r.profit)}
      </span>
    ),
  },
]

// ---------------------------------------------------------------- Single-branch view (F12)

function SingleBranchView({
  report,
  menu,
}: {
  report: BranchReport
  menu: MenuItem[]
}) {
  const orders: OrderLite[] = report.orderList ?? []
  const trend = useMemo(() => build7DayRevenue(orders), [orders])
  const topItems = useMemo(() => buildTopItems(orders, menu, 5), [orders, menu])

  return (
    <>
      <section style={{ marginBottom: 28 }}>
        <h2 style={sectionHeading}>Revenue & profitability</h2>
        <div style={statsGrid}>
          <StatCard label="Revenue" value={fmtMoney(report.revenue)} />
          <StatCard label="Orders" value={report.orders} />
          <StatCard label="Expenses" value={fmtMoney(report.expenses)} />
          <StatCard
            label="Net profit"
            value={fmtMoney(report.profit)}
            hint={report.profit >= 0 ? 'Profitable' : 'In the red'}
          />
        </div>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={sectionHeading}>Operations</h2>
        <div style={statsGrid}>
          <StatCard label="Employees" value={report.employeeCount} />
          <StatCard label="Reservations" value={report.reservations} />
        </div>
      </section>

      <section style={{ marginBottom: 28 }}>
        <h2 style={sectionHeading}>Charts</h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
            gap: 16,
          }}
        >
          <ChartCard title="Revenue · last 7 days">
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={trend} margin={chartMargin}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="label" tick={axisTick} stroke="rgba(255,255,255,0.2)" />
                <YAxis tick={axisTick} stroke="rgba(255,255,255,0.2)" width={48} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  labelStyle={{ color: '#fff' }}
                  formatter={(v: any) => `£${Number(v).toFixed(2)}`}
                />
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
                <BarChart data={topItems} margin={chartMargin}>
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
      </section>

    </>
  )
}

// ---------------------------------------------------------------- Helpers

function ymd(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function build7DayRevenue(
  orders: OrderLite[]
): { date: string; label: string; revenue: number }[] {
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
    .map(([id, qty]) => ({ name: menuById.get(id)?.name ?? `#${id}`, qty }))
    .sort((a, b) => b.qty - a.qty)
    .slice(0, limit)
}

function fmtMoney(n: number): string {
  return `£${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`
}

function humaniseError(err: any, what: string): string {
  if (err?.code === 'ERR_NETWORK' || !err?.response) {
    return 'Cannot reach the backend at http://localhost:4000.'
  }
  if (err.response.status === 401) return 'Your session has expired. Please log in again.'
  if (err.response.status === 403) return `You do not have permission to view the ${what}.`
  return `Could not load ${what} (${err.response.status}).`
}

// ---------------------------------------------------------------- Reusable UI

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

const sectionHeading: React.CSSProperties = {
  fontFamily: 'var(--font-display)',
  fontSize: 18,
  fontWeight: 600,
  margin: '0 0 14px',
  color: 'var(--text-primary)',
}

const statsGrid: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
  gap: 16,
}

const chartMargin = { top: 8, right: 16, left: 0, bottom: 8 }

const axisTick = { fill: '#8b90a8', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }
const tooltipStyle: React.CSSProperties = {
  background: 'var(--bg-elevated)',
  border: '1px solid var(--border)',
  borderRadius: 8,
  fontSize: 12,
}

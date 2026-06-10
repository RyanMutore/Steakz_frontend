import React, { useEffect, useState } from 'react'
import { jsPDF } from 'jspdf'
import DashboardShell from '../../components/DashboardShell'
import OrderCard from '../../components/OrderCard'
import Tabs from '../../components/Tabs'
import DataTable, { Column } from '../../components/DataTable'
import { getOrders, updateOrderStatus } from '../../api/orders'
import { getMenu } from '../../api/menu'
import { getReservations } from '../../api/reservations'
import { useAuth } from '../../context/AuthContext'
import PaymentModal from '../../components/PaymentModal'
import type { MenuItem, Order, Reservation } from '../../types'

function unwrap<T>(res: any): T {
  return (res?.data?.data ?? res?.data ?? []) as T
}

export default function WaiterDashboard() {
  const { user } = useAuth()
  const [tab, setTab] = useState<'orders' | 'reservations'>('orders')
  const [orders, setOrders] = useState<Order[]>([])
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [loadingOrders, setLoadingOrders] = useState(true)
  const [loadingReservations, setLoadingReservations] = useState(true)
  const [payingOrder, setPayingOrder] = useState<Order | null>(null)

  const fetchOrders = () => {
    setLoadingOrders(true)
    getOrders()
      .then((r) => {
        const all = unwrap<Order[]>(r)
        const filtered = all.filter((o) => {
          // only show orders for this waiter's branch
          if (user?.branchId && o.branchId !== user.branchId) return false
          // show READY orders of any type
          if (o.status === 'READY') return true
          // show SERVED reservation orders waiting for payment
          if (o.status === 'SERVED' && o.type === 'RESERVATION') return true
          // hide everything else (PAID, TAKEAWAY SERVED, PENDING etc)
          return false
        })
        setOrders(filtered)
      })
      .catch(() => setOrders([]))
      .finally(() => setLoadingOrders(false))
  }

  const fetchReservations = () => {
    setLoadingReservations(true)
    getReservations()
      .then((r) => {
        const all = unwrap<Reservation[]>(r)
        const filtered = all.filter((o) =>
          !user?.branchId || o.branchId === user.branchId
        )
        setReservations(filtered)
      })
      .catch(() => setReservations([]))
      .finally(() => setLoadingReservations(false))
  }

  useEffect(() => {
    fetchOrders()
    fetchReservations()
    const interval = setInterval(() => {
      fetchOrders()
      fetchReservations()
    }, 30000)
    return () => clearInterval(interval)
  }, [user?.branchId])

  const serveOrder = async (id: number) => {
    try {
      await updateOrderStatus(id, 'SERVED')
      setOrders((prev) =>
        prev
          .map((o) => (o.id === id ? { ...o, status: 'SERVED' as const } : o))
          // remove TAKEAWAY orders after serving — they're done
          .filter((o) => !(o.id === id && o.type === 'TAKEAWAY'))
      )
    } catch {
      // reconcile on next poll
    }
  }

  const downloadReceipt = (order: Order, menuItems: MenuItem[]) => {
    const doc = new jsPDF()
    const pageWidth = doc.internal.pageSize.getWidth()
    const left = 24
    const right = pageWidth - 24
    let y = 22

    doc.setFontSize(28)
    doc.setFont('helvetica', 'bold')
    doc.text('STEAKZ', pageWidth / 2, y, { align: 'center' })
    y += 9
    doc.setFontSize(12)
    doc.setFont('helvetica', 'normal')
    doc.text('Official Receipt', pageWidth / 2, y, { align: 'center' })
    y += 12
    doc.line(left, y, right, y)
    y += 10

    doc.setFontSize(11)
    doc.text(`Order #${order.id}`, left, y)
    doc.text(`Type: ${order.type}`, right, y, { align: 'right' })
    y += 8
    doc.text(`Customer: ${order.customerName}`, left, y)
    y += 10
    doc.line(left, y, right, y)
    y += 9

    doc.setFont('helvetica', 'bold')
    doc.text('Item', left, y)
    doc.text('Amount', right, y, { align: 'right' })
    doc.setFont('helvetica', 'normal')
    y += 8

    order.items.forEach((item) => {
      const menuItem = menuItems.find((m) => m.id === item.id)
      const name = menuItem?.name ?? 'Unknown item'
      const price = Number(menuItem?.price ?? 0)
      doc.text(`${name} x${item.qty}`, left, y)
      doc.text(`£${(price * item.qty).toFixed(2)}`, right, y, { align: 'right' })
      y += 8
    })

    y += 2
    doc.line(left, y, right, y)
    y += 11
    doc.setFontSize(15)
    doc.setFont('helvetica', 'bold')
    doc.text('Total', left, y)
    doc.text(`£${Number(order.total).toFixed(2)}`, right, y, { align: 'right' })
    y += 14
    doc.setFontSize(11)
    doc.setFont('helvetica', 'normal')
    doc.text('Payment Confirmed ✓', pageWidth / 2, y, { align: 'center' })
    doc.save(`steakz-receipt-${order.id}.pdf`)
  }

  const handlePaymentSuccess = async () => {
    if (!payingOrder) return
    const paid = payingOrder
    // 1. close modal immediately
    setPayingOrder(null)
    // 2. remove from list immediately so Take Payment never shows again
    setOrders((prev) => prev.filter((o) => o.id !== paid.id))
    // 3. update backend
    try {
      await updateOrderStatus(paid.id, 'PAID')
    } catch {
      // best effort
    }
    // 4. download receipt
    const menuRes = await getMenu(paid.branchId)
    const menuItems = unwrap<MenuItem[]>(menuRes)
    downloadReceipt(paid, menuItems)
  }

  const reservationColumns: Column<Reservation>[] = [
    { key: 'id', header: '#' },
    { key: 'guests', header: 'Guests' },
    {
      key: 'reservedAt',
      header: 'Reserved at',
      render: (r) => (r.reservedAt ? new Date(r.reservedAt).toLocaleString() : '-'),
    },
    { key: 'status', header: 'Status' },
    { key: 'branchId', header: 'Branch ID' },
  ]

  return (
    <DashboardShell
      title="Waiter dashboard"
      subtitle="Manage orders and reservations for your branch"
    >
      <Tabs
        tabs={[
          { key: 'orders', label: `Orders (${orders.length})` },
          { key: 'reservations', label: `Reservations (${reservations.length})` },
        ]}
        active={tab}
        onChange={(k) => setTab(k as 'orders' | 'reservations')}
      />

      {tab === 'orders' ? (
        loadingOrders ? (
          <div style={{ color: 'var(--text-muted)' }}>Loading orders...</div>
        ) : orders.length === 0 ? (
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
            No orders awaiting service or payment.
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
              gap: 16,
            }}
          >
            {orders.map((order) => {
              let action:
                | { label: string; tone?: 'primary' | 'success'; onClick: () => void }
                | undefined

              if (order.status === 'READY') {
                action = {
                  label: 'SERVE',
                  tone: 'success',
                  onClick: () => serveOrder(order.id),
                }
              } else if (
                order.status === 'SERVED' &&
                order.type === 'RESERVATION'
              ) {
                action = {
                  label: 'Take Payment',
                  tone: 'primary',
                  onClick: () => setPayingOrder(order),
                }
              }

              return <OrderCard key={order.id} order={order} action={action} />
            })}
          </div>
        )
      ) : loadingReservations ? (
        <div style={{ color: 'var(--text-muted)' }}>Loading reservations...</div>
      ) : (
        <DataTable
          columns={reservationColumns}
          rows={reservations}
          empty="No reservations for this branch."
        />
      )}

      {payingOrder && (
        <PaymentModal
          total={payingOrder.total}
          onSuccess={handlePaymentSuccess}
          onClose={() => setPayingOrder(null)}
        />
      )}
    </DashboardShell>
  )
}

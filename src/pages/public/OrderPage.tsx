import React, { useEffect, useState } from 'react'
import { jsPDF } from 'jspdf'
import { Link, useNavigate } from 'react-router-dom'
import { clearCart, readCart, removeFromCart, setQty, CartLine } from '../../lib/cart'
import { createOrder } from '../../api/orders'
import { getBranches } from '../../api/branches'
import { getReservations, updateReservation } from '../../api/reservations'
import { useAuth } from '../../context/AuthContext'
import PaymentModal from '../../components/PaymentModal'

interface Receipt {
  id: number
  total: number
  type: 'TAKEAWAY' | 'RESERVATION'
}

interface ReceiptItem {
  name: string
  qty: number
  price: number
}

export default function OrderPage() {
  const [cart, setCart] = useState<CartLine[]>(readCart())
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [receipt, setReceipt] = useState<Receipt | null>(null)
  const [receiptItems, setReceiptItems] = useState<ReceiptItem[]>([])
  const [receiptTotal, setReceiptTotal] = useState<number>(0)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [createdOrderId, setCreatedOrderId] = useState<number | null>(null)
  const navigate = useNavigate()
  const [reservations, setReservations] = useState<any[]>([])
  const [branches, setBranches] = useState<Record<number, string>>({})
  const [orderType, setOrderType] = useState<'TAKEAWAY' | 'RESERVATION'>('TAKEAWAY')
  const [selectedReservationId, setSelectedReservationId] = useState<number | null>(null)
  const [reservationConfirmation, setReservationConfirmation] = useState(false)
  const { user } = useAuth()

  useEffect(() => {
    const refresh = () => setCart(readCart())
    window.addEventListener('cart:change', refresh)
    return () => window.removeEventListener('cart:change', refresh)
  }, [])

  useEffect(() => {
    if (!user) return

    getBranches()
      .then((r) => {
        const list = (r.data?.data ?? r.data) as any[]
        const map = list.reduce((acc: Record<number, string>, branch: any) => {
          acc[branch.id] = branch.name
          return acc
        }, {})
        setBranches(map)
      })
      .catch(() => setBranches({}))

    getReservations()
      .then((r) => {
        const list = (r.data?.data ?? r.data) as any[]
        const confirmed = list.filter((res) => res.status === 'CONFIRMED')
        setReservations(confirmed)
      })
      .catch(() => setReservations([]))
  }, [user])

  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0)

  const startCheckout = () => {
    setError(null)
    if (!cart.length) {
      setError('Your cart is empty.')
      return
    }
    if (!customerName || !customerEmail) {
      setError('Name and email are required.')
      return
    }
    const branchId = Number(localStorage.getItem('selectedBranch') || 0)
    if (!branchId) {
      setError('Select a branch on the menu page first.')
      return
    }
    if (orderType === 'RESERVATION' && !selectedReservationId) {
      setError('Select a reservation to attach this order to.')
      return
    }

    if (orderType === 'RESERVATION') {
      submitReservationOrder()
    } else {
      setPaymentOpen(true)
    }
  }

  const handlePaymentSuccess = async () => {
    setError(null)
    const branchId = Number(localStorage.getItem('selectedBranch') || 0)
    const receiptSnapshot = cart.map((l) => ({ name: l.name, qty: l.qty, price: l.price }))

    try {
      const payload: any = {
        customerName,
        customerEmail,
        branchId,
        items: cart.map((l) => ({ id: l.id, qty: l.qty })),
        total,
        type: 'TAKEAWAY',
      }

      const res = await createOrder(payload)
      const created = res.data?.data ?? res.data
      const id = created?.id ?? 0
      setCreatedOrderId(id)
      setReceiptItems(receiptSnapshot)
      setReceiptTotal(total)
      clearCart()
      setCart([])
    } catch (e: any) {
      setError(
        e?.response?.data?.message ||
          'Payment succeeded but the order could not be placed. Please contact support.'
      )
      setPaymentOpen(false)
    }
  }

  const submitReservationOrder = async () => {
    setError(null)
    const branchId = Number(localStorage.getItem('selectedBranch') || 0)

    try {
      const payload: any = {
        customerName,
        customerEmail,
        branchId,
        items: cart.map((l) => ({ id: l.id, qty: l.qty })),
        total,
        type: 'RESERVATION',
      }
      if (selectedReservationId) payload.reservationId = selectedReservationId

      const res = await createOrder(payload)
      const created = res.data?.data ?? res.data
      const id = created?.id ?? 0
      setCreatedOrderId(id)
      setReservationConfirmation(true)
      clearCart()
      setCart([])

      if (selectedReservationId) {
        try {
          await updateReservation(selectedReservationId, { status: 'COMPLETED' } as any)
          setReservations((prev) => prev.filter((res) => res.id !== selectedReservationId))
        } catch {
          // best effort; reservation status update is non-blocking
        }
      }
    } catch (e: any) {
      setError(
        e?.response?.data?.message ||
          'Unable to place reservation order. Please try again.'
      )
    }
  }

  const downloadReceipt = () => {
    if (!receipt) return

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
    doc.text(`Order #${receipt.id}`, left, y)
    doc.text(`Type: ${receipt.type}`, right, y, { align: 'right' })
    y += 10
    doc.line(left, y, right, y)
    y += 9

    doc.setFont('helvetica', 'bold')
    doc.text('Item', left, y)
    doc.text('Amount', right, y, { align: 'right' })
    doc.setFont('helvetica', 'normal')
    y += 8

    receiptItems.forEach((item) => {
      doc.text(`${item.name} x${item.qty}`, left, y)
      doc.text(`£${(item.price * item.qty).toFixed(2)}`, right, y, { align: 'right' })
      y += 8
    })

    y += 2
    doc.line(left, y, right, y)
    y += 11
    doc.setFontSize(15)
    doc.setFont('helvetica', 'bold')
    doc.text('Total', left, y)
    doc.text(`£${receipt.total.toFixed(2)}`, right, y, { align: 'right' })
    y += 14
    doc.setFontSize(11)
    doc.setFont('helvetica', 'normal')
    doc.text('Payment Confirmed ✓', pageWidth / 2, y, { align: 'center' })
    doc.save(`receipt-${receipt.id}.pdf`)
  }

  const closePayment = () => {
    setPaymentOpen(false)
    if (createdOrderId !== null) {
      setReceipt({ id: createdOrderId, total: receiptTotal, type: 'TAKEAWAY' })
      setCreatedOrderId(null)
    }
  }

  return (
    <>
      {receipt || reservationConfirmation ? (
        <div style={{ minHeight: '100vh', background: 'var(--bg-base)' }}>
          <div style={{ maxWidth: 600, margin: '0 auto', padding: '64px 24px 64px 80px' }}>
            <div
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-lg)',
                padding: 32,
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: 48 }}>✓</div>
              <h1
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 28,
                  margin: '12px 0 8px',
                }}
              >
                Order placed
              </h1>
              <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
                Confirmation #
                <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
                  {createdOrderId}
                </span>
              </p>
              <div style={{ margin: '24px 0', fontSize: 14, color: 'var(--text-secondary)' }}>
                {reservationConfirmation
                  ? 'Your order has been placed! Sit back and enjoy — your waiter will take care of the rest.'
                  : 'Your order will be ready for pickup shortly.'}
              </div>
              {!reservationConfirmation && receipt ? (
                <>
                  <div
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: 22,
                      color: 'var(--accent-hover)',
                      margin: '0 0 24px',
                    }}
                  >
                    Total £{receipt.total.toFixed(2)}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <button
                      onClick={downloadReceipt}
                      style={{
                        background: 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border)',
                        padding: '12px 24px',
                        borderRadius: 'var(--radius-md)',
                        cursor: 'pointer',
                        fontSize: 14,
                      }}
                    >
                      Download receipt
                    </button>
                    <button
                      onClick={() => navigate('/menu')}
                      style={{
                        background: 'var(--accent)',
                        color: '#fff',
                        border: 'none',
                        padding: '12px 24px',
                        borderRadius: 'var(--radius-md)',
                        cursor: 'pointer',
                        fontSize: 14,
                      }}
                    >
                      Back to menu
                    </button>
                  </div>
                </>
              ) : (
                <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <button
                    onClick={() => navigate('/menu')}
                    style={{
                      background: 'var(--accent)',
                      color: '#fff',
                      border: 'none',
                      padding: '12px 24px',
                      borderRadius: 'var(--radius-md)',
                      cursor: 'pointer',
                      fontSize: 14,
                    }}
                  >
                    Back to menu
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div style={{ minHeight: '100vh', background: 'var(--bg-base)' }}>
          <div style={{ maxWidth: 960, margin: '0 auto', padding: '40px 24px 40px 80px' }}>
            <h1
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 36,
                margin: '0 0 24px',
                fontWeight: 600,
              }}
            >
              Your Order
            </h1>

            {cart.length === 0 ? (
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
                Your cart is empty.{' '}
                <Link to="/menu" style={{ color: 'var(--accent-hover)' }}>
                  Browse the menu
                </Link>
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0, 1fr) 360px',
                  gap: 24,
                  alignItems: 'start',
                }}
              >
                <section
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-lg)',
                    padding: 24,
                  }}
                >
                  {cart.map((line) => (
                    <div
                      key={line.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '12px 0',
                        borderBottom: '1px solid var(--border)',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 15, fontWeight: 500 }}>{line.name}</div>
                        <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                          £{line.price.toFixed(2)} each
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <input
                          type="number"
                          min={1}
                          value={line.qty}
                          onChange={(e) => {
                            const v = Math.max(1, Number(e.target.value) || 1)
                            setQty(line.id, v)
                            setCart(readCart())
                          }}
                          style={{
                            width: 60,
                            background: 'var(--bg-elevated)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--radius-sm)',
                            color: 'var(--text-primary)',
                            padding: '6px 8px',
                            fontSize: 14,
                            outline: 'none',
                            textAlign: 'center',
                          }}
                        />
                        <div
                          style={{
                            fontFamily: 'var(--font-mono)',
                            minWidth: 80,
                            textAlign: 'right',
                          }}
                        >
                          £{(line.price * line.qty).toFixed(2)}
                        </div>
                        <button
                          onClick={() => {
                            removeFromCart(line.id)
                            setCart(readCart())
                          }}
                          style={{
                            background: 'transparent',
                            color: 'var(--text-muted)',
                            border: 'none',
                            cursor: 'pointer',
                            fontSize: 18,
                          }}
                          aria-label="Remove"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingTop: 16,
                      fontFamily: 'var(--font-display)',
                      fontSize: 18,
                    }}
                  >
                    <span>Total</span>
                    <span style={{ color: 'var(--accent-hover)' }}>£{total.toFixed(2)}</span>
                  </div>
                </section>

                <aside
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-lg)',
                    padding: 24,
                    position: 'sticky',
                    top: 24,
                  }}
                >
                  <h3
                    style={{
                      fontFamily: 'var(--font-display)',
                      margin: '0 0 16px',
                      fontSize: 16,
                    }}
                  >
                    Checkout
                  </h3>
                  <div
                    style={{
                      fontSize: 12,
                      color: 'var(--text-secondary)',
                      marginBottom: 14,
                      padding: '8px 12px',
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-md)',
                    }}
                  >
                    Takeaway · ready for pickup at the branch you selected.
                  </div>
                  {/* Order type prompt for logged-in customers with confirmed reservations */}
                  {user && reservations.length > 0 ? (
                    (() => {
                      const branchId = Number(localStorage.getItem('selectedBranch') || 0)
                      if (!branchId) return null
                      return (
                        <div style={{ marginBottom: 16 }}>
                          <div style={{ marginBottom: 10, fontSize: 14, fontWeight: 600 }}>
                            Is this order for a reservation?
                          </div>
                          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
                            <button
                              type="button"
                              onClick={() => {
                                setOrderType('RESERVATION')
                                if (!selectedReservationId && reservations.length > 0) {
                                  setSelectedReservationId(reservations[0].id)
                                }
                              }}
                              style={{
                                flex: 1,
                                padding: '10px 14px',
                                borderRadius: 'var(--radius-md)',
                                border: orderType === 'RESERVATION' ? '1px solid var(--accent)' : '1px solid var(--border)',
                                background: orderType === 'RESERVATION' ? 'var(--accent)' : 'var(--bg-surface)',
                                color: orderType === 'RESERVATION' ? '#fff' : 'var(--text-primary)',
                                cursor: 'pointer',
                              }}
                            >
                              Yes - Reservation
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOrderType('TAKEAWAY')
                                setSelectedReservationId(null)
                              }}
                              style={{
                                flex: 1,
                                padding: '10px 14px',
                                borderRadius: 'var(--radius-md)',
                                border: orderType === 'TAKEAWAY' ? '1px solid var(--accent)' : '1px solid var(--border)',
                                background: orderType === 'TAKEAWAY' ? 'var(--accent)' : 'var(--bg-surface)',
                                color: orderType === 'TAKEAWAY' ? '#fff' : 'var(--text-primary)',
                                cursor: 'pointer',
                              }}
                            >
                              No - Takeaway
                            </button>
                          </div>
                          {orderType === 'RESERVATION' && (
                            <div>
                              <label style={labelStyle}>Select reservation</label>
                              <select
                                value={selectedReservationId ?? ''}
                                onChange={(e) => setSelectedReservationId(Number(e.target.value) || null)}
                                style={{ ...inputStyle, padding: '8px 10px' }}
                              >
                                <option value="">-- choose reservation --</option>
                                {reservations.map((r) => (
                                  <option key={r.id} value={r.id}>
                                    {new Date(r.reservedAt).toLocaleString()} · {branches[r.branchId] ?? `Branch ${r.branchId}`}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>
                      )
                    })()
                  ) : null}
                  <label style={labelStyle}>Name</label>
                  <input
                    style={inputStyle}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                  />
                  <label style={labelStyle}>Email</label>
                  <input
                    style={inputStyle}
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                  />
                  {error && (
                    <div
                      style={{
                        color: 'var(--danger)',
                        fontSize: 13,
                        marginBottom: 12,
                      }}
                    >
                      {error}
                    </div>
                  )}
                  <button
                    onClick={startCheckout}
                    disabled={paymentOpen}
                    style={{
                      width: '100%',
                      padding: 12,
                      background: 'var(--accent)',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 'var(--radius-md)',
                      fontSize: 14,
                      fontWeight: 500,
                      cursor: paymentOpen ? 'not-allowed' : 'pointer',
                      opacity: paymentOpen ? 0.6 : 1,
                    }}
                  >
                    {orderType === 'RESERVATION'
                      ? 'Place reservation order'
                      : `Pay & place order · £${total.toFixed(2)}`}
                  </button>
                </aside>
              </div>
            )}
          </div>
        </div>
      )}

      {paymentOpen && (
        <PaymentModal
          total={total}
          orderId={createdOrderId ?? undefined}
          items={receiptItems}
          onSuccess={handlePaymentSuccess}
          onClose={closePayment}
        />
      )}
    </>
  )
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 12,
  color: 'var(--text-secondary)',
  marginBottom: 4,
  marginTop: 8,
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  background: 'var(--bg-elevated)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius-md)',
  padding: '10px 12px',
  color: 'var(--text-primary)',
  fontSize: 14,
  fontFamily: 'inherit',
  outline: 'none',
  marginBottom: 4,
  boxSizing: 'border-box',
}

import React, { useEffect, useState } from 'react'

interface ReceiptItem {
  name: string
  qty: number
  price?: number
}

interface PaymentModalProps {
  total: number
  onSuccess: () => void
  onClose: () => void
  /** Optional — shown on the success receipt if provided */
  orderId?: number | string
  /** Optional — shown on the success receipt if provided */
  items?: ReceiptItem[]
}

type FieldErrors = Partial<{
  cardholder: string
  number: string
  expiry: string
  cvv: string
}>

function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16)
  return digits.replace(/(.{4})/g, '$1 ').trim()
}

function formatExpiry(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4)
  if (digits.length <= 2) return digits
  return `${digits.slice(0, 2)}/${digits.slice(2)}`
}

function validate(
  cardholder: string,
  cardNumber: string,
  expiry: string,
  cvv: string
): FieldErrors {
  const errors: FieldErrors = {}
  if (!cardholder.trim()) errors.cardholder = 'Required.'
  if (!cardNumber.trim()) errors.number = 'Required.'
  if (!expiry.trim()) errors.expiry = 'Required.'
  if (!cvv.trim()) errors.cvv = 'Required.'
  return errors
}

export default function PaymentModal({
  total,
  onSuccess,
  onClose,
  orderId,
  items,
}: PaymentModalProps) {
  const [cardholder, setCardholder] = useState('')
  const [cardNumber, setCardNumber] = useState('')
  const [expiry, setExpiry] = useState('')
  const [cvv, setCvv] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [processing, setProcessing] = useState(false)
  const [paid, setPaid] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const handlePay = () => {
    const v = validate(cardholder, cardNumber, expiry, cvv)
    setErrors(v)
    if (Object.keys(v).length > 0) return

    setProcessing(true)
    // Simulate processing latency for realism. UI-only — no gateway.
    setTimeout(() => {
      setProcessing(false)
      setPaid(true)
      onSuccess()
    }, 600)
  }

  const last4 = cardNumber.replace(/\D/g, '').slice(-4)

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
          maxWidth: 460,
          background: 'var(--bg-surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-lg)',
          padding: 28,
          boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
        }}
      >
        {!paid ? (
          <>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                marginBottom: 18,
              }}
            >
              <div>
                <h2
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: 22,
                    margin: 0,
                    fontWeight: 600,
                  }}
                >
                  Take Payment
                </h2>
                <div
                  style={{
                    marginTop: 6,
                    fontSize: 13,
                    color: 'var(--text-secondary)',
                  }}
                >
                  Total{' '}
                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      color: 'var(--accent-hover)',
                    }}
                  >
                    £{total.toFixed(2)}
                  </span>
                </div>
              </div>
              <button
                aria-label="Close"
                onClick={onClose}
                style={closeButtonStyle}
              >
                ×
              </button>
            </div>

            <label style={labelStyle}>Cardholder name</label>
            <input
              style={inputStyle}
              value={cardholder}
              onChange={(e) => setCardholder(e.target.value)}
              placeholder="Name as on card"
              autoFocus
            />
            {errors.cardholder && <div style={errorStyle}>{errors.cardholder}</div>}

            <label style={labelStyle}>Card number</label>
            <input
              style={{ ...inputStyle, fontFamily: 'var(--font-mono)', letterSpacing: 1 }}
              value={formatCardNumber(cardNumber)}
              onChange={(e) => setCardNumber(e.target.value)}
              placeholder="1234 5678 9012 3456"
              inputMode="numeric"
            />
            {errors.number && <div style={errorStyle}>{errors.number}</div>}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label style={labelStyle}>Expiry</label>
                <input
                  style={{ ...inputStyle, fontFamily: 'var(--font-mono)' }}
                  value={expiry}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 4)
                    if (digits.length <= 2) {
                      setExpiry(digits)
                    } else {
                      setExpiry(`${digits.slice(0, 2)}/${digits.slice(2)}`)
                    }
                  }}
                  placeholder="MM/YY"
                  inputMode="numeric"
                />
                {errors.expiry && <div style={errorStyle}>{errors.expiry}</div>}
              </div>
              <div>
                <label style={labelStyle}>CVV</label>
                <input
                  style={{ ...inputStyle, fontFamily: 'var(--font-mono)' }}
                  value={cvv}
                  onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="•••"
                  inputMode="numeric"
                  type="password"
                />
                {errors.cvv && <div style={errorStyle}>{errors.cvv}</div>}
              </div>
            </div>

            <button
              onClick={handlePay}
              disabled={processing}
              style={{
                ...payButtonStyle,
                opacity: processing ? 0.6 : 1,
                cursor: processing ? 'not-allowed' : 'pointer',
              }}
            >
              {processing ? 'Processing...' : `Pay Now · £${total.toFixed(2)}`}
            </button>
          </>
        ) : (
          <>
            <div style={{ textAlign: 'center', marginBottom: 18 }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: '50%',
                  background: 'rgba(34,197,94,0.15)',
                  color: 'var(--success)',
                  fontSize: 32,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 10,
                }}
              >
                ✓
              </div>
              <h2
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 22,
                  margin: 0,
                  fontWeight: 600,
                }}
              >
                Payment received
              </h2>
              <div
                style={{
                  fontSize: 12,
                  color: 'var(--text-muted)',
                  marginTop: 6,
                  fontFamily: 'var(--font-mono)',
                }}
              >
                Card ending in {last4}
              </div>
            </div>

            <div
              style={{
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                padding: 16,
                marginBottom: 16,
              }}
            >
              {orderId !== undefined && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 13,
                    color: 'var(--text-secondary)',
                    paddingBottom: 10,
                    borderBottom: items && items.length ? '1px solid var(--border)' : 'none',
                  }}
                >
                  <span>Order #</span>
                  <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
                    {orderId}
                  </span>
                </div>
              )}
              {items && items.length > 0 && (
                <ul style={{ listStyle: 'none', padding: 0, margin: '10px 0 0' }}>
                  {items.map((it, i) => (
                    <li
                      key={i}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 13,
                        color: 'var(--text-secondary)',
                        padding: '4px 0',
                      }}
                    >
                      <span>
                        {it.name} <span style={{ color: 'var(--text-muted)' }}>×{it.qty}</span>
                      </span>
                      {it.price !== undefined && (
                        <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
                          £{(it.price * it.qty).toFixed(2)}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: items && items.length ? 12 : 0,
                  paddingTop: items && items.length ? 10 : 0,
                  borderTop: items && items.length ? '1px solid var(--border)' : 'none',
                  fontFamily: 'var(--font-display)',
                  fontSize: 16,
                }}
              >
                <span>Total</span>
                <span style={{ color: 'var(--accent-hover)' }}>£{total.toFixed(2)}</span>
              </div>
            </div>

            <button onClick={onClose} style={payButtonStyle}>
              Done
            </button>
          </>
        )}
      </div>
    </div>
  )
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 12,
  color: 'var(--text-secondary)',
  marginBottom: 4,
  marginTop: 10,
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
  boxSizing: 'border-box',
}

const errorStyle: React.CSSProperties = {
  color: 'var(--danger)',
  fontSize: 12,
  marginTop: 4,
}

const closeButtonStyle: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  color: 'var(--text-muted)',
  fontSize: 24,
  lineHeight: 1,
  cursor: 'pointer',
  padding: 0,
  width: 28,
  height: 28,
}

const payButtonStyle: React.CSSProperties = {
  width: '100%',
  marginTop: 20,
  padding: 12,
  background: 'var(--accent)',
  color: '#fff',
  border: 'none',
  borderRadius: 'var(--radius-md)',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
}

import React, { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { createReservation } from '../../api/reservations'
import { getBranches } from '../../api/branches'
import type { Branch } from '../../types'

function unwrap<T>(res: any): T {
  return (res?.data?.data ?? res?.data ?? []) as T
}

// F4: a small hold-deposit so the PaymentModal has a meaningful total.
const HOLD_DEPOSIT_PER_GUEST = 10

interface PendingReservation {
  branchId: number
  guests: number
  reservedAt: string
}

export default function ReservationPage() {
  const { token, loading } = useAuth()
  const [branches, setBranches] = useState<Branch[]>([])
  const [selectedBranch, setSelectedBranch] = useState<string>(
    localStorage.getItem('selectedBranch') || ''
  )
  const [guestsInput, setGuestsInput] = useState<string>('2')
  const [reservedAtInput, setReservedAtInput] = useState<string>('')
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getBranches()
      .then((r) => {
        const list = unwrap<Branch[]>(r)
        setBranches(list)
        if (!selectedBranch && list[0]) setSelectedBranch(String(list[0].id))
      })
      .catch(() => setBranches([]))
  }, [])

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-base)' }}>
        <div style={{ padding: '64px 24px 64px 80px', textAlign: 'center', color: 'var(--text-muted)' }}>
          Loading...
        </div>
      </div>
    )
  }

  if (!token) return <Navigate to="/login" replace />

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setStatus(null)

    if (!selectedBranch || !guestsInput || !reservedAtInput) {
      setError('Please fill in all fields.')
      return
    }

    const branchId = parseInt(selectedBranch, 10)
    const guests = parseInt(guestsInput, 10)

    if (!Number.isFinite(branchId) || branchId <= 0) {
      setError('Please select a branch.')
      return
    }
    if (!Number.isFinite(guests) || guests <= 0) {
      setError('Please enter a valid number of guests.')
      return
    }

    const parsed = new Date(reservedAtInput)
    if (Number.isNaN(parsed.getTime())) {
      setError('Please enter a valid date and time.')
      return
    }
    if (parsed.getTime() <= Date.now()) {
      setError('Reservation time must be in the future.')
      return
    }

    try {
      const res = await createReservation({
        branchId,
        guests,
        reservedAt: parsed.toISOString(),
      })
      const created = res?.data?.data ?? res?.data
      const id = created?.id ?? 0
      setStatus(`Reservation confirmed · #${id}`)
      setSelectedBranch(String(branchId))
      setGuestsInput('2')
      setReservedAtInput('')
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          'Could not save the reservation. Please try again.'
      )
    }
  }

  return (
    <>
      <div style={{ minHeight: '100vh', background: 'var(--bg-base)' }}>
        <div style={{ maxWidth: 520, margin: '64px auto', padding: '0 24px 0 80px' }}>
          <div
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-lg)',
              padding: 32,
            }}
          >
            <h1
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 28,
                margin: '0 0 8px',
                fontWeight: 600,
              }}
            >
              Reserve a table
            </h1>
            <p style={{ color: 'var(--text-secondary)', margin: '0 0 24px', fontSize: 14 }}>
              Choose a branch, party size, and time. Confirm your booking directly with the branch.
            </p>

            <form onSubmit={handleSubmit}>
              <label style={labelStyle}>Branch</label>
              <select
                style={inputStyle}
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
              >
                <option value="">Select branch</option>
                {branches.map((b) => (
                  <option key={b.id} value={String(b.id)}>
                    {b.name}
                  </option>
                ))}
              </select>

              <label style={labelStyle}>Guests</label>
              <input
                type="number"
                min={1}
                style={inputStyle}
                value={guestsInput}
                onChange={(e) => setGuestsInput(e.target.value)}
              />

              <label style={labelStyle}>Date & time</label>
              <input
                type="datetime-local"
                style={inputStyle}
                value={reservedAtInput}
                onChange={(e) => setReservedAtInput(e.target.value)}
              />

              {error && (
                <div style={{ color: 'var(--danger)', fontSize: 13, marginBottom: 12 }}>{error}</div>
              )}
              {status && (
                <div style={{ color: 'var(--success)', fontSize: 13, marginBottom: 12 }}>
                  {status}
                </div>
              )}

              <button
                type="submit"
                style={{
                  width: '100%',
                  padding: 12,
                  marginTop: 8,
                  background: 'var(--accent)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 'var(--radius-md)',
                  fontSize: 14,
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                Reserve
              </button>
            </form>
          </div>
        </div>
      </div>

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
  marginBottom: 8,
  boxSizing: 'border-box',
}

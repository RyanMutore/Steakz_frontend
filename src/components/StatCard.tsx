import React from 'react'

interface StatCardProps {
  label: string
  value: string | number
  delta?: string
  deltaPositive?: boolean
  hint?: string
}

export default function StatCard({ label, value, delta, deltaPositive, hint }: StatCardProps) {
  return (
    <div
      style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-lg)',
        padding: '20px 22px',
      }}
    >
      <div style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 8 }}>{label}</div>
      <div
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: 32,
          fontWeight: 600,
          color: 'var(--text-primary)',
          lineHeight: 1.1,
        }}
      >
        {value}
      </div>
      {(delta || hint) && (
        <div style={{ marginTop: 10, display: 'flex', gap: 8, alignItems: 'center' }}>
          {delta && (
            <span
              style={{
                fontSize: 12,
                color: deltaPositive ? 'var(--success)' : 'var(--danger)',
                fontWeight: 500,
              }}
            >
              {deltaPositive ? '▲' : '▼'} {delta}
            </span>
          )}
          {hint && (
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{hint}</span>
          )}
        </div>
      )}
    </div>
  )
}

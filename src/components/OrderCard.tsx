import React from 'react'
import type { Order } from '../types'

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'var(--warning)',
  PREPARING: 'var(--info)',
  READY: 'var(--success)',
  SERVED: 'var(--text-muted)',
}

interface OrderCardProps {
  order: Order
  action?: { label: string; onClick: () => void; tone?: 'primary' | 'success' }
}

function elapsedMinutes(iso: string) {
  if (!iso) return 0
  const ms = Date.now() - new Date(iso).getTime()
  return Math.max(0, Math.floor(ms / 60000))
}

export default function OrderCard({ order, action }: OrderCardProps) {
  const statusColor = STATUS_COLORS[order.status] || 'var(--text-muted)'
  const elapsed = elapsedMinutes(order.createdAt)
  const items = order.items || []

  return (
    <div
      style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-lg)',
        padding: 18,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 13,
              color: 'var(--text-secondary)',
            }}
          >
            #{order.id}
          </div>
          <div style={{ fontSize: 15, fontWeight: 500, marginTop: 2 }}>
            {order.customerName || 'Guest'}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            {order.type}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <span
            style={{
              fontSize: 11,
              padding: '4px 10px',
              borderRadius: 999,
              background: 'rgba(255,255,255,0.04)',
              color: statusColor,
              border: `1px solid ${statusColor}`,
              fontWeight: 500,
            }}
          >
            {order.status}
          </span>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>
            {elapsed} min ago
          </div>
        </div>
      </div>

      {items.length > 0 && (
        <ul style={{ listStyle: 'none', padding: 0, margin: '14px 0 0', fontSize: 13 }}>
          {items.map((it, i) => (
            <li
              key={i}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '6px 0',
                borderTop: i === 0 ? '1px solid var(--border)' : 'none',
                borderBottom: '1px solid var(--border)',
                color: 'var(--text-secondary)',
              }}
            >
              <span>{it.menuItem?.name || `Item ${it.id}`}</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
                ×{it.qty}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
        <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          Total{' '}
          <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
            £{Number(order.total || 0).toFixed(2)}
          </span>
        </div>
        {action && (
          <button
            onClick={action.onClick}
            style={{
              padding: '8px 14px',
              borderRadius: 'var(--radius-md)',
              border: 'none',
              background: action.tone === 'success' ? 'var(--success)' : 'var(--accent)',
              color: '#fff',
              fontSize: 13,
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            {action.label}
          </button>
        )}
      </div>
    </div>
  )
}

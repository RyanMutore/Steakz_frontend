import React, { useEffect, useState } from 'react'
import { getBranches } from '../api/branches'
import { useAuth } from '../context/AuthContext'
import type { Branch } from '../types'

function unwrap<T>(res: any): T {
  return (res?.data?.data ?? res?.data ?? []) as T
}

export type BranchSelection = 'all' | number

interface BranchSelectorProps {
  value: BranchSelection
  onChange: (next: BranchSelection) => void
  label?: string
}

/**
 * F12: Branch selector dropdown for ADMIN and HQ_MANAGER. Renders nothing
 * for other roles. Selection state lives in the parent.
 */
export default function BranchSelector({ value, onChange, label = 'Branch' }: BranchSelectorProps) {
  const { user } = useAuth()
  const [branches, setBranches] = useState<Branch[]>([])

  const visible = user?.role === 'ADMIN' || user?.role === 'HQ_MANAGER'

  useEffect(() => {
    if (!visible) return
    getBranches()
      .then((r) => setBranches(unwrap<Branch[]>(r)))
      .catch(() => setBranches([]))
  }, [visible])

  if (!visible) return null

  const stringValue = value === 'all' ? 'all' : String(value)

  return (
    <label
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 10,
        fontSize: 12,
        color: 'var(--text-secondary)',
      }}
    >
      <span>{label}</span>
      <select
        value={stringValue}
        onChange={(e) => {
          const v = e.target.value
          onChange(v === 'all' ? 'all' : Number(v))
        }}
        style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-md)',
          color: 'var(--text-primary)',
          padding: '8px 12px',
          fontSize: 13,
          outline: 'none',
          minWidth: 200,
        }}
      >
        <option value="all">All Branches</option>
        {branches.map((b) => (
          <option key={b.id} value={String(b.id)}>
            {b.name}
          </option>
        ))}
      </select>
    </label>
  )
}

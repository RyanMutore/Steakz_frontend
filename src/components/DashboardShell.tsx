import React from 'react'

interface DashboardShellProps {
  title: string
  subtitle?: string
  actions?: React.ReactNode
  children: React.ReactNode
}

export default function DashboardShell({ title, subtitle, actions, children }: DashboardShellProps) {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-base)' }}>
      <main
        style={{
          padding: '32px 40px 32px 80px',
          maxWidth: '100%',
          overflowX: 'hidden',
        }}
      >
        <header
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: 28,
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h1
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 28,
                fontWeight: 600,
                margin: 0,
                color: 'var(--text-primary)',
              }}
            >
              {title}
            </h1>
            {subtitle && (
              <p style={{ color: 'var(--text-secondary)', margin: '6px 0 0', fontSize: 14 }}>
                {subtitle}
              </p>
            )}
          </div>
          {actions && <div>{actions}</div>}
        </header>
        {children}
      </main>
    </div>
  )
}

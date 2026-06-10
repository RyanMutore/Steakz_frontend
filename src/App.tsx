import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import AppPanel from './components/AppPanel'

// Public pages
import HomePage from './pages/public/HomePage'
import MenuPage from './pages/public/MenuPage'
import OrderPage from './pages/public/OrderPage'
import LoginPage from './pages/public/LoginPage'
import RegisterPage from './pages/public/RegisterPage'
import ReservationPage from './pages/public/ReservationPage'

// Role dashboards
import ChefDashboard from './pages/chef/ChefDashboard'
import WaiterDashboard from './pages/waiter/WaiterDashboard'
import BranchDashboard from './pages/branch/BranchDashboard'
import HQDashboard from './pages/hq/HQDashboard'
import AdminDashboard from './pages/admin/AdminDashboard'

function RoleRedirect() {
  const { user, loading } = useAuth()
  if (loading) return <div style={{ padding: 32 }}>Loading...</div>
  if (!user) return <Navigate to="/login" replace />
  const routes: Record<string, string> = {
    CHEF: '/kitchen',
    WAITER: '/waiter',
    BRANCH_MANAGER: '/branch',
    HQ_MANAGER: '/hq',
    ADMIN: '/admin',
    CUSTOMER: '/',
  }
  return <Navigate to={routes[user.role] || '/'} replace />
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppPanel />
        <Routes>
          {/* Public */}
          <Route path="/" element={<HomePage />} />
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/order" element={<OrderPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/reservations" element={<ReservationPage />} />
          <Route path="/dashboard" element={<RoleRedirect />} />

          {/* Staff dashboards */}
          <Route
            path="/kitchen"
            element={
              <ProtectedRoute allowedRoles={['CHEF', 'ADMIN']}>
                <ChefDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/waiter"
            element={
              <ProtectedRoute allowedRoles={['WAITER', 'ADMIN']}>
                <WaiterDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/branch"
            element={
              <ProtectedRoute allowedRoles={['BRANCH_MANAGER', 'ADMIN']}>
                <BranchDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hq"
            element={
              <ProtectedRoute allowedRoles={['HQ_MANAGER', 'ADMIN']}>
                <HQDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

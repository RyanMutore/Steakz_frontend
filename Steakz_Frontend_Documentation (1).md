# Steakz Frontend Documentation

**Stack**: React + TypeScript + Vite  
**Backend**: `http://localhost:4000`  
**Design Language**: Dark luxury — deep navy/charcoal backgrounds, purple accents, clean sans-serif typography

---

## 1. Project Setup

```bash
npm create vite@latest steakz-frontend -- --template react-ts
cd steakz-frontend
npm install
npm install axios react-router-dom
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

### Folder Structure

```
src/
├── api/           # All API calls (one file per resource)
├── components/    # Reusable UI components
├── pages/         # One folder per view/role
│   ├── public/    # Home, Menu, Order, Reservation
│   ├── chef/      # Kitchen display
│   ├── waiter/    # Ready orders
│   ├── branch/    # Branch manager dashboard
│   ├── hq/        # HQ manager dashboard
│   └── admin/     # Admin control panel
├── context/       # Auth context (JWT + role)
├── hooks/         # Custom hooks
└── types/         # TypeScript interfaces
```

---

## 2. Design Tokens

Define these in `src/index.css` or a global stylesheet. Every component uses these variables — never hardcode colors.

```css
:root {
  /* Backgrounds */
  --bg-base:        #0d0f1a;   /* page background */
  --bg-surface:     #13162a;   /* cards, sidebars */
  --bg-elevated:    #1a1e35;   /* modals, dropdowns */
  --bg-hover:       #21253d;   /* hover states */

  /* Brand */
  --accent:         #7c5cfc;   /* primary purple */
  --accent-soft:    #2d2152;   /* purple tint for backgrounds */
  --accent-hover:   #9070ff;   /* lighter purple on hover */

  /* Status */
  --success:        #22c55e;
  --warning:        #f59e0b;
  --danger:         #ef4444;
  --info:           #3b82f6;

  /* Text */
  --text-primary:   #f0f0f5;
  --text-secondary: #8b90a8;
  --text-muted:     #4b5070;

  /* Borders */
  --border:         rgba(255,255,255,0.07);
  --border-accent:  rgba(124,92,252,0.4);

  /* Typography */
  --font-display:   'Syne', sans-serif;     /* headings */
  --font-body:      'DM Sans', sans-serif;  /* body text */
  --font-mono:      'JetBrains Mono', monospace; /* IDs, codes */

  /* Radius */
  --radius-sm:  6px;
  --radius-md:  10px;
  --radius-lg:  16px;
  --radius-xl:  24px;
}
```

Load fonts in `index.html`:

```html
<link href="https://fonts.googleapis.com/css2?family=Syne:wght@500;600;700&family=DM+Sans:wght@400;500&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
```

---

## 3. API Layer

### `src/api/client.ts` — Base Axios Instance

```typescript
import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:4000',
  headers: { 'Content-Type': 'application/json' },
})

// Attach JWT to every request automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Auto logout on 401
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api
```

### `src/api/auth.ts`

```typescript
import api from './client'

export const register = (data: { email: string; password: string; name: string }) =>
  api.post('/api/auth/register', data)

export const login = (data: { email: string; password: string }) =>
  api.post('/api/auth/login', data)

export const getMe = () =>
  api.get('/api/auth/me')
```

### `src/api/branches.ts`

```typescript
import api from './client'

export const getBranches = () => api.get('/api/branches')
export const getBranch = (id: number) => api.get(`/api/branches/${id}`)
export const createBranch = (data: { name: string; address: string }) =>
  api.post('/api/branches', data)
```

### `src/api/menu.ts`

```typescript
import api from './client'

export const getMenu = (branchId: number) =>
  api.get(`/api/menu?branchId=${branchId}`)

export const createMenuItem = (data: {
  name: string; description: string; price: number; branchId: number
}) => api.post('/api/menu', data)
```

### `src/api/orders.ts`

```typescript
import api from './client'

export const createOrder = (data: {
  customerName: string
  customerEmail: string
  branchId: number
  items: { id: number; qty: number }[]
  total: number
  type: 'TAKEAWAY' | 'DELIVERY'
  deliveryAddress?: string
}) => api.post('/api/orders', data)

export const getOrders = () => api.get('/api/orders')

export const updateOrderStatus = (id: number, status: string) =>
  api.patch(`/api/orders/${id}/status`, { status })
```

### `src/api/reservations.ts`

```typescript
import api from './client'

export const createReservation = (data: {
  branchId: number; guests: number; reservedAt: string
}) => api.post('/api/reservations', data)

export const getReservations = () => api.get('/api/reservations')
```

### `src/api/users.ts`

```typescript
import api from './client'

export const getUsers = () => api.get('/api/users')
export const createUser = (data: {
  email: string; password: string; name: string
  role: string; branchId?: number
}) => api.post('/api/users', data)
```

### `src/api/inventory.ts`

```typescript
import api from './client'

export const getInventory = () => api.get('/api/inventory')
export const createInventoryItem = (data: {
  item: string; quantity: number; unit: string; branchId: number
}) => api.post('/api/inventory', data)
```

### `src/api/reports.ts`

```typescript
import api from './client'

export const getBranchReport = (branchId: number) =>
  api.get(`/api/reports/branch/${branchId}`)

export const getCompanyReport = () =>
  api.get('/api/reports/company')
```

### `src/api/expenses.ts` & `src/api/payrolls.ts`

```typescript
// expenses.ts
import api from './client'
export const createExpense = (data: {
  description: string; amount: number; incurredAt: string; branchId: number
}) => api.post('/api/expenses', data)

// payrolls.ts
import api from './client'
export const createPayroll = (data: {
  employeeId: number; amount: number; payDate: string; branchId: number
}) => api.post('/api/payrolls', data)
```

---

## 4. Auth Context

### `src/context/AuthContext.tsx`

```typescript
import { createContext, useContext, useEffect, useState } from 'react'
import { getMe } from '../api/auth'

interface User {
  id: number
  name: string
  email: string
  role: 'CUSTOMER' | 'CHEF' | 'WAITER' | 'BRANCH_MANAGER' | 'HQ_MANAGER' | 'ADMIN'
  branchId?: number
}

interface AuthContextType {
  user: User | null
  token: string | null
  login: (token: string) => void
  logout: () => void
  loading: boolean
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'))
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (token) {
      getMe()
        .then((res) => setUser(res.data.data))
        .catch(() => logout())
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [token])

  const login = (newToken: string) => {
    localStorage.setItem('token', newToken)
    setToken(newToken)
  }

  const logout = () => {
    localStorage.removeItem('token')
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
```

---

## 5. Routing & Role-Based Guards

### `src/App.tsx`

```typescript
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'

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
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" />
  const routes: Record<string, string> = {
    CHEF: '/kitchen',
    WAITER: '/waiter',
    BRANCH_MANAGER: '/branch',
    HQ_MANAGER: '/hq',
    ADMIN: '/admin',
    CUSTOMER: '/',
  }
  return <Navigate to={routes[user.role] || '/'} />
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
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
          <Route path="/kitchen" element={<ChefDashboard />} />
          <Route path="/waiter" element={<WaiterDashboard />} />
          <Route path="/branch" element={<BranchDashboard />} />
          <Route path="/hq" element={<HQDashboard />} />
          <Route path="/admin" element={<AdminDashboard />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
```

---

## 6. Pages & What Each One Does

### 6.1 Public — `HomePage`

Matches screenshot 1. Sections:

- Hero with background image, "ORDER NOW" and "VIEW MENU" buttons
- "Find Your Branch" — calls `GET /api/branches`, renders a card per branch with a "SELECT BRANCH" button that saves `branchId` to `localStorage`
- "Join the Inner Circle" newsletter section

Key API call:
```typescript
const { data } = await getBranches()
// store selected branch
localStorage.setItem('selectedBranch', branchId)
```

### 6.2 Public — `MenuPage`

- Reads `selectedBranch` from localStorage
- Calls `GET /api/menu?branchId=X`
- Renders menu items as cards with name, description, price
- "Add to Cart" stores items in local state or localStorage

### 6.3 Public — `OrderPage`

- Shows cart contents
- Form: name, email, order type (TAKEAWAY / DELIVERY), delivery address if delivery
- On submit: calls `POST /api/orders`
- On success: shows receipt with order details

### 6.4 Public — `LoginPage`

```typescript
const handleLogin = async () => {
  const res = await login({ email, password })
  auth.login(res.data.token)       // saves JWT
  navigate('/dashboard')           // RoleRedirect handles the rest
}
```

### 6.5 Public — `ReservationPage`

- Requires login (redirect to `/login` if no token)
- Form: branch selector, number of guests, date/time picker
- Calls `POST /api/reservations`
- Shows confirmation on success

---

### 6.6 Chef — `ChefDashboard` (Kitchen Display)

Matches screenshot 4.

- Calls `GET /api/orders` on mount and every 30 seconds (polling)
- Filter to show only `PENDING` and `PREPARING` orders for their branch
- Each order card shows: order ID, table, elapsed time, items with notes
- "MARK AS READY" button calls `PATCH /api/orders/:id/status` with `{ status: "READY" }`

```typescript
useEffect(() => {
  fetchOrders()
  const interval = setInterval(fetchOrders, 30000)
  return () => clearInterval(interval)
}, [])
```

---

### 6.7 Waiter — `WaiterDashboard`

- Calls `GET /api/orders` filtered to `READY` status for their branch
- Cards show order ID, table/delivery info, items
- "SERVED" button calls `PATCH /api/orders/:id/status` with `{ status: "SERVED" }`

---

### 6.8 Branch Manager — `BranchDashboard`

Uses their `branchId` from `user.branchId`.

Tabs/sections:

| Tab | API Call |
|---|---|
| Overview | `GET /api/reports/branch/:id` |
| Orders | `GET /api/orders` |
| Inventory | `GET /api/inventory` + `POST /api/inventory` |
| Payroll | `POST /api/payrolls` |
| Expenses | `POST /api/expenses` |
| Reservations | `GET /api/reservations` |

---

### 6.9 HQ Manager — `HQDashboard`

Matches screenshot 2.

- Company-wide stats from `GET /api/reports/company`
- Branch performance table from same endpoint
- Global sales trend chart (use `recharts` or `chart.js`)
- Read-only — no create/edit actions

---

### 6.10 Admin — `AdminDashboard`

Matches screenshot 3. Tabs:

| Tab | API Calls |
|---|---|
| User Management | `GET /api/users`, `POST /api/users` |
| Branches | `GET /api/branches`, `POST /api/branches` |
| Menu Items | `GET /api/menu`, `POST /api/menu` |

---

## 7. Reusable Components to Build

### `Sidebar`

```typescript
// props: role (to show correct nav links), activePage, onLogout
// Links vary by role — chef sees Orders only, admin sees everything
```

### `StatCard`

```typescript
// props: label, value, delta?, icon?
// Used in all dashboards for revenue, orders, inventory counts
```

### `OrderCard`

```typescript
// props: order (id, items, status, elapsed time, table)
// Used in chef and waiter dashboards
```

### `DataTable`

```typescript
// props: columns, rows, onEdit?, onDelete?
// Used in admin user management and branch performance tables
```

### `ProtectedRoute`

```typescript
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: React.ReactNode
  allowedRoles: string[]
}) {
  const { user, loading } = useAuth()
  if (loading) return <div>Loading...</div>
  if (!user) return <Navigate to="/login" />
  if (!allowedRoles.includes(user.role)) return <Navigate to="/" />
  return <>{children}</>
}

// Usage in App.tsx:
// <Route path="/admin" element={
//   <ProtectedRoute allowedRoles={['ADMIN']}>
//     <AdminDashboard />
//   </ProtectedRoute>
// } />
```

---

## 8. TypeScript Interfaces

### `src/types/index.ts`

```typescript
export interface Branch {
  id: number
  name: string
  address: string
}

export interface MenuItem {
  id: number
  name: string
  description: string
  price: number
  branchId: number
}

export interface OrderItem {
  id: number
  qty: number
  menuItem?: MenuItem
}

export interface Order {
  id: number
  customerName: string
  customerEmail: string
  branchId: number
  items: OrderItem[]
  total: number
  type: 'TAKEAWAY' | 'DELIVERY'
  status: 'PENDING' | 'PREPARING' | 'READY' | 'SERVED'
  deliveryAddress?: string
  createdAt: string
}

export interface Reservation {
  id: number
  branchId: number
  guests: number
  reservedAt: string
  userId: number
}

export interface User {
  id: number
  name: string
  email: string
  role: 'CUSTOMER' | 'CHEF' | 'WAITER' | 'BRANCH_MANAGER' | 'HQ_MANAGER' | 'ADMIN'
  branchId?: number
}

export interface InventoryItem {
  id: number
  item: string
  quantity: number
  unit: string
  branchId: number
}
```

---

## 9. CORS — Making Frontend & Backend Talk

In your backend `app.ts` / `index.ts`, make sure this is set **before any routes**:

```typescript
import cors from 'cors'

app.use(cors({
  origin: 'http://localhost:5173', // Vite's default port
  credentials: true,
}))
```

> If your frontend runs on a different port, update `origin` to match.

To verify they're connected, open your browser at `http://localhost:5173`, press **F12 → Console** and run:

```javascript
fetch('http://localhost:4000/api/branches')
  .then(r => r.json())
  .then(console.log)
```

If you see branch data — you're connected.

---

## 10. Environment Variables

Create `.env` in your frontend root:

```
VITE_API_URL=http://localhost:4000
```

Update `src/api/client.ts`:

```typescript
baseURL: import.meta.env.VITE_API_URL,
```

This means when you deploy, you only need to change one value.

---

## 11. Build & Run

```bash
# Development
npm run dev        # starts on http://localhost:5173

# Production build
npm run build
npm run preview
```

Make sure your backend is running on `localhost:4000` before starting the frontend.

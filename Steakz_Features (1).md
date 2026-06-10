# Steakz — Frontend Features
> Reference `Steakz_Frontend_Documentation.md` for base architecture, design tokens, and API client setup.
> Implement each batch fully before moving to the next.

---

## F1. Default Page = Home
- `path="/"` renders `HomePage`, never `LoginPage`
- Unauthenticated users land on `/` freely
- Only redirect to `/login` when a protected action is attempted

---

## F2. Remove Delivery — TAKEAWAY Only
- Remove `DELIVERY` from `Order` type → `type: 'TAKEAWAY'` only
- Remove delivery address field and delivery option from `OrderPage` UI
- Update `src/api/orders.ts` — remove `deliveryAddress` from payload
- Update `Order` interface in `src/types/index.ts`

---

## F3. Fix Reservations — Invalid Value Error
- Convert `reservedAt` to ISO string before submitting:
```typescript
const isoDate = new Date(reservedAtInput).toISOString()
```
- Cast to correct types before calling API:
```typescript
branchId: parseInt(selectedBranch),
guests: parseInt(guestsInput),
```
- Block submit if any field is empty or date is in the past

---

## F4. Payment Modal (UI Only — No Gateway)
**File:** `src/components/PaymentModal.tsx`
- Props: `total: number`, `onSuccess: () => void`, `onClose: () => void`
- Fields: cardholder name, card number (16 digits), expiry MM/YY, CVV
- "Pay Now": validate fields → simulate success → call `onSuccess()`
- Show receipt on success: order ID, items, total, last 4 digits of card
- `OrderPage`: show PaymentModal before `POST /api/orders` — only submit order after payment succeeds
- `ReservationPage`: show PaymentModal before `POST /api/reservations` — only submit reservation after payment succeeds

---

## F5. Waiter Dashboard — Full Rewrite
- Waiter sees ALL orders with status `READY` for their branch (both TAKEAWAY and RESERVATION)
- Waiter also sees a Reservations tab: call `GET /api/reservations`, show all reservations for their branch
- For ALL ready orders show a single "SERVE" button
- "SERVE" button calls `PATCH /api/orders/:id/status` → `{ status: "SERVED" }`
- No payment handling for waiter at all
- Remove ALL order status buttons (Preparing, Ready, Serve) from `BranchManagerDashboard` — branch manager should never see these buttons

---

## F6. Admin — Edit & Delete Menu Items
In `AdminDashboard` Menu Items tab:
- Add edit (pencil) and delete (trash) icon per row
- Edit: modal pre-filled with item data → `PATCH /api/menu/:id`
- Delete: confirmation dialog → `DELETE /api/menu/:id`

Add to `src/api/menu.ts`:
```typescript
export const updateMenuItem = (id: number, data: Partial<MenuItem>) =>
  api.patch(`/api/menu/${id}`, data)
export const deleteMenuItem = (id: number) =>
  api.delete(`/api/menu/${id}`)
```

---

## F7. Admin — Edit Users + Create Admin + Delete Branch
In `AdminDashboard` User Management tab:
- Edit button per row → modal pre-filled with name, email, branchId → `PATCH /api/users/:id`
- Delete button → confirmation dialog → `DELETE /api/users/:id`
- "Add User" role dropdown must include `ADMIN` as option
- Hide `branchId` field when selected role is `ADMIN`

In `AdminDashboard` Branches tab:
- Add delete (trash) icon per branch row
- Confirmation dialog: "This will permanently delete this branch."
- On confirm: `DELETE /api/branches/:id`

Add to `src/api/users.ts`:
```typescript
export const updateUser = (id: number, data: { name?: string; email?: string; branchId?: number }) =>
  api.patch(`/api/users/${id}`, data)
export const deleteUser = (id: number) =>
  api.delete(`/api/users/${id}`)
```
Add to `src/api/branches.ts`:
```typescript
export const deleteBranch = (id: number) =>
  api.delete(`/api/branches/${id}`)
```

Also add to backend before implementing this:
- `routes/branch.routes.ts`: `router.delete('/:id', protect, authorizeRoles('ADMIN'), deleteBranch);`
- `controllers/branch.controller.ts`:
```typescript
export const deleteBranch = async (req, res) => {
  const { id } = req.params;
  await prisma.branch.delete({ where: { id: Number(id) } });
  res.json({ error: false, message: 'Branch deleted' });
};
```

---

## F8. Chef — Inventory Tab (Own Branch Only)
Add "Inventory" tab to `ChefDashboard`:
- Call `GET /api/inventory` — show only items where `item.branchId === user.branchId`
- Chef can: add (`POST /api/inventory`), edit (`PATCH /api/inventory/:id`), delete (`DELETE /api/inventory/:id`)

Add to `src/api/inventory.ts`:
```typescript
export const updateInventoryItem = (id: number, data: Partial<InventoryItem>) =>
  api.patch(`/api/inventory/${id}`, data)
export const deleteInventoryItem = (id: number) =>
  api.delete(`/api/inventory/${id}`)
```

---

## F9. Chef — Menu Tab (Own Branch Only)
Add "Menu" tab to `ChefDashboard`:
- Call `GET /api/menu?branchId=X` where X is `user.branchId`
- Chef can: add (`POST /api/menu`), edit (`PATCH /api/menu/:id`), delete (`DELETE /api/menu/:id`)
- Reuse api functions from F6

---

## F10. Salaries — Replace Payroll Section
Roles: `BRANCH_MANAGER`, `HQ_MANAGER`, `ADMIN`
- Remove any payroll input form completely
- Replace with a read-only salary table
- Call `GET /api/users` to get employee list
- Generate consistent random salary per employee using id as seed:
```typescript
const salary = 800 + (employee.id * 137 % 2200)
```
- Columns: Employee Name, Role, Branch, Monthly Salary
- `BRANCH_MANAGER`: filter to show only employees where `branchId === user.branchId`
- `HQ_MANAGER` and `ADMIN`: show all employees

---

## F11. Graphs in Dashboards
Install: `npm install recharts`

**AdminDashboard & HQDashboard — Overview tab:**
- Line chart: revenue over last 7 days — from `GET /api/reports/company`
- Bar chart: orders per branch — from same endpoint

**BranchDashboard — Overview tab:**
- Line chart: revenue over last 7 days — from `GET /api/reports/branch/:id`
- Bar chart: top selling menu items

Use: `LineChart`, `BarChart`, `XAxis`, `YAxis`, `Tooltip`, `ResponsiveContainer` from `recharts`

---

## F12. Branch Selector for Admin & HQ Manager
**File:** `src/components/BranchSelector.tsx`
- Dropdown in dashboard header, visible only to `ADMIN` and `HQ_MANAGER`
- Options: "All Branches" + one per branch from `GET /api/branches`
- "All Branches" selected → show stats from `GET /api/reports/company`
- Specific branch selected → show stats from `GET /api/reports/branch/:id`
- Store selection in local component state only

---

## F13. Edit & Cancel Reservations
Roles: `ADMIN`, `BRANCH_MANAGER`, `HQ_MANAGER`

In each role's Reservations tab:
- Edit button → modal pre-filled with guests + reservedAt → `PATCH /api/reservations/:id`
- Cancel button → confirmation dialog → `DELETE /api/reservations/:id`

Add to `src/api/reservations.ts`:
```typescript
export const updateReservation = (id: number, data: { guests?: number; reservedAt?: string }) =>
  api.patch(`/api/reservations/${id}`, data)
export const cancelReservation = (id: number) =>
  api.delete(`/api/reservations/${id}`)
```

---

## F14. Home Page — Reserve Button
- Remove "VIEW MENU" button from hero section on `HomePage`
- Replace with "RESERVE" button in the same position
- "RESERVE" navigates to `/reservations`
- Keep "ORDER NOW" button unchanged

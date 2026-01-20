# Frontend Architecture

## Tech Stack
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Charts**: Recharts (Standard charts), React ECharts (Complex Maps & Heatmaps)
- **State Management**: React Hooks (`useState`, `useEffect`, `useContext` via URL params)
- **HTTP Client**: Native `fetch` with `useEffect`

## Directory Structure & Routing
The application uses the Next.js App Router with Route Groups to separate authentication scopes.

```
app/
├── (admin)/                  # Secured Admin Routes
│   ├── layout.tsx            # Applies PageShell
│   └── admin/
│       ├── layout.tsx        # Internal layout (if needed)
│       ├── dashboard/        # /admin/dashboard
│       ├── asset-list/       # /admin/asset-list
│       └── ...
├── api/                      # Next.js API Routes (Proxy/Legacy)
├── assets/                   # Public /assets
├── assistant/                # Public /assistant
├── components/               # Shared UI Components
├── login/                    # /login
├── layout.tsx                # Root HTML/Body
└── page.tsx                  # Root redirect
```

## Layout Hierarchy

### 1. Root Layout (`app/layout.tsx`)
- Applies global CSS (`globals.css`).
- Defines metadata (Title, Description).
- Sets `inter` font.

### 2. Admin Shell (`app/components/AdminShell.tsx`)
- **Usage**: Wraps all pages under `app/(admin)/admin`.
- **Responsibilities**:
  - **Auth Guard**: Checks `localStorage` for `userRole` and `userEmail`. Redirects to `/login` if missing.
  - **Sidebar**: Renders `SidebarAdmin` (collapsible navigation).
  - **Topbar**: Renders `TopbarAdmin` (User profile, Notifications).
  - **Content Area**: Renders children within a responsive flex container.

### 3. Page Shell (`app/components/PageShell.tsx`)
- **Usage**: Used inside specific pages to center content.
- **Style**: `max-w-7xl mx-auto p-4`.

## System Data Flow (End-to-End)

### Authentication Flow
1. User enters Email/Password at `/login`.
2. form calls `POST /api/auth/login`.
3. On success, backend returns `{ role, level, email }`.
4. Frontend saves these to `localStorage`.
5. `useRouter().push('/admin/dashboard')`.

### Asset Creation Flow
1. User navigates to `/admin/add-asset`.
2. Fills form (Name, Type, Location).
3. `handleSubmit` calls `POST /api/assets/admin-list`.
   - Headers: `x-user-email` (from storage), `x-user-level`.
4. On 200 OK, redirects to `/admin/asset-list`.

### Chat Assistant Flow
1. User types in `/assistant` (Public) or `AssistantChat` (Admin).
2. **Component Logic**: 
   - If `NEXT_PUBLIC_BACKEND_URL` is set, calls Backend API (`/api/chat`).
   - If NOT set, calls local Next.js API (`/api/chat`).
3. **Backend API**: Connects to Python/Node backend service.
4. **Local Next.js API**: Uses `lib/geminiClient` and `lib/rag` to generate response in-process (Fallback mode).
5. **Response**: Displayed fully once generated (No streaming).

## Role & Permission Model

| Feature | Admin | Warehouse | Auditor |
| :--- | :--- | :--- | :--- |
| **Asset List** | Read/Write | Read Only (Partial) | Read Only |
| **Inventory** | Full Access | Full Access | Read Only |
| **Purchase Orders** | Full Access | **Blocked** | Read Only |
| **Audit Logs** | View All | View Own | View All |
| **Settings** | Full Access | Profile Only | Profile Only |
| **Fraud Detection** | View | Hidden | View |

**Implementation**:
- `navConfig.ts`: Defines the static menu structure (icons, labels) but NOT roles.
- `SidebarAdmin.tsx`: Contains **Hardcoded Imperative Logic** to filter menu items based on `role`.
  - Example: `if (role === "warehouse") g.items.filter(...)`.
- Backend: Enforces critical write blocks (e.g. 403 on POs for Warehouse).

# Zoshia Tech — Frontend

React SaaS application for gym management. Currently in production with active paying clients in Mexico.

**Live:** https://zoshiatech.com  
**Backend API:** https://github.com/Caesar019Gm/zoshia-backend

---

## Tech Stack

- **Framework:** React 18 + Vite
- **Routing:** React Router v6
- **HTTP Client:** Axios (with JWT interceptors)
- **Charts:** Recharts
- **QR Scanner:** @yudiel/react-qr-scanner
- **Notifications:** react-hot-toast
- **Media Upload:** Cloudinary (direct upload)
- **Deploy:** Vercel

---

## Key Features

- **Kiosk mode** — full-screen self-service QR scanner for gym reception with automatic session refresh
- **Auto check-in** — detects entry vs exit automatically, no staff intervention needed
- **Real-time dashboard** — live stats, revenue charts, membership distribution
- **Member management** — paginated list with server-side search
- **Billing integration** — Stripe checkout flow with success handling
- **Role-based UI** — different views for owner and staff roles
- **Excel reports** — downloadable sales and attendance reports
- **Staff QR** — dynamic QR codes that rotate every 5 minutes for staff check-ins
- **Google OAuth** — one-click login and registration

---

## Architecture Highlights

### JWT Interceptor with Auto-Refresh
```javascript
// Automatically refreshes expired tokens without user intervention
apiClient.interceptors.response.use(
  response => response,
  async error => {
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      await refreshToken();
      return apiClient(originalRequest);
    }
    return Promise.reject(error);
  }
);
```

### Kiosk Token Refresh
```javascript
// Kiosk mode stores its own tokens and refreshes silently
// No session expiry even after 16+ hours of operation
const refreshKioskToken = async () => {
  const refreshToken = localStorage.getItem("kiosk_refresh_token");
  // ... silent refresh logic
};
```

### Hardware QR Reader Support
```javascript
// Supports both camera and HID USB QR scanners
useHardwareQrKeyboard({ enabled: !sending, onToken: sendScan });
```

---

## Project Structure
src/
├── api/
│   └── client.js              # Axios instance + JWT interceptors
├── context/
│   └── AuthContext.jsx         # Global auth state
├── components/
│   ├── Layout.jsx              # Main app layout
│   ├── ProtectedRoute.jsx      # Route auth guard
│   ├── CloudinaryUpload.jsx    # Photo upload component
│   ├── WhatsAppButton.jsx      # Support float button
│   └── SkeletonLoader.jsx      # Loading states
├── hooks/
│   └── useHardwareQrKeyboard.js # HID scanner hook
├── pages/
│   ├── KioskPage.jsx           # Full-screen kiosk mode
│   ├── ScanCheckinPage.jsx     # Staff check-in scanner
│   ├── DashboardPage.jsx       # Analytics dashboard
│   ├── MembersPage.jsx         # Member list + search
│   ├── MemberDetailPage.jsx    # Member profile + history
│   ├── CheckinsPage.jsx        # Attendance log
│   ├── PlansPage.jsx           # Membership plans CRUD
│   ├── ReportsPage.jsx         # Excel exports
│   ├── BillingPage.jsx         # Subscription management
│   ├── GymSettingsPage.jsx     # Gym configuration
│   ├── StaffUsersPage.jsx      # Staff management
│   └── admin/
│       ├── AdminDashboardPage.jsx
│       └── AdminGymsPage.jsx
└── config/
└── constants.js            # Shared constants

---

## Pages Overview

| Page | Description |
|------|-------------|
| `/dashboard` | Revenue charts, member stats, expiring memberships |
| `/members` | Paginated member list with server-side search |
| `/members/:id` | Member detail, membership history, payment history |
| `/checkins` | Daily attendance log with entry/exit times |
| `/scan-checkin` | QR scanner for staff (entry, exit, auto mode) |
| `/kiosk` | Full-screen self-service kiosk for reception |
| `/plans` | Membership plan management |
| `/reports` | Excel export for sales and attendance |
| `/billing` | Stripe subscription management |
| `/my-gym` | Gym settings and logo upload |
| `/staff` | Staff users and attendance |

---

## Local Setup

```bash
# Clone and install
git clone https://github.com/Caesar019Gm/zoshia-frontend
cd zoshia-frontend
npm install

# Configure environment
cp .env.example .env
# Fill in your values

# Run development server
npm run dev
```

**Requires:** Backend API running at `VITE_API_BASE_URL`

---

## Design Decisions

**No UI library** — all components built from scratch with inline styles for full control and zero dependencies.

**Lazy loading** — all pages loaded with `React.lazy` for optimal initial bundle size.

**Ref-based locks** — `useRef` used for sending locks in the kiosk scanner to prevent double submissions without causing re-renders.

**Server-side search** — member search hits the API with debounce (350ms) instead of filtering client-side, keeping the UI fast regardless of gym size.

---

## Production

- **URL:** https://zoshiatech.com
- **Platform:** Vercel (auto-deploy from main branch)
- **Environment:** Variables configured in Vercel dashboard

---

*Built by César García Munive — [cesargarciadev.com](https://cesargarciadev.com)*

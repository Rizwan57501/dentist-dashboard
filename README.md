# DentaCare — Dental Clinic Management Dashboard

A modern, responsive dental clinic management dashboard built with **React**, **JavaScript**, **Vite**, **React Router**, and **plain CSS**. DentaCare provides a complete frontend workflow for managing patients, doctors, appointments, dental treatments, invoices, payments, internal messages, notifications, inventory, reports, clinic settings, and help documentation.

> **Important Notice:** This is a **frontend-only demonstration** using browser `localStorage` and fictional clinic data. It is **not** a production-ready clinical or HIPAA-compliant medical record system.

---

## Project Purpose

DentaCare was designed to demonstrate a cohesive, multi-module healthcare clinic administration interface with:

- Clean dental clinic UI (dark green sidebar, white/neutral workspace, soft green accents).
- Persistent client-side state across 17 `localStorage` datasets.
- Cross-module integration (appointments, treatments, invoices, payments, inventory, notifications, and reports).
- Accessible modals, forms, keyboard navigation, and responsive layouts across desktop, laptop, tablet, and mobile viewports.

---

## Main Features

- **Dashboard Overview (`/dashboard`)**: 4 summary KPIs, Patient Arrivals area chart (Weekly/Monthly/Yearly), Revenue Comparison bar chart, Expense Breakdown donut, Patient Overview, Today's Appointments table, Procedures This Week, and Inventory Alerts.
- **Patients Management (`/patients`)**: Searchable/filterable patient directory, KPI cards, Add/Edit form with validation, Delete confirmation, and Patient Details modal with medical notes, appointment history, and treatment history.
- **Doctors Management (`/doctors`)**: Doctor roster with specializations, working days/hours, availability status (`Available`, `In Session`, `On Leave`), search/filter, and Add/Edit/View/Delete workflows.
- **Appointments Management (`/appointments`)**: Interactive Day/Week/Month calendar, searchable appointment table, doctor overlap prevention, past-date validation, inline status updates, and Reschedule/Cancel modals.
- **Treatments & Services (`/treatments`)**: Service catalog with categories, pricing, duration, Active/Inactive toggling, and Appointment form integration (preserving historical treatment names).
- **Invoices & Payments (`/invoices`, `/payments`)**: Multi-line-item invoices with auto-calculated subtotals, discounts, taxes, and balances; full/partial payment recording with overpayment prevention; printable invoice and receipt layouts.
- **Messages & Notifications (`/messages`, `/notifications`)**: Two-panel clinic messaging (Inbox, Sent, Unread, Compose, Reply) synced with Header unread badges, plus a Header Notification dropdown and dedicated Notifications Center.
- **Reports & Analytics (`/reports`)**: Date-range filtering (`Today`, `This Week`, `This Month`, `This Year`, `Custom Date Range`), financial/patient/appointment/treatment/inventory analytics, CSV export, and printable report summary.
- **Inventory Management (`/inventory`)**: Item tracking with derived stock status (`In Stock`, `Low Stock`, `Out of Stock`) and expiry alerts (`Expired`, `Expiring Soon`), Stock In/Out/Adjustment operations, immutable Stock Movement history, Supplier management, and Purchase Order confirmation.
- **Settings & Backup (`/settings`)**: Clinic Profile, Administrator User Profile (synced with Header), General Preferences, Appointment Settings, Notification toggles, JSON Export/Import with pre-import backup, and scoped Demo Data Reset.
- **Help Center (`/help`)**: Searchable help articles, quick-access category cards, Getting Started onboarding guide, accessible FAQ accordion, step-by-step User Guides, and a validated demo Contact Support form.

---

## Technology Stack

- **React** `^19.2.7`
- **React DOM** `^19.2.7`
- **React Router DOM** `^7.18.1`
- **Recharts** `^3.9.2`
- **React Icons** `^5.7.0`
- **Vite** `^8.1.1`
- **Oxlint** `^1.71.0`
- **Plain CSS** (custom properties / design tokens, CSS Grid, Flexbox)

---

## Project Structure

```text
src/
├── components/
│   ├── ChartCard/
│   ├── ExpenseCard/
│   ├── Header/
│   ├── Modal/
│   ├── PatientsCard/
│   ├── ProcedureCard/
│   ├── RevenueChart/
│   ├── Sidebar/
│   ├── StatsCard/
│   └── StockCard/
├── data/
│   ├── appointmentsData.js
│   ├── dashboardData.js
│   ├── doctorsData.js
│   ├── helpData.js
│   ├── inventoryData.js
│   ├── invoicesData.js
│   ├── messagesData.js
│   ├── notificationsData.js
│   ├── patientsData.js
│   ├── paymentsData.js
│   ├── reportsData.js
│   ├── settingsData.js
│   └── treatmentsData.js
├── layouts/
│   ├── DashboardLayout.jsx
│   └── DashboardLayout.css
├── pages/
│   ├── Appointments/
│   ├── Dashboard/
│   ├── Doctors/
│   ├── HelpCenter/
│   ├── Inventory/
│   ├── Invoices/
│   ├── Messages/
│   ├── Notifications/
│   ├── Patients/
│   ├── Payments/
│   ├── Reports/
│   ├── Settings/
│   └── Treatments/
├── styles/
│   ├── billing.css
│   └── management.css
├── utils/
│   └── storage.js
├── App.jsx
├── index.css
└── main.jsx
```

---

## Installation & Development

### Prerequisites
- Node.js (v18+ recommended)
- npm

### Setup

```bash
git clone <your-repository-url>
cd "dashboard dentist"
npm install
```

### Development Commands

```bash
# Start local development server
npm run dev

# Run linter (oxlint)
npm run lint

# Build for production
npm run build

# Preview production build locally
npm run preview
```

---

## Demo Access & LocalStorage Data

- **Demo Administrator Credentials**:
  - **Email**: `sarah.kim@dentacare.example`
  - **Password**: `DentaCare2026!`
- **Remember Me & Sessions**: Checking **Remember Me** stores the demo session (`dentacare_auth_session_v1`) in `localStorage` across browser restarts; unchecking it stores the session in `sessionStorage` for the current browser tab/session only.
- **Demo Password Recovery (`/forgot-password`)**: Verifies the demo email and updates `dentacare_demo_password_v1` locally in the browser without sending any external email.
- **LocalStorage Persistence**: Clinic records are stored locally in your browser under `dentacare_*_v1` keys. Logging out clears only the authentication session key and preserves all clinic data.
- **Resetting Data**: You can export a JSON backup, import a backup, or reset all DentaCare demo keys at any time via **Settings → Data Management**.

---

## Important Limitations

- **No Backend / Database**: All data lives in browser `localStorage`; clearing browser data or switching devices will reset records unless exported/imported via JSON.
- **No Real Payments or Messaging**: Payment recording, printable receipts/invoices, and the Help Center contact form are frontend simulations.
- **Currency Preference Scope**: Changing the currency preference in Settings saves the clinic configuration without converting existing stored numeric amounts.

---

## Screenshots

- `[Screenshot Placeholder — Dashboard Overview]`
- `[Screenshot Placeholder — Appointments Calendar]`
- `[Screenshot Placeholder — Invoices & Payments]`
- `[Screenshot Placeholder — Inventory & Reports]`

---

## Future Improvements

- Backend API and database persistence (e.g., PostgreSQL / REST API).
- Role-based authentication and audit logging.
- Dynamic code-splitting (`React.lazy`) to reduce initial bundle chunk size.
- Automated end-to-end and unit test suite (Vitest + Playwright).

---

## Author

Built for the **DentaCare Pro** dental practice management dashboard project.

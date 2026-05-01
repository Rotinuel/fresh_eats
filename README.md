# 🍽️ FreshEats — Food Sales System

A complete full-stack food ordering and management system built with **Next.js**, **Supabase**, **Paystack**, **Resend** (email), and **Twilio WhatsApp**.

---

## ✨ Features

### 🛒 Customer Store (`/store`)
- Beautiful dark-themed storefront
- Product catalog with category filtering + search
- Add to cart with persistent state (Zustand)
- Full checkout form with Nigerian state selector
- **Paystack payment** — cards, bank transfer, USSD
- **WhatsApp order** fallback (direct to admin)
- Order confirmation page with Order ID
- Order tracking by Order ID (`/order/track`)

### 🔧 Admin Panel (`/admin`)
- Password-protected admin login
- **Dashboard** with revenue, orders, status breakdown + today's orders
- **Orders list** with status/search filtering, pagination
- **Order detail** — update status, view customer info, contact via WhatsApp/email
- **Products management** — add, edit, toggle availability, delete
- **Categories management**
- **Store settings** — delivery fee, min order, WhatsApp number, open/close store

### 📬 Notifications
- **Customer email** — Order ID, items, delivery info (via Resend)
- **Admin email** — New order notification with full details
- **Admin WhatsApp** — Instant WhatsApp message on new order (via Twilio)
- **Customer WhatsApp** — Status updates when admin updates order
- Notification status tracked in database

---

## 🚀 Setup Guide

### 1. Clone & Install

```bash
git clone <your-repo>
cd food-sales
bun install
# or: npm install
```

### 2. Supabase Setup

1. Create a project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run the entire contents of `lib/schema.sql`
3. Get your credentials from **Settings → API**:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - Anon Key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - Service Role Key → `SUPABASE_SERVICE_ROLE_KEY`

### 3. Paystack Setup

1. Sign up at [paystack.com](https://paystack.com)
2. Get your keys from **Settings → API Keys & Webhooks**:
   - Public Key → `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY`
   - Secret Key → `PAYSTACK_SECRET_KEY`
3. Add webhook URL: `https://yourdomain.com/api/webhook/paystack`
4. Copy the webhook secret → `PAYSTACK_WEBHOOK_SECRET`

### 4. Email Setup (Resend)

1. Sign up at [resend.com](https://resend.com)
2. Add your domain and get an API key
3. Set `RESEND_API_KEY` and `EMAIL_FROM` (must match your verified domain)
4. Set `ADMIN_EMAIL` to receive order notifications

> **Free tier**: Resend gives 3,000 free emails/month.

### 5. WhatsApp Setup (Twilio)

1. Sign up at [twilio.com](https://twilio.com)
2. Enable **WhatsApp Sandbox** (for testing) or apply for WhatsApp Business API
3. Get your:
   - Account SID → `TWILIO_ACCOUNT_SID`
   - Auth Token → `TWILIO_AUTH_TOKEN`
   - WhatsApp From number → `TWILIO_WHATSAPP_FROM` (e.g. `whatsapp:+14155238886`)
4. Set `ADMIN_WHATSAPP_NUMBER` (your Nigerian number with +234)

> **Testing**: Use Twilio Sandbox first. Send "join <sandbox-word>" to the Twilio number from your WhatsApp.

### 6. Environment Variables

Copy `.env.local.example` to `.env.local` and fill in all values:

```bash
cp .env .env.local
```

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...

# Paystack
NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY=pk_test_...
PAYSTACK_SECRET_KEY=sk_test_...
PAYSTACK_WEBHOOK_SECRET=whsec_...

# Resend (Email)
RESEND_API_KEY=re_...
EMAIL_FROM=orders@yourdomain.com
ADMIN_EMAIL=you@yourdomain.com

# Twilio (WhatsApp)
TWILIO_ACCOUNT_SID=AC...
TWILIO_AUTH_TOKEN=...
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
ADMIN_WHATSAPP_NUMBER=+2348012345678

# Admin password (make this strong!)
ADMIN_SECRET_KEY=your-super-secret-password-min-32-chars

# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 7. Run the App

```bash
bun dev
# or: npm run dev
```

Open:
- **Store**: http://localhost:3000/store
- **Admin**: http://localhost:3000/admin

---

## 📁 Project Structure

```
food-sales/
├── app/
│   ├── store/                # Customer-facing pages
│   │   ├── page.js           # Homepage
│   │   ├── menu/             # Full menu with filters
│   │   ├── cart/             # Shopping cart
│   │   ├── checkout/         # Checkout + Paystack
│   │   └── order/
│   │       ├── success/      # Post-payment success
│   │       └── track/        # Order tracking
│   ├── admin/                # Admin panel (protected)
│   │   ├── login/
│   │   ├── page.js           # Dashboard
│   │   ├── orders/           # Orders list + detail
│   │   ├── products/         # Product management
│   │   ├── categories/
│   │   └── settings/
│   └── api/                  # API routes
│       ├── orders/
│       ├── products/
│       ├── categories/
│       ├── paystack/
│       │   ├── initialize/
│       │   └── verify/
│       ├── webhook/paystack/
│       ├── admin/
│       │   ├── login/
│       │   └── stats/
│       └── settings/
├── components/
│   ├── store/                # Store-side components
│   ├── admin/                # Admin components
│   └── ui/                   # Shared UI components
├── hooks/
│   ├── useCart.js            # Zustand cart store
│   └── useAdminAuth.js       # Admin auth store
├── lib/
│   ├── supabase.js           # DB clients
│   ├── email.js              # Resend email templates
│   ├── whatsapp.js           # Twilio WhatsApp
│   ├── paystack.js           # Paystack helpers
│   ├── utils.js              # Formatters, helpers
│   └── schema.sql            # Full DB schema
└── proxy.js             # Route redirects
```

---

## 🗄️ Database Tables

| Table | Description |
|-------|-------------|
| `products` | Menu items with price, images, availability |
| `categories` | Product categories |
| `orders` | All customer orders with items (JSONB) |
| `store_settings` | Key-value store settings |
| `admin_sessions` | Admin login tokens |

---

## 🔄 Order Flow

```
Customer browses menu
    → Adds to cart (Zustand, persisted in localStorage)
    → Fills checkout form
    → Clicks "Pay with Paystack"
        → API initializes Paystack transaction
        → Customer redirected to Paystack
        → Payment completed
        → Paystack redirects to /order/success?reference=XXX
        → API verifies payment + creates order in Supabase
        → Customer email sent (Order ID)
        → Admin email notification sent
        → Admin WhatsApp notification sent
    → Admin sees order in /admin/orders
    → Admin updates status → Customer gets WhatsApp update
```

---

## 🔐 Admin Security

- Single password auth (stored in env, not DB)
- Sessions stored in Supabase `admin_sessions` table (expire in 24h)
- All admin API routes require `Authorization: Bearer <token>` header
- Supabase Row Level Security (RLS) prevents direct client manipulation

---

## 🚢 Deployment (Vercel)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set environment variables in Vercel dashboard
# Settings → Environment Variables → Add all from .env.local
```

**Important**: Set `NEXT_PUBLIC_APP_URL` to your production URL for Paystack callbacks to work correctly.

---

## 🧪 Testing Payments

Use Paystack test cards:
- **Success**: `4084 0840 8408 4081` | Expiry: any future date | CVV: `408`
- **Declined**: `4084 0840 8408 4082`

---

## 📦 Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14 (App Router) |
| Runtime | Bun.js |
| Database | Supabase (PostgreSQL) |
| Styling | Tailwind CSS |
| State | Zustand |
| Payments | Paystack |
| Email | Resend |
| WhatsApp | Twilio |
| Fonts | Playfair Display + DM Sans |
| Icons | Lucide React |
| Toasts | React Hot Toast |
# fresh_eats

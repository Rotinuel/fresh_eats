-- ============================================================
-- FOOD SALES - SUPABASE SCHEMA
-- Run this in your Supabase SQL editor (safe to run more than once)
-- ============================================================

-- UUIDs use gen_random_uuid(), built into Postgres — no extension needed

-- ============================================================
-- CATEGORIES
-- ============================================================
CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  image_url TEXT,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- PRODUCTS
-- ============================================================
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  price NUMERIC(10, 2) NOT NULL,
  original_price NUMERIC(10, 2),
  image_url TEXT,
  images JSONB DEFAULT '[]',
  stock_quantity INT DEFAULT 0,
  is_available BOOLEAN DEFAULT TRUE,
  is_featured BOOLEAN DEFAULT FALSE,
  tags TEXT[] DEFAULT '{}',
  unit TEXT DEFAULT 'piece',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- ORDERS
-- ============================================================
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT UNIQUE NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  delivery_address TEXT NOT NULL,
  delivery_city TEXT NOT NULL,
  delivery_state TEXT NOT NULL,
  delivery_notes TEXT,
  items JSONB NOT NULL DEFAULT '[]',
  subtotal NUMERIC(10, 2) NOT NULL,
  delivery_fee NUMERIC(10, 2) DEFAULT 0,
  total NUMERIC(10, 2) NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (
    status IN ('pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled')
  ),
  payment_status TEXT DEFAULT 'unpaid' CHECK (
    payment_status IN ('unpaid', 'paid', 'refunded', 'failed')
  ),
  payment_reference TEXT,
  paystack_transaction_id TEXT,
  whatsapp_notified BOOLEAN DEFAULT FALSE,
  email_notified BOOLEAN DEFAULT FALSE,
  admin_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- ADMIN USERS (separate from Supabase auth)
-- ============================================================
CREATE TABLE IF NOT EXISTS admin_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- STORE SETTINGS
-- ============================================================
CREATE TABLE IF NOT EXISTS store_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,
  value TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Default settings
INSERT INTO store_settings (key, value) VALUES
  ('store_name', 'FreshEats'),
  ('delivery_fee', '1500'),
  ('min_order_amount', '2000'),
  ('whatsapp_number', '+2348012345678'),
  ('store_open', 'true')
ON CONFLICT (key) DO NOTHING;

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_available ON products(is_available);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_email ON orders(customer_email);
CREATE INDEX IF NOT EXISTS idx_orders_number ON orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);
-- One order per Paystack payment reference (prevents duplicate orders)
CREATE UNIQUE INDEX IF NOT EXISTS orders_payment_reference_key
  ON orders (payment_reference) WHERE payment_reference IS NOT NULL;

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_settings ENABLE ROW LEVEL SECURITY;
-- No policies on admin_sessions: only the service-role key (server) can access it
ALTER TABLE admin_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON admin_sessions FROM anon, authenticated;

-- Products: public read, service-role write
DROP POLICY IF EXISTS "Public can read available products" ON products;
CREATE POLICY "Public can read available products"
  ON products FOR SELECT
  USING (is_available = TRUE);

DROP POLICY IF EXISTS "Service role manages products" ON products;
CREATE POLICY "Service role manages products"
  ON products FOR ALL
  USING (auth.role() = 'service_role');

-- Categories: public read, service-role write
DROP POLICY IF EXISTS "Public can read categories" ON categories;
CREATE POLICY "Public can read categories"
  ON categories FOR SELECT
  TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Service role manages categories" ON categories;
CREATE POLICY "Service role manages categories"
  ON categories FOR ALL
  USING (auth.role() = 'service_role');

-- Orders: service role only. Orders are created through the API, never directly by the public.
DROP POLICY IF EXISTS "Service role manages all orders" ON orders;
CREATE POLICY "Service role manages all orders"
  ON orders FOR ALL
  USING (auth.role() = 'service_role');

-- Store settings: public read
DROP POLICY IF EXISTS "Public can read settings" ON store_settings;
CREATE POLICY "Public can read settings"
  ON store_settings FOR SELECT
  TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Service role manages settings" ON store_settings;
CREATE POLICY "Service role manages settings"
  ON store_settings FOR ALL
  USING (auth.role() = 'service_role');

-- ============================================================
-- UPDATED_AT TRIGGER
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS products_updated_at ON products;
CREATE TRIGGER products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS orders_updated_at ON orders;
CREATE TRIGGER orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- SEED SAMPLE DATA
-- ============================================================
INSERT INTO categories (name, slug, description, sort_order) VALUES
  ('Rice Dishes', 'rice-dishes', 'Jollof, fried rice, and more', 1),
  ('Proteins', 'proteins', 'Chicken, beef, fish, and more', 2),
  ('Soups & Stews', 'soups-stews', 'Egusi, Ogbono, Pepper soup', 3),
  ('Snacks', 'snacks', 'Puff puff, chin chin, meat pie', 4),
  ('Drinks', 'drinks', 'Chilled drinks and juices', 5)
ON CONFLICT (slug) DO NOTHING;

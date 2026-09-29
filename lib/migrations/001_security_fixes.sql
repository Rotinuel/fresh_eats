-- ============================================================
-- FRESHEATS – SECURITY FIXES (run once in the Supabase SQL editor)
-- Safe to run on the existing database; it doesn't delete any orders.
-- ============================================================

-- 1. Lock down admin_sessions.
--    With RLS off, anyone holding the public anon key could read admin tokens.
--    RLS on + no policies = only the service-role key (your server) can touch it.
ALTER TABLE admin_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON admin_sessions FROM anon, authenticated;

-- 2. Stop the public from inserting orders directly with the anon key.
--    Orders are created only by the API (service-role key), which checks prices and payment.
DROP POLICY IF EXISTS "Anyone can create orders" ON orders;

-- 3. One order per Paystack payment (prevents duplicates when the success page
--    and the webhook both process the same payment at the same time).
--    If this fails with "could not create unique index", run the query below to find
--    duplicate references, fix/delete the extra rows, then run this line again:
--      SELECT payment_reference, COUNT(*) FROM orders
--      WHERE payment_reference IS NOT NULL GROUP BY 1 HAVING COUNT(*) > 1;
CREATE UNIQUE INDEX IF NOT EXISTS orders_payment_reference_key
  ON orders (payment_reference)
  WHERE payment_reference IS NOT NULL;

-- 4. Remove expired admin sessions
DELETE FROM admin_sessions WHERE expires_at < NOW();

\set order_id random(1, 10000)
SELECT id, created_at, status FROM shop.orders
WHERE customer_id = 42 ORDER BY created_at DESC LIMIT 10;
UPDATE shop.orders SET status = CASE WHEN status = 'new' THEN 'paid' ELSE 'new' END
WHERE id = :order_id;

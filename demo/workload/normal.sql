\set customer random(1, 1000)
\set order_id random(1, 10000)
\set sku random(1, 200)

SELECT email, city FROM shop.customers WHERE id = :customer;
SELECT id, created_at, status FROM shop.orders
WHERE customer_id = :customer ORDER BY created_at DESC LIMIT 10;
SELECT variant, title, price FROM shop.products WHERE sku = :sku ORDER BY variant;
SELECT item.line_no, product.title, item.quantity, product.price
FROM shop.order_items AS item
JOIN shop.products AS product USING (sku, variant)
WHERE item.order_id = :order_id ORDER BY item.line_no;
SELECT sum(item.quantity * product.price)
FROM shop.order_items AS item
JOIN shop.products AS product USING (sku, variant)
WHERE item.order_id = :order_id;

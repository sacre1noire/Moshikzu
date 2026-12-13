SELECT customer.city, product.variant, count(DISTINCT customer.id) AS buyers,
       sum(item.quantity * product.price) AS revenue
FROM shop.customers AS customer
JOIN shop.orders AS orders ON orders.customer_id = customer.id
JOIN shop.order_items AS item ON item.order_id = orders.id
JOIN shop.products AS product USING (sku, variant)
GROUP BY customer.city, product.variant
ORDER BY revenue DESC;

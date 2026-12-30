-- pg_cron is enabled by 20261212221413_security_log_retention.
-- Keep print files while fulfillment is open, even for advance orders.
select cron.schedule('purge-closed-palais-photos', '15 * * * *', $job$
  delete from store_private.palais_photos as photo
  using public.store_order_items as item, public.store_orders as orders
  where photo.item_id = item.id
    and item.order_id = orders.id
    and orders.created_at <= now() - interval '96 hours'
    and orders.status in ('delivered', 'cancelled');
$job$);

-- Normalize marketplace fees and payout to per-unit values.
-- Prices and unit_cost are already per-unit. Cash sales already use per-unit amounts.
update public.order_items
set marketplace_commission = marketplace_commission / quantity,
    logistics_fee = logistics_fee / quantity,
    bank_fee = bank_fee / quantity,
    transferred_amount = transferred_amount / quantity
where quantity > 0;

update public.sales
set marketplace_commission = marketplace_commission / quantity,
    logistics_fee = logistics_fee / quantity,
    bank_fee = bank_fee / quantity,
    transferred_amount = transferred_amount / quantity
where order_item_id is not null
  and quantity > 0;

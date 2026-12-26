-- Per-unit values can contain fractional cents (for example 113.91 / 2 = 56.955).
-- Increase precision so multiplying the unit amount by quantity reproduces the exact total.
alter table public.order_items drop column net_profit;
alter table public.sales drop column net_profit;

alter table public.order_items
  alter column marketplace_commission type numeric(14,4) using marketplace_commission::numeric(14,4),
  alter column logistics_fee type numeric(14,4) using logistics_fee::numeric(14,4),
  alter column bank_fee type numeric(14,4) using bank_fee::numeric(14,4),
  alter column transferred_amount type numeric(14,4) using transferred_amount::numeric(14,4);

alter table public.sales
  alter column marketplace_commission type numeric(14,4) using marketplace_commission::numeric(14,4),
  alter column logistics_fee type numeric(14,4) using logistics_fee::numeric(14,4),
  alter column bank_fee type numeric(14,4) using bank_fee::numeric(14,4),
  alter column transferred_amount type numeric(14,4) using transferred_amount::numeric(14,4);

alter table public.order_items
  add column net_profit numeric(12,2)
  generated always as ((transferred_amount - unit_cost) * quantity) stored;

alter table public.sales
  add column net_profit numeric(12,2)
  generated always as ((transferred_amount - unit_cost) * quantity) stored;

-- Restore exact fractional-cent values for the affected historical sale.
update public.order_items oi
set marketplace_commission = 8.04,
    logistics_fee = 1.00,
    bank_fee = 1.005,
    transferred_amount = 56.955
from public.orders o
where oi.order_id = o.id
  and o.order_number = '31043995774';

update public.sales s
set marketplace_commission = 8.04,
    logistics_fee = 1.00,
    bank_fee = 1.005,
    transferred_amount = 56.955
from public.orders o
where s.order_id = o.id
  and o.order_number = '31043995774'
  and s.order_item_id is not null;

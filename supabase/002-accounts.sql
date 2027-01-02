-- Run this ONLY if you ran an earlier schema.sql. New projects already have it all.
create table accounts (
  id text primary key, email text not null unique, full_name text not null, password_hash text not null,
  created_at timestamptz not null default now()
);
alter table accounts enable row level security;
-- Existing rows count as already seen.
alter table orders add column admin_seen boolean not null default true;
alter table orders alter column admin_seen set default false;
alter table messages add column admin_seen boolean not null default true;
alter table messages alter column admin_seen set default false;

-- Only called by the server after the payment provider confirms the money.
create or replace function record_payment(p_order_id text, p_reference text, p_amount bigint) returns boolean language plpgsql as $$
declare o orders; ids text[]; conflict boolean;
begin
  select * into o from orders where id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;
  if o.paid_reference is not null then
    if o.paid_reference <> p_reference and position(p_reference in o.history::text) = 0 then
      update orders set payment_status = 'review', history = history || log_entry('Second payment received (' || p_reference || '). Refund it.') where id = o.id;
    end if;
    return false;
  end if;
  select array_agg(i->>'petId') into ids from jsonb_array_elements(o.items) i;
  perform 1 from pets where id = any(ids) order by id for update;
  select o.fulfilment = 'cancelled' or exists (
    select 1 from unnest(ids) as x(id) left join pets p on p.id = x.id
    where p.id is null or p.status = 'sold' or (p.reserved_until > now() and p.reserved_order_id is distinct from o.id)
  ) into conflict;
  if conflict then
    update orders set paid_reference = p_reference, amount_paid = p_amount, paid_at = now(), payment_status = 'review', admin_seen = false,
      history = history || log_entry('Payment arrived, but the order was cancelled or a pet was no longer free. Contact the customer or refund.') where id = o.id;
  else
    update orders set paid_reference = p_reference, amount_paid = p_amount, paid_at = now(), admin_seen = false, payment_status = 'paid', fulfilment = 'processing',
      history = history || log_entry('Payment verified (' || p_reference || ').') where id = o.id;
    update pets set status = 'sold', reserved_order_id = o.id, reserved_until = null where id = any(ids);
  end if;
  return true;
end $$;

-- Newer Supabase projects don't grant table access automatically.
grant select, insert, update, delete on accounts to service_role;

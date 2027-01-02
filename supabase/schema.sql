-- PetFinder schema. Run in the Supabase SQL editor, then storage.sql, then seed.sql.
-- Row level security is on with no policies: only the server (secret key) can read or write.

create table categories (
  id text primary key, slug text not null unique, name text not null, description text not null default '',
  image text not null default '', delivery_fee bigint not null default 0 check (delivery_fee >= 0), sort_order int not null default 0
);
create table breeds (
  id text primary key, category_id text not null references categories(id) on delete cascade, name text not null
);
create unique index breeds_unique_name on breeds (category_id, lower(name));

create table pets (
  id text primary key, slug text not null unique, name text not null,
  category_id text not null references categories(id), breed_id text not null references breeds(id),
  price bigint not null check (price >= 0), birth_date date not null,
  gender text not null check (gender in ('male','female','unknown')),
  location text not null default '', description text not null default '', temperament text not null default '',
  health text not null default '', vaccination text not null default '', care text not null default '', notes text not null default '',
  images text[] not null default '{}', featured boolean not null default false,
  status text not null default 'available' check (status in ('available','sold')),
  publish_state text not null default 'draft' check (publish_state in ('draft','in_review','published')),
  reviewed_at timestamptz, reserved_order_id text, reserved_until timestamptz,
  created_at timestamptz not null default now()
);

create table customers (
  email text primary key, full_name text not null, phone text not null, address text not null, city text not null, state text not null,
  updated_at timestamptz not null default now()
);
create table carts (id text primary key, pet_ids text[] not null default '{}', updated_at timestamptz not null default now());

create table orders (
  id text primary key, reference text not null unique, access_token text not null,
  customer jsonb not null, instructions text not null default '', method text not null check (method in ('delivery','collection')),
  items jsonb not null, subtotal bigint not null, delivery_fee bigint not null, total bigint not null, currency text not null,
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','paid','failed','cancelled','review')),
  fulfilment text not null default 'awaiting_payment' check (fulfilment in ('awaiting_payment','processing','ready','out_for_delivery','completed','cancelled')),
  provider text, attempts text[] not null default '{}', paid_reference text unique,
  amount_paid bigint not null default 0, paid_at timestamptz,
  history jsonb not null default '[]', created_at timestamptz not null default now(),
  admin_seen boolean not null default false
);
create table messages (
  id text primary key, name text not null, email text not null, phone text not null default '', body text not null,
  pet_name text not null default '', created_at timestamptz not null default now(),
  admin_seen boolean not null default false
);
create table accounts (
  id text primary key, email text not null unique, full_name text not null, password_hash text not null,
  created_at timestamptz not null default now()
);

alter table categories enable row level security;
alter table breeds enable row level security;
alter table pets enable row level security;
alter table customers enable row level security;
alter table carts enable row level security;
alter table orders enable row level security;
alter table messages enable row level security;
alter table accounts enable row level security;

create function log_entry(note text) returns jsonb language sql as $$
  select jsonb_build_array(jsonb_build_object('at', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), 'note', note))
$$;

-- Holds every pet for an order, or none. Row locks stop two buyers winning the same animal.
create function hold_pets(p_order_id text, p_pet_ids text[], p_until timestamptz) returns text[] language plpgsql as $$
declare blocked text[];
begin
  perform 1 from pets where id = any(p_pet_ids) order by id for update;
  select coalesce(array_agg(x.id), '{}') into blocked from unnest(p_pet_ids) as x(id)
    left join pets p on p.id = x.id
    where p.id is null or p.publish_state <> 'published' or p.status = 'sold'
       or (p.reserved_until > now() and p.reserved_order_id is distinct from p_order_id);
  if cardinality(blocked) = 0 then
    update pets set reserved_order_id = p_order_id, reserved_until = p_until where id = any(p_pet_ids);
  end if;
  return blocked;
end $$;

create function create_order(p_order jsonb, p_until timestamptz) returns text[] language plpgsql as $$
declare o orders; ids text[]; blocked text[];
begin
  o := jsonb_populate_record(null::orders, p_order);
  select array_agg(i->>'petId') into ids from jsonb_array_elements(o.items) i;
  blocked := hold_pets(o.id, ids, p_until);
  if cardinality(blocked) = 0 then
    insert into orders select (o).*;
    insert into customers (email, full_name, phone, address, city, state)
      values (lower(o.customer->>'email'), o.customer->>'fullName', o.customer->>'phone', o.customer->>'address', o.customer->>'city', o.customer->>'state')
      on conflict (email) do update set full_name = excluded.full_name, phone = excluded.phone, address = excluded.address,
        city = excluded.city, state = excluded.state, updated_at = now();
  end if;
  return blocked;
end $$;

create function hold_for_order(p_order_id text, p_until timestamptz) returns text[] language plpgsql as $$
declare ids text[];
begin
  select array_agg(i->>'petId') into ids from orders o, jsonb_array_elements(o.items) i where o.id = p_order_id;
  if ids is null then raise exception 'Order not found'; end if;
  return hold_pets(p_order_id, ids, p_until);
end $$;

-- Only called by the server after the payment provider confirms the money.
create function record_payment(p_order_id text, p_reference text, p_amount bigint) returns boolean language plpgsql as $$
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

create function release_holds(p_order_id text) returns void language sql as $$
  update pets set reserved_order_id = null, reserved_until = null where reserved_order_id = p_order_id and status <> 'sold'
$$;
create function append_history(p_order_id text, p_note text) returns void language sql as $$
  update orders set history = history || log_entry(p_note) where id = p_order_id
$$;

-- Lock the functions down: only the server may call them.
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke execute on all functions in schema public from public, anon, authenticated;
    grant execute on all functions in schema public to service_role;
    -- Newer Supabase projects don't grant table access automatically.
    grant usage on schema public to service_role;
    grant select, insert, update, delete on all tables in schema public to service_role;
  end if;
end $$;

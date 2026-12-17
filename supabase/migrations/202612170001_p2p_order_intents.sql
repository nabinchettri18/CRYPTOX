-- P2P order-intent foundation. This does NOT implement custody or escrow.
-- Keep this migration unapplied to production until reviewed and tested in a Supabase preview branch.

alter table public.p2p_orders
  add column if not exists client_reference uuid,
  add column if not exists payment_method text,
  add column if not exists payment_marked_at timestamptz,
  add column if not exists released_at timestamptz,
  add column if not exists cancelled_at timestamptz,
  add column if not exists dispute_reason text;

create unique index if not exists p2p_orders_client_reference_uidx
  on public.p2p_orders(client_reference)
  where client_reference is not null;

create index if not exists p2p_orders_buyer_created_idx
  on public.p2p_orders(buyer_id, created_at desc);

create index if not exists p2p_orders_seller_created_idx
  on public.p2p_orders(seller_id, created_at desc);

-- A participant must not be able to arbitrarily update order status or amounts.
drop policy if exists "buyer creates order" on public.p2p_orders;
drop policy if exists "participants update order" on public.p2p_orders;
revoke update, delete on public.p2p_orders from authenticated;

-- Order creation is performed by a narrowly scoped invoker function.
-- An active ad must exist, the caller must be one of its counterparties,
-- and the amount must satisfy the ad's advertised limits.
create or replace function public.create_p2p_order(
  p_ad_id uuid,
  p_fiat_amount numeric,
  p_client_reference uuid
)
returns public.p2p_orders
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_ad public.p2p_ads%rowtype;
  v_buyer uuid;
  v_seller uuid;
  v_crypto_amount numeric(24,8);
  v_order public.p2p_orders%rowtype;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;
  if p_client_reference is null then
    raise exception 'Client reference is required';
  end if;
  if p_fiat_amount is null or p_fiat_amount <= 0 then
    raise exception 'Enter a valid amount';
  end if;

  select * into v_ad
  from public.p2p_ads
  where id = p_ad_id and status = 'active'
  for update;

  if not found then
    raise exception 'This P2P advertisement is no longer available';
  end if;
  if v_ad.owner_id = v_user_id then
    raise exception 'You cannot trade against your own advertisement';
  end if;
  if p_fiat_amount < v_ad.min_amount or p_fiat_amount > v_ad.max_amount then
    raise exception 'Amount is outside this advertisement limits';
  end if;

  -- An ad with side='sell' offers crypto to the customer.
  if v_ad.side = 'sell' then
    v_buyer := v_user_id;
    v_seller := v_ad.owner_id;
  else
    v_buyer := v_ad.owner_id;
    v_seller := v_user_id;
  end if;

  v_crypto_amount := round(p_fiat_amount / v_ad.price, 8);
  if v_crypto_amount <= 0 then
    raise exception 'Calculated crypto amount is invalid';
  end if;

  insert into public.p2p_orders (
    ad_id, buyer_id, seller_id, asset, fiat,
    crypto_amount, fiat_amount, price, status, client_reference
  ) values (
    v_ad.id, v_buyer, v_seller, v_ad.asset, v_ad.fiat,
    v_crypto_amount, p_fiat_amount, v_ad.price, 'created', p_client_reference
  )
  returning * into v_order;

  return v_order;
exception
  when unique_violation then
    select * into v_order
    from public.p2p_orders
    where client_reference = p_client_reference;
    if found and (v_order.buyer_id = auth.uid() or v_order.seller_id = auth.uid()) then
      return v_order;
    end if;
    raise exception 'Could not create this order';
end;
$$;

-- RLS remains enabled; this function executes as the caller and does not bypass it.
drop policy if exists "orders participants/admin read" on public.p2p_orders;
create policy "orders participants/admin read"
  on public.p2p_orders for select to authenticated
  using (buyer_id = (select auth.uid()) or seller_id = (select auth.uid()) or public.is_admin());

drop policy if exists "order create through matching active ad" on public.p2p_orders;
create policy "order create through matching active ad"
  on public.p2p_orders for insert to authenticated
  with check (
    status = 'created'
    and ad_id is not null
    and (
      (buyer_id = (select auth.uid()) and exists (
        select 1 from public.p2p_ads a
        where a.id = ad_id and a.owner_id = seller_id and a.side = 'sell' and a.status = 'active'
          and fiat_amount between a.min_amount and a.max_amount
          and price = a.price and asset = a.asset and fiat = a.fiat
          and crypto_amount = round(fiat_amount / a.price, 8)
      ))
      or
      (seller_id = (select auth.uid()) and exists (
        select 1 from public.p2p_ads a
        where a.id = ad_id and a.owner_id = buyer_id and a.side = 'buy' and a.status = 'active'
          and fiat_amount between a.min_amount and a.max_amount
          and price = a.price and asset = a.asset and fiat = a.fiat
          and crypto_amount = round(fiat_amount / a.price, 8)
      ))
    )
  );

grant select, insert on public.p2p_orders to authenticated;
grant execute on function public.create_p2p_order(uuid,numeric,uuid) to authenticated;

-- No balance reservation, transfer, release, or escrow is performed by this migration.

-- ═══════════════════════════════════════════════════════════════════════════
-- HookForge AI — Supabase schema
-- Run this whole file in the Supabase SQL editor (idempotent: safe to re-run).
-- ═══════════════════════════════════════════════════════════════════════════

create extension if not exists "pgcrypto";

-- ─── Enums ──────────────────────────────────────────────────────────────────
do $$ begin
  create type public.generation_status as enum ('draft', 'scheduled', 'published');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.input_type as enum ('idea', 'notes', 'url');
exception when duplicate_object then null; end $$;

-- ─── updated_at helper ──────────────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ─── Profiles ───────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id                  uuid primary key references auth.users (id) on delete cascade,
  email               text not null,
  full_name           text,
  avatar_url          text,
  niche               text,
  credits_used        integer not null default 0 check (credits_used >= 0),
  stripe_customer_id  text unique,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ─── Subscriptions (written only by the Stripe webhook via service role) ───
create table if not exists public.subscriptions (
  id                    text primary key,               -- Stripe subscription id (sub_...)
  user_id               uuid not null references public.profiles (id) on delete cascade,
  status                text not null,                  -- active | trialing | past_due | canceled | incomplete | unpaid | ...
  price_id              text,
  current_period_end    timestamptz,
  cancel_at_period_end  boolean not null default false,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create index if not exists subscriptions_user_id_idx on public.subscriptions (user_id);

drop trigger if exists subscriptions_set_updated_at on public.subscriptions;
create trigger subscriptions_set_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

-- ─── Brand voices ───────────────────────────────────────────────────────────
create table if not exists public.brand_voices (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  name         text not null check (char_length(name) between 1 and 80),
  samples      text not null,
  style_guide  jsonb not null,
  created_at   timestamptz not null default now()
);

create index if not exists brand_voices_user_id_idx on public.brand_voices (user_id);

-- ─── Generations (Content Vault) ────────────────────────────────────────────
create table if not exists public.generations (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles (id) on delete cascade,
  title           text not null,
  input_type      public.input_type not null default 'idea',
  input_text      text not null,
  audience        text,
  voice_id        uuid references public.brand_voices (id) on delete set null,
  content         jsonb not null,
  virality_score  integer not null default 0 check (virality_score between 0 and 100),
  status          public.generation_status not null default 'draft',
  is_favorite     boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists generations_user_created_idx on public.generations (user_id, created_at desc);

drop trigger if exists generations_set_updated_at on public.generations;
create trigger generations_set_updated_at
  before update on public.generations
  for each row execute function public.set_updated_at();

-- ─── Auto-create profile on signup ──────────────────────────────────────────
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─── Row Level Security ─────────────────────────────────────────────────────
alter table public.profiles      enable row level security;
alter table public.subscriptions enable row level security;
alter table public.brand_voices  enable row level security;
alter table public.generations   enable row level security;

-- profiles: read + update own row; only safe columns are updatable (see grants below)
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- Column-level privileges: users can never touch credits_used / stripe_customer_id / email.
revoke update on public.profiles from authenticated, anon;
grant update (full_name, niche, avatar_url) on public.profiles to authenticated;

-- subscriptions: read-only for the owner; writes happen with the service role only
drop policy if exists "subscriptions_select_own" on public.subscriptions;
create policy "subscriptions_select_own" on public.subscriptions
  for select to authenticated using (auth.uid() = user_id);

-- brand_voices: full CRUD on own rows
drop policy if exists "brand_voices_select_own" on public.brand_voices;
create policy "brand_voices_select_own" on public.brand_voices
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "brand_voices_insert_own" on public.brand_voices;
create policy "brand_voices_insert_own" on public.brand_voices
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "brand_voices_update_own" on public.brand_voices;
create policy "brand_voices_update_own" on public.brand_voices
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "brand_voices_delete_own" on public.brand_voices;
create policy "brand_voices_delete_own" on public.brand_voices
  for delete to authenticated using (auth.uid() = user_id);

-- generations: full CRUD on own rows
drop policy if exists "generations_select_own" on public.generations;
create policy "generations_select_own" on public.generations
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "generations_insert_own" on public.generations;
create policy "generations_insert_own" on public.generations
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "generations_update_own" on public.generations;
create policy "generations_update_own" on public.generations
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "generations_delete_own" on public.generations;
create policy "generations_delete_own" on public.generations
  for delete to authenticated using (auth.uid() = user_id);

-- ─── Pro check + atomic credit consumption ──────────────────────────────────
create or replace function public.is_pro(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.subscriptions s
    where s.user_id = p_user_id
      and s.status in ('active', 'trialing')
      and (s.current_period_end is null or s.current_period_end > now())
  );
$$;

-- Called by the signed-in user before a generation. Atomically reserves one free
-- credit (row lock prevents parallel requests from bypassing the 3-credit cap).
-- Pro users are never charged a credit. Returns true when the generation may proceed.
create or replace function public.consume_generation_credit(p_free_limit integer default 3)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid  uuid := auth.uid();
  v_used integer;
begin
  if v_uid is null then
    return false;
  end if;

  if public.is_pro(v_uid) then
    return true;
  end if;

  select credits_used into v_used from public.profiles where id = v_uid for update;
  if v_used is null or v_used >= p_free_limit then
    return false;
  end if;

  update public.profiles set credits_used = credits_used + 1 where id = v_uid;
  return true;
end;
$$;

-- Refund a reserved credit when generation fails. Service role only, so users
-- cannot call it to mint free credits.
create or replace function public.refund_generation_credit(p_user_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.profiles
  set credits_used = greatest(credits_used - 1, 0)
  where id = p_user_id and not public.is_pro(p_user_id);
$$;

revoke all on function public.is_pro(uuid) from public;
grant execute on function public.is_pro(uuid) to authenticated, service_role;

revoke all on function public.consume_generation_credit(integer) from public;
grant execute on function public.consume_generation_credit(integer) to authenticated;

revoke all on function public.refund_generation_credit(uuid) from public, anon, authenticated;
grant execute on function public.refund_generation_credit(uuid) to service_role;

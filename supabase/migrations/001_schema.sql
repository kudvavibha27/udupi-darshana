-- Udupi travel app: tables, security rules and storage. Run once in the Supabase SQL editor.
create extension if not exists pgcrypto;

create table public.staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null, role text not null default 'editor' check (role in ('admin','editor','live')), created_at timestamptz not null default now());

create or replace function public.has_role(roles text[]) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.staff where user_id = auth.uid() and role = any(roles)) $$;

create table public.places (
  id text primary key check (id ~ '^[a-z0-9-]+$'), name text not null, kn text, taluk text not null, cat text not null, scene text not null default 'temple',
  lat double precision, lng double precision, mins int not null default 60, short text not null, story text, tip text, hours text,
  sea boolean not null default false, trek boolean not null default false, hidden boolean not null default false, must boolean not null default false, noplan boolean not null default false, km int,
  source text, checked_on date, published boolean not null default false, updated_at timestamptz not null default now());

create table public.events (
  id text primary key, kind text not null check (kind in ('kambala','festival','show')), name text not null, place text not null,
  date_from date not null, date_to date, near boolean not null default false, big boolean not null default false, confirm boolean not null default true, tradition text,
  status text not null default 'planned' check (status in ('planned','confirmed','live','finished','postponed')),
  live_note text check (char_length(live_note) <= 240), crowd text check (crowd in ('easy','busy','full')), parking text, stream_url text check (stream_url ~ '^https://'), results text,
  lat double precision, lng double precision, published boolean not null default false, status_at timestamptz, updated_at timestamptz not null default now(),
  check (date_to is null or date_to >= date_from));

create table public.status_board (
  id text primary key, label text not null, state text not null check (state in ('open','limited','closed','unknown')), note text check (char_length(note) <= 200), sort int not null default 0, updated_at timestamptz not null default now());

create table public.businesses (
  id uuid primary key default gen_random_uuid(), kind text not null check (kind in ('stay','food','taxi','selfdrive','bike','boat','guide','shop')), name text not null, area text not null,
  about text, phone text, whatsapp text, website text check (website is null or website ~ '^https?://'), price_from int check (price_from >= 0), registration_no text, sponsored boolean not null default false,
  published boolean not null default false, checked_on date, updated_at timestamptz not null default now());

create table public.media (
  id uuid primary key default gen_random_uuid(), subject text not null, kind text not null check (kind in ('photo','video')), url text not null check (url ~ '^https://'), alt text not null, credit text not null, licence text not null,
  sort int not null default 0, approved boolean not null default false, created_at timestamptz not null default now());
create index on public.media (subject);

create table public.enquiries (
  id uuid primary key default gen_random_uuid(), code text not null unique check (code ~ '^UD-[A-Z0-9]{5}$'), service text not null, date_from date, date_to date, people int not null default 1 check (people between 1 and 200),
  pickup text check (char_length(pickup) <= 200), notes text check (char_length(notes) <= 1000), name text not null check (char_length(name) between 2 and 80), phone text not null check (phone ~ '^\+?[0-9 ]{8,16}$'), consent boolean not null check (consent),
  status text not null default 'new' check (status in ('new','quoted','confirmed','cancelled','done')), quote int, staff_note text, created_at timestamptz not null default now());
create index on public.enquiries (created_at desc);
create index on public.enquiries (phone, created_at);

create table public.nominations (
  id uuid primary key default gen_random_uuid(), place text not null check (char_length(place) between 2 and 120), village text not null check (char_length(village) between 2 and 120), story text check (char_length(story) <= 2000), contact text check (char_length(contact) <= 120),
  status text not null default 'new' check (status in ('new','visit','checking','approved','declined')), created_at timestamptz not null default now());

create or replace function public.touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
create or replace function public.touch_event() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now();
  if tg_op = 'INSERT' then new.status_at = null;
  elsif (new.status, new.live_note, new.crowd) is distinct from (old.status, old.live_note, old.crowd) then new.status_at = now(); end if;
  return new; end $$;
create trigger t before insert or update on public.places for each row execute function public.touch();
create trigger t before insert or update on public.events for each row execute function public.touch_event();
create trigger t before insert or update on public.status_board for each row execute function public.touch();
create trigger t before insert or update on public.businesses for each row execute function public.touch();

-- Public forms: ignore staff-only fields and stop floods from one number.
create or replace function public.guard_enquiry() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if public.has_role(array['admin','editor']) then return new; end if;
  new.status = 'new'; new.quote = null; new.staff_note = null; new.created_at = now();
  if (select count(*) from public.enquiries where phone = new.phone and created_at > now() - interval '1 hour') >= 5 then raise exception 'Too many requests from this number. Try again in an hour.'; end if;
  return new; end $$;
create trigger guard before insert on public.enquiries for each row execute function public.guard_enquiry();
create or replace function public.guard_nomination() returns trigger language plpgsql security definer set search_path = '' as $$
begin new.status = 'new'; new.created_at = now();
  if (select count(*) from public.nominations where created_at > now() - interval '1 minute') >= 30 then raise exception 'Busy. Try again shortly.'; end if;
  return new; end $$;
create trigger guard before insert on public.nominations for each row execute function public.guard_nomination();

-- Race-day volunteers ("live" role) can change live fields only.
create or replace function public.guard_live() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if public.has_role(array['admin','editor']) or auth.uid() is null then return new; end if;
  if (to_jsonb(new) - array['status','live_note','crowd','parking','stream_url','results','status_at','updated_at']) is distinct from (to_jsonb(old) - array['status','live_note','crowd','parking','stream_url','results','status_at','updated_at'])
    then raise exception 'Live volunteers can change live details only.'; end if;
  return new; end $$;
create trigger guard before update on public.events for each row execute function public.guard_live();

alter table public.staff enable row level security;
alter table public.places enable row level security;
alter table public.events enable row level security;
alter table public.status_board enable row level security;
alter table public.businesses enable row level security;
alter table public.media enable row level security;
alter table public.enquiries enable row level security;
alter table public.nominations enable row level security;

create policy "own row or admin" on public.staff for select to authenticated using (user_id = auth.uid() or public.has_role(array['admin']));
create policy "admin manages staff" on public.staff for all to authenticated using (public.has_role(array['admin'])) with check (public.has_role(array['admin']));
create policy "public reads" on public.places for select using (published or public.has_role(array['admin','editor']));
create policy "editors write" on public.places for all to authenticated using (public.has_role(array['admin','editor'])) with check (public.has_role(array['admin','editor']));
create policy "public reads" on public.events for select using (published or public.has_role(array['admin','editor','live']));
create policy "editors write" on public.events for all to authenticated using (public.has_role(array['admin','editor'])) with check (public.has_role(array['admin','editor']));
create policy "live updates" on public.events for update to authenticated using (public.has_role(array['live'])) with check (public.has_role(array['live']));
create policy "public reads" on public.status_board for select using (true);
create policy "staff write" on public.status_board for all to authenticated using (public.has_role(array['admin','editor'])) with check (public.has_role(array['admin','editor']));
create policy "public reads" on public.businesses for select using (published or public.has_role(array['admin','editor']));
create policy "editors write" on public.businesses for all to authenticated using (public.has_role(array['admin','editor'])) with check (public.has_role(array['admin','editor']));
create policy "public reads" on public.media for select using (approved or public.has_role(array['admin','editor']));
create policy "editors write" on public.media for all to authenticated using (public.has_role(array['admin','editor'])) with check (public.has_role(array['admin','editor']));
create policy "anyone can ask" on public.enquiries for insert to anon, authenticated with check (consent);
create policy "staff read" on public.enquiries for select to authenticated using (public.has_role(array['admin','editor']));
create policy "staff update" on public.enquiries for update to authenticated using (public.has_role(array['admin','editor'])) with check (public.has_role(array['admin','editor']));
create policy "admin deletes" on public.enquiries for delete to authenticated using (public.has_role(array['admin']));
create policy "anyone can nominate" on public.nominations for insert to anon, authenticated with check (true);
create policy "staff manage" on public.nominations for all to authenticated using (public.has_role(array['admin','editor'])) with check (public.has_role(array['admin','editor']));

insert into public.status_board (id, label, state, note, sort) values
 ('island','St Mary''s Island boats','unknown','Not updated yet',1),('malpe','Malpe Beach','unknown','Not updated yet',2),('kaup','Kaup Lighthouse','unknown','Not updated yet',3),('ghats','Agumbe Ghat road','unknown','Not updated yet',4);

-- Personal data: delete finished enquiries after 180 days. Schedule daily with pg_cron.
create or replace function public.purge_old_enquiries() returns void language sql security definer set search_path = '' as
$$ delete from public.enquiries where created_at < now() - interval '180 days' $$;
revoke all on function public.purge_old_enquiries() from public, anon, authenticated;

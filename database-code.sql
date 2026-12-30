alter table phones add column if not exists screen text, add column if not exists camera text,
  add column if not exists front_camera text, add column if not exists ram text,
  add column if not exists battery text, add column if not exists processor text;
create table if not exists sales (id bigint generated always as identity primary key,
  created_at timestamptz not null default now(), phone_name text not null,
  qty int not null check (qty > 0), total numeric not null check (total >= 0), customer text);
alter table sales enable row level security;
drop policy if exists "owner sales" on sales;
create policy "owner sales" on sales for all using (is_admin()) with check (is_admin());
grant select, insert, delete on sales to authenticated;

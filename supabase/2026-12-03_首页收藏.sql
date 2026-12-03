-- 首页轮播收藏：工作台（登录管理员）收藏的图会出现在首页轮播；所有人可读，只有管理员能改
create table if not exists public.hero_favorites (
  path text primary key,
  sort bigint not null default 0,
  created_at timestamptz not null default now()
);
alter table public.hero_favorites enable row level security;
grant select on public.hero_favorites to anon, authenticated;
grant insert, delete on public.hero_favorites to authenticated;
drop policy if exists "anyone read hero favorites" on public.hero_favorites;
create policy "anyone read hero favorites" on public.hero_favorites for select to anon, authenticated using (true);
drop policy if exists "admin add hero favorites" on public.hero_favorites;
create policy "admin add hero favorites" on public.hero_favorites for insert to authenticated with check (public.is_claire_admin());
drop policy if exists "admin remove hero favorites" on public.hero_favorites;
create policy "admin remove hero favorites" on public.hero_favorites for delete to authenticated using (public.is_claire_admin());

-- 先把现在作品集里的图全部收藏（之后在工作台里取消不想要的）
insert into public.hero_favorites (path, sort) values
  ('assets/portfolio/cafe-01/01.webp', 1),
  ('assets/portfolio/cafe-01/02.webp', 2),
  ('assets/portfolio/cafe-01/03.webp', 3),
  ('assets/portfolio/cafe-01/04.webp', 4),
  ('assets/portfolio/cafe-01/05.webp', 5),
  ('assets/portfolio/minsu-01/01.webp', 6),
  ('assets/portfolio/minsu-01/02.webp', 7),
  ('assets/portfolio/minsu-01/03.webp', 8),
  ('assets/portfolio/cos-ann-01/01.webp', 9),
  ('assets/portfolio/cos-ann-01/02.webp', 10),
  ('assets/portfolio/cos-ann-01/03.webp', 11),
  ('assets/portfolio/cos-ann-01/04.webp', 12),
  ('assets/portfolio/cos-pov-01/01.webp', 13),
  ('assets/portfolio/con-01/01.webp', 14),
  ('assets/portfolio/hanfu-01/01.webp', 15),
  ('assets/portfolio/hanfu-01/03.webp', 16),
  ('assets/portfolio/hanfu-01/02.webp', 17),
  ('assets/portfolio/grad-01/01.webp', 18),
  ('assets/portfolio/grad-01/02.webp', 19)
on conflict (path) do nothing;

-- 核对：应为 19
select count(*) as hero_favorites_count from public.hero_favorites;

-- 约拍单真正提交：客人在网站提交 → 存进 shoots（source = 'enquiry'）→ 服务器生成密钥 → 客人用密钥回来看进度、留言、确认。
-- 在已经装过 schema.sql 的项目里运行；只加列、放宽约束、加策略，不删数据，可重复运行。

-- 1) shoots：约拍单字段
alter table public.shoots add column if not exists source text not null default 'studio';
alter table public.shoots add column if not exists contact text;
alter table public.shoots add column if not exists email text;              -- 选填：收回执和回复提醒
alter table public.shoots add column if not exists enquiry jsonb;            -- 套餐、类型、风格、人数、希望日期/时间、地点、服装道具、参考相册
alter table public.shoots add column if not exists studio_unread boolean not null default false;
alter table public.shoots add column if not exists ip_hash text;             -- 只用来限制同一来源短时间重复提交
alter table public.shoots alter column start_at drop not null;               -- 约拍单刚提交时还没有确定时间
alter table public.shoots alter column end_at drop not null;

alter table public.shoots drop constraint if exists shoots_source_check;
alter table public.shoots add constraint shoots_source_check check (source in ('studio', 'enquiry'));
-- 状态：new 待回复 → discussing 沟通中 → pending 待客人确认 → confirmed 已确认 → completed 已完成；cancelled 已取消
alter table public.shoots drop constraint if exists shoots_status_check;
alter table public.shoots add constraint shoots_status_check check (status in ('new', 'discussing', 'pending', 'confirmed', 'cancelled', 'completed'));
alter table public.shoots drop constraint if exists shoots_contact_len;
alter table public.shoots add constraint shoots_contact_len check (contact is null or char_length(contact) <= 100);
alter table public.shoots drop constraint if exists shoots_email_len;
alter table public.shoots add constraint shoots_email_len check (email is null or char_length(email) <= 200);

create index if not exists shoots_unread on public.shoots(studio_unread) where studio_unread;
create index if not exists shoots_ip_recent on public.shoots(ip_hash, created_at desc) where ip_hash is not null;

-- 2) 留言分两边：guest 客人 / studio 我们
alter table public.shoot_feedback add column if not exists author text not null default 'guest';
alter table public.shoot_feedback drop constraint if exists shoot_feedback_author_check;
alter table public.shoot_feedback add constraint shoot_feedback_author_check check (author in ('guest', 'studio'));

-- 3) 管理员可以在工作台直接回复（写 studio 留言）
drop policy if exists "admin insert feedback" on public.shoot_feedback;
create policy "admin insert feedback" on public.shoot_feedback for insert to authenticated
  with check (public.is_claire_admin() and author = 'studio');

-- 核对：应返回 7 列都在、author 列在、策略在
select
  (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'shoots'
     and column_name in ('source', 'contact', 'email', 'enquiry', 'studio_unread', 'ip_hash', 'start_at')) as shoot_cols_7,
  (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'shoot_feedback' and column_name = 'author') as author_col,
  (select count(*) from pg_policies where tablename = 'shoot_feedback' and policyname = 'admin insert feedback') as reply_policy;

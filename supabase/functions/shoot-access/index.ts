// 曦曦说神图有了 · 约拍单 / 拍摄订单（Supabase Edge Function：shoot-access）
// 客人（无需登录，凭密钥）：enquire 提交约拍单 → 返回密钥；lookup 查看；revise 改约拍单（方案发出前）；feedback 留言；confirm 确认方案；cancel 取消
// 管理员（Supabase Auth 登录 + admins 表）：save 新建 / 编辑拍摄方案（编辑已有订单时可以不重新输入密钥）；reply 回复客人
// 邮件（可选，没配就不发）：客人留了邮箱 → 提交回执、方案发出、我们回复都发邮件；STUDIO_EMAIL → 新单、留言、确认、取消发给我们
//   secrets：SMTP_USER、SMTP_PASS（Gmail 应用专用密码）、STUDIO_EMAIL；可选 SMTP_HOST（默认 smtp.gmail.com，465 端口）、SITE_URL
// 密钥只存「CODE_PEPPER + 密钥」的哈希，数据库里看不到原文。
import { createClient } from 'npm:@supabase/supabase-js@2';
import nodemailer from 'npm:nodemailer@6.9.16';

declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const respond = (obj: unknown, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const enc = new TextEncoder();
async function sha(text: string) {
  const pepper = Deno.env.get('CODE_PEPPER');
  if (!pepper) throw Error('Missing CODE_PEPPER secret');
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(pepper + '|' + text));
  return [...new Uint8Array(digest)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
const hash = (code: string) => sha(code.trim().toUpperCase());
const CODE_RE = /^[A-Z0-9-]{6,48}$/;
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 去掉容易看错的 I O 0 1
function newCode() {
  const b = crypto.getRandomValues(new Uint8Array(8));
  const s = [...b].map((n) => ABC[n % 32]).join('');
  return `XIXI-${s.slice(0, 4)}-${s.slice(4)}`;
}
const str = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);
function cleanEnquiry(raw: unknown) {
  const e = (raw || {}) as Record<string, unknown>;
  const list = (v: unknown, n: number, m: number) => (Array.isArray(v) ? v : []).slice(0, n).map((x) => str(x, m)).filter(Boolean);
  return {
    package: str(e.package, 80), type: str(e.type, 60), styles: list(e.styles, 12, 40),
    people: Math.min(Math.max(parseInt(String(e.people)) || 1, 1), 30),
    date: /^\d{4}-\d{2}-\d{2}$/.test(String(e.date || '')) ? String(e.date) : null,
    time: str(e.time, 20), location: str(e.location, 20), items: list(e.items, 40, 80), album: str(e.album, 80),
    camera: str(e.camera, 20), makeup: str(e.makeup, 30), ride: str(e.ride, 20), pickup: str(e.pickup, 80),
  };
}
const EVENT_COLS = 'id,title,category,start_at,end_at,location,address,people,payment_note,notes,status,version,source,contact,email,enquiry,studio_unread,confirmed_at,created_at';

// ---------- 邮件 ----------
const SITE = (Deno.env.get('SITE_URL') || 'https://claireeeeeeee.github.io/claire_photo/').replace(/\/?$/, '/');
const BRAND = '曦曦说神图有了';
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
let transport: ReturnType<typeof nodemailer.createTransport> | null = null;
function mailer() {
  const user = Deno.env.get('SMTP_USER'), pass = Deno.env.get('SMTP_PASS');
  if (!user || !pass) return null;
  transport ??= nodemailer.createTransport({ host: Deno.env.get('SMTP_HOST') || 'smtp.gmail.com', port: 465, secure: true, auth: { user, pass } });
  return transport;
}
// rows：[标签, 内容]；link：按钮
function sendMail(to: string | null | undefined, subject: string, intro: string, rows: [string, unknown][], link?: [string, string]) {
  const t = mailer();
  if (!t || !to) return;
  const list = rows.filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== '');
  const text = [intro, '', ...list.map(([k, v]) => `${k}：${v}`), '', link ? `${link[0]}：${link[1]}` : '', '', BRAND].join('\n');
  const html = `<div style="font-family:-apple-system,'PingFang SC',sans-serif;max-width:520px;margin:auto;color:#222;line-height:1.7">
<p style="font-size:15px;white-space:pre-line">${esc(intro)}</p>
<table style="border-collapse:collapse;font-size:14px;margin:12px 0">${list.map(([k, v]) => `<tr><td style="color:#888;padding:4px 16px 4px 0;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:4px 0;white-space:pre-line">${k === '密钥' ? `<b style="font-family:Menlo,monospace;font-size:17px;letter-spacing:1px">${esc(v)}</b>` : esc(v)}</td></tr>`).join('')}</table>
${link ? `<p><a href="${esc(link[1])}" style="display:inline-block;background:#222;color:#fff;text-decoration:none;padding:10px 22px">${esc(link[0])}</a></p>` : ''}
<p style="color:#aaa;font-size:12px;margin-top:28px">${BRAND}</p></div>`;
  const job = t.sendMail({ from: `${BRAND} <${Deno.env.get('SMTP_USER')}>`, to, subject, text, html }).catch((e: unknown) => console.error('mail', e));
  if (typeof EdgeRuntime !== 'undefined') EdgeRuntime.waitUntil(job); // 不让客人等邮件发完
}
const studioMail = (subject: string, rows: [string, unknown][]) =>
  sendMail(Deno.env.get('STUDIO_EMAIL'), subject, subject, rows, ['打开工作台', SITE + 'studio.html']);
const orderLink = (code: string): [string, string] => ['查看订单', `${SITE}?code=${encodeURIComponent(code)}#myshoot`];
const enquiryRows = (q: ReturnType<typeof cleanEnquiry>): [string, unknown][] => [
  ['套餐', q.package], ['拍摄类型', q.type], ['风格', q.styles.join('、')], ['人数', q.people],
  ['希望日期', [q.date, q.time].filter(Boolean).join(' ')], ['地点', q.location],
  ['相机', q.camera && q.camera !== '都可以' ? q.camera : ''],
  ['妆造', q.makeup && q.makeup !== '不需要' ? q.makeup : ''], ['接送', q.ride && q.ride !== '不需要' ? [q.ride === '需要接送' ? '需要' : q.ride, q.pickup].filter(Boolean).join(' · ') : ''],
  ['服装道具', q.items.join('、')],
];
const nzTime = (iso: string | null) => iso ? new Date(iso).toLocaleString('zh-CN', { timeZone: 'Pacific/Auckland', dateStyle: 'medium', timeStyle: 'short' }) : '';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST') return respond({ error: 'Method not allowed' }, 405);
  try {
    const url = Deno.env.get('SUPABASE_URL')!, service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const root = createClient(url, service, { auth: { autoRefreshToken: false, persistSession: false } });
    const body = await req.json(), action = String(body.action || '');

    // ---------- 管理员 ----------
    if (action === 'save' || action === 'reply') {
      const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
      if (!token) return respond({ error: '请先登录' }, 401);
      const { data: { user }, error: authError } = await root.auth.getUser(token);
      if (authError || !user) return respond({ error: '登录已失效' }, 401);
      const { data: admin } = await root.from('admins').select('user_id').eq('user_id', user.id).maybeSingle();
      if (!admin) return respond({ error: '没有权限' }, 403);
    }
    // 回复客人：留言 + 新单变沟通中 + 给客人发邮件
    if (action === 'reply') {
      const message = String(body.message || '').trim();
      if (!message || message.length > 3000) return respond({ error: '回复要 1–3000 字' }, 400);
      const { data: ev } = await root.from('shoots').select('id,status,email,title').eq('id', body.id).maybeSingle();
      if (!ev) return respond({ error: '找不到这个订单' }, 404);
      const { error } = await root.from('shoot_feedback').insert({ shoot_id: ev.id, message, author: 'studio' });
      if (error) return respond({ error: '回复没有保存成功' }, 400);
      await root.from('shoots').update({ studio_unread: false, ...(ev.status === 'new' ? { status: 'discussing' } : {}) }).eq('id', ev.id);
      sendMail(ev.email, `${BRAND} 回复了你的约拍单`, `${BRAND} 回复了你的约拍单「${ev.title}」：\n\n${message}`, [], ['查看并回复', SITE + '#myshoot']);
      return respond({ ok: true });
    }
    // 新建 / 编辑拍摄方案
    if (action === 'save') {
      const r = body.record || {}, code = String(body.code || '').trim().toUpperCase();
      if (code && !CODE_RE.test(code)) return respond({ error: '密钥请用 6–48 位英文字母、数字或连字符' }, 400);
      if (!body.id && !code) return respond({ error: '新建拍摄需要设置密钥' }, 400);
      if (!r.title || !r.start_at || !r.end_at || new Date(r.end_at) <= new Date(r.start_at)) return respond({ error: '请填写标题和正确的开始、结束时间' }, 400);
      const allowed = ['title', 'category', 'start_at', 'end_at', 'location', 'address', 'people', 'payment_note', 'notes'];
      const record: Record<string, unknown> = Object.fromEntries(allowed.map((k) => [k, r[k] ?? null]));
      if (code) record.code_hash = await hash(code);
      if (body.id) {
        const { data: existing } = await root.from('shoots').select('version,email').eq('id', body.id).maybeSingle();
        if (!existing) return respond({ error: '找不到这个订单' }, 404);
        const { error } = await root.from('shoots').update({ ...record, status: 'pending', confirmed_at: null,
          version: existing.version + 1, updated_at: new Date().toISOString() }).eq('id', body.id);
        if (error) return respond({ error: error.code === '23505' ? '这个密钥已经用过了' : error.message }, 400);
        sendMail(existing.email, `拍摄方案已发出，请确认 · ${record.title}`, '拍摄方案已经定好，打开订单看一下，没问题点「确认方案」就好。', [
          ['拍摄', record.title], ['时间', `${nzTime(record.start_at as string)} – ${nzTime(record.end_at as string)}`],
          ['地点', [record.location, record.address].filter(Boolean).join(' · ')], ['价格 / 定金', record.payment_note], ['备注', record.notes],
        ], ['查看并确认', SITE + (code ? `?code=${encodeURIComponent(code)}` : '') + '#myshoot']);
        return respond({ ok: true });
      }
      const { error } = await root.from('shoots').insert({ ...record, status: 'pending', source: 'studio' });
      if (error) return respond({ error: error.code === '23505' ? '这个密钥已经用过了' : error.message }, 400);
      return respond({ ok: true });
    }

    // ---------- 客人：提交约拍单 ----------
    if (action === 'enquire') {
      const contact = str(body.contact, 100);
      if (!contact) return respond({ error: '请留下联系方式' }, 400);
      const enquiry = cleanEnquiry(body.enquiry);
      if (!enquiry.type) return respond({ error: '请选择拍摄类型' }, 400);
      const email = str(body.email, 200) || null;
      if (email && !EMAIL_RE.test(email)) return respond({ error: '邮箱格式不对' }, 400);
      // 限速：同一来源 10 分钟 3 单；全站 1 小时 40 单
      const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('cf-connecting-ip') || 'unknown';
      const ip_hash = await sha('ip|' + ip);
      const since10 = new Date(Date.now() - 10 * 60e3).toISOString(), since60 = new Date(Date.now() - 60 * 60e3).toISOString();
      const { count: mine } = await root.from('shoots').select('id', { count: 'exact', head: true }).eq('ip_hash', ip_hash).gte('created_at', since10);
      if ((mine ?? 0) >= 3) return respond({ error: '提交太频繁了，过几分钟再试' }, 429);
      const { count: all } = await root.from('shoots').select('id', { count: 'exact', head: true }).eq('source', 'enquiry').gte('created_at', since60);
      if ((all ?? 0) >= 40) return respond({ error: '现在提交的人太多了，稍后再试' }, 429);
      const title = `${enquiry.type} · ${enquiry.people} 人`;
      for (let i = 0; i < 5; i++) {
        const code = newCode();
        const { error } = await root.from('shoots').insert({
          title, category: enquiry.type, people: enquiry.people, status: 'new', source: 'enquiry',
          contact, email, enquiry, studio_unread: true, ip_hash, code_hash: await hash(code),
        });
        if (!error) {
          sendMail(email, `约拍单已收到 · ${code}`, '约拍单已经收到啦，我们会尽快回复你。\n下面这些都只是参考，时间和细节之后都可以再改。\n用密钥可以随时回来看回复、留言。',
            [['密钥', code], ...enquiryRows(enquiry)], orderLink(code));
          studioMail(`新约拍单：${title}`, [['联系方式', contact], ['邮箱', email], ...enquiryRows(enquiry)]);
          return respond({ ok: true, code, mailed: !!(email && mailer()) });
        }
        if (error.code !== '23505') { console.error(error); return respond({ error: '提交失败，请稍后再试' }, 400); }
      }
      return respond({ error: '提交失败，请稍后再试' }, 500);
    }

    // ---------- 客人：凭密钥 ----------
    const code = String(body.code || '').trim().toUpperCase();
    if (!CODE_RE.test(code)) return respond({ error: '密钥格式不对' }, 400);
    const { data: event } = await root.from('shoots').select(EVENT_COLS).eq('code_hash', await hash(code)).maybeSingle();
    if (!event) return respond({ error: '没有找到这个密钥对应的订单' }, 404);

    if (action === 'lookup') {
      const { data: feedback } = await root.from('shoot_feedback').select('message,created_at,author')
        .eq('shoot_id', event.id).order('created_at', { ascending: true }).limit(200);
      return respond({ event, feedback: feedback || [] });
    }
    if (action === 'feedback') {
      if (event.status === 'cancelled') return respond({ error: '这张订单已经取消了' }, 400);
      const message = String(body.message || '').trim();
      if (!message || message.length > 3000) return respond({ error: '留言要 1–3000 字' }, 400);
      const { error } = await root.from('shoot_feedback').insert({ shoot_id: event.id, message, author: 'guest' });
      if (error) return respond({ error: '留言没有保存成功' }, 400);
      await root.from('shoots').update({ studio_unread: true }).eq('id', event.id);
      if (!event.studio_unread) studioMail(`客人留言：${event.title}`, [['留言', message.slice(0, 500)], ['联系方式', event.contact]]);
      return respond({ ok: true });
    }
    if (action === 'confirm') {
      if (Number(body.version) !== event.version) return respond({ error: '方案有更新，请刷新后再确认' }, 409);
      const { data, error } = await root.from('shoots').update({ status: 'confirmed', confirmed_at: new Date().toISOString(), studio_unread: true })
        .eq('id', event.id).eq('version', event.version).eq('status', 'pending').select('id').maybeSingle();
      if (error) return respond({ error: '确认失败' }, 400);
      if (!data) return respond({ error: '方案已经变化或已确认' }, 409);
      studioMail(`客人确认了方案：${event.title}`, [['时间', nzTime(event.start_at)], ['联系方式', event.contact]]);
      return respond({ ok: true });
    }
    if (action === 'revise') {
      if (event.source !== 'enquiry' || !['new', 'discussing'].includes(event.status)) return respond({ error: '方案已经发出，想改请留言' }, 400);
      const contact = str(body.contact, 100), enquiry = cleanEnquiry(body.enquiry), email = str(body.email, 200) || null;
      if (!contact) return respond({ error: '请留下联系方式' }, 400);
      if (!enquiry.type) return respond({ error: '请选择拍摄类型' }, 400);
      if (email && !EMAIL_RE.test(email)) return respond({ error: '邮箱格式不对' }, 400);
      const { error } = await root.from('shoots').update({ enquiry, contact, email, title: `${enquiry.type} · ${enquiry.people} 人`,
        category: enquiry.type, people: enquiry.people, studio_unread: true, updated_at: new Date().toISOString() }).eq('id', event.id);
      if (error) return respond({ error: '修改没有保存成功' }, 400);
      await root.from('shoot_feedback').insert({ shoot_id: event.id, message: '（修改了约拍单）', author: 'guest' });
      if (!event.studio_unread) studioMail(`客人修改了约拍单：${enquiry.type} · ${enquiry.people} 人`, [['联系方式', contact], ...enquiryRows(enquiry)]);
      return respond({ ok: true });
    }
    if (action === 'cancel') {
      if (!['new', 'discussing', 'pending'].includes(event.status)) return respond({ error: '这张订单现在不能取消，请留言联系我们' }, 400);
      const reason = str(body.reason, 500);
      if (reason) await root.from('shoot_feedback').insert({ shoot_id: event.id, message: '取消原因：' + reason, author: 'guest' });
      const { error } = await root.from('shoots').update({ status: 'cancelled', studio_unread: true }).eq('id', event.id);
      if (error) return respond({ error: '取消失败' }, 400);
      studioMail(`客人取消了订单：${event.title}`, [['原因', reason], ['联系方式', event.contact]]);
      return respond({ ok: true });
    }
    return respond({ error: 'Unknown action' }, 400);
  } catch (e) {
    console.error(e);
    return respond({ error: '请求没有完成，请稍后再试' }, 500);
  }
});

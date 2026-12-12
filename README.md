# 曦曦说神图有了 — GitHub Pages + Supabase-ready V3

A responsive, image-placeholder-first photography site. **Photos, albums, wardrobe, prices and text stay in GitHub. Only shooting events, codes, feedback and confirmation state are stored in Supabase.** No client registration.

## 1. Preview / publish

Website URL (available after GitHub Pages deployment): [Claire Photography](https://claireeeeeeee.github.io/claire_photo/).

Upload the **contents** of this folder to the root of a public GitHub repository. In Settings → Pages select Deploy from a branch → main → /(root). Open [https://claireeeeeeee.github.io/claire_photo/](https://claireeeeeeee.github.io/claire_photo/) after deployment. For local preview, use a simple HTTP server (`python3 -m http.server 8000`) instead of opening `index.html` with `file://`, because JSON files use fetch().

## 2. Edit photos and text without a database

- `data/albums.json`: portfolio albums; `cover` and `images` are paths such as `assets/cosplay-01/cover.webp`.
- Map spots: give an album a `spot` to put it on both maps (hand-drawn + real). Albums without `spot` show under 室内场景.
  ```json
  "spot": {"name": "Cornwall Park", "tag": "樱花", "address": "Cornwall Park, Greenlane West, Epsom, Auckland 1051", "lat": -36.8935, "lng": 174.7878}
  ```
  `address` is what Google Maps / Apple Maps open; `lat`/`lng` place the pin (right-click the spot in Google Maps to copy them).
- `data/items.json`: wardrobe and props; `image` is a relative path such as `assets/dress.webp`.
- `data/site.json`: basic content, prices, default scheduling information. Some initial text is also in `index.html` and should be updated there.
- `assets/`: put your compressed, client-approved web images here. Empty strings display intentional placeholders.
- **Do not commit private photos or client details to a public repository.**

## 3. Configure Supabase

1. Create a Supabase project. In **Authentication → Users**, create your own admin user (email/password). Save its **User UUID**.
2. Open **SQL Editor**, execute `supabase/schema.sql`. Then run `insert into public.admins(user_id) values ('YOUR-AUTH-USER-UUID');` with the actual UUID.
3. In your local project, install the Supabase CLI. Log in, link the project and deploy the Edge Function:
   ```bash
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   supabase secrets set CODE_PEPPER=YOUR_LONG_RANDOM_SECRET
   supabase functions deploy shoot-access --no-verify-jwt
   ```
   `--no-verify-jwt` allows visitors without accounts to call the function; the function itself verifies admin JWTs for event creation/updates and restricts guest actions to code-based access. **The code is a bearer secret**: anybody who knows it can view, comment and confirm. Avoid personal contact details in the plan.
4. In Supabase **Project Settings → API** (or Connect), copy the **Project URL** and **publishable/anon key** into `config.js`:
   ```js
   window.CLAIRE_CONFIG = { supabaseUrl: 'https://PROJECT.supabase.co', supabasePublishableKey: 'sb_publishable_...', functionName: 'shoot-access', weatherLatitude: -36.8485, weatherLongitude: 174.7633, timezone: 'Pacific/Auckland' };
   ```
   The publishable key is safe in frontend code; **NEVER** put a `service_role`, secret API key, database password or `CODE_PEPPER` in GitHub or `config.js`.
5. Commit and push. Visit **Studio**, sign in with the admin user, create an event, and share its shooting code. Guests open **My Photoshoot** and enter the code. Confirmed plans can download `.ics`.

### Important security and functionality notes

- Guest codes are hashed with a server-side secret; there is no public direct database access. **The public guest function currently has no rate limiting**. Before sharing private details or opening the service broadly, add abuse protection / request rate limiting (e.g. Cloudflare Turnstile + gateway), and use longer unpredictable suffixes. A themed code is not inherently private.
- The public guest page lets any code-holder confirm an event, exactly as requested. This is **not** two-party identity verification.
- Admin event edits currently require re-entering the desired shooting code; you can keep the original code by entering it again. The hash cannot be reversed. Editing resets the event to pending and increases the version.
- Admin login uses Supabase Auth; only users listed in `public.admins` may view and manage events. For production, enable sensible Auth policies, MFA and database backups.
- **约拍单 (booking enquiry) is a real order now** (since 2026-11-30, migration `supabase/2026-11-30_约拍单.sql`): the guest submits the form (contact required) → Edge Function `enquire` stores it in `shoots` (`source='enquiry'`, `status='new'`) and returns a key like `XIXI-7K3P-Q9WM` (only its hash is stored). With the key, 我的拍摄订单 shows status, the request, the plan and a two-sided message thread; the guest can edit the request (`revise`, only before a plan is sent), message, confirm a sent plan, or cancel. Status flow: new 待回复 → discussing 沟通中 → pending 待客人确认 (Studio「发方案」) → confirmed → completed; cancelled. Studio lists all orders with unread first, replies in-thread, and polls every minute for unread (nav badge, title count, toast, desktop notification when the tab is hidden). Enquiries are rate-limited (3 per source per 10 min, 40 per hour site-wide).
- **Email (optional)**: the guest may leave an email → receipt with the key and a `?code=…#myshoot` link (opens the order, then strips the key from the URL); emails again when the studio sends a plan or replies (studio replies go through the function's admin `reply` action). `STUDIO_EMAIL` gets new order / message / revise / confirm / cancel emails (message and revise only when the order wasn't already unread). Sent over Gmail SMTP 465 with nodemailer; secrets `SMTP_USER`, `SMTP_PASS` (Gmail app password), `STUDIO_EMAIL`, optional `SMTP_HOST`, `SITE_URL`. Without the SMTP secrets nothing is sent and everything else works.
- ICS is a downloaded snapshot; it is **not** a subscribed/synced calendar. A later change requires a new download/import and the calendar app may treat it as an update based on UID.
- Weather uses the public Open-Meteo forecast endpoint for a **technical demo**. Its free tier has noncommercial-use restrictions. **Before using the public site for paid photography bookings, replace this with a weather service/plan that permits commercial use**, or disable the live weather call.
- English button currently translates the navigation labels only; full bilingual content is a follow-up improvement, not a completed feature.
- This package is a functional starter, not a security-audited production booking system. Test policies and guest flows before putting real customer information into it.

## 4. Suggested first test

1. Open My Photoshoot → enter `DEMO-MOON-07` (browser-only demonstration).
2. Fill Booking Enquiry → generate and copy a message.
3. Visit Wardrobe → select placeholder item → return to Booking.
4. Configure Supabase → create an event in Studio → open it with its themed code on another device → leave feedback → confirm → download ICS.

## 5. Files

- `index.html`, `style.css` (base) + `theme.css` (visual design), `app.js`, `config.js`: frontend.
- `intro.js` (home opening animation), `motion.js` (scroll animations): GSAP 3.12.5 + ScrollTrigger from cdnjs; skipped when the visitor prefers reduced motion.
- When you change CSS/JS, bump the `?v=` number on its `<link>`/`<script>` in `index.html` so browsers fetch the new file.
- `data/*.json`: GitHub-managed public content.
- `supabase/schema.sql`: SQL tables and Row Level Security.
- `supabase/functions/shoot-access/index.ts`: guest code access and authenticated admin event writes.

## Wardrobe import (服装道具整理)

- Done with the Claude Code skill `xixi-wardrobe-import` (`~/.claude/skills/xixi-wardrobe-import`): reads item names from shopping-app order screenshots (PNG), pairs them with product photos (JPG) by content, compresses photos to `assets/wardrobe/<id>/product-N.webp`, writes `data/items.json`, then moves the used originals to the Trash.
- Item fields: `id, name(_en), category (服装/道具), subcategory(_en) (second-level filter), type(_en), color(_en), size(_en), description(_en), suitable_for[], image, images[], look, shots[], platform, available`.
- `shots[]` is reserved for photos later taken with the item (first one shows in the 效果 slot; all show in the detail view).

## Portfolio watermark

Published portfolio photos carry their photographer's watermark: a faint tiled name (the bottom-right "<name> 摄" signature is switched off: `SIGN = False` in tools/watermark.py). Photographers are defined in `data/site.json` → `photographers` (`id`, `mark` = watermark/label text, `color`). Each album sets `"by": "<id>"`; a single photo can override it with `"photo_by": {"<asset path>": "<id>"}`. The same fields drive the photographer chips and the 作品集 photographer filter. Unwatermarked originals live in `originals/portfolio/<album>/<NN>.<ext>` (gitignored, never pushed) and are the source of truth.

- Rebuild all: `python3 tools/watermark.py`
- Rebuild one album: `python3 tools/watermark.py --only cafe-01`
- Add new photos: `python3 tools/watermark.py --import <folder> --album <album-id>` (numbers continue from the album's last NN), then list the new `assets/portfolio/<album>/<NN>.webp` paths in `data/albums.json`.

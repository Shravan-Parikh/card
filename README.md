# Supremo

A metal NFC card, in your own design, that opens a living profile page. Tap the card (or scan the QR on its back), and the owner's page opens in the visitor's browser: photo, bio, socials, products, videos, gallery, files, buttons, a **Save contact** button (vCard) and **Connect** (lead capture). The owner edits it whenever they like; the card only stores a link, so it never needs rewriting.

```
Card/
├── backend/          Node + Express API (Firebase Auth, Firestore, Storage over REST)
├── frontend/         Next.js 14 (App Router) + TypeScript + Tailwind
├── brand/            Logo, wordmark and icon as SVG, in black and silver
├── firestore.rules   card_* rules to ADD to the shared project's ruleset
└── storage.rules     card/ rules to ADD to the shared bucket's ruleset
```

Same stack and Firebase project as CS Dashboard (`thrift-store-16ada`). Everything Supremo stores is prefixed `card_` (Firestore) or lives under `card/` (Storage), so the other apps' data is never touched.

## Features

| Area | What it does |
| --- | --- |
| Site `/`, `/about` | Marketing pages. The page wears whichever finish the card doesn't |
| Card designer `/design` | 566 designs on a live 3D card, all changeable: words, 33 layouts, 26 typefaces, about 95 patterns, logo upload or emblem, QR style and place, 8 metals. No sign-in; kept in the browser, then carried into the account. `/design?d=<id>` opens a design |
| Ordering `/order`, `/orders` | Proof check, address, then an order the customer can follow. Payment is the one missing piece, see below |
| Shop `/admin` | Every order: print file, chip link, address, and status from paid to delivered |
| Public page `/{handle}` | Server-rendered profile, themed; Save contact (vCard with photo), Connect sheet, share button |
| Ten sections | About, Banner, Social links (18 networks), Products, Videos, Photo gallery, Links & files (PDF upload), Card buttons, Lead capture, Contact |
| Layouts | Stacked, slider, or 2/3/4 grid per section; drag to reorder; toggle on/off |
| Design | 8 presets, custom hex on every colour, 6 fonts, 3 button shapes |
| Card | The same designer against the owner's real link, saved as `card` on the account (owner-only) |
| Link & QR | NFC link (`?src=nfc`), QR PNG/SVG (`?src=qr`), change handle (earlier ones keep working, as they may be printed), publish/hide |
| Leads | Inbox of Connect submissions, CSV export, delete |
| Insights | Views, clicks, contact saves, leads; per-day chart; NFC vs QR vs link; top links |
| Demo | `/demo` is a built-in sample profile (no sign-in, nothing stored) |

## One-time Firebase setup

Both rulesets are **project-wide**, and publishing replaces the whole thing. Don't paste either file in as-is.

1. **Firestore**: Firebase Console → Firestore → Rules. Add only the `card_*` block from `firestore.rules` next to the existing rules, then Publish.
2. **Storage**: Firebase Console → Storage → Rules. Add only the `match /card/{uid}/{file}` block from `storage.rules`, then Publish.
3. **Auth**: Email/Password is already enabled (CS Dashboard uses it).

## Run locally

```bash
cd backend && cp .env.example .env && npm install && npm run dev     # :4000
cd frontend && cp .env.local.example .env.local && npm install && npm run dev   # :3000
```

Open http://localhost:3000, create an account, and edit your page at `/dashboard`.

## Demo account

`backend/scripts/seed-demo.js` creates a real account in Firebase with a fully filled-in page (all ten sections, photos uploaded to Storage) plus sample leads and analytics, so every screen has something to show.

```bash
cd backend && npm run seed:demo
```

It reads `DEMO_EMAIL`, `DEMO_PASSWORD` and `DEMO_HANDLE` (default `aarav-mehta`) from `backend/.env`, and is safe to re-run. Then set `NEXT_PUBLIC_DEMO_HANDLE=aarav-mehta` in `frontend/.env.local` so the landing page shows it. The rules above must be published first.

## Writing the NFC card

In the dashboard, open **Link & QR** and copy the "Write this to the NFC chip" link (`https://<site>/<handle>?src=nfc`). Write it as a URL record with any NFC writer app (for example NFC Tools) onto an NTAG213/215/216 card. Set `NEXT_PUBLIC_SITE_URL` to the deployed domain before writing real cards.

## Deploy

Both run on Cloud Run in `thrift-store-16ada`, region `asia-south1` (same as the JV app):

| Service | URL |
| --- | --- |
| `card-web` | https://card-web-185566486197.asia-south1.run.app |
| `card-api` | https://card-api-185566486197.asia-south1.run.app |

```bash
# API — env: FIREBASE_API_KEY, FIREBASE_PROJECT_ID, FIREBASE_STORAGE_BUCKET, CORS_ORIGIN,
#            and for orders: ADMIN_UIDS, CARD_PRICE, SITE_URL (see .env.example)
cd backend && gcloud run deploy card-api --source . --region asia-south1 --allow-unauthenticated

# Site — NEXT_PUBLIC_* are baked in at build time from frontend/.env.production
cd frontend && gcloud run deploy card-web --source . --region asia-south1 --allow-unauthenticated
```

`CORS_ORIGIN` on `card-api` must list the site's origin. If you add a custom domain, add it there and update `NEXT_PUBLIC_SITE_URL` in `.env.production` (that is the link written to NFC cards).

## Card designs

Everything is in `frontend/lib/card/`, drawn as outlines in millimetres from one source, so the 3D card, the thumbnails and the print file can't disagree.

| File | What's in it |
| --- | --- |
| `designs.ts` | The catalogue. Add a line to add a design |
| `art.ts` | Patterns |
| `layouts.ts` | Where the words go |
| `lettering.ts` | Typefaces (`public/fonts`, open licences) turned into outlines |
| `compose.ts` | Puts a face together. Artwork is cleared from around words and the QR code |
| `logo.ts` | Traces an uploaded logo |
| `print.ts` | The PDF and SVG for the printer |

Words that don't fit a layout move to the back, and the designer says so. A QR code that phones would struggle with (on graphite, or with a logo inside) always gets a solid panel. Only Latin letters can be engraved so far.

## Orders and the print file

`awaiting_payment → paid → printing → shipped → delivered`, or `cancelled`.

When someone places an order, the API freezes the design and link into `card_orders`, has the website draw the PDF (`/print`), and keeps it beside the order. On `/admin`, open the order and download it:

- Pages 1 and 2: front and back at 85.6 × 54 mm with 2 mm bleed, trim box and crop marks. Solid black is where colour or the laser goes; white is bare metal. All text is outlined.
- Page 3: metal, colour, quantity, size, and the links for the chip and the QR.
- An SVG of each side is there too, for laser engravers.

Orders are written with the API's own Google identity, so a customer can't edit one or mark it paid. On Cloud Run that needs no key. To try ordering on your own machine, start the API with `GOOGLE_ACCESS_TOKEN=$(gcloud auth print-access-token)`, but note that this writes to the real database.

To open `/admin`, put your account id in `ADMIN_UIDS`. The page shows you your id if you're not on the list.

### Adding payment

Only `backend/src/payments.js` changes; its header has the steps. Set `CARD_PRICE`, return the provider's payment link from `startPayment()`, and check its webhook in `readPayment()`. Orders, amounts, "paid" and the print file already work around it. Until then, `/admin` has a **Mark as paid** button for money received by UPI or bank transfer.

## Keeping taps fast

The database is in the US, so asking it takes one to two seconds. A tap doesn't: the API keeps pages in memory (`pages.js`) and loads them all when it starts, the site keeps the finished page, and both refresh in the background. Saving updates them at once. Photos on the first screen come from the site itself (`/media`).

What's left is a server that has gone to sleep. Call `/awake` every five minutes (Cloud Scheduler), or set `--min-instances 1` on both services.

## Data model

| Collection | Key | Who can read / write |
| --- | --- | --- |
| `card_users/{uid}` | account, `card` design, earlier handles | owner |
| `card_slugs/{handle}` | `{ uid }` | anyone reads; owner claims/releases |
| `card_profiles/{uid}` | the page | public when `published`; owner writes |
| `card_leads/{id}` | Connect submissions | anyone creates; owner reads/deletes |
| `card_events/{id}` | view / click / save / lead | anyone creates; owner reads |
| `card_orders/{number}` | order, frozen design, address, payment | the API only; no rule, so everyone else is refused |
| `card_order_files/{number}` | print file (PDF) | the API only. Not in Storage, because this project's bucket is publicly readable |
| Storage `card/{uid}/*` | images, PDFs | public read; owner uploads (≤10 MB, image/PDF) |

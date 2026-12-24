# চন্দ্রাবতী — সদস্য ও অ্যালামনাই ডিরেক্টরি

ঢাকা বিশ্ববিদ্যালয়স্থ কিশোরগঞ্জ সদর উপজেলা হতে আগত শিক্ষার্থীদের সংগঠন **চন্দ্রাবতী**-র জন্য তৈরি একটি সহজ, নিরাপদ, ছবি-বিহীন এবং প্রোডাকশন-রেডি বাংলা সদস্য ও অ্যালামনাই ডিরেক্টরি ওয়েব অ্যাপ।

## মূল বৈশিষ্ট্য
- **ছবি-বিহীন ও দ্রুত UI:** কোনো ইমেজ ফাইল নেই; শুধু ইনিশিয়াল মনোগ্রাম অ্যাভাটার ও রঙিন রক্তের গ্রুপ ব্যাজ (`Hind Siliguri` / `Noto Sans Bengali` ফন্ট)।
- **মাত্র ২টি ফ্রি প্ল্যাটফর্ম:**
  1. **GitHub + GitHub Pages** — শুধু `site/` ফোল্ডার ডিপ্লয় হয়।
  2. **Supabase** — PostgreSQL ডেটাবেস + Supabase Auth অ্যাডমিন লগইন।
- **কোনো বিল্ড স্টেপ নেই:** `site/` ফোল্ডারে পিওর HTML, CSS ও Vanilla JavaScript।
- **কঠোর ফোন নাম্বার সুরক্ষা:** পাবলিক সাইটে কোনো ফোন নাম্বার, `pending` বা `rejected` রেকর্ড আসে না। পাবলিক সাইট শুধু `public_members` ভিউ (৭টি কলাম) পড়ে।
- **সুরক্ষিত অ্যাডমিন প্যানেল (`site/admin.html`):** Supabase Auth + `admin_users` যাচাই, সম্পূর্ণ CRUD, Bulk ডিপার্টমেন্ট ফিক্স টুল, Copy/Call/SMS/WhatsApp বাটন, Bulk Phone Copy (কমা ও নতুন লাইন) এবং Excel-বান্ধব UTF-8 BOM CSV Export।

## ফোল্ডার পরিচিতি
| ফোল্ডার/ফাইল | কাজ | GitHub-এ যাবে? |
|---|---|---|
| `site/` | একমাত্র পাবলিক ওয়েব অ্যাপ (`index.html`, `admin.html`, `style.css`, `app.js`, `admin.js`, `config.js`) | হ্যাঁ (শুধু এটিই ডিপ্লয় হয়) |
| `supabase/schema.sql` | ডেটাবেস টেবিল, RLS, `public_members` ভিউ ও `is_admin()` | হ্যাঁ |
| `.github/workflows/deploy-pages.yml` | GitHub Pages অটো-ডিপ্লয় ও সিকিউরিটি গার্ড | হ্যাঁ |
| `README.md`, `HANDOVER.md` | মানুষের জন্য সহজ বাংলা নির্দেশিকা | হ্যাঁ |
| `private_import/` | `cleaned_members.csv` (UTF-8 BOM) ও `seed_members.sql` | **না (`.gitignore`-এ ব্লক)** |
| `DEPARTMENT_CHECK.md` | অস্পষ্ট/সংক্ষিপ্ত/কাটা ডেটা ও ডুপ্লিকেট চেকলিস্ট | **না (`.gitignore`-এ ব্লক)** |
| `dev_tools/` | লোকাল লাইভ সার্ভার ও ডেটা ক্লিনিং স্ক্রিপ্ট | **না (`.gitignore`-এ ব্লক)** |
| `ai_handoff/`, `AGENTS.md`, `CLAUDE.md` | মাল্টি-AI হ্যান্ডঅফ ও সেশন লগ | **না (`.gitignore`-এ ব্লক)** |
| মূল PDF/DOCX ও ছবি | আসল কাঁচা ফাইলসমূহ | **না (`.gitignore`-এ ব্লক)** |

## লোকাল লাইভ প্রিভিউ চালানোর নিয়ম
শুধু **Python 3** থাকলেই চলবে (কোনো `pip install` বা `npm` লাগবে না):

```powershell
python dev_tools\live_server.py --host 127.0.0.1 --port 8000
```

তারপর ব্রাউজারে খুলুন:
- **পাবলিক ডিরেক্টরি:** `http://127.0.0.1:8000`
- **অ্যাডমিন প্যানেল:** `http://127.0.0.1:8000/admin.html`
- **লাইভ স্ট্যাটাস বোর্ড:** `http://127.0.0.1:8000/__status`

`site/` ফোল্ডারের যেকোনো HTML, CSS বা JS সেভ করলেই ব্রাউজার স্বয়ংক্রিয়ভাবে রিফ্রেশ হবে (মূল HTML ফাইল না বদলে শুধু মেমোরিতে অটো-রিফ্রেশ স্ক্রিপ্ট ইনজেক্ট করা হয়)।

> **নোট:** `site/config.js`-এ যতক্ষণ `YOUR_SUPABASE_URL` / `YOUR_SUPABASE_ANON_KEY` প্লেসহোল্ডার থাকবে, পাবলিক ডিরেক্টরি ৬টি কাল্পনিক ডেমো এন্ট্রি দেখাবে (কোনো ফোন নাম্বার ছাড়াই)।

## লাইভ করার নির্দেশিকা
ধাপে ধাপে সেটআপ, দৈনন্দিন ব্যবহার, ব্যাকআপ এবং দায়িত্ব হস্তান্তরের পূর্ণাঙ্গ সহজ বাংলা গাইডের জন্য **[HANDOVER.md](HANDOVER.md)** পড়ুন।

## অফলাইন / সেল্ফ-হোস্টেড বাংলা ফন্ট নোট (ঐচ্ছিক)
বর্তমানে `SolaimanLipi` ও `Kalpurush` ফন্ট `fonts.maateen.me` CDN থেকে লোড হয় (ফলব্যাক: Google Fonts `Noto Serif Bengali` / `Noto Sans Bengali`)। কোনো কারণে ভবিষ্যতে CDN ছাড়াও চালাতে চাইলে লাইসেন্সড `SolaimanLipi` ও `Kalpurush`-এর `.woff2` ফাইল `site/assets/fonts/` ফোল্ডারে রেখে `site/style.css`-এ `@font-face` দিয়ে যুক্ত করতে পারবেন (এবং `.gitignore` ওয়ার্কফ্লো `.woff2` ফাইল ব্লক করে না)।

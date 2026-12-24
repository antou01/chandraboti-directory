# HANDOVER.md — সহজ বাংলায় সেটআপ, পরিচালনা ও হস্তান্তর গাইড

এই গাইডটি এমনভাবে লেখা হয়েছে যাতে **যেকোনো নতুন দায়িত্বপ্রাপ্ত** (টেকনিক্যাল অভিজ্ঞতা না থাকলেও) এই ওয়েবসাইটটি চালু, পরিচালনা এবং পরের কমিটির কাছে নিরাপদে হস্তান্তর করতে পারেন।

---

## ১. Supabase সেটআপ (ফ্রি ডেটাবেস ও অ্যাডমিন লগইন)

### ধাপ ১.১: নতুন প্রজেক্ট তৈরি
1. [supabase.com](https://supabase.com)-এ গিয়ে ফ্রি অ্যাকাউন্টে লগইন করুন।
2. **New Project** ক্লিক করুন।
3. প্রজেক্টের নাম দিন (যেমন: `chandraboti-directory`), একটি শক্তিশালী **Database Password** দিয়ে নিরাপদ জায়গায় লিখে রাখুন এবং কাছাকাছি Region (`Singapore`) সিলেক্ট করে তৈরি করুন।

### ধাপ ১.২: ডেটাবেস স্কিমা চালু করা
1. বাম মেনু থেকে **SQL Editor → New Query** খুলুন।
2. এই প্রজেক্টের `supabase/schema.sql` ফাইলের **সম্পূর্ণ লেখা** কপি করে পেস্ট করুন।
3. **Run** বাটনে ক্লিক করুন — `Success` দেখাতে হবে।
   - এতে `members` টেবিল, `admin_users` টেবিল, `public.is_admin()` ফাংশন, কঠোর প্রাইভেসি রুল (RLS) এবং ফোন-বিহীন `public_members` ভিউ তৈরি হবে।

### ধাপ ১.৩: পুরোনো সদস্য ডেটা ইমপোর্ট (ঐচ্ছিক, প্রথমবার)
1. আপনার কম্পিউটারের `private_import/seed_members.sql` ফাইলটি খুলুন *(এই ফাইলটি গোপন — কখনো কাউকে পাবলিকলি শেয়ার বা GitHub-এ আপলোড করবেন না)*।
2. SQL Editor-এ নতুন Query খুলে `seed_members.sql`-এর লেখা পেস্ট করে **Run** করুন।
   - বিকল্পভাবে, Supabase → Table Editor → `members` → Insert → **Import data from CSV** দিয়ে `private_import/cleaned_members.csv` আপলোড করতে পারেন।
3. ডেটা ইমপোর্টের পর `DEPARTMENT_CHECK.md` দেখে অ্যাডমিন প্যানেলে বসে রিভিউ/ডুপ্লিকেট/উপজেলা যাচাই করুন।

### ধাপ ১.৪: পাবলিক সাইনআপ বন্ধ করা (অত্যন্ত জরুরি!)
1. **Authentication → Sign In / Providers** (বা Auth Settings)-এ যান।
2. **"Allow new users to sign up"** অপশনটি **বন্ধ (OFF)** করে Save করুন।
   - এটি বন্ধ করলে বাইরের কেউ নিজে নিজে অ্যাডমিন অ্যাকাউন্ট খোলার চেষ্টা করতে পারবে না।

### ধাপ ১.৫: প্রথম অ্যাডমিন তৈরি করা
1. **Authentication → Users → Add user → Create new user** ক্লিক করুন।
2. আপনার অ্যাডমিন ইমেইল ও একটি শক্তিশালী পাসওয়ার্ড দিন (**Auto Confirm User** টিক দিন)।
3. এরপর **SQL Editor**-এ নিচের SQL-টি ইমেইল বদলে একবার Run করুন:

```sql
INSERT INTO public.admin_users (user_id, email, note)
SELECT id, email, 'Primary Admin'
FROM auth.users
WHERE email = 'your-admin-email@example.com'
ON CONFLICT (user_id) DO NOTHING;
```

> **নিরাপত্তা:** শুধুমাত্র `admin_users` টেবিলে থাকা ইমেইলই `admin.html`-এ লগইন করতে পারবে।

---

## ২. `site/config.js` আপডেট করা

1. Supabase Dashboard → **Project Settings → API** (বা API Keys)-এ যান।
2. কপি করুন:
   - **Project URL** (`https://xxxx.supabase.co`)
   - **anon public** / **publishable** key
3. `site/config.js` খুলে শুধু ওই ২টি মান বসান:
   - `SUPABASE_URL: "https://xxxx.supabase.co"`
   - `SUPABASE_ANON_KEY: "আপনার_anon_public_key"`

> **সতর্কতা:** **`service_role` / `secret` key** কখনোই `config.js` বা GitHub-এ বসাবেন না!

---

## ৩. GitHub ও GitHub Pages ডিপ্লয় (ফ্রি লাইভ লিংক)

1. [github.com](https://github.com)-এ একটি নতুন রিপোজিটরি তৈরি করুন (যেমন: `chandraboti-directory`)।
2. Git পুশ করার আগে **নিশ্চিত করুন** যে `.gitignore` ফাইলটি প্রজেক্ট রুটে আছে, যাতে `raw_data/`, `private_import/`, `cleaned_members.csv`, `DEPARTMENT_CHECK.md`, `ai_handoff/`, `dev_tools/`, `AGENTS.md`, `CLAUDE.md`, `*.pdf`, `*.docx`, `*.jpeg` কখনোই রিপোজিটরিতে না যায়।
   - চেক করার কমান্ড: `git status` — এতে **কোনো PDF, DOCX, JPEG, CSV বা `private_import/` দেখা যাবে না**।
3. `main` ব্রাঞ্চে কোড পুশ করুন।
4. GitHub রিপোজিটরির **Settings → Pages → Build and deployment → Source**-এ গিয়ে **GitHub Actions** সিলেক্ট করুন।
5. এরপর **Actions** ট্যাবে `Deploy site to GitHub Pages` ওয়ার্কফ্লো সফল হলেই আপনার ফ্রি লাইভ লিংক চালু হয়ে যাবে:
   - `https://<github-username>.github.io/<repo-name>/`
   - অ্যাডমিন প্যানেল: `https://<github-username>.github.io/<repo-name>/admin.html`

> ওয়ার্কফ্লোটি নিজেই যাচাই করবে যাতে `site/`-এর ভেতর কোনো গোপন ফাইল, ছবি বা `service_role` না থাকে — এবং **শুধুমাত্র `site/` ফোল্ডারই** ডিপ্লয় করবে।

---

## ৪. দৈনন্দিন অ্যাডমিন কাজ (`admin.html`)

- **নতুন আবেদন যাচাই:** ফিল্টার থেকে `স্ট্যাটাস: Pending` সিলেক্ট করুন → তথ্য দেখে **Approve** বা **Reject** ক্লিক করুন (প্রয়োজনে আগে **এডিট** করুন)।
- **নতুন সদস্য যোগ / ডিলিট:** `+ নতুন সদস্য যোগ` দিয়ে সরাসরি যোগ করতে পারবেন। **Delete** ক্লিক করলে নিশ্চিতকরণ মডাল আসবে।
- **Bulk ডিপার্টমেন্ট ফিক্স টুল:**
  1. `সংক্ষিপ্ত কোড (short)` অথবা `ডিপার্টমেন্ট নাম (full)` নির্বাচন করুন।
  2. তালিকা থেকে সংক্ষিপ্ত/কাটা মানটি (যেমন: `THM` বা `Soil, Water and Environm`) সিলেক্ট করুন।
  3. `নতুন পূর্ণরূপ` ঘরে সঠিক পূর্ণ নাম লিখুন।
  4. **"এক ক্লিকে আপডেট"** চাপুন — সব ম্যাচিং রো একসাথে আপডেট হবে এবং `needs_review = false` হয়ে যাবে!
- **কল, SMS ও WhatsApp:** অ্যাডমিন টেবিলে প্রতিটি বৈধ ফোন নাম্বারের পাশে `Copy`, `Call`, `SMS` ও `WhatsApp` বাটন আছে।
- **Bulk Copy Phone Numbers:** সেশন/হল/রক্তের গ্রুপ ফিল্টার করে **`Bulk Copy ফোন (কমা)`** বা **`Bulk Copy ফোন (নতুন লাইন)`** ক্লিক করুন (ডুপ্লিকেট বাদে সব বৈধ নাম্বার কপি হবে)।
- **CSV ব্যাকআপ (মাসে অন্তত একবার করুন!):** **`Excel-এ শুরুর 0 ধরে রাখো`** টিক রেখে **`Export CSV (ফোনসহ)`** ক্লিক করুন। ফাইলটি UTF-8 BOM ফরম্যাটে ডাউনলোড হবে, তাই বাংলা ও শুরুর `0` Excel-এ ঠিক থাকবে। ব্যাকআপ ফাইলটি নিরাপদ Google Drive-এ রাখুন।

---

## ৫. Supabase ফ্রি প্রজেক্ট Pause হলে কী করবেন?

Supabase ফ্রি প্ল্যানে টানা **৭ দিন** কোনো অ্যাক্টিভিটি না থাকলে প্রজেক্টটি **Paused** হয়ে যেতে পারে (কোনো ডেটা হারায় না!)।
1. Supabase Dashboard-এ লগইন করুন।
2. Paused প্রজেক্টটিতে ক্লিক করুন।
3. **Restore project** বাটনে ক্লিক করে ২–৩ মিনিট অপেক্ষা করুন।
4. প্রজেক্ট **Active** হলেই ওয়েবসাইট আগের মতো চলতে শুরু করবে।

---

## ৬. GitHub + Supabase ট্রান্সফার চেকলিস্ট (নতুন কমিটির কাছে হস্তান্তর)

- [ ] **সর্বশেষ ব্যাকআপ:** অ্যাডমিন প্যানেল থেকে `Export CSV (ফোনসহ)` নিয়ে সংরক্ষণ করা হয়েছে।
- [ ] **GitHub হস্তান্তর:** রিপোজিটরি **Settings → General → Transfer ownership** দিয়ে নতুন সংগঠনের/কমিটির GitHub অ্যাকাউন্টে দিন (অথবা নতুন Admin Collaborator যুক্ত করে পুরোনো অ্যাক্সেস রিভোক করুন)।
- [ ] **Supabase নতুন অ্যাডমিন:** `Authentication → Users` থেকে নতুন দায়িত্বপ্রাপ্তের ইমেইল তৈরি করুন এবং `public.admin_users` টেবিলে যুক্ত করুন।
- [ ] **Supabase প্রজেক্ট হস্তান্তর:** Organization Settings → Team থেকে নতুন দায়িত্বপ্রাপ্তকে **Owner** বানান।
- [ ] **পুরোনো অ্যাক্সেস অপসারণ:** নতুন অ্যাডমিন সফলভাবে লগইন ও টেস্ট করার পর পুরোনো দায়িত্বপ্রাপ্তের অ্যাকাউন্ট `admin_users` ও `auth.users` থেকে সরান।
- [ ] **প্রাইভেট ফাইল:** মূল `raw_data` ও `private_import/` ফোল্ডার শুধু নিরাপদ ব্যক্তিগত মাধ্যমে (এনক্রিপ্টেড/অফিশিয়াল ড্রাইভ) হস্তান্তর করুন।

---

## ৭. কাস্টম ডোমেইন যুক্ত করার নির্দেশনা (ঐচ্ছিক)

নিজস্ব ডোমেইন (যেমন: `chandraboti.org`) থাকলে:
1. GitHub রিপোজিটরির **Settings → Pages → Custom domain**-এ ডোমেইনটি লিখে Save করুন।
2. ডোমেইন প্রোভাইডারের DNS সেটিংসে নিচের রেকর্ডগুলো বসান:
   - `A` রেকর্ড (`@`): `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - `CNAME` রেকর্ড (`www`): `<github-username>.github.io`
3. DNS আপডেট হলে GitHub Pages সেটিংসে **Enforce HTTPS** চালু করুন।

---

## ৮. সাধারণ সমস্যা ও সমাধান

- **পাবলিক সাইটে শুধু ৬টি ডেমো কার্ড দেখাচ্ছে:** `site/config.js`-এ এখনো প্লেসহোল্ডার আছে অথবা Supabase প্রজেক্ট Paused।
- **অ্যাডমিন প্যানেলে "অনুমোদিত অ্যাডমিন নয়" বলছে:** ইউজারটি `auth.users`-এ থাকলেও `public.admin_users` টেবিলে তার `user_id` যুক্ত করা হয়নি।
- **পাবলিক ফর্মে জমা দেওয়া সদস্য দেখাচ্ছে না:** এটি স্বাভাবিক! নিরাপত্তার জন্য সব নতুন ফর্ম `Pending` অবস্থায় থাকে; অ্যাডমিন `Approve` করলেই পাবলিক সাইটে দেখাবে।

---

## ৯. অফলাইন ফন্ট নোট (`SolaimanLipi` ও `Kalpurush`)
সাইটটি বর্তমানে ইংরেজি অক্ষর ও সংখ্যার জন্য `Times New Roman` এবং বাংলার জন্য `fonts.maateen.me` CDN থেকে `SolaimanLipi` / `Kalpurush` ব্যবহার করে (CDN বন্ধ থাকলে Google Fonts-এর `Noto Serif Bengali` / `Noto Sans Bengali` স্বয়ংক্রিয়ভাবে ফলব্যাক হিসেবে কাজ করে)। ভবিষ্যতে পুরোপুরি CDN-মুক্ত রাখতে চাইলে বৈধ/লাইসেন্সড `SolaimanLipi` ও `Kalpurush`-এর `.woff2` ফাইল `site/assets/fonts/` ফোল্ডারে রেখে `site/style.css`-এর শুরুতে `@font-face` যুক্ত করুন।

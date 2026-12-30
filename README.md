# Nova Typing — Apni Website (Standalone)

**Type Faster. Qualify Sooner.** Free typing practice for BSF HCM, CRPF HCM, CISF, ITBP, SSB,
Delhi Police, SSC CGL/CHSL, DSSSB and other typing exams.
Developer: **MrHCM (DAWAR MASOOD)**
Live website: **https://nova-typing.vercel.app** (v1.8.2)

Ye Nova Typing ka standalone website version hai — Muse wali patti nahi, apna link,
Google search mein aane ke liye ready. Sab kuch free hai, koi test locked nahi.

## Accounts / Live setup

- **Live website:** https://nova-typing.vercel.app
- **GitHub:** `novatyping` — repository `novatyping/nova-typing`
  (https://github.com/novatyping/nova-typing), website ki saari files yahin hain.
- **Vercel:** `novatyping` account (GitHub se login), project `nova-typing`,
  Hobby/free plan. GitHub repository se connected hai — GitHub par file update
  hote hi Vercel khud website dobara deploy kar deta hai, naya link nahi banta.
- **Supabase:** project **Nova Typing**, Mumbai region (ap-south-1), free plan.
  Cloud login, profiles/attempts, notices aur real Live Rooms isi se chalte hain.
  `js/config.js` mein Project URL + anon public key lagi hai (service-role key kabhi nahi).

---

## Website mein kya kya hai

- **Exam Folders** — har exam ka apna folder emblem badge ke saath (BSF, CRPF, CISF, ITBP, SSB,
  Delhi Police, SSC CGL/CHSL, DSSSB, UPSSSC, KVS & NVS, Haryana High Court, BSF Hindi, 🔥 Extra Tough).
  Har folder mein **do sections**: (1) **Daily Passages** — koi bhi date + Easy/Medium/Hard choose karke
  type ya PDF, har exam ka daily matter doosre exam se alag aur har date par naya; (2) **Pre-existing Tests**
  TEST-1..50, phir **Load More** se unlimited tests, sab free. Har exam ki apni signature lines har passage
  mein hoti hain, is liye kisi do exam ke PDF kabhi match nahi hote. **Print All Tests PDF** — AR Typing Platform style bundle:
  cover page + Passage Index + har passage bordered serif page par, har line ke end par
  cumulative character count, footer mein page number.
- **Simple one-box typing screen** — sahi word hara, galat laal, wahin par. Koi alag writing bar nahi.
  Screen-to-Screen aur **Page-to-Screen** (print karke type karo, asal exam jaisa) dono mode.
- **Exact exam scoring** — BSF formula (1 word = 5 key depressions, English 35 WPM = 10,500 KDPH,
  Hindi 30 WPM = 9,000 KDPH, 5% mistakes free, phir −10 words per excess mistake).
  BSF: cascading OFF + backspace OFF (locked). CRPF: cascading ON + backspace OFF (locked).
- **RWA-style Detailed Result** — Qualified banner, passage progress, Test Information,
  Keystroke Analysis, Speed & Status, Detailed Comparison (hare/laal/jamuni/narangi rang),
  9 qisam ki galtiyon ki table, Score Calculation, Punctuation Detail, Check My Rank, Result PDF.
- **Login-first** — bina signup/login app nahi khulti; login ke baad saare features free open hote hain
  (guest/demo mode nahi hai, taake students ko 100% accurate professional tool par poora bharosa ho).
  Profile mein photo, streak, speed graph, badges.
- **Forgot Password** — login screen par "Forgot password?" link hai. Supabase ab connected hai:
  student apna registered email daalta hai, us email par **password reset link** jata hai, link khol kar
  naya password set hota hai, phir naye password se login. Website live hone par Supabase Auth
  URL Configuration mein asal website URL/redirect add karna baaki hai (neeche dekhein).
- **Daily Passages** — date pehle choose karo (Today/Yesterday/koi date), phir Easy/Medium/Hard, har level 4 passages,
  white A4 PDF download. Har student ko usi date ke same passages milte hain, automatic.
- **Home alag, Profile alag** — Home par sirf student ka naam + Profile entry; My Typing Progress,
  Daily Practice Coach, streak, chasing target, My Results aur (owner ke liye) Notice Control sab Profile mein.
- **🔊 Test Audio (On/Off)** — test setup screen aur typing screen dono par saaf
  **Test Audio: ON/OFF** button hai. ON ho to poore test (exam/daily/live race)
  ke saath background exam-hall typing sound chalta hai — aas paas candidates ke
  keyboard ki awaaz, asal exam jaisa mahaul. Koi audio file nahi, sound browser
  khud banata hai (WebAudio); choice yaad rehti hai, test ke beech mein bhi
  on/off ho sakta hai. Header wala 🔊 bhi yahi setting hai.
- **Landscape Full Screen** — mobile typing (exam/daily/live race/practice/game) par button dabane se
  poori wide screen, jahan browser ijazat de wahan auto-rotate, warna rotate hint.
- **Live Room (compact)** — sirf do options: **Join Room** / **Create Room**, ek waqt mein ek hi form.
  Create form mein saare options: own/daily/library matter, BSF/CRPF/Super Strict/Friendly presets,
  duration, rebate %, cascading, backspace, page/screen mode, qualifying WPM + accuracy.
  Phir waiting chat, instructions, 1-minute countdown, race, leaderboard podium, result PDF.
- **Steno Studio** — 80/100/120 WPM dictation natural voice mein (voice choose + preview), transcription Match Code check.
- **Match Code, Speed Lab (15–120s) + weak-key heatmap, Lessons, Hindi Typing, Self Test.**
- **💥 Nova Word Blaster game** — girte hue words type karke blast karo; Easy/Normal/Hard, levels,
  👑 BOSS words (2 hits), ⭐ gold / ❤️ life / ❄️ freeze power words, combo, particles aur sound.
- **Notice Board (owner-only)** — sirf owner account **dawershah229@gmail.com** apni Profile ke
  **Notice Control** se notice post/edit/delete kar sakta hai; students ko sirf current notice dikhta hai
  (Home + Notice Board par). Supabase RLS bhi yahi rok lagati hai (neeche schema note dekhein).
- **Developer area (PIN)** — maintenance mode, analytics (kitne users, kitne attempts, aaj kitne active).
- **Animated 3D logo splash screen** — app khulte hi mobile boot logo ki tarah Nova Typing logo
  glow/shine ke saath aata hai, site load hote hi smooth fade out ho jata hai.
- Vibrant 3D animated design, har page par fixed **Back button**, mobile responsive,
  installable (Chrome → Add to Home screen), offline bhi chalti hai pehli baar khulne ke baad.

---

## Deploy / Update kaise hota hai

Website **live hai: https://nova-typing.vercel.app** — GitHub repository
`novatyping/nova-typing` se Vercel par deploy hoti hai (free Hobby plan).

**Update process (har naye version par):**
1. Muse updated files tayyar karke dega (zip ya sirf badli hui files ki list).
2. Badli hui files GitHub repository `novatyping/nova-typing` mein upload karein
   (github.com → repository → "Add file" → "Upload files", drag-drop; folder wali
   files usi folder mein upload karein, jaise `js/config.js` → `js` folder).
3. Commit karte hi Vercel **khud auto-deploy** kar dega — 1 minute ke andar
   https://nova-typing.vercel.app par naya version live ho jayega. Naya link nahi
   banana, students ko wahi link par update milega.
4. Har update par version number badhta hai (header mein dikhta hai, abhi v1.8.2)
   aur service-worker cache bhi bump hota hai, taake students ko purana version na dikhe.

### Apna domain lagana (jab chaaho)

1. Domain khareedein (jaise `novatyping.in`) — takreeban ₹500–800/saal, aap ke naam par.
   Cloudflare Registrar / Porkbun / GoDaddy se mil jata hai.
2. Vercel project → **Settings → Domains** → apna domain add karein.
3. Jahan se domain liya hai wahan Vercel ke bataye hue DNS records daal dein.
4. `js/config.js` (siteUrl), `index.html` (canonical/OG/JSON-LD), `robots.txt`
   aur `sitemap.xml` mein `nova-typing.vercel.app` ko apne asal domain se badal dein,
   aur Supabase Auth URL Configuration bhi naye domain se update karein.
5. Google par laane ke liye [Google Search Console](https://search.google.com/search-console)
   mein website add karke sitemap submit kar dein.

---

## Cloud Login + Real Live Rooms (Supabase connected)

Website ab live Supabase project **Nova Typing** (Mumbai region) se connected hai.
`js/config.js` mein Project URL aur legacy **anon public key** lagi hui hai, is liye
cloud login, cloud profile/attempts, notices aur real Live Rooms ke liye code ready hai.
Confirm-email OFF hai, taake student signup karte hi bina email confirmation ke turant
login ho jaye. Database schema `supabase/schema.sql` mein hai aur Row Level Security on hai.

**Zaroori step — Auth URL Configuration (live URL ke saath):**
Forgot-password email ka link website par wapas laane ke liye Supabase dashboard mein
**Authentication → URL Configuration** kholein aur:
1. **Site URL:** `https://nova-typing.vercel.app`
2. **Redirect URLs** mein ye add karein:
   - `https://nova-typing.vercel.app/#/reset-password`
   - `http://localhost:8080/#/reset-password` (sirf apne computer par test ke liye)

Is ke baghair reset email ka link website par sahi jagah wapas nahi aayega. Email ka text
badalna ho to **Authentication → Email Templates → Reset Password** mein badal sakte hain.

> ⚠️ Anon key website mein rakhna safe hai (Row Level Security on hai).
> **Service-role key kabhi website ya kisi ko mat dein.**

Free limits (shuruaat ke liye kaafi): Vercel/Cloudflare free hosting, Supabase free
(50,000 monthly users tak auth, 500 MB database). Jab traffic bahut badh jaye tab chhota paid plan soch sakte hain.

---

## Developer area

Website ke footer mein **Developer** link hai. Pehli baar apna PIN banayein (sirf aap ko pata ho).
Wahan se: maintenance mode on/off aur analytics (registered users, total attempts,
aaj ke active students). Notice Board ka control Developer area mein nahi hai — woh sirf
owner account ki Profile mein hai (Notice Control).

## Files

```
index.html            — main page (SEO meta, Open Graph, structured data)
css/styles.css        — vibrant 3D animated design
js/config.js          — site settings + Supabase keys yahan
js/data.js            — exams, passages, daily generation
js/scoring.js         — exact scoring engine (BSF formula, cascading, mistake types)
js/pdf.js             — AR Typing Platform style bordered serif PDF generator (cover/index/passages)
js/store.js           — login/profile/history (local + Supabase)
js/app.js             — saari screens
supabase/schema.sql   — cloud database setup
tests/scoring.test.js — scoring ke unit tests (node tests/scoring.test.js)
manifest.webmanifest + sw.js — installable + offline
robots.txt + sitemap.xml — Google ke liye
vercel.json / netlify.toml — hosting settings
```

## Local test (computer par)

```bash
cd nova-typing-website
python3 -m http.server 8080
# browser mein http://localhost:8080 kholein
node tests/scoring.test.js   # scoring tests
```

---

## Updates kaise chalenge (site live hone ke baad)

**Roz ke passages/news — automatic, kuch upload nahi karna:**
- **Daily Passages** date se khud bante hain (date-seeded code): har subah nayi date par
  Easy/Medium/Hard ke 4-4 naye passages automatic aa jate hain, har student ko usi date
  ke same passages milte hain. Muse ko ya aap ko roz kuch upload nahi karna.
- **Daily News** bhi date se automatic rotate hota hai — har din 3 news passages,
  sab students ke liye same, bina kisi manual kaam ke.
- Streak, chasing target, Daily Practice Coach — ye bhi date se khud chalte hain.

**Feature updates (naya feature / design change):**
1. Muse nayi updated files tayyar karke dega (zip ya sirf badli hui files ki list).
2. Badli hui files GitHub repository `novatyping/nova-typing` mein upload kar dein
   (drag-drop, folder structure waise hi rakhein).
3. Vercel GitHub se connected hai, to commit hote hi website **khud auto-deploy**
   ho jayegi — naya link nahi banana, students ko https://nova-typing.vercel.app
   par hi naya version milega.
4. Har update par version number badhta hai (header mein dikhta hai, abhi v1.8.2),
   aur service worker cache bhi bump hota hai taake students ko purana version na dikhe.

**Notice Board (v1.8.0):**
- Sirf owner account **dawershah229@gmail.com** se login karke Profile → **Notice Control**
  se notice post/edit/delete hoga; current notice sab students ko dikhega.
- **Zaroori ek baar:** Supabase dashboard → SQL Editor mein updated `supabase/schema.sql`
  poori file dobara Run karein, taake notices ki owner-only RLS policies lag jayein
  (file idempotent hai, data delete nahi hota). Is ke baghair purani policy par koi bhi
  logged-in student notice insert kar sakta hai, aur edit/delete kaam nahi karega.
- Maintenance mode Developer area (PIN) se on/off hota hai.

**Short mein:** roz ka content (passages/news) site khud banati hai; bade feature
updates Muse tayyar karega, aap sirf GitHub par upload karenge, baaki auto-deploy.

## v1.8.0 (30 Dec 2026) — Space v15.0 ke barabar

Owner Notice Board (Profile se, sirf dawershah229@gmail.com), Nova Word Blaster game,
compact Live Room (Join/Create), Landscape Full Screen button, Home/Profile alag,
har exam folder mein Daily Passages + Pre-existing Tests (Load More unlimited) aur
har exam ka alag signature matter. Service-worker cache: `nova-typing-v1.8.0`.

## v1.8.1 (30 Dec 2026) — Live Room join fix

Room create karne ke baad dost join nahi kar pa rahe thay ("wrong code"):
room database mein save hue baghair hi host ko code dikh jata tha. Ab room
Supabase mein confirm save hone ke baad hi waiting room khulta hai, invite
link mein code hota hai (`#/live/NOVA-123456`, login ke baad seedha join),
code kisi bhi shape mein likho (chhota, bina dash, sirf digits, poora link)
chalega, host ke rules/matter/instructions/start sab guest ko sync hote
hain, aur participants + leaderboard results database se sync hote hain.
Service-worker cache: `nova-typing-v1.8.1`.

**Zaroori ek baar:** Supabase dashboard → SQL Editor mein updated
`supabase/schema.sql` poori file dobara Run karein (idempotent hai, data
delete nahi hota). Is se rooms ke naye columns, `room_participants` table,
sahi RLS policies aur table grants lag jayenge. Schema Run kiye baghair bhi
room create/join chalega, lekin rules/participants sync pura nahi hoga.

## v1.8.2 (30 Dec 2026) — Test Audio wapas

Owner ne bataya ke 10-minute wala background audio (test ke saath chalne
wala, On/Off option ke saath) kahin dikh nahi raha. Website version mein
woh sirf header ke chhote 🔊 key-click icon tak reh gaya tha. Ab test
setup screen aur typing screen dono par saaf **🔊 Test Audio: ON/OFF**
toggle hai; ON ho to poore test ke saath generated exam-hall keyboard
ambience chalta hai (koi external audio file nahi), beech test mein bhi
on/off hota hai, aur choice yaad rehti hai. Service-worker cache:
`nova-typing-v1.8.2`.

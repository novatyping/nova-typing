# Nova Typing — Apni Website (Standalone)

**Type Faster. Qualify Sooner.** Free typing practice for BSF HCM, CRPF HCM, CISF, ITBP, SSB,
Delhi Police, SSC CGL/CHSL, DSSSB and other typing exams.
Developer: **MrHCM (DAWAR MASOOD)**

Ye Nova Typing ka standalone website version hai — Muse wali patti nahi, apna link,
Google search mein aane ke liye ready. Sab kuch free hai, koi test locked nahi.

---

## Website mein kya kya hai

- **Exam Folders** — har exam ka apna folder emblem badge ke saath (BSF, CRPF, CISF, ITBP, SSB,
  Delhi Police, SSC CGL/CHSL, DSSSB, UPSSSC, KVS & NVS, Haryana High Court, BSF Hindi, 🔥 Extra Tough),
  numbered tests, sab free, **Print All Tests PDF** — AR Typing Platform style bundle:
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
- **Daily Practice Coach + chasing target + streak.**
- **Live Room** — code se join/create, waiting chat, instructions, 1-minute countdown, race, leaderboard podium, result PDF.
- **Steno Studio** — 80/100/120 WPM dictation natural voice mein (voice choose + preview), transcription Match Code check.
- **Match Code, Speed Lab (15–120s) + weak-key heatmap, Lessons, Typing Games, Hindi Typing, Self Test.**
- **Notice Board + Developer area (PIN)** — sirf aap notice post kar sakte ho, maintenance mode, analytics
  (kitne users, kitne attempts, aaj kitne active).
- **Animated 3D logo splash screen** — app khulte hi mobile boot logo ki tarah Nova Typing logo
  glow/shine ke saath aata hai, site load hote hi smooth fade out ho jata hai.
- Vibrant 3D animated design, har page par fixed **Back button**, mobile responsive,
  installable (Chrome → Add to Home screen), offline bhi chalti hai pehli baar khulne ke baad.

---

## Deploy kaise karein (step by step, free)

### Option A — Vercel (sab se asaan, recommended)

1. [github.com](https://github.com) par free account banayein (agar nahi hai).
2. GitHub par **New repository** banayein, naam `nova-typing` rakhein.
3. Is folder ki saari files us repository mein upload kar dein
   (GitHub page par "uploading an existing file" se drag-drop ho jata hai).
4. [vercel.com](https://vercel.com) par GitHub se login karein → **Add New → Project** →
   `nova-typing` repository choose karein → **Deploy**.
5. 1 minute mein website live: `https://nova-typing-xxxx.vercel.app` jaisa link milega.
6. Baad mein jab bhi files update karke GitHub par upload karenge, Vercel khud website update kar dega.

### Option B — Cloudflare Pages / Netlify

- **Cloudflare Pages:** dash.cloudflare.com → Workers & Pages → Create → Pages →
  GitHub repository connect karein ya folder direct upload karein.
- **Netlify:** app.netlify.com → Add new site → folder drag-drop kar dein. Bas.

### Apna domain lagana (jab chaaho)

1. Domain khareedein (jaise `novatyping.in`) — takreeban ₹500–800/saal, aap ke naam par.
   Cloudflare Registrar / Porkbun / GoDaddy se mil jata hai.
2. Vercel project → **Settings → Domains** → apna domain add karein.
3. Jahan se domain liya hai wahan Vercel ke bataye hue DNS records daal dein.
4. `index.html` mein canonical link, `robots.txt` aur `sitemap.xml` mein
   `novatyping.example.com` ko apne asal domain se badal dein.
5. Google par laane ke liye [Google Search Console](https://search.google.com/search-console)
   mein website add karke sitemap submit kar dein.

---

## Cloud Login + Real Live Rooms (Supabase connected)

Website ab live Supabase project **Nova Typing** (Mumbai region) se connected hai.
`js/config.js` mein Project URL aur legacy **anon public key** lagi hui hai, is liye
cloud login, cloud profile/attempts, notices aur real Live Rooms ke liye code ready hai.
Confirm-email OFF hai, taake student signup karte hi bina email confirmation ke turant
login ho jaye. Database schema `supabase/schema.sql` mein hai aur Row Level Security on hai.

**Website live hone par ek zaroori pending step — Auth URL Configuration:**
Forgot-password email ka link website par wapas laane ke liye Supabase dashboard mein
**Authentication → URL Configuration** kholein aur:
1. **Site URL** mein asal live website link rakhein (jaise `https://nova-typing-xxxx.vercel.app`
   ya apna domain).
2. **Redirect URLs** mein ye add karein (apna asal live link use karein):
   - `https://nova-typing-xxxx.vercel.app/#/reset-password`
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
Wahan se: notice post (sab students ko dikhega), maintenance mode on/off, aur analytics
(registered users, total attempts, aaj ke active students).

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
1. Muse nayi updated files tayyar karke dega (zip ya sirf badli hui files).
2. Aap woh files GitHub repository mein upload kar dein (drag-drop).
3. Vercel/Cloudflare/Netlify GitHub se connected hai, to website **khud update**
   ho jayegi — naya link nahi banana, students ko wahi link par naya version milega.
4. Har update par version number badhta hai (header mein dikhta hai, abhi v1.5.0),
   aur service worker cache bhi bump hota hai taake students ko purana version na dikhe.

**Notice Board:**
- Supabase connected hai, is liye Developer area se post kiya notice **sab students**
  ko dikhega. Maintenance mode bhi wahi se on/off hota hai.

**Short mein:** roz ka content (passages/news) site khud banati hai; bade feature
updates Muse tayyar karega, aap sirf GitHub par upload karenge, baaki auto-deploy.

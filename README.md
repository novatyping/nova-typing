# Nova Typing

v1.8.53: cache-refresh fix — purane cached version par atke students ko naya version mile: SW navigation fetch no-cache revalidation, sw.js bina version-query register + har version par ek auto-reload, HTML no-cache headers. v1.8.52: A2Z bugfix batch — scoring exploit band (counted keys capped/collapsed, empty accuracy 0), Hide Text bind, heartbeat boot, session-expiry login, Live Room late-join single subtraction, backspace bypass guards, result Again/Rank/Image fixes, Match CRPF full mistakes, boundary/JKSSB accuracy, pending cloud upload retry, per-user streak/coach, updates future-forms label, PDF 180s fallback, daily future block, maintenance device-only honest label, 5-toggle topbar grid. v1.8.51: Pre-existing Tests filter — list ke thik upar All (default) / Medium / Hard chips har exam folder mein; filter original sequence rakhta hai (Hard mein TEST 3 pehle, phir TEST 6, 9...), original TEST number + Matter ID barkarar taaki print se match kare, passage content bilkul change nahi; Extra Tough tests Hard filter mein aate hain. v1.8.50: Live Room host eject — har student ke naam ke saath chota red ✕ icon (lobby, race, result; sirf host, confirm ke baad), ejected student ko saaf message, broadcast + 4s polling, participant row ban-record se rejoin blocked, host khud eject nahi ho sakta. v1.8.49: Live Room Create Room crash fix — CHAT_EMOJIS lobby render se pehle define (emojiBarHtml .map undefined error khatam), defensive fallback. v1.8.48: Live Room Sound ON/OFF button har joiner ki screen par (join/create, lobby, race, result) — har student apni bg + key sound choice rakhe, persisted, host se bandhi nahi. v1.8.47: mobile landscape full-screen typing — S2S exact 2-half split (matter/typing, no wasted margins, labels hidden), single/page full screen, top toggles Sound/Highlight/Scroll/Hide Text/Backspace, NEW Hide Text (typed words hidden, passage visible, persisted), Quit/Submit below. v1.8.46: Live Room creator one-button structured instructions card (all set rules) + chat continues on result/leaderboard screen with full history + emoji picker (lobby + result) + smooth progress/chat rendering. v1.8.45: Live Room leaderboard Rank 1/2/3 gold/silver/bronze badges + all-students final-rank list (pending names shown) + chat/instructions fix (messages before channel ready queue hote hain, khaali input par default test instructions, Enter key, save feedback toast, instructions chat mein bhi dikhti hain). v1.8.43: Today's Analysis fix for all students — cloud fetch verifies Supabase auth session (expired/mismatch = visible error + retry + log-in link, never silent empty), profile/analytics re-sync every visit (30s throttle, once-flags removed), Today's Test Analysis above averages/graph in Profile, defensive at parsing (number/numeric-string/ISO). v1.8.42: student blank-PDF compat (Tm absolute text, ProcSet, Info/ID, EOF newline) + Result Image PNG backup button. v1.8.41: result PDF click-gesture fix (preload + sync save + fallback tap-link, visible error) + traffic cheap wins (120s heartbeat, owner query limits, immutable asset cache). v1.8.40: Today's Test Analysis — aaj ke tests ka analysis sirf raat 12 baje (local midnight) tak Profile+Analytics mein, uske baad past list/detail nahi; sirf avg net, avg gross, avg accuracy regular (Today + Overall daily/past). v1.8.39: result PDF blank fix — binary marker + latin-1 bytes (mobile viewers), 60s blob revoke (mobile blank download), Hindi placeholder instead of blank spaces, empty-PDF guard; all PDF paths audited with pdftotext. v1.8.38: profile recent tests cloud fetch+merge (cross-device results show, error+retry). v1.8.37: mobile external (OTG/Bluetooth) keyboard — virtual keyboard default OFF (inputmode=none) on touch devices, ⌨ Keyboard toggle in typing topbar (persisted) for touch-only users; S2S labels English (Passage / Type Here). v1.8.36: mobile keyboard visualViewport fit + landscape side-by-side S2S. — Apni Website (Standalone)

**Type Faster. Qualify Sooner.** Free typing practice for BSF HCM, CRPF HCM, CISF, ITBP, SSB,
Delhi Police, SSC CGL/CHSL, DSSSB and other typing exams.
Developer: **MrHCM (DAWAR MASOOD)**
Live website: **https://nova-typing.vercel.app** (v1.8.5)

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

- **EXAMS** — har exam ka apna folder emblem badge ke saath (BSF, CRPF, CISF, ITBP, SSB,
  Delhi Police, SSC CGL/CHSL, DSSSB, UPSSSC, KVS & NVS, Haryana High Court, BSF Hindi, 🔥 Extra Tough).
  Har folder mein **do sections**: (1) **Daily Passages** — koi bhi date + Easy/Medium/Hard choose karke
  type ya PDF, har exam ka daily matter doosre exam se alag aur har date par naya; (2) **Pre-existing Tests**
  TEST-1..50, phir **Load More** se unlimited tests, sab free. Har test ka topic alag hai
  (v1.8.32 topic rotation), is liye kisi do passage ki pehli line same nahi hoti. **Print All Tests PDF** — AR Typing Platform style bundle:
  cover page + Passage Index + har passage bordered serif page par, har line ke end par
  cumulative character count, footer mein page number.
- **S2S split typing screen (v1.8.26)** — screen do hisson mein: upar matter
  (📖 Matter — upar dekho), neeche aapki typing (⌨️ Yahan Type Karo), beech mein
  divider. S2S default ON, setup/top-bar toggle se single screen bhi; A-/A+ font
  size dono panes ka. **Page-to-Screen** (print karke type karo) mode bhi hai.
- **Profile Recent Tests analysis (v1.8.27)** — Profile/Analytics mein kisi
  recent test par tap karo, usi din ka full analysis khulta hai (net/gross/
  accuracy, full/half breakdown, mistake words, passage vs typed comparison,
  score calculation, settings used, Result PDF). Full detail sirf aaj ke din
  ke liye phone par rehti hai (max 30 tests / ~1.2MB), kal auto-delete ho
  jati hai taaki space na bhare; summary aur speed graph hamesha rehte hain.
- **Scoring fix + full audit (v1.8.33)** — Dawar screenshot: BSF gross 63.75,
  13 mistakes, permissible 20, phir bhi net 42.69. Wajah: gross keystrokes/5
  se tha, net token count se — dono unit alag the. Ab penalty modes
  (CAPF 5% rebate, UPSSSC 5 free) mein net = gross word units − sirf
  excess mistakes ki penalty; permissible ke andar penalty 0, net = gross.
  Permissible = floor(5% of words reached) (415 par 20; 30 mistakes par
  excess 10, penalty 100). Har exam folder/language ka worked-example
  audit `tests/scoring-audit-v33.test.js` mein hai (within limit, excess,
  pass/fail boundary) — JKSSB/Delhi/Haryana net = correct words,
  SSC/DSSSB/KVS net = correct keystrokes/5 + error limit.
- **Passage diversity (v1.8.32)** — Dawar: sab passages same lag rahe the, sab ki start
  "The Border Security Force..." thi. Ab har exam folder (BSF, CRPF, CISF, ITBP, SSB,
  SSC, JKSSB, Delhi, DSSSB, UPSSSC, KVS, Hindi, Extra Tough) mein 48 English / 32 Hindi
  topics rotate hote hain — news, story, biography, science, economy, environment,
  sports, history, geography, technology, health, education, agriculture, defence,
  culture, article. Har test ki opening line alag (jagah/naam seed se badalta hai),
  body mein topic se judi sentences pehle, closing bhi varied. Daily: roz 12 alag
  topics, har slot ka topic mahine bhar repeat nahi, 31 din ki saari 372 opening
  lines alag. Folder list mein har test ke saath topic dikhta hai.
- **Festival pehla view 5.5s (v1.8.31)** — New Year/festival greeting
  loading screen 5-6 second chalti hai (fireworks ke saath), normal din
  ~3.2s hi; 1 second baad tap karke skip kar sakte hain, reduced-motion
  par chhota, failsafe 7s. Preview: `?festival=new-year`.
- **Ek hi cursor (v1.8.30)** — S2S mein upar reference matter par cursor
  nahi hota, sirf neeche typing box mein ek black simple patla cursor
  blink karta hai; single-screen/Page-to-Screen mein bhi wahi ek cursor.
- **Cache-bust update fix (v1.8.29)** — Dawar ke phone par purani cached
  CSS/JS chal rahi thi (assets par version nahi tha); ab har css/js link
  par `?v=` version, SW exact-match, aur naya version aate hi ek baar
  auto-reload — bina data clear kiye update turant milta hai. Top toggles
  phone par 2x2 grid mein poore dikhte hain.
- **Screenshot fixes (v1.8.28)** — Highlight OFF par current word bhi bilkul
  highlight nahi hota; cursor current word ke RIGHT side par; top toggles
  phone width par poore dikhte hain (cut nahi); keyboard open par bhi S2S
  dono panes (upar matter 55%, neeche typing 45%) Quit/Submit ke upar
  visible rehte hain.
- **Exact exam scoring** — BSF formula (1 word = 5 key depressions, English 35 WPM = 10,500 KDPH,
  Hindi 30 WPM = 9,000 KDPH, 5% mistakes free, phir −10 words per excess mistake).
  BSF: cascading OFF, CRPF: cascading ON. Backspace exam default OFF (CAPF) /
  ON (SSC etc.) / current-word (JKSSB, UPSSSC), lekin candidate setup screen aur
  typing top bar se Backspace ON/OFF khud choose kar sakta hai (v1.8.17, choice
  yaad rehti hai; Live Room race mein host ki setting sab ke liye locked).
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
  **Test Audio: ON/OFF** button hai. ON ho to poore test ke saath owner ki bheji
  hui asal **10-minute typing sound file** (`audio/test-audio.mp3`, wahi recording,
  sirf website ke liye 64 kbps par compress ki gayi) chalti hai — aas paas
  candidates ke keyboard ki awaaz, asal exam jaisa mahaul. Test 10 minute se
  lamba ho to audio loop ho jati hai; finish/Back par band + rewind; test ke
  beech mein on/off ho sakta hai (wahin se resume); choice yaad rehti hai.
  Header wala 🔊 bhi yahi setting hai.
- **Landscape Full Screen** — mobile typing (exam/daily/live race/practice/game) par button dabane se
  poori wide screen, jahan browser ijazat de wahan auto-rotate, warna rotate hint.
- **Live Room (compact)** — sirf do options: **Join Room** / **Create Room**, ek waqt mein ek hi form.
  Create form mein saare options: own/daily/library matter, BSF/CRPF/Super Strict/Friendly presets,
  duration, rebate %, cascading, backspace, page/screen mode, qualifying WPM + accuracy.
  Phir waiting chat, instructions, 1-minute countdown, race, leaderboard podium, result PDF.
- **Steno Studio** — AI Dictator natural voice mein (male/female voice choose + preview), roz
  date-seeded **Daily Steno Matter** (pichhle 7 din bhi), **Upload Your Own Matter** (.txt/.md,
  file device par hi rehti hai), paste matter, transcription accuracy + Match Code check.
- **Match Code, Speed Lab (15–120s) + weak-key heatmap, Lessons, Hindi Typing, Self Test.**
- **💥 Nova Word Blaster game** — girte hue words type karke blast karo; Easy/Normal/Hard, levels,
  👑 BOSS words (2 hits), ⭐ gold / ❤️ life / ❄️ freeze power words, combo, particles aur sound.
- **Notice Board (owner-only)** — sirf owner account **dawershah229@gmail.com** apni Profile ke
  **Notice Control** se notice post/edit/delete kar sakta hai; students ko sirf current notice dikhta hai
  (Home + Notice Board par). Supabase RLS bhi yahi rok lagati hai (neeche schema note dekhein).
- **📤 Share App** — header ke top-right corner mein, profile icon ke bilkul left
  ek compact share icon hai. Tap karne par phone ka share sheet khulta hai
  (WhatsApp/Telegram waghera mein Nova Typing ka link bhej sakte hain); share sheet
  na ho to link copy ho jata hai aur toast se confirm hota hai.
- **🔗 Social Links (owner-managed)** — About aur page ke end (footer) mein teen alag brand
  buttons: **YouTube** (laal, lectures), **Telegram** (neela, channel) aur
  **WhatsApp** (hara, chat; link set na ho to “Coming soon”). Student jis par tap
  kare wahi app khulti hai. Teeno links sirf owner account **dawershah229@gmail.com**
  apni Profile ke **Social Links** manager se handle karta hai (YouTube @handle,
  Telegram @channel, WhatsApp number ya wa.me link — sab chalega); saved links
  Supabase `site_settings` mein jate hain aur har student ko page load par latest
  links milte hain. Defaults: youtube.com/@upcominghcm,
  t.me/novatypingtelegramchannel, WhatsApp Coming soon.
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
4. Har update par version number badhta hai (header mein dikhta hai, abhi v1.8.5)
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
aaj ke active students). Notice Board aur Social Links ka control Developer area mein nahi hai — woh sirf
owner account ki Profile mein hai (Notice Control + Social Links).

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
audio/test-audio.mp3  — owner ki 10-minute typing sound (Test Audio)
tests/scoring.test.js — scoring ke unit tests (node tests/scoring.test.js)
tests/room-code.test.js — live room code tests
tests/social-links.test.js — social link normalize tests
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
node tests/room-code.test.js # live room code tests
node tests/social-links.test.js # social link tests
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
4. Har update par version number badhta hai (header mein dikhta hai, abhi v1.8.5),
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

## v1.8.3 (30 Dec 2026) — Social Links owner-managed + asal Test Audio file

Owner ne kaha YouTube/Telegram/WhatsApp options mix jaise lag rahe hain, teeno
ko handle karne ka option owner account (dawershah229@gmail.com) ke paas hona
chahiye, aur student jis par click kare wahi app khule. Ab Home, About aur
footer mein teen alag brand buttons hain — YouTube (laal), Telegram (neela),
WhatsApp (hara, link na ho to Coming soon) — har ek apni app/link kholta hai.
Owner apni Profile ke **Social Links** manager se teeno links badal sakta hai
(@handle / @channel / WhatsApp number / wa.me link sab normalize ho jata hai);
links Supabase `site_settings` table mein save hote hain aur students ko load
par latest milte hain.

Saath mein owner correction: Test Audio generated ambience nahi, **unki bheji
hui wahi file** hai — `audio/test-audio.mp3` (poori 10:13 recording, 64 kbps
stereo MP3, ~4.9 MB, content same). Test ke saath chalti hai, lamba test ho to
loop, finish/Back par band + rewind, beech test mein on/off (resume), choice
yaad rehti hai. Service-worker cache: `nova-typing-v1.8.3` (audio file
precache nahi hoti, pehli play par runtime cache mein aati hai).

**Zaroori ek baar:** Supabase dashboard → SQL Editor mein updated
`supabase/schema.sql` poori file dobara Run karein (idempotent hai, data
delete nahi hota). Is se `site_settings` table + owner-only write policies
lag jayengi. Schema Run kiye baghair owner ke save kiye social links sirf
usi phone par rahenge aur manager mein ye note saaf dikhega; students ko
tab tak default links (YouTube/Telegram) aur WhatsApp Coming soon dikhega.

## v1.8.4 (30 Dec 2026) — Home saaf + header Share button

Owner ne screenshot mein bataya ke YouTube/Telegram/WhatsApp teen options page
ke end (footer) par pehle se diye gaye hain, to Home ke upar wali bari
**Join Nova Typing** social card fazool space le rahi thi. Woh card Home se
hata di gayi hai; teen social buttons ab sirf About aur footer mein hain,
aur owner ka **Social Links** manager Profile mein waise hi hai. App share
karne ka compact icon header ke top-right corner mein profile icon ke left
laga diya hai — tap par phone ka share sheet (title **Nova Typing**, free
typing practice text, live URL), warna link copy + toast. Is se Home ko
professional, saaf look milta hai aur features foran nazar aate hain.
Service-worker cache: `nova-typing-v1.8.4`.

## v1.8.5 (30 Dec 2026) — Time-based greeting

Home aur login screen ki greeting ab student ke local time ke hisaab se
badalti hai: 5am–12pm **Good Morning**, 12pm–5pm **Good Afternoon**,
5pm–9pm **Good Evening**, 9pm–5am **Good Night** (neutral English).
Service-worker cache: `nova-typing-v1.8.5`.

- v1.8.34: Result accuracy switch — Actual Accuracy | Exam Accuracy (after rebate); CAPF 5%/UPSSSC 5-free ke andar exam accuracy 100%, rebate na ho to exam = actual.
- v1.8.35: Branded PDF/test list rows — left TEST/DAILY badge, middle white strip par BLACK matter name + date/level/words + stable Matter ID (BSF-T01, CRPF-20270101-H1), right PDF + Start/Take Test; PDF title mein bhi ID. Saare exam folders + Daily + News + Hindi + Steno history.

- v1.8.44 Live Room audit: fair race timer (GO se), late-join remaining time, progress sync, full-room cap 100, leaderboard refresh.

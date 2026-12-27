# LinguaWay

**Explore. Speak. Learn.**

LinguaWay is an open-source, browser-first language-practice game. Learners walk through a small 2D town, enter the Green Bistro, and practise everyday A1/A2 English through a conversation with Maya. Uzbek hints and useful English examples help learners complete the meal, drink and bill objectives.

- [Try the public demo](https://jade-zabaione-eaf2e5.netlify.app/) (scripted dialogue; the deployed revision may differ from this source).
- [Architecture](docs/MVP_ARCHITECTURE.md) · [Roadmap](docs/ROADMAP.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [MIT license](LICENSE)

## Quick start — no accounts or AI keys needed

With Node.js 24 and npm:

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Walk using WASD, arrow keys, touch controls or a destination click. Enter the restaurant, approach Maya and complete the three English practice goals. XP is session-only in guest mode.

The script uses simple deterministic matching, not a general grammar assessment or live AI. It rejects ambiguous and negated orders rather than guessing. The Telegram sign-in, AI and voice code is gated and off by default; no hosted learner data or paid API calls are required for the guest demo.

Til o‘rganish uchun Telegram Mini App. Frontend: React, Vite, TypeScript va Phaser. Backend: Supabase Postgres, Auth, Storage va Edge Functions; grammY bot va OpenAI API server funksiyalari. Hosting: Netlify (React static build + Node.js Functions).

## O‘ynaladigan prototip (bosqich 3)

Mavjud texnik poydevor ustida Phaser 2D shaharcha va restoran demo ssenariysi bor.
Browserda o‘ynash uchun env yoki AI API kaliti talab qilinmaydi:

    npm ci
    npm run dev

Shaharchada strelkalar, WASD, ekrandagi yo‘nalish tugmalari yoki manzilga bosish orqali yuring.
Oltin ENTER belgisiga yaqinlashib restoranga kiring, Maya ofitsiant bilan gaplashing,
ovqat va ichimlik buyurtma qiling, so‘ng hisobni so‘rang.
Suhbat javoblari ssenariyga asoslangan (real AI emas); XP faqat joriy demo sessiyasida.
A1/A2 darajasini boshlanishida tanlash mumkin.

    npm test
    npm run test:db
    npm run lint
    npm run build
    npx playwright install chromium
    npm run test:e2e

4-bosqichda Telegram auth, AI/voice, progress kodi qo‘shildi. 5-bosqichda test, private pilot allowlist, global request cap va yangi Realtime voice adapteri tayyorlandi. Live flaglar standart holatda o‘chiq; lokal demo ishlashda davom etadi. Hosted sozlash va real pilot hali tasdiq talab qiladi. [Staging checklist](docs/STAGING_RELEASE_CHECKLIST.md). MVP rejasi: [docs/MVP_ARCHITECTURE.md](docs/MVP_ARCHITECTURE.md).

## Tuzilma

- linguaway_front/ — React/Vite mobil interfeys, Phaser o‘yin va development Supabase tekshiruv paneli.
- linguaway_back/ — Node server, grammY webhook va OpenAI xizmatlari.
- shared/ — frontend va backend uchun umumiy TypeScript turlari.
- supabase/ — lokal konfiguratsiya, migratsiya va health Edge Function.
- netlify/functions/api.ts — Netlify Functions uchun native Fetch API kirish nuqtasi.
- netlify.toml — repository root, build, publish va functions sozlamalari.
- .github/workflows/ci.yml — lint, TypeScript va build tekshiruvlari.

## Dasturlar

Node.js 24 LTS va uning npm paket menejeri, Git, VS Code hamda Docker bilan mos konteyner muhiti kerak. Versiyalarni node --version, npm --version, git --version, code --version va docker version bilan tekshiring. VS Code loyiha ochilganda .vscode/extensions.json dagi kengaytmalarni tavsiya qiladi.

### macOS

Homebrew o‘rnatilgan bo‘lsa:

    brew install node@24 git colima docker
    export PATH="$(brew --prefix node@24)/bin:$PATH"
    brew install --cask visual-studio-code
    colima start linguaway --memory 4 --cpus 2 --disk 60 --ssh-config=false
    node --version
    docker version

Docker Desktop muqobil: brew install --cask docker; ilovani oching va dastlabki sozlashni yakunlang. Colima ishlatilsa, to‘xtatish: colima stop linguaway.

### Windows (PowerShell)

    winget install Git.Git
    winget install Microsoft.VisualStudioCode
    winget install CoreyButler.NVMforWindows
    winget install Docker.DockerDesktop

Terminalni qayta oching, so‘ng:

    nvm install 24
    nvm use 24
    node --version
    npm --version
    git --version
    docker version

Docker Desktop uchun WSL 2 talab qilinishi mumkin: administrator PowerShell oynasida wsl --install buyrug‘ini bajaring va so‘ralsa kompyuterni qayta yuklang. Docker Desktop dasturini oching.

### Linux (Ubuntu/Debian)

    sudo apt update
    sudo apt install -y git curl ca-certificates

Node uchun https://github.com/nvm-sh/nvm#installing-and-updating dagi rasmiy nvm o‘rnatish ko‘rsatmasidan foydalaning. Terminalni qayta ochgach:

    nvm install 24
    nvm use 24
    node --version
    npm --version
    git --version

Docker Engine: https://docs.docker.com/engine/install/ dagi distributivingizga mos ko‘rsatmani bajaring. VS Code uchun https://code.visualstudio.com/Download dagi .deb paketini o‘rnating. Docker ishlayotganini docker version bilan tekshiring.

## Lokal ishga tushirish

Loyiha ildizida:

    npm ci
    cp .env.example .env.local
    npm run supabase -- start

Windows PowerShell da nusxalash buyrug‘i: Copy-Item .env.example .env.local.

Lokal Supabase URL va kalitlarini npm run supabase -- status orqali oling. .env.local ichidagi VITE_SUPABASE_URL va VITE_SUPABASE_PUBLISHABLE_KEY ni lokal URL va publishable (yoki anon) kalitga almashtiring. SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY va SUPABASE_SECRET_KEY uchun mos lokal qiymatlarni kiriting. Secret (yoki service_role) faqat serverda saqlanadi. Lokal kalitlarni Git’ga yubormang.

Ikki terminalda:

    npm run dev:back
    npm run dev

Vite bergan manzilni oching, Developer setup check panelini kengaytiring va “Supabase ulanishini tekshirish” tugmasini bosing. Tugma Postgres RPC orqali ulanishni tekshiradi. Backend holati: http://127.0.0.1:3001/api/health. Edge Function uchun: npm run supabase -- functions serve health --no-verify-jwt. Ish tugagach: npm run supabase -- stop.

## Hosted Supabase

1. https://supabase.com/dashboard da loyiha yarating. Region, parol va billing sozlamalarini loyiha egasi boshqaradi.
2. Ildizda npm run supabase -- login orqali kiring. npm run supabase -- link --project-ref PROJECT_REF buyrug‘ida PROJECT_REF ni dashboard dagi project ID bilan almashtiring.
3. Loyihaning to‘g‘riligini tekshirib, npm run supabase -- db push orqali migratsiyani yuboring. npm run supabase -- functions deploy health orqali health funksiyasini joylang.
4. Dashboard API sozlamalaridagi URL va publishable key ni VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY sifatida hostingga kiriting. Server uchun SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY va SUPABASE_SECRET_KEY ni alohida kiriting.

Health funksiyasi ommaviy va ma’lumot bermaydi. Learning migratsiyasi Telegram identifikatori, sessiyalar, suhbat, feedback, progress va XP jadvallarini yaratadi. RLS barcha learning jadvallarida yoqilgan; ma’lumotlar faqat foydalanuvchi sessiyasini tekshiruvchi server API orqali olinadi. Raw audio uchun Storage bucket ochilmaydi.

## OpenAI

https://platform.openai.com/ da loyiha, billing va API key ni egasi sozlaydi. OPENAI_API_KEY faqat .env.local yoki hostingning server environment secrets bo‘limida bo‘lsin. OPENAI_TEXT_MODEL va OPENAI_STT_MODEL model nomlarini belgilang. Kalitni chatga, Notion’ga yoki Git’ga yubormang.

Yangi Mini App auth va AI oqimi uchun (faqat foydalanuvchi tasdiqlagandan keyin):
- Local/staging Supabase’da barcha migratsiyalarni qo‘llang, aynan kerakli loyiha tanlanganini tekshiring.
- Telegram bot secret va server Supabase env sozlangandan keyin max 5 ta tasdiqlangan Telegram user ID bilan `LINGUAWAY_PILOT_TELEGRAM_IDS`ni belgilang. Alohida egasi tasdiqlagach `LINGUAWAY_TELEGRAM_AUTH_ENABLED=true` orqali loginni yoqing.
- Oldindan budjet va provider kalitlarini tekshirib, `LINGUAWAY_LIVE_AI_ENABLED=true` orqali model chaqiruvlarini yoqing. Standart false.
- STT uchun `OPENAI_STT_MODEL`, TTS uchun `OPENAI_TTS_MODEL` va `OPENAI_TTS_VOICE` belgilang. Tavsiya etilgan yangi konfiguratsiya: `gpt-6-luna` (text), `gpt-transcribe` (STT), `gpt-realtime-2.1-mini` (voice), `alloy`. Realtime adapter serverda bitta audio-only response olib, WAV qaytaradi. Eski gpt-4.1-mini va gpt-4o-mini-tts modelari 2027-yil yanvarda to‘xtatilishi rejalashtirilgan; [rasmiy deprecation jadvali](https://developers.openai.com/api/docs/deprecations). Hosted env hali o‘zgartirilmagan.
- Signed Telegram initData POST /api/auth/telegram orqali tekshiriladi; qolgan learning API'lar Authorization: Bearer <opaque session token> talab qiladi. Sessiya 12 soat; client refresh uchun token sessionStorage'da Telegram launch payload fingerprint’iga bog‘langan holda saqlanadi.
- /api/practice/start, /api/practice/message, /api/practice/finish, /api/me, /api/missions, /api/progress, /api/transcribe va /api/speech yangi oqimni xizmat qiladi.
- AI so‘rovlari: daqiqasiga 10 ta, UTC kuniga 60 ta har bir learner uchun; pilot barcha testerlar bo‘yicha jami `LINGUAWAY_PILOT_DAILY_REQUEST_LIMIT` (default 12, max 60) request/kun. Bu dollar limiti emas.  practice session maksimal 30 turn/kun. 4 MiB raw audio, 20 soniyagacha UI recording. AI javobi mukofotni mustaqil belgilamaydi; server 3 ta goal va DB transaction orqali 30 XP'ni kuniga bir marta beradi.
- /api/text va eski Supabase bearer /api/transcribe yo‘li compatibility uchun qoldirilgan, alohida `LINGUAWAY_LEGACY_AI_ENABLED=true` talab qiladi. Odatiy Mini App uchun uni yoqmang; Telegram pilot flag yoqilganda legacy endpointlar avtomatik bloklanadi.

**Privacy:** LinguaWay raw audio saqlamaydi; mikrofon ruxsatidan keyin audio transcription provider'ga yuboriladi, foydalanuvchi matnni yuborishdan oldin ko‘radi. Suhbat matni va feedback database'da saqlanadi; productiondan oldin retention va o‘chirish siyosatini kelishish zarur. AI output va AI-generated audio aniqlashtirilgan UI bilan ko‘rsatiladi. Haqiqiy o‘quvchilar ma’lumotlaridan foydalanmasdan oldin privacy review o'tkazing.

## GitHub va Netlify preview

GitHub private repository: https://github.com/Bunyodbek1505/LinguaWay.

Netlify’da GitHub repository'ni import qiling. Tanlangan pilot branch — Netlify konfiguratsiyasi bor branch. Repository root (base) va `netlify.toml` dan foydalaning:
- Node.js 24, npm workspaces; Build: `npm run build`.
- Publish: `linguaway_front/dist`; Functions: `netlify/functions`.
- Frontend mavjud `/api/*` manzillarini ishlatadi; native Netlify Function server modullariga uzatadi. Frontend uchun URL rewrite yoki alohida backend domeni shart emas.

`VITE_SUPABASE_URL` va `VITE_SUPABASE_PUBLISHABLE_KEY` build-time public qiymatlar; mavjud backend env'lari (`SUPABASE_*`, `OPENAI_*`, `TELEGRAM_*`, `MINI_APP_URL`, `LINGUAWAY_*`) Function runtime scope’da saqlanadi. Agar plan scope tanlashni cheklasa, server secret'larini har qanday holatda `VITE_` prefix bilan bermang. Secret yoki tokenni netlify.toml, GitHub yoki chatga yozmang.

Deploy Preview URL aniqlangach, tasdiqlangan test bot uchun `MINI_APP_URL` va `TELEGRAM_WEBHOOK_URL` (HTTPS + /api/telegram) ni shu deploy'ga moslang. Flaglar default false. Hosted migratsiya, bot konfiguratsiyasi, haqiqiy paid model chaqiruvi hamda production deploy egasi tasdiqlagandan keyin. Netlify saytining kirish sozlamalarini ham tekshiring; Telegram test URL brauzer ichida ochilishi kerak.

Local Node + Vite avvalgi buyruqlar bilan ishlaydi. Netlify platform emulyatsiyasi uchun (CLI o‘rnatilgan bo‘lsa):

    netlify dev --filter linguaway_front --offline --no-open

Native Function testlari (API transport va webhook fixture testlari ham):

    npm test
    npm run test:db
    npm run lint
    npm run build

Lokal Netlify CLI package build: `netlify functions:build --filter linguaway_front --src "$PWD/netlify/functions" --functions /tmp/linguaway-functions-build`. Netlify Dev proxy testida /api/health 200, noto‘g‘ri method 405 va disabled AI 503 qaytdi, 12/12 Node testlar va 3/3 E2E o‘tdi. Vercel rollback konfiguratsiyasi oldingi branchlarda saqlangan; mavjud Vercel loyihasi yoki deploymentlari ushbu kod o‘zgarishi bilan o‘chirilmaydi.

## Telegram test bot

1. Telegram’da @BotFather bilan /newbot orqali test bot yarating. Tokenni faqat server secret sifatida saqlang. MINI_APP_URL HTTPS manzil bo‘lsin.
2. TELEGRAM_WEBHOOK_SECRET uchun tasodifiy URL-safe qiymat yarating (masalan, macOS/Linux: openssl rand -hex 32). Uni Netlify Functions environment va lokal .env.local ga kiriting. TELEGRAM_WEBHOOK_URL ni https://PREVIEW_HOST/api/telegram qilib belgilang.
3. Lokal ildizda npm run telegram:configure --workspace=linguaway_back ni bajaring. Bu botning webhook va menyu tugmasini sozlaydi. Webhook faqat HTTPS manzilida ishlaydi.
4. Test botga /start yuboring va LinguaWay tugmasi Mini App’ni ochishini tekshiring. URL yangilansa webhook va menyuni qayta sozlang.

## Tekshiruv va diagnostika

    npm test
    npm run lint
    npm run build

- [x] Lokal Supabase javobi: macOS’da frontend tugmasi orqali RPC 200 qaytardi.
- [x] Node 24.24.0, npm 11.21.3 bilan toza npm ci, lint va build tekshirildi.
- [x] API limitining 10 so‘rov chegarasi va oddiy foydalanuvchi uchun RPC cheklovi lokal Postgres’da tekshirildi.
- [ ] Windows va Linux’da o‘rnatish alohida tekshiriladi.
- [ ] Edge Function ishga tushishi alohida tekshiriladi.
- [ ] Hosted Supabase: preview ilovasida ulanish alohida tekshiriladi.
- [ ] Telegram: /start va Mini App ochilishi tekshiriladi.
- [ ] Netlify: deploy preview URL va /api/health javobi real hosted muhitda tekshiriladi.
- [ ] OpenAI: haqiqiy Telegram sessiyasi bilan matn, STT va TTS so‘rovlari tekshiriladi (pullik chaqiruvlar egasi tasdiqlagandan keyin).
- [x] 4-bosqich lokal unit / mock HTTP testlari; transactional migratsiya test fixture PostgreSQL (PGlite) da o‘tdi.
- [x] 5-bosqich: 9 Node tests, 4 migratsiya va 2 SQL assertion, 3 Chromium E2E; pilot allowlist, global AI request limit, Realtime adapter fixture.
- [x] npm audit: 2026-12-26 yakuniy tekshiruvda 0 ma’lum vulnerability (kafolat emas).
- [ ] Hosted Supabase learning migratsiyasi, real iOS/Android Telegram microphone va progress qayta ochilishi.

Supabase ishlamasa docker version, CLI status va .env.local qiymatlarini tekshiring. Edge Function uchun functions serve ni ishga tushiring. Telegram 401 bo‘lsa webhook secret mosligini, 503 bo‘lsa server sozlamalarini tekshiring. AI 401 — sessiya, 429 — limit, 503 — server sozlamalari yoki xizmat holatini tekshirish kerak. Netlify environment o‘zgarsa qayta deploy qiling.

Lokal tekshiruvda Studio, logflare, vector, postgres-meta, mailpit va edge-runtime konteynerlari vaqtincha chiqarib tashlandi. To‘liq stack uchun npm run supabase -- stop va npm run supabase -- start buyruqlarini bajaring. Tasvirlar sekin yuklansa, Docker Hub bilan SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io npm run supabase -- start buyrug‘ini sinab ko‘ring.

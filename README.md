# LinguaWay

**Explore. Speak. Learn.**

LinguaWay is an early-stage interactive language-learning game. Its browser demo guides learners through a small 2D town and a restaurant, with English A1/A2 practice, Uzbek task guidance and session-only XP.

- [Try the live scripted demo](https://jade-zabaione-eaf2e5.netlify.app/)
- [Latest implementation and CI evidence](https://github.com/Bunyodbek1505/LinguaWay/pull/5)
- [Roadmap](docs/ROADMAP.md) · [Contributing](CONTRIBUTING.md)

**Project status:** the default branch provides the development foundation. The game, gated learning backend and Netlify configuration are currently in open pull requests. The public demo uses scripted dialogue, not live AI. A full hosted Telegram/voice/persistence release has not been verified. The owner has approved the [MIT license](LICENSE) for original project software on this review branch. Third-party dependencies and assets remain subject to their separate terms; see [third-party notices](THIRD_PARTY_NOTICES.md). The main branch has not yet incorporated this license.


Til o‘rganish uchun Telegram Mini App. Frontend: React, Vite, TypeScript va Phaser. Backend: Supabase Postgres, Auth, Storage va Edge Functions; grammY bot va OpenAI API server funksiyalari. Hosting: Vercel.

## Tuzilma

- linguaway_front/ — mavjud Vite ilovasi va Supabase ulanishini tekshirish tugmasi.
- linguaway_back/ — Node server, grammY webhook va OpenAI xizmatlari.
- shared/ — frontend va backend uchun umumiy TypeScript turlari.
- supabase/ — lokal konfiguratsiya, migratsiya va health Edge Function.
- api/ — Vercel server funksiyalarining kirish nuqtalari.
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

Vite bergan manzilni oching va “Supabase ulanishini tekshirish” tugmasini bosing. Tugma Postgres RPC orqali ulanishni tekshiradi. Backend holati: http://127.0.0.1:3001/api/health. Edge Function uchun: npm run supabase -- functions serve health --no-verify-jwt. Ish tugagach: npm run supabase -- stop.

## Hosted Supabase

1. https://supabase.com/dashboard da loyiha yarating. Region, parol va billing sozlamalarini loyiha egasi boshqaradi.
2. Ildizda npm run supabase -- login orqali kiring. npm run supabase -- link --project-ref PROJECT_REF buyrug‘ida PROJECT_REF ni dashboard dagi project ID bilan almashtiring.
3. Loyihaning to‘g‘riligini tekshirib, npm run supabase -- db push orqali migratsiyani yuboring. npm run supabase -- functions deploy health orqali health funksiyasini joylang.
4. Dashboard API sozlamalaridagi URL va publishable key ni VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY sifatida hostingga kiriting. Server uchun SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY va SUPABASE_SECRET_KEY ni alohida kiriting.

Health funksiyasi ommaviy va ma’lumot bermaydi. Auth va Storage uchun mahsulotga oid jadvallar, bucket va RLS siyosatlari keyingi vazifalarda qo‘shiladi.

## OpenAI

https://platform.openai.com/ da loyiha, billing va API key ni egasi sozlaydi. OPENAI_API_KEY faqat .env.local yoki hostingning server environment secrets bo‘limida bo‘lsin. OPENAI_TEXT_MODEL va OPENAI_STT_MODEL model nomlarini belgilang. Kalitni chatga, Notion’ga yoki Git’ga yubormang.

POST /api/text JSON formatida input maydonini qabul qiladi. POST /api/transcribe audio faylni mos audio MIME turi bilan xom body sifatida qabul qiladi. Ikkalasi Authorization: Bearer <Supabase access token> talab qiladi. Limit: foydalanuvchiga daqiqasiga 10 so‘rov; audio 4 MiB gacha. Limit migratsiyasi hosted bazaga ham qo‘llanishi kerak.

## GitHub va Vercel preview

GitHub repository: https://github.com/Bunyodbek1505/LinguaWay (public). Birinchi push uchun git push -u origin main. GitHub Actions CI ni push yoki pull request ishga tushiradi.

https://vercel.com/ da GitHub repository ni import qiling. Root Directory — repository ildizi; Install Command — npm ci; Build Command — npm run build; Output Directory — linguaway_front/dist. vercel.json bu sozlamalarni beradi. Node.js 24 ni tanlang. Preview environment uchun yuqoridagi Supabase va OpenAI qiymatlarini hamda TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET, MINI_APP_URL ni kiriting. Secret qiymatlar faqat serverga tegishli. Preview uchun alohida test bot va Supabase loyihasidan foydalaning.

Preview URL hosil bo‘lgach, MINI_APP_URL ga HTTPS preview manzilini belgilang va qayta deploy qiling. Vercel deployment himoyasi Telegram foydalanuvchilari va webhook uchun kirishni to‘smasligini tekshiring. Hostingga kirish sozlamalarini egasi boshqaradi.

## Telegram test bot

1. Telegram’da @BotFather bilan /newbot orqali test bot yarating. Tokenni faqat server secret sifatida saqlang. MINI_APP_URL HTTPS manzil bo‘lsin.
2. TELEGRAM_WEBHOOK_SECRET uchun tasodifiy URL-safe qiymat yarating (masalan, macOS/Linux: openssl rand -hex 32). Uni Vercel server environment va lokal .env.local ga kiriting. TELEGRAM_WEBHOOK_URL ni https://PREVIEW_HOST/api/telegram qilib belgilang.
3. Lokal ildizda npm run telegram:configure --workspace=linguaway_back ni bajaring. Bu botning webhook va menyu tugmasini sozlaydi. Webhook faqat HTTPS manzilida ishlaydi.
4. Test botga /start yuboring va LinguaWay tugmasi Mini App’ni ochishini tekshiring. URL yangilansa webhook va menyuni qayta sozlang.

## Tekshiruv va diagnostika

    npm run lint
    npm run build

- [x] Lokal Supabase javobi: macOS’da frontend tugmasi orqali RPC 200 qaytardi.
- [x] Node 24.24.0, npm 11.21.3 bilan toza npm ci, lint va build tekshirildi.
- [x] API limitining 10 so‘rov chegarasi va oddiy foydalanuvchi uchun RPC cheklovi lokal Postgres’da tekshirildi.
- [ ] Windows va Linux’da o‘rnatish alohida tekshiriladi.
- [ ] Edge Function ishga tushishi alohida tekshiriladi.
- [ ] Hosted Supabase: preview ilovasida ulanish alohida tekshiriladi.
- [ ] Telegram: /start va Mini App ochilishi tekshiriladi.
- [ ] Vercel: preview URL va /api/health javobi tekshiriladi.
- [ ] OpenAI: haqiqiy sessiya bilan matn va audio so‘rovlari tekshiriladi.

Supabase ishlamasa docker version, CLI status va .env.local qiymatlarini tekshiring. Edge Function uchun functions serve ni ishga tushiring. Telegram 401 bo‘lsa webhook secret mosligini, 503 bo‘lsa server sozlamalarini tekshiring. AI 401 — sessiya, 429 — limit, 503 — server sozlamalari yoki xizmat holatini tekshirish kerak. Vercel environment o‘zgarsa qayta deploy qiling.

Lokal tekshiruvda Studio, logflare, vector, postgres-meta, mailpit va edge-runtime konteynerlari vaqtincha chiqarib tashlandi. To‘liq stack uchun npm run supabase -- stop va npm run supabase -- start buyruqlarini bajaring. Tasvirlar sekin yuklansa, Docker Hub bilan SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io npm run supabase -- start buyrug‘ini sinab ko‘ring.

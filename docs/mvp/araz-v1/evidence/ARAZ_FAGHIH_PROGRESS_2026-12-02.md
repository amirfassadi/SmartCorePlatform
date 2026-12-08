# گزارش اجرای آراز و ثبت وضعیت مستقل فقیه‌یار

تاریخ اجرا: 2026-12-02 | Asia/Tehran  
Workspace: `E:\miranco.project\SmartCorePlatform`

## نتیجهٔ کوتاه

- D01 آراز همچنان partial است. HEAD فرانت آراز وجود ندارد و تغییرات منبع Platform/Identity/Business ثبت‌نشده‌اند؛ آزمون یکپارچهٔ محلی این وضعیت را به revision set قابل pin تبدیل نمی‌کند. commit، push یا merge در این اجرا انجام نشد.
- مسیر provisioning مالک، migration، PostgreSQL/RLS و BFF موجود مصرف شد؛ هیچ کدام از صفر بازسازی نشدند.
- برای W01، اجرای محلی از P01، نمونه تنظیمات بی‌اسرار، lockfile موجود، همگام‌سازی design system و مسیر واقعی ورود مالک با Chromium آماده/بررسی شد. W01 فقط partial است.
- آزمون‌های P01 شامل 29 تست واحد Business، سه تست PostgreSQL/RLS و مجموعهٔ Identity شامل checks دیتابیسی بازیابی رمز پاس شدند. B1/B2 HTTP و Chromium با PostgreSQL و BFF واقعی در محیط آزمون پاس شدند.
- B3 کامل (بازیابی BFF/مرورگر) روی این میزبان Windows اجراشدنی نیست: Identity به socket خصوصی اپراتوری Linux نیاز دارد. این محدودیت دست‌نخورده ماند و runner جدید قبل از شروع سرویس در سیستم‌عامل پشتیبانی‌نشده fail-fast می‌کند. کنترل امنیتی برای سبزشدن آزمون حذف نشد.
- هیچ پذیرش فقیه‌یار از شواهد آراز نتیجه‌گیری نشده است؛ ریپوی `faghihyar` دست‌نخورده و Faghih backlog بدون تغییر ماند.

## مبنا و وضعیت Git

وضعیت زیر در شروع/پایان کار ثبت شد. فایل‌های محلی موجود حفظ شدند؛ «dirty» بودن به معنی بخشی از HEAD نیست. ریپوهای فرانت آراز و فقیه در clone محلی commit ندارند.

| Repository | Branch | HEAD | وضعیت محلی مؤثر |
|---|---|---|---|
| SmartCorePlatform | `codex/unified-console` | `ced09c3bf78d35cb259c2f74ef4243b673f366ac` | تغییرات tracked قبلی در `.github/workflows/`, workspace/restore docs و generatorها؛ حذف staged `SmartCoreIOT` از قبل موجود؛ `contracts/`, `docs/mvp/`, `tools/p01/` محلی/untracked؛ این اجرا `tools/sync-design.mjs` و `packages/design/README.md` را نیز تغییر داد. |
| arazgoldgalery | `main` | **بدون HEAD**؛ `origin/main` در clone محلی موجود نیست | اپ و فایل‌های public/e2e/package از قبل untracked بودند؛ این اجرا `.env.example`, `README.md`, package scripts، CSS integration و design snapshot را افزود/به‌روز کرد. |
| SmartCoreIdentity | `codex/unified-identity-ui` | `dee9693985fb586c3bbc99841a10b57a41c64d7c` | شاخه در ابتدا 2 commit جلوتر از upstream بود؛ تغییرات محلی قبلی در API/BFF، guardها، E2E، تست‌ها و قراردادها باقی ماندند. |
| SmartCoreBusiness | `codex/business-domain-validation` | `193353848bcd427195bb71529f0cd8b0ce1a3493` | تغییرات محلی قبلی در Business، provisioning، HTTP، PostgreSQL، migration و تست‌ها حفظ شدند. |
| SmartCoreBusinessCapability | `codex/business-capability-validation` | `b9904e53f85be43b269b6ea56f4661982cec0f76` | فقط `docs/mvp/` محلی/untracked؛ کد این ریپو در این اجرا تغییر نکرد. |
| SmartCoreFinance | `main` | `ac7186cf2f1233b8b5461931694c9e7494b32505` | `docs/mvp/` محلی/untracked؛ بدون تغییر کد در این اجرا. |
| SmartCoreInventory | `main` | `e6b2c9ade6e1235d050805cbe3f51646540d4663` | `docs/mvp/` محلی/untracked؛ بدون تغییر کد در این اجرا. |
| SmartCoreCommunication | `main` | `27bca416e4479469272fadaf12f6ce1bbe1456be` | `docs/mvp/` محلی/untracked؛ بدون تغییر کد در این اجرا. |
| SmartCoreWorkforce | `main` | **بدون HEAD** | فقط `docs/` محلی/untracked؛ در این اجرا تغییری نکرد. |
| SmartCoreScheduling | `main` | `3b3becbeff212e3d7c06795883910cd2492d5ab3` | `docs/mvp/` محلی/untracked؛ بدون تغییر کد در این اجرا. |
| SmartCoreReservation | `main` | `5b5206f45c62a2dd1e2ce5d69ad31c3ec508bc77` | `docs/mvp/` محلی/untracked؛ بدون تغییر کد در این اجرا. |
| SmartCoreServiceBusiness | `codex/unified-business-ui` | `2d087c5c6f7936ec2662a93a25a458efde8c91d4` | فقط `docs/` محلی/untracked؛ بدون تغییر کد در این اجرا. |
| faghihyar | `main` | **بدون HEAD**؛ `origin/main` در clone محلی موجود نیست | فقط `docs/` محلی/untracked؛ بدون کد برنامه و بدون تغییر در این اجرا. |

هیچ `AGENTS.md` قابل‌اعمالی یافت نشد. تنها فایل هم‌نامِ مشاهده‌شده زیر `SmartCoreIdentity/.../node_modules/` قرار داشت و در محدوده کد/اسناد درگیر نبود.

### سازگاری قرارداد و مرز مالکیت

- قرارداد جاری Business read در Platform و Identity با resolver سمت‌سرور BFF، عضویت Business و PostgreSQL repository/RLS موجود مصرف شد. آزمون B1 تازه سازگاری **working tree محلی** Identity → BFF → Business → Araz را برای مسیر read نشان داد: هویت/نقش ارسالی مرورگر مجوز نمی‌دهد، owner/customer از یکدیگر جدا هستند و لغو عضویت در نشست فعال مؤثر است.
- B1/B2 PASS، revision pin نیست: تغییرات producer/consumer بالاتر محلی‌اند و فرانت آراز HEAD ندارد. برای D01 باید مالک، revisionهای قابل‌قبول را به commitهای immutable تبدیل/تأیید کند و مجموعهٔ مشترک را دوباره بررسی کند. این اقدام در این نوبت مجاز/انجام نشد.
- provisioning مالک در Business، readiness موجود Identity، migrationهای `001_araz_business_foundation.sql` و `002_owner_provisioning.sql`، BFF opaque-cookie و toolهای P01 از قبل موجود بودند. اجرای تازه migrationها را `Already applied` گزارش کرد و آزمون B1 همان provisioning/audit را در test DB پس از restart تکرار کرد.
- فرانت فقیه مستقل باقی ماند؛ LegalServices، اشخاص پرونده و قواعد برند فقیه در Araz پیاده نشدند. هیچ تسک مشترکی در فقیه کپی نشد.

## تغییرهای این اجرا

### W01 آراز

- در `repos/arazgoldgalery/package.json` فرمان‌های `dev`, `doctor`, `status` و `test:integration` به P01 مشترک متصل شدند؛ `test:e2e` از `.env.local` اختیاری می‌خواند.
- `repos/arazgoldgalery/.env.example` فقط origin loopback و تنظیم اختیاری مرورگر دارد؛ هیچ credential یا کلید ندارد. `README.md` دستورهای آماده‌سازی/اجرا و حدود آزمون را توضیح می‌دهد.
- `SmartCorePlatform/tools/sync-design.mjs` برای `--araz` پشتیبانی می‌کند. `public/smartcore.css`, self-hosted fonts و `public/design-manifest.json` از منبع canonical Platform تولید شدند؛ برند فقط در `public/styles.css` سفارشی است.
- `npm run test:integration` از ریپوی آراز، BFF و صفحهٔ موجود آراز را با PostgreSQL test و Chromium واقعی پذیرفت. این اثبات مسیر owner slice است، نه تکمیل صفحات public/customer/manager و نه جایگزین وابستگی‌های B01/I01.

### D02 / بازیابی Identity

- runner P01 با فرمان `test-bff-recovery` به harness موجود B3 متصل شد و feature flag مرورگر فقط برای همان build آزمون فعال می‌شود؛ تنظیمات Production تغییر نکرد.
- runner روی غیر-Linux پیش از اجرای سرویس متوقف می‌شود. در Identity، `PasswordChangeEnabled`/recovery برای operator socket خصوصی Linux محدود است؛ این شرط عمدی باقی ماند.
- test-bff اصلی همچنان B1/B2 را اجرا می‌کند و معنای قبلی‌اش تغییر نکرد.

## فرمان‌های بازتولید و نتایج

فرمان‌های زیر از ریشه workspace اجرا شدند، مگر جایی که پوشهٔ کار نوشته شده است:

```powershell
node .\repos\SmartCorePlatform\tools\p01\p01.mjs test
```

- Exit 0؛ Business unit: 29 pass، 0 fail.
- PostgreSQL integration: 3 pass، 0 fail؛ RLS، `business_id`/`person_id` تراکنشی، جداسازی دو owner، مشتری مشترک، revocation، cleanup pool و provisioning/audit.
- Identity test suite با checks دیتابیسی recovery enrollment/reset پاس شد؛ نمونه‌های پاس‌شده شامل OTP و recovery proof هر دو، reserved one-time code، Session fencing، رد نشست‌های قدیمی، reconciliation و replacement recovery enrollment است.
- migrationهای Business دوباره اجرا شدند و `Already applied` گزارش شد. داده‌های Development reset یا پاک نشدند.

```powershell
Set-Location .\repos\arazgoldgalery
npm run doctor
npm run test:integration
```

- `doctor`: Node 24.20.0، PostgreSQL 18.6 و .NET SDK 10.0.404 مطابق `global.json` را شناسایی کرد.
- `test:integration` (همان P01 `test-bff`): exit 0؛ buildهای Release موفق؛ B1 و B2 HTTP/Chromium پاس؛ Araz Chromium با mobile/password، Business مجاز، رد دستکاری URL/body/role، cookie opaque امن، نبود token در browser storage، logout و رد cookie/session قبلی پاس.
- B1 همچنین isolation مالک/مشتری، لغو عضویت، outage کنترل‌شده و owner provisioning/audit در test DB پس از PostgreSQL restart و اجرای دوبارهٔ migration را پاس کرد. B2 فقط inbox توسعه‌ای داشت؛ SMS ارسال نشد.
- `npm ci` در آراز به‌وسیلهٔ runner قفل‌شده اجرا شد؛ npm گزارش داد 0 vulnerability. npm هشدار داد install scripts دو dependency تأیید نشده‌اند؛ سیاست آن‌ها تغییر نکرد و build موفق ماند.

```powershell
Set-Location .\repos\SmartCorePlatform
node .\tools\sync-design.mjs --araz ..\arazgoldgalery
node .\tools\sync-design.mjs --araz ..\arazgoldgalery --check
node --check .\tools\sync-design.mjs
node --check .\tools\p01\p01.mjs
```

- تولید و check طراحی هر دو PASS؛ SHA-256 snapshot برابر `a8949b785e149ba86b5480a0bcdfde1c13475e4c6ce99a5b45a7b457892bb293`.
- تلاش اول sync به‌علت نبود dependency محلی FontSource متوقف شد؛ `npm ci` قفل‌شده در `apps/console` آن را فراهم کرد و سپس sync/check پاس شدند. manifest/lock آن ریپو تغییر داده نشد.

```powershell
node .\repos\SmartCorePlatform\tools\p01\p01.mjs test-bff-recovery
```

- این میزبان Windows است؛ اجرای زندهٔ B3 به‌علت شرط صریح Linux-only در Identity برای private operator socket به readiness نرسید. runner P01 اکنون همین پیش‌نیاز را پیشاپیش اعلام می‌کند و از شروع سرویس/تغییر دیتابیس جلوگیری می‌کند. اجرای HTTP/Chromium B3 در این نوبت **PASS ادعا نمی‌شود**.
- `node .\repos\SmartCorePlatform\tools\p01\p01.mjs status` پس از آزمون‌ها PostgreSQL loopback را فعال دید، اما Identity Development را health ندانست. B1/B2 test hosts جداگانه health 200/204 داشتند؛ Development hosts برای این اجرا start نشدند و پس از test hostی باقی نماند.

## بازیابی، نشست و گیت انتشار

- B1/B2 مرورگر cookie `__Host-smartcore-session` با `Secure`, `HttpOnly`, `SameSite=Lax`, `Path=/` و بدون توکن در storage را بررسی کردند؛ logout، انقضا/لغو و رد نشست قدیمی آزموده شد.
- Recovery کد یک‌باره را فقط پس از اثبات رمز فعلی صادر می‌کند؛ reset به OTP تأییدشدهٔ تماس **و** recovery code نیاز دارد. آزمون دیتابیسی خطای proof، replay، fencing، مصرف یک‌باره و رد نشست‌ها را پوشش داد. B3 واقعی در مرورگر روی این OS اجرا نشد.
- Identity همچنان Production/public startup را تا گیت‌های delivery، recovery، session و release رد می‌کند. آزمون توسعه‌ای و inbox خصوصی مجوز SMS واقعی، private VPS یا انتشار عمومی نیست. هیچ gate یا کنترل cookie/CSRF/operator برای عبور آزمون حذف یا سست نشد.

## وضعیت پذیرش بعدی

| Task | وضعیت پس از این اجرا |
|---|---|
| D01 | باز؛ Araz و چند منبع مشترک commit-pin ندارند. نیازمند تصمیم/اقدام مالک دربارهٔ revisionهای مجاز و آزمون دوبارهٔ همان set است. این اجرا commit نساخت. |
| P01 | partial؛ آزمون RLS/migration/recovery DB پاس، اما D01 و کل گراف پذیرش مانع تکمیل‌اند. |
| D02 | partial؛ B1/B2 و recovery database checks پاس؛ B3 live browser و release gate باز. |
| I01 | partial؛ صرفاً Development/Testing، بدون SMS واقعی، host acceptance و release approval. |
| P02 | partial؛ شواهد تازه فقط مسیر Business read و owner/customer isolation هستند، نه همه عملیات حساس. |
| W01 | partial؛ آماده‌سازی تکرارپذیر و owner slice بررسی شد؛ B01/I01 و تمام پوسته هنوز باز است. |
| W02 | not_started؛ B03 و I03 در backlog هنوز not_started هستند؛ route/API جعلی ساخته نشد. |
| Faghih | هیچ پذیرش یا تسک Faghih تکمیل نشد. فرانت در ریپوی مستقل است؛ F-D00/گیت‌های LegalServices و همه پذیرش‌های فقیه جداگانه باقی‌اند. |

هیچ commit، push، merge، deploy، ارسال پیام واقعی، تغییر دادهٔ واقعی، پاک‌سازی دیتابیس Development یا shutdown سرویس کاربر انجام نشد.

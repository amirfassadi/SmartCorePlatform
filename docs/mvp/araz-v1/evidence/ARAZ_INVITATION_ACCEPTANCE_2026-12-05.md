# پذیرش مسیر دعوت آراز و وضعیت D01

تاریخ اجرا: **2026-12-05**  
زمان ثبت وضعیت میزبان: `2026-12-05 00:08:56 -06:00`  
Workspace: `E:\miranco.project\SmartCorePlatform`

## نتیجه

مسیر دعوت/پذیرش/تأیید در برش زندهٔ B1 از Chromium واقعی روی HTTPS/BFF، Identity و Business با PostgreSQL اختصاصی P01 عبور کرد. سناریوی مالک آراز، پذیرش دعوت برای Person موجود، انتظار تأیید، رد خودتأییدی، تأیید/رد معرف، ابطال دعوت و پاک‌سازی fixture پس از restart پایگاه داده PASS شدند.

این نتیجه به معنی PASS کل `test-bff` نیست: اجرای کامل پس از PASS شدن B1 و cleanup آن، در B2 و داخل آزمون مستقل انتساب Growth برای referral رقیب شکست خورد. خطا در assert شواهد Growth PostgreSQL رخ داد؛ مسیر دعوت B1 علت این شکست نشان داده نشد. هیچ نتیجهٔ کامل برای B2 یا Growth G10 از این اجرا ادعا نمی‌شود.

هیچ تسکی `done` نشد. D01، B02، B03 و W02 باز هستند. هیچ commit، stage، push، merge، deploy، ارسال SMS/پیام واقعی یا دست‌کاری دادهٔ Development انجام نشد. خروجی/گزارش حاوی credential نیست.

## مبنای Git و تفکیک HEAD از working tree

ریشهٔ workspace خود Git repository نیست. نسخه‌های محلی زیر در همین بررسی با `git status --short --branch`, `git rev-parse HEAD` و `git branch --show-current` بازخوانی شدند:

| Repository | Branch | HEAD محلی | وضعیت مرتبط |
|---|---|---|---|
| SmartCorePlatform | `codex/unified-console` | `423722f054c0f64ace584229f0f8038a3d22eece` | ahead 1 و dirty؛ حذف staged قبلی `SmartCoreIOT` دست‌نخورده ماند. |
| arazgoldgalery | `feat/araz-auth-business-shell` | `dbf60dfe9fbf11f4e71ef533385cf2c289b67337` | dirty؛ `public/app.js`, `public/index.html`, `public/styles.css` و `e2e/` در working tree هستند؛ فایل‌های فعلی دعوت در HEAD قابل اتکا نیستند. |
| SmartCoreBusiness | `codex/business-domain-validation` | `20b0005fe8999e6d8f10e4ad99663dd058c31312` | dirty؛ endpointها، migrationها، repository و تست‌های دعوت/تأیید در working tree هستند. |
| SmartCoreIdentity | `codex/unified-identity-ui` | `2ac60e4171a76e74730189b2aa5860890ecff28b` | ahead 3 و dirty؛ قرارداد proof، routeهای BFF و test harness شامل تغییرات working tree هستند. |
| SmartCoreGrowth | `main` | `ae519960406d4343693a112a3513feed1877e726` | ahead 1 و dirty؛ receiver/کدهای مرتبط وجود دارند، اما PASS انتساب رقیب در اجرای کامل حاضر حاصل نشد. |
| SmartCoreBusinessCapability | `codex/business-capability-validation` | `b9904e53f85be43b269b6ea56f4661982cec0f76` | dirty/untrackedهای موجود؛ endpoint معامله‌ای برای اتصال gate در کد جاری پیدا نشد. |
| SmartCoreInventory | `main` | `e6b2c9ade6e1235d050805cbe3f51646540d4663` | dirty/untracked؛ مصرف‌کنندهٔ P01، نه مالک دعوت یا تأیید معرف. |
| SmartCoreFinance | `main` | `ac7186cf2f1233b8b5461931694c9e7494b32505` | بدون تغییر مرتبط با دعوت در این اجرا. |
| SmartCoreCommunication | `main` | `27bca416e4479469272badaf12f6ce1bbe1456be` | بدون تغییر مرتبط با دعوت در این اجرا؛ تحویل واقعی پیام احراز نشد. |

HEADهای ثبت‌شده، source ownership و اجرای محلی را مستند می‌کنند؛ **آزمون working tree با این branch/HEADها معادل آزمون revision set ثابت و قابل انتشار نیست**. فرانت آراز اکنون HEAD دارد، اما اپ جاری و آزمون دعوت آن در working tree هستند. تغییرات جاری Platform، Identity و Business نیز commit نشده‌اند. بنابراین D01 باز می‌ماند.

## تغییر و رفتار آزموده‌شده

- Business مالک صدور/ابطال/مصرف دعوت و انتقال CUSTOMER به `PendingApproval` است؛ Identity proof تماس را به Person آماده متصل می‌کند؛ BFF نشست، CSRF و درخواست داخلی را به Business می‌رساند.
- BFF پاسخ پذیرش شامل `businessId` است و وضعیت رابطه از Person نشست معتبر به‌دست می‌آید، نه از `personId` مرورگر.
- تأیید و رد فقط از مسیر معرف مجاز Business و با audit انجام می‌شود؛ retry پذیرش/تصمیم تکرارپذیر است. پذیرش یا انتظار تأیید، مجوز معامله ایجاد نمی‌کند.
- رابط آراز اکنون صدور/ابطال پیوند، پذیرش دعوت، نمایش وضعیت انتظار/تأیید/رد و کنترل‌های تصمیم معرف را دارد. رابط صریحاً اعلام می‌کند پیام ارسال نمی‌شود و نام/موبایل تأییدشده به معرف نمایش داده نمی‌شود.
- پاک‌سازی fixture مالک در تست، audit تأیید/رد و Growth outbox را قبل از حذف Businessهای صرفاً آزمون حذف می‌کند. در اجرای بعدی، cleanup پس از اثبات ماندگاری restart موفق شد.

**محدودهٔ آزمون:** مخاطبان Chromium این سناریو پیش‌تر در Identity آماده شده بودند؛ پذیرش برای Person موجود PASS است، اما پذیرش کاربر تازه‌ثبت‌نام‌شده از لینک دعوت در همین E2E ثابت نشد. تست مرورگر ابطال را آزمود؛ expiry و محدودیت مصرف در تست‌های PostgreSQL/Business پوشش دارند، نه در همین سناریوی مرورگر. UI وضعیت انتظار/نتیجه را نشان می‌دهد، ولی سیاست/اطلاع‌رسانی نمایش نام و موبایل همچنان با معیار B03 هم‌تراز نشده است.

## فرمان‌ها و نتایج واقعی

اجرا از `repos\SmartCoreBusiness`:

```powershell
npm test
node --check .\tests\businessAccountFixture.js
```

**PASS:** 52/52 تست Business، صفر شکست/skip؛ syntax fixture نیز PASS. این suite، جایگزین PostgreSQL یا مرورگر نیست.

اجرا از `repos\SmartCorePlatform`:

```powershell
$env:P01_GROWTH_REFERRAL_E2E = 'yes'
node .\tools\p01\p01.mjs test-bff
```

**Exit 1 — اجرای ترکیبی کامل شکست خورد.** خروجی‌های جداگانهٔ واقعی تا محل شکست:

- Buildهای Identity API، BFF و Identity tests موفق، صفر warning/error؛ build وب Identity نیز موفق.
- P01 تأیید کرد Growth receiver واقعی به PostgreSQL اختصاصی Growth وصل است؛ Chromium از `chrome.exe` موجود استفاده کرد.
- `ARAZ CHROMIUM PASS` و `ARAZ INVITATION CHROMIUM PASS`: صدور فقط برای owner، رد Business بیگانه و actor جعلی، پذیرش contact-bound، retry idempotent، رد دسترسی هنگام انتظار، منع self-approval، تأیید/رد معرف، refresh وضعیت، ابطال و نشست نامعتبر.
- `B1 CHROMIUM PASS`: نشست واقعی BFF و regression قبلی آراز، از جمله logout و رد session قدیمی.
- بررسی persistence پس از restart PostgreSQL و migration rerun PASS؛ سپس `cleanup-owner-provisioning` مقدار `{"cleaned":true}` برگرداند و fixtureهای مالک فقط از `smartcore_business_test` حذف شدند.
- B2 ثبت‌نام/HTTP/Chromium نیز PASS پیام داد؛ سپس G10 شکست خورد:  
  `AssertionError: Growth PostgreSQL attribution evidence did not match the BFF registration outcome.` در assert انتساب referrals رقیب. این گزارش علت را حدس نمی‌زند و این شکست را به مسیر دعوت نسبت نمی‌دهد.

اجرای قبلی همین بستهٔ کاری:

```powershell
node .\tools\p01\p01.mjs test
```

**PASS:** 52 تست واحد Business، 4/4 آزمون PostgreSQL Business و 322 بررسی Identity. این خروجی، اجرای کامل `test-bff` حاضر را سبز نمی‌کند.

بررسی طراحی مشترک از `repos\SmartCorePlatform`:

```powershell
node .\tools\sync-design.mjs --araz ..\arazgoldgalery --check
```

**PASS:** `Shared design verified across 2 app(s)`, SHA-256:
`a8949b785e149ba86b5480a0bcdfde1c13475e4c6ce99a5b45a7b457892bb293`.

P01 از مسیر خود فقط cluster محلی `%LOCALAPPDATA%\SmartCorePlatform\P01` با port `55432` را اجرا کرد. پس از تست، `node .\tools\p01\p01.mjs db-stop` گفت `Stopped only the P01-managed PostgreSQL cluster`; سپس `pg_ctl status` مقدار `no server running` داد و listener پورت 55432 وجود نداشت. میزبان‌های Development جداگانه متوقف/تغییر داده نشدند.

## پوشش معیارهای ۱۰ تسک جاری

ده تسک زیر همان تسک‌هایی هستند که در ابتدای بازبینی در `BACKLOG.json` وضعیت `in_progress` داشتند. برای هرکدام، متن پذیرش به بندهای قابل‌آزمون زیر شکسته شد؛ درصد برابر `تعداد بندهای دارای شاهد / کل بندها × 100` و به نزدیک‌ترین درصد صحیح گرد شده است. بند ناقص یا صرفاً کدنویسی‌شده، انجام‌شده شمرده نشده است. این درصد فقط **پوشش معیار پذیرش** است، نه آمادگی انتشار. وابستگی‌ها/مانع‌های closure جداگانه آمده‌اند.

| Task | انجام‌شده / کل | پوشش | معیارهای دارای شاهد | باز / وابستگی مسدودکننده |
|---|---:|---:|---|---|
| D01 | 4/5 | 80% | مرز مالکیت، فهرست branch/HEAD/dirty، مالک اولیهٔ auditدار، استقلال فرانت‌های آراز/فقیه | revision set سازگار و ثابت/تأییدشده وجود ندارد؛ تغییرات محلی commit نشده‌اند. |
| D02 | 2/3 | 67% | موبایل+رمز و تأیید تماس در Identity موجود؛ OTP-only به‌عنوان روش ورود اضافه نشده | پذیرش زندهٔ B3 بازیابی در Linux و گیت‌های واقعی release/SMS؛ D01. |
| P01 | 3/4 | 75% | runner و DB آزمون ایزوله، migration تکرارپذیر، RLS/context و runtime محدود در شواهد P01 | مدل/استقرار یکپارچهٔ هدف و همهٔ مصرف‌کنندگان هنوز کامل نیستند؛ D01. |
| P02 | 3/4 | 75% | Identity/session سمت سرور، رد دستکاری actor/Business، جداسازی read/invitation در مسیرهای آزموده‌شده | «همهٔ عملیات حساس» و مجوز معامله آزموده نشده؛ I01/P06 و endpoint مالک معامله. |
| P06 | 2/2 | 100% | قرارداد نسخه‌دار، context/خطا/شناسه/idempotency و جدایی از transport | معیار کدنویسی پوشش دارد؛ بسته‌شدن status همچنان وابسته به D01 است. |
| I01 | 3/4 | 75% | Identity موجود، تفکیک Pending/Ready، B1/B2 HTTP و Chromium با cookie/session واقعی | SMS واقعی، B3 کامل و release gate عمومی؛ P01/P06/D02. |
| B01 | 4/4 | 100% | Business/owner canonical، audit و persistence پس از restart، owner UI آراز، دو Business و جداسازی رابطهٔ مشتری | status باز به علت وابستگی‌های I01/P02/P03؛ پوشش معیار به‌تنهایی آن‌ها را نمی‌بندد. |
| B02 | 3/4 | 75% | Business/inviter/contact binding، expiry/revoke/use-limit سمت سرور، صدور امن owner بدون bootstrap عمومی | صدور توسط مشتری فعال با مجوز اعطاشدهٔ مالک پیاده/آزموده نشده؛ B01/D01. |
| B03 | 3/6 | 50% | معرف ثابت و audit؛ منع self-approval و تصمیم معرف مجاز؛ تعلیق معرف بدون فعال‌شدن خودکار (DB test) | Person تازه‌ثبت‌نام‌شده در E2E، سیاست/اطلاع disclosure، و gate در endpoint واقعی معامله؛ B02/I02. |
| W01 | 5/6 | 83% | ریپوی مستقل، طراحی مشترک، setup/lockfile مستند، BFF/Chromium، مجوز server-side | پوستهٔ کامل مسیرهای عمومی/مشتری/مدیر هنوز وجود ندارد؛ B01/I01. |

**W02 جدا از ده تسک ابتدای اجرا:** این اجرا آن را از `not_started` به `in_progress/partial` می‌برد. پوشش فرعی 3/4 (75%): Person موجود و مسیر دعوت، تصمیم approve/reject در UI، و پیام روشن انتظار/عدم دسترسی در UI شاهد دارند؛ پذیرش Person تازه‌ثبت‌نام‌شده باز است. این درصد نیز readiness نیست. وابستگی‌های W01/B03/I03 و نبود endpoint معامله همچنان بازند.

## موانع باقیمانده

1. **B02:** مدل اعطای مجوز صدور دعوت به مشتری فعال تعریف/پیاده نشده؛ اکنون صدور owner-only است. پیام‌رسان واقعی نیز وجود/تحویلش اثبات نشد.
2. **B03/W02:** E2E کاربر موجود را پوشش می‌دهد، نه فردی که پس از صدور لینک در Identity ثبت‌نام می‌کند. اطلاع‌رسانی نام/موبایل باید با قرارداد محصول روشن و آزموده شود.
3. **معامله:** در `SmartCoreBusinessCapability` endpoint واقعی درخواست/ثبت معامله‌ای که بتوان gate تأیید معرف را به آن وصل کرد پیدا نشد. موفقیت endpoint نمایشی/جعلی ساخته نشده؛ تا مالک معامله مسیر واقعی را ارائه نکند، «عدم امکان معامله قبل از تأیید» در سطح سامانه پذیرش نهایی ندارد.
4. **Growth:** receiver واقعی و PostgreSQL اختصاصی حاضر بودند، اما آزمون ترکیبی G10 در رقابت referralها شکست خورد. هیچ ادعای delivery/readback برای رویداد تأیید Business فراتر از پاسخ آزموده‌شدهٔ B1 ثبت نمی‌شود.
5. **گیت‌های انتشار:** SMS واقعی اجرا نشده؛ B3 بازیابی به socket خصوصی Linux محدود است و روی Windows دور زده نشد.
6. **D01:** سازگاری working tree با هم اجرا شده، اما revisionهای دقیق این قابلیت‌ها در commitهای immutable قرار نگرفته‌اند و کاربر/مالک مجموعهٔ مجاز را تأیید نکرده است.

## ترتیب پیشنهادی commit برای بازبینی D01

این فهرست فقط فایل‌های مرتبط است؛ commit/stage انجام نشده و فایل‌های چندمنظوره باید هنگام آماده‌سازی با hunkهای جدا از تغییرات نامرتبط تفکیک شوند.

1. **SmartCoreBusiness — منبع قرارداد/داده و API دعوت**
   - `database/008_enforce_relationship_column_privileges.sql`, `database/009_customer_introducer_rejection.sql`
   - `src/application/businessInvitationAcceptance.js`, `businessInvitationIssuance.js`, `businessCustomerIntroducerApproval.js`
   - `src/http/businessReadHost.js`, `businessInvitationAcceptanceHandler.js`, `businessInvitationRevocationHandler.js`, `businessCustomerIntroducerPendingHandler.js`, `businessCustomerIntroducerRejectionHandler.js`, `businessCustomerRelationshipStatusHandler.js`, `internalServiceAuthentication.js`
   - `src/storage/postgresBusinessInvitationRepository.js`, `postgresBusinessRepository.js`
   - `scripts/runGrowthPostgresIntegration.js`, `package.json`
   - `tests/businessAccountFixture.js`, `businessCustomerIntroducerApproval.test.js`, `businessCustomerRelationshipStatusHandler.test.js`, `businessInvitation.test.js`, `businessInvitationIssuance.test.js`, `internalServiceAuthentication.test.js`, `invitationContactProof.test.js`, `postgresRls.integration.test.js`, `growthThreeOwner.integration.test.js`
   - `docs/BUSINESS_INVITATIONS.md`
2. **SmartCoreIdentity — قرارداد proof و BFF مصرف‌کننده**
   - `contracts/invitation-contact-proof-v1.json`, `contracts/bff-browser-business-read.openapi.yaml`
   - `docs/INVITATION_CONTACT_PROOF_V1.md`
   - `src/SmartCore.Identity.Api/InvitationContactProofs.cs`, و hunks مرتبط در `AccessTokens.cs`, `Contracts.cs`, `Program.cs`
   - `src/SmartCore.Identity.Bff.Host/BusinessReadHttp.cs`, `BrowserGuard.cs`, و hunks مرتبط در `BrowserBusinessRead.cs`, `HostConfiguration.cs`, `Program.cs`
   - `scripts/bff-business-checks.py`, `tests/SmartCore.Identity.Tests/AuthenticationChecks.cs`, `tests/SmartCore.Identity.Tests/Program.cs`
3. **arazgoldgalery — UI مصرف‌کننده و پذیرش مرورگر**
   - دعوت و پذیرش: `public/app.js`, `public/index.html`, `public/styles.css`, `e2e/invitation-flow.mjs`
   - وابستگی W01 که باید جداگانه بازبینی شود: `.env.example`, `README.md`, `package.json`, `package-lock.json`, `.gitignore`, `public/design-manifest.json`, `public/favicon.svg`, `public/smartcore.css`, `e2e/owner-flow.mjs`
4. **SmartCorePlatform — runner و مبنای قابل‌بازتولید**
   - `tools/p01/p01.mjs`, `tools/p01/README.md`, `tools/sync-design.mjs`
   - `docs/mvp/araz-v1/BACKLOG.json`, `BACKLOG.txt`, `FOUNDATION_BASELINE.md`, `NEXT_TASK.txt`
   - گزارش پذیرش زیر `copilot-reports/` در workspace root است و جزو Git repository ترکیبی نیست.
5. **SmartCoreBusinessCapability / Growth**
   - در این اجرای دعوت فایل معامله‌ای جدیدی به BusinessCapability افزوده نشد. تغییر/commit مرتبط با trade gate را فقط پس از قرارداد و پیاده‌سازی مالک endpoint پیشنهاد کنید. شکست G10 نیز باید مستقل از commitهای دعوت رفع/بازبینی شود.

تا تعیین revision set، بررسی hunkهای محلی و رفع موانع بالا، D01 و تسک‌های وابسته باز می‌مانند.

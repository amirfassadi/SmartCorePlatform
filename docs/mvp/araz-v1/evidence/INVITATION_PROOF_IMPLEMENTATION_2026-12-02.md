# پیاده‌سازی proof دعوت و پذیرش Business — 2026-12-02

## نتیجهٔ این اجرا

Issuer/verifier خصوصی Identity و برش پذیرش دعوت در Business/BFF پیاده‌سازی شده‌اند. آزمون واحد Business و بررسی syntax پاس شدند؛ اما اجرای PostgreSQL، .NET، BFF زنده و Chromium در این محیط ممکن نشد. بنابراین هیچ‌یک از مسیرهای پذیرش واقعی آراز یا فقیه‌یار در این گزارش PASS عملیاتی محسوب نمی‌شود و هیچ تسکی کامل اعلام نشده است.

تغییرات محلی پیشین حفظ شدند. هیچ commit، push، merge، deploy، ارسال پیام واقعی یا تغییر دادهٔ واقعی انجام نشد. در ریپوهای کاری AGENTS قابل‌اعمال پیدا نشد؛ تنها فایل‌های AGENTS یافت‌شده زیر `node_modules` بودند.

## مبنا و وضعیت Git

| ریپو | branch | HEAD | وضعیت مرتبط |
|---|---|---|---|
| SmartCoreBusiness | `codex/business-domain-validation` | `193353848bcd427195bb71529f0cd8b0ce1a3493` | تغییرات محلی فراوان و قبلی؛ حفظ شدند |
| SmartCoreIdentity | `codex/unified-identity-ui` (دو commit جلوتر از upstream) | `dee9693985fb586c3bbc99841a10b57a41c64d7c` | تغییرات محلی فراوان و قبلی؛ حفظ شدند |
| SmartCorePlatform | `codex/unified-console` | `ced09c3bf78d35cb259c2f74ef4243b673f366ac` | تغییرات محلی فراوان و قبلی؛ حفظ شدند |
| arazgoldgalery | `main`، هنوز بدون commit | HEAD ندارد | فرانت محلی از قبل موجود؛ حفظ شد |
| faghihyar | `main`، هنوز بدون commit | HEAD ندارد | فرانت محلی از قبل موجود؛ حفظ شد |

## قرارداد و مرز اعتماد

- Identity مالک نشست، Person و تماس حساب آماده/تأییدشده است. قرارداد نسخه‌دار در `SmartCoreIdentity/contracts/invitation-contact-proof-v1.json` قرار دارد.
- Identity از primitive امضای موجود `AccessTokens` استفاده می‌کند؛ الگوریتم رمزنگاری جدیدی اضافه نشده است. assertion کوتاه‌عمر به actor، session/epoch، `invitationId`، `businessId`، `purpose`، audience ثابت، شناسهٔ یکتا و HMAC تماس متصل است. تماس خام در assertion قرار نمی‌گیرد.
- issuer/verifier خصوصی فقط در Development/Testing، با feature flag خاموش به‌طور پیش‌فرض، اتصال loopback و کلید سرویس مستقل فعال می‌شوند. مرورگر actor، تماس verified یا proof را تعیین نمی‌کند. نشست معتبر به‌تنهایی مخاطب دعوت را اثبات نمی‌کند؛ Business، method و commitment مخاطب را با مقدار برگشتی Identity مقایسه می‌کند.
- خطای قالب کلید سرویس که در تنظیم harness دیده شد رفع شد: کلید canonical base64url اکنون با بررسی ۳۲ بایت decode می‌شود و با کلیدهای Identity مقایسه می‌شود. برای decode کانونی آزمون اضافه شد؛ اجرای .NET آن در این محیط ممکن نبود.
- BFF فقط نشست، CSRF و origin را به مسیر داخلی متصل می‌کند. توکن دعوت از fragment خوانده و از history پاک می‌شود؛ در browser storage قرار نمی‌گیرد. route پذیرش بدون feature flag آماده نیست.
- Business مالک اعتبار دعوت، recipient match، مصرف تک‌اثری و ایجاد رابطه است. مصرف دعوت و ایجاد رابطه در یک تراکنش PostgreSQL همان Business انجام می‌شوند؛ تراکنش توزیع‌شده بین Identity و Business ادعا نمی‌شود. خطای مرحلهٔ Business، state اتمیک دعوت/رابطه را commit نمی‌کند.
- پذیرش CUSTOMER آراز به callback رابطهٔ `PendingApproval` با معرف ثابت دعوت متصل است؛ این بسته مسیر تأیید معرف را تکمیل نمی‌کند و دسترسی معامله پیش از تأیید نباید ایجاد شود.
- پذیرش STAFF فقیه‌یار فقط رابطهٔ Business را هدف می‌گیرد؛ Position، Assignment، grant حقوقی و دسترسی پرونده ساخته نمی‌شود. proof دعوت، Party-account linking فقیه نیست و F-I01 باز می‌ماند.

## کد و فایل‌های مرتبط

- Identity: `contracts/invitation-contact-proof-v1.json`، `docs/INVITATION_CONTACT_PROOF_V1.md`، `src/SmartCore.Identity.Api/InvitationContactProofs.cs`، `AccessTokens.cs` و `Program.cs`؛ آزمون `tests/SmartCore.Identity.Tests/AuthenticationChecks.cs`.
- Identity BFF: `src/SmartCore.Identity.Bff.Host/BrowserGuard.cs`، `HostConfiguration.cs`، `BrowserBusinessRead.cs` و `BusinessReadHttp.cs`.
- Business: migration افزایشی `database/004_invitation_contact_proof.sql`؛ `src/identity/invitationContactProofClient.js`؛ `src/application/businessInvitationAcceptance.js`؛ `src/storage/postgresBusinessInvitationRepository.js`؛ handler و host داخلی؛ آزمون `tests/invitationContactProof.test.js`.
- اجرای تکرارپذیر: `repos/SmartCorePlatform/tools/p01/p01.mjs` و `repos/SmartCoreIdentity/scripts/bff-account-smoke.py` برای کلید proof مجزا، role اجرایی Business، feature flagهای محدود و اتصال BFF تنظیم شدند.
- رابط‌ها: صفحه‌های پذیرش در `repos/arazgoldgalery/public/` و `repos/faghihyar/public/` موجودند؛ این نوبت در Chromium اجرا نشدند.
- هر دو backlog JSON/TXT به‌صورت partial به‌روز شدند. وابستگی‌ها حفظ شدند؛ B02/B03/F-B02 بسته نشده‌اند.

## آزمون‌ها و موانع

| فرمان/بررسی | نتیجه |
|---|---|
| `npm test` در `repos/SmartCoreBusiness` | PASS: 36/36 تست واحد؛ شامل binding proof، رد mismatch، ارتباط transport خصوصی و orchestration پذیرش. این تست‌ها جای DB یا پذیرش مرورگر نیستند. |
| `node --check` برای fixture، P01، client و JS هر دو فرانت | PASS |
| `ast.parse` برای `bff-account-smoke.py` و `bff-business-checks.py` | PASS |
| `git diff --check` در ریپوهای درگیر | PASS؛ هشدارهای تبدیل LF/CRLF بدون خطای whitespace |
| `assert_ports_available` با `SMARTCORE_E2E_PORT_OFFSET=20000` | PASS؛ listenerهای آزمون آزاد بودند |
| بررسی listenerهای پیش‌فرض P01 | FAIL ایمن در `127.0.0.1:7443`؛ فرایندی متوقف نشد. |
| .NET / PostgreSQL اختصاصی | اجرا نشد: `dotnet` نصب/در PATH نیست و URLهای admin/runtime/Identity/BFF آزمون تنظیم نشده‌اند. `psql` موجود است، اما محیط دیتابیس اختصاصی قابل استفاده ارائه نشده است. |
| migration 004، آزمون PostgreSQL/RLS، routeهای زنده و Chromium | اجرا نشدند؛ نبود .NET و DB مانع راه‌اندازی API/BFF بود. هیچ health-check به‌عنوان PASS مرورگر شمرده نشده است. |

`PasswordResetChecks`: گزارش قبلی فقط exception sanitizeشدهٔ میانی را داشت و stack/check مشخصی برای تشخیص علت موجود نیست. اجرای سبز بعدی علت را اثبات نمی‌کند؛ علت ریشه‌ای باز می‌ماند و assertion یا کنترل امنیتی حذف نشده است.

## پذیرش مستقل محصولات

### آراز

- **پیشرفت:** مسیر مشترک proof و endpoint پذیرش Business/BFF پیاده شده؛ CUSTOMER در پیاده‌سازی برای `PendingApproval` و معرف ثابت طراحی شده است. آزمون واحد Business 36/36 پاس شد.
- **آزموده‌نشده:** تماس درست/نادرست در Identity زنده، پذیرش DB، replay/رقابت PostgreSQL، CSRF/origin در مسیر دعوت، صفحه Chromium آراز و عدم دسترسی معامله قبل از تأیید.
- **باز:** مجوز مشتری برای دعوت، تحویل مخاطب، پذیرش زنده و approval/audit همان معرف در B03؛ D01/revision و وابستگی‌های قبلی نیز بازند.

### فقیه‌یار

- **پیشرفت:** شاخهٔ STAFF در پذیرش مشترک پیاده شده تا صرفاً رابطهٔ مؤسسه ایجاد کند؛ آزمون واحد مشترک 36/36 پاس شد.
- **آزموده‌نشده:** login/پذیرش روی origin فقیه، تماس صحیح/غلط، PostgreSQL و نبود Position/Assignment/grant/case access در اجرای زنده.
- **باز:** F-I01 و proof مستقل Party-account link، readiness واقعی مالک و پذیرش Chromium/DB فقیه. PASS آراز برای فقیه شاهد محسوب نشده است.

### مسیر مشترک

- **پیشرفت:** قرارداد versioned، issuer/verifier خصوصی، binding، کلید سرویس مجزا، route BFF با نشست/CSRF/origin و تراکنش محلی Business پیاده شده‌اند.
- **آزموده‌نشده:** migration/RLS اجرا، کلیدهای runtime، BFF/Identity زنده، rollback/retry واقعی و آزمون پذیرش اختصاصی Chromium.
- **بستهٔ بعدی کوچک:** فراهم‌کردن .NET 10 و PostgreSQL مجزای آزمون، اجرای `node .\\tools\\p01\\p01.mjs test` با `SMARTCORE_E2E_PORT_OFFSET=20000`، سپس flow واقعی پذیرش از BFF و Chromium برای هر دو origin. پذیرش و آزمون را جداگانه برای آراز و فقیه ثبت کنید.

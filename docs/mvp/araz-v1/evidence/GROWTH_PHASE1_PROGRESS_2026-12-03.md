# SmartCoreGrowth Phase 1 progress — 2026-12-03

## وضعیت اولیه و محدوده

این گزارش ادامهٔ شواهد قبلی `GROWTH_PHASE1_IMPLEMENTATION_2026-12-03.md` و
`GROWTH_PHASE1_INTEGRATION_2026-12-03.md` است؛ PASSهای آن‌ها به‌عنوان اجرای
تازه یا تکمیل کل مرحله تلقی نشده‌اند. گزارش‌های قبلی و کد فعال Business،
Identity، Growth و BFF با تغییرات فعلی تطبیق داده شدند.

Branch/HEAD ابتدای این برش:

| ریپو | Branch | HEAD |
| --- | --- | --- |
| SmartCoreBusiness | `codex/business-domain-validation` | `1933538` |
| SmartCoreIdentity | `codex/unified-identity-ui` | `dee9693` |
| SmartCoreGrowth | `main` | `c53d623` |
| SmartCorePlatform | `codex/unified-console` | `201a3b9` |

هر چهار worktree از قبل تغییرات محلی داشتند؛ SmartCorePlatform همچنین حذف
staged قبلی `SmartCoreIOT` را داشت. این تغییرات حفظ شدند. commit، push، deploy،
پیام واقعی یا تغییر دادهٔ عملیاتی انجام نشد.

## تغییر این برش

### آراز / SmartCoreBusiness — تأیید معرف

- Migration `006_customer_introducer_approval.sql` وضعیت و شواهد تأیید را
  ذخیره می‌کند، RLS و مجوز ستون‌ها را محدود می‌سازد و audit تغییرناپذیر دارد.
- عملیات PostgreSQL فقط به همان معرف ثبت‌شده، در نقش مالک فعال همان Business،
  اجازهٔ تأیید می‌دهد. self-approval، cross-business، STAFF، معرف معلق و
  درخواست نامعتبر رد می‌شوند. retry هم‌زمان idempotent است.
- ثبت تأیید، audit و رخداد `INTRODUCER_APPROVED` در Growth outbox یک تراکنش
  هستند. آزمون شکست مجوز درج outbox ثابت کرد که خطا، تغییر وضعیت و audit را
  rollback می‌کند.
- source invitation اصلی حفظ می‌شود. هیچ معامله‌ای از این عملیات ایجاد یا
  مجاز نمی‌شود.
- endpoint داخلی امضاشده و BFF session-bound با CSRF/origin guard و feature
  gate افزوده شد؛ قرارداد OpenAPI نیز به‌روز شد.
- README و راهنمای دعوت Business، Growth integration و backlog آراز به‌روز
  شدند. B03 همچنان `partial` است.

### رفتار فقیه‌یار

آزمون PostgreSQL همان مالک Business، رد تأیید برای STAFF را نیز بررسی می‌کند؛
این invariant، پذیرش مستقل فقیه‌یار یا تکمیل F-B02 محسوب نمی‌شود. پذیرش STAFF
همچنان نباید Position، Assignment، grant حقوقی یا دسترسی پرونده بسازد.

## فرمان‌ها و نتیجهٔ آزمون

### Business

اجرا روی دیتابیس اختصاصی `smartcore_business_test` در P01 PostgreSQL؛ متغیرهای
اتصال از `credentials.env` محلی خوانده شدند و در خروجی/گزارش ثبت نشدند:

```powershell
Set-Location E:\miranco.project\SmartCorePlatform\repos\SmartCoreBusiness
npm run test:all
```

نتیجه: **41/41 تست واحد و 4/4 تست PostgreSQL پاس**. Migrationهای
`001` تا `006` حاضر بودند. آزمون PostgreSQL شامل رقابت و retry تأیید، audit،
outbox، rollback اتمیک در خطای درج outbox و جداسازی کسب‌وکارها بود. Growth
receiver در این harness هنوز sink درون‌حافظه‌ای است؛ این اجرا تحویل به Growth
PostgreSQL را ثابت نمی‌کند.

### Growth

```powershell
Set-Location E:\miranco.project\SmartCorePlatform\repos\SmartCoreGrowth
npm run test:unit
```

نتیجه: **7/7 تست واحد پاس**. در این اجرا آزمون Growth PostgreSQL اجرا نشد.

### Identity/BFF

در اجرای P01 قبلی همین برش:

- build میزبان BFF و build harness آزمون Identity موفق بود.
- Identity روی PostgreSQL اختصاصی P01، **313 check** را پاس کرد؛ خروجی نهایی
  test harness: `RESULT: 313 checks passed`.

این اجرا مسیر HTTP تأیید معرف را از BFF تا Business در مرورگر Chromium باز نکرد؛
مرورگر واقعی، Originهای دو محصول و console این endpoint در این نوبت آزموده
نشدند. آزمون‌های ورود/نشست قبلی جای این پذیرش را نمی‌گیرند.

## وضعیت G09–G14

| شناسه | وضعیت | شاهد/مانع |
| --- | --- | --- |
| G09 | بسته‌شده بر مبنای گزارش و اجرای قبلی | Identity build/regression و PostgreSQL اختصاصی؛ این برش 313 check را دوباره گزارش می‌کند. |
| G10 | باز، partial | مسیر Ready → outbox امضاشده → Growth PostgreSQL، retry پس از 503 و deduplication در گزارش قبلی آزموده شد. اما مسیر واقعی صدور و پذیرش referral پلتفرمی در Identity/BFF وجود ندارد؛ حفظ معرف اولیهٔ پلتفرم هنوز اثبات نشده است. |
| G11 | باز | تست Business فعلی sink درون‌حافظه‌ای دارد؛ harness قابل‌بازتولید با Identity، Business و Growth PostgreSQL مستقل، دو معرف کسب‌وکاری و retry/قطعی/out-of-order/tenant isolation هنوز ساخته و اجرا نشده است. |
| G12 | باز | صفحات/مسیرهای دعوت موجود، مسیر کامل صدور از BFF و UI را ثابت نمی‌کنند. provider اجرایی Communication برای تحویل دعوت پیدا نشد؛ لینک/توکن با پیام تحویل‌شده برابر نیست. |
| G13 | باز، برش تأیید انجام‌شده | تأیید Business، audit، outbox و route امن BFF پیاده و آزمون‌های Business پاس شدند. مسیر عملیاتی معامله در Business/BusinessCapability پیدا نشد تا gate پس از تأیید متصل شود؛ آزمون BFF/Chromium و Growth PostgreSQL نیز باز است. نمایش/اطلاع‌رسانی معرف و سایر وابستگی‌های B03 بازند. |
| G14 | باز | معیارهای مرحلهٔ اول شواهد کامل ندارند؛ نباید بسته شود. |

`ROADMAP.md` و Araz `BACKLOG.json`/`BACKLOG.txt` فقط برای پیشرفت دارای شاهد
به‌روز شدند. تیک کامل B03 یا G13 زده نشد. پذیرش Faghih از PASS آراز نتیجه‌گیری
نشده است.

Notion در بررسی قبلی به sign-in/403 رسیده بود؛ صفحهٔ تکراری ساخته نشد و این
گزارش/ROADMAP محلی تنها به‌روزرسانی انجام‌شده است. همگام‌سازی Notion باز است.

## فایل‌های متعلق به این برش

- `repos/SmartCoreBusiness/database/006_customer_introducer_approval.sql`
- `repos/SmartCoreBusiness/src/application/businessCustomerIntroducerApproval.js`
- `repos/SmartCoreBusiness/src/http/businessCustomerIntroducerApprovalHandler.js`
- `repos/SmartCoreBusiness/src/storage/postgresBusinessInvitationRepository.js`
- `repos/SmartCoreBusiness/src/http/businessReadHost.js`
- `repos/SmartCoreBusiness/src/http/internalServiceAuthentication.js`
- `repos/SmartCoreBusiness/tests/businessCustomerIntroducerApproval.test.js`
- `repos/SmartCoreBusiness/tests/internalServiceAuthentication.test.js`
- `repos/SmartCoreBusiness/tests/postgresRls.integration.test.js`
- `repos/SmartCoreBusiness/package.json`
- `repos/SmartCoreBusiness/README.md`
- `repos/SmartCoreBusiness/docs/BUSINESS_INVITATIONS.md`
- `repos/SmartCoreIdentity/src/SmartCore.Identity.Bff.Host/HostConfiguration.cs`
- `repos/SmartCoreIdentity/src/SmartCore.Identity.Bff.Host/BusinessReadHttp.cs`
- `repos/SmartCoreIdentity/src/SmartCore.Identity.Bff.Host/BrowserBusinessRead.cs`
- `repos/SmartCoreIdentity/src/SmartCore.Identity.Bff.Host/BrowserGuard.cs`
- `repos/SmartCoreIdentity/contracts/bff-browser-business-read.openapi.yaml`
- `repos/SmartCoreGrowth/docs/INTEGRATION.md`
- `repos/SmartCoreGrowth/docs/ROADMAP.md`
- `repos/SmartCorePlatform/docs/architecture/SMARTCORE_GROWTH.md`
- `repos/SmartCorePlatform/docs/mvp/araz-v1/BACKLOG.json`
- `repos/SmartCorePlatform/docs/mvp/araz-v1/BACKLOG.txt`

فهرست بالا فایل‌های تغییرکردهٔ این برش را نشان می‌دهد؛ به‌علت dirty بودن قبلی
worktreeها، کل تغییرات محلی ریپوها staging یا commit نشدند.

## بستهٔ بعدی

1. مالک BusinessCapability/معامله باید endpoint و قاعدهٔ server-side برای رد
   معامله تا تأیید معرف را مشخص کند؛ سپس قبل/بعد از تأیید در آزمون DB/API ثابت
   شود.
2. برای G11 یک harness سه‌مالک با دیتابیس‌های اختصاصی مستقل و receiver واقعی
   Growth PostgreSQL بسازید؛ sink درون‌حافظه‌ای به‌عنوان اتصال زنده پذیرفته
   نیست.
3. مسیر صدور referral پلتفرمی و اتصال پذیرش آن به ثبت‌نام Ready در Identity
   طراحی شود؛ timestamp پذیرش نباید از زمان ثبت‌نام جعل شود و retry بین
   storageهای مالک باید صریح باشد.
4. G12 فقط پس از اتصال BFF/UI و مسیر تحویل واقعی یا ثبت محدودیت provider،
   با پذیرش مرورگری جداگانهٔ هر محصول ارزیابی شود.
5. پس از شواهد بالا، G14 و Notion بازبینی شوند. تا آن زمان تیک کامل نزنید.

**وضعیت ثبت:** commit و push انجام نشد. تغییرات موجود staging/revert نشدند؛
SmartCorePlatform دارای حذف staged قبلی `SmartCoreIOT` بود و دست‌نخورده باقی
ماند.

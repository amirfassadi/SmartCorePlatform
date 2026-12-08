# اتصال دو فرانت HTTPS/BFF — 2026-12-02

## نتیجه

هر دو فرانت مستقل به BFF و Identity موجود وصل شدند: آراز در
`https://localhost:7443/` و فقیه‌یار در `https://127.0.0.2:7444/`.
اتصال با originهای متفاوت است تا cookieهای host-only واقعاً جدا بمانند؛
تفکیک صرف port کافی نیست. BFF، نشست، session store، کلیدهای MAC و key ring
فقیه از آراز جدا هستند و Identity مشترک باقی مانده است. هیچ API پرونده،
موتور workflow یا حساب هویتی موازی ساخته نشد.

## وضعیت اولیه و تغییرات محلی

در تاریخ اجرا، وضعیت Git پیش از ثبت این گزارش چنین بود:

| ریپو | branch | HEAD | وضعیت |
|---|---|---|---|
| SmartCorePlatform | `codex/unified-console` | `ced09c3` | تغییرات محلی و فایل‌های untracked متعدد؛ حفظ شدند |
| SmartCoreIdentity | `codex/unified-identity-ui` | `dee9693` | تغییرات محلی و فایل‌های untracked متعدد؛ حفظ شدند |
| SmartCoreBusiness | `codex/business-domain-validation` | `1933538` | تغییرات محلی و فایل‌های untracked متعدد؛ حفظ شدند |
| arazgoldgalery | `main` | HEAD موجود نیست | فایل‌های untracked؛ commit/HEAD فرانت وجود ندارد |
| faghihyar | `main` | HEAD موجود نیست | فایل‌های untracked؛ commit/HEAD فرانت وجود ندارد |

تغییرات قبلی در ریپوهای مشترک حفظ شد؛ هیچ commit، push، merge، deploy،
تغییر DNS، ارسال پیام واقعی یا دستکاری داده واقعی انجام نشد.

## پیاده‌سازی

- ابزار محلی P01 اکنون `start araz`, `start faghih` و `start both` را پشتیبانی
  می‌کند؛ اجرای بدون آرگومان همچنان آراز است. مدیریت PID از رکوردهای P01
  استفاده می‌کند و اجرای دو origin مستقل است.
- فقیه‌یار از origin جدا و BFF/session store/key material/key ring مستقل
  استفاده می‌کند. مسیرهای HTTPS به shell و BFF متصل‌اند؛ token یا service key
  در browser storage قرار نمی‌گیرد.
- provisioning محلی برای دیتابیس نشست فقیه در Development و Testing از مسیر
  موجود استفاده می‌کند. migrationها در SmartCoreBusiness و schema/APIهای
  Identity در ریپوهای مالک باقی می‌مانند.
- CSS و فونت‌های طراحی مشترک آراز از ingress/BFF قابل دریافت شدند؛
  favicon اختصاصی هر دو برند نیز بدون پاسخ خطای خودکار مرورگر ارائه می‌شود؛
  آزمون ingress مسیر favicon آراز و origin فقیه را پوشش می‌دهد.
- آزمون Chromium دوفرانت مسیرهای ورود/خروج، CSRF، origin و جدایی نشست را
  بررسی می‌کند و خطاهای console را به پاسخ‌های امنیتی مورد انتظار محدود
  می‌کند. READMEهای P01 و فقیه‌یار دستورهای اجرا و محدودیت‌های پذیرش را
  توضیح می‌دهند.

فایل‌های اصلی تغییرکرده/افزوده‌شده در این بسته:

- `repos\SmartCorePlatform\tools\p01\p01.mjs` و `tools\p01\README.md`
- `repos\SmartCoreBusiness\scripts\provisionLocalPostgres.js`
- `repos\SmartCoreIdentity\deploy\development\https-ingress.mjs`,
  `src\SmartCore.Identity.Bff.Host\Program.cs`,
  `tests\ingress\https-ingress.test.mjs`,
  `scripts\bff-account-smoke.py`, `scripts\bff-registration-checks.py`,
  `web\identity\e2e\dual-frontends.mjs`
- `repos\arazgoldgalery\public\index.html`,
  `public\favicon.svg`
- `repos\faghihyar\public\index.html`, `public\favicon.svg`,
  `scripts\dev.mjs`, `README.md`
- `docs\mvp\araz-v1\BACKLOG.json`, `BACKLOG.txt`,
  `docs\mvp\faghih-v1\BACKLOG.json`, `BACKLOG.txt`

## فرمان‌های بازتولید

از workspace root:

```powershell
node .\repos\SmartCorePlatform\tools\p01\p01.mjs doctor
node .\repos\SmartCorePlatform\tools\p01\p01.mjs start both
node .\repos\SmartCorePlatform\tools\p01\p01.mjs stop
node .\repos\SmartCorePlatform\tools\p01\p01.mjs test-bff-dual
node .\repos\SmartCorePlatform\tools\p01\p01.mjs start both
node .\repos\SmartCorePlatform\tools\p01\p01.mjs status
```

آزمون‌های مرتبط:

```powershell
Set-Location .\repos\SmartCoreIdentity
$env:PATH = 'D:\Program Files\Git\usr\bin;' + $env:PATH
node --test tests\ingress\https-ingress.test.mjs

Set-Location ..\faghihyar
npm ci --ignore-scripts --no-audit --no-fund
npm run build

Set-Location ..\SmartCorePlatform
node tools\sync-design.mjs --faghih ..\faghihyar --check
node tools\sync-design.mjs --araz ..\arazgoldgalery --check
```

`test-bff-dual` از پایگاه‌های داده نام‌گذاری‌شده Testing استفاده می‌کند و
PostgreSQL موجود را restart نمی‌کند. این اجرا ورود موفق/ناموفق، CSRF مفقود و
نامعتبر، نشست ناشناس، logout، رد origin متقاطع، رد cookie نشست قدیمی و جدایی
cookie/session دو host را در Chromium بررسی کرد. fixture مالک فقط در
`smartcore_business_test` بود و پس از آزمون پاک‌سازی شد؛ اثبات persistence پس
از restart در این حالت ادعا نمی‌شود.
ابتدا اجرای آزمون در حالی انجام شد که ingressهای Development پورت‌های HTTPS
را اشغال می‌کردند و harness پیش از readiness متوقف شد؛ پس از `p01 stop`
(فقط فرایندهای برنامه‌ای ثبت‌شده، نه PostgreSQL) اجرای مجدد کامل PASS شد.

## نتایج

- `node .\repos\SmartCorePlatform\tools\p01\p01.mjs start both`: موفق؛
  buildهای .NET بدون warning/error، migrationهای Business از قبل اعمال‌شده،
  و health همهٔ سرویس‌های loopback و هر دو HTTPS ingress موفق.
- `node .\repos\SmartCorePlatform\tools\p01\p01.mjs test-bff-dual`: موفق؛
  B1/B2 و آزمون Chromium دوفرانت با دیتابیس آزمون مجزا.
- `node --test tests\ingress\https-ingress.test.mjs`: موفق.
- `npm run build` در `repos\faghihyar`: موفق.
- `node tools\sync-design.mjs --faghih ..\faghihyar --check` و
  `--araz ..\arazgoldgalery --check`: موفق.
- مرورگر Chromium واقعی روی Development: هر دو shell با HTTP 200؛ فقیه RTL و
  viewport موبایل 390px بدون overflow؛ favicon هر دو برند و CSS/font آراز
  HTTP 200؛ CSRF مفقود یا
  نامعتبر 403؛ نشست ناشناس 401؛ cookieها Secure، HttpOnly، SameSite=Lax،
  Path=/ و host-only روی hostهای متفاوت؛ هیچ JavaScript page error، 404، 5xx
  یا پاسخ شبکهٔ غیرمنتظره وجود نداشت. console فقط پاسخ‌های 401/403 مورد انتظار
  آزمون‌های بدون ورود/CSRF را گزارش کرد.
- `p01 status` در انتهای اجرا سالم بود و PostgreSQL روی
  `127.0.0.1:55432` فعال ماند. سرویس‌های برنامه‌ای Development پس از آزمون
  دوباره بالا آورده شدند و در پایان سالم بودند.

## امنیت و معیارهای باز

کنترل‌های CSRF، HTTPS محلی، cookie امن، جداسازی host، release gateهای Identity
و محدودیت‌های production غیرفعال نشدند. هیچ SMS یا پیام واقعی ارسال نشد.
`test-bff-dual` حساب/پرونده واقعی نمی‌سازد و مسیر پرونده‌ای غیرفعال پاسخ
موفقیت‌نما نمی‌دهد.

موارد باز:

- B3 بازیابی حساب/HTTP/Chromium به socket اپراتوری Linux-only نیاز دارد و در
  Windows اجرا نشد؛ گیت‌های انتشار Identity باید حفظ شوند.
- D01 آراز و معیارهای کامل P01/D02/I01/P02 همچنان بازند؛ BFF dual آزمون کامل
  release یا پذیرش محصول نیست.
- F-D01 و F-D02 همچنان منتظر تصمیم مالک‌اند؛ F-I01 و F-B01 بازند.
- F-P01 اکنون `in_progress/partial` است: اتصال و تفکیک نشست اثبات شد، اما
  پذیرش چندمؤسسه، قرارداد کامل API پرونده و فایل خصوصی انجام نشده است.
- F-U01 همچنان partial است؛ LegalServices API، case list/form و فایل خصوصی
  موجود نیستند. هیچ دادهٔ عملیاتی جعلی نمایش داده نمی‌شود.
- persistence پس از restart در حالت `test-bff-dual` اجرا نشده؛ آزمون آن نیازمند
  اجرای جداگانه و مجاز P01 است.

## گام بعد

1. تکمیل و تصمیم مالک برای D01 آراز و سؤال‌های F-D01/F-D02؛ بدون حدس یا pin
   ساختگی نسخه‌ها.
2. اجرای مجاز B3 روی Linux با پیش‌نیاز اپراتوری خصوصی، سپس تکمیل گیت‌های
   انتشار Identity.
3. API پرونده و مجوزها در SmartCoreBusinessCapability، پس از گیت‌های دامنه؛
   سپس F-P01 برای چندمؤسسه/فایل خصوصی و F-U01 برای مسیر واقعی پرونده.
4. ادامهٔ W01/W02 آراز بدون تغییر مسیر مالک یا نتیجه‌گیری از PASSهای فقیه.

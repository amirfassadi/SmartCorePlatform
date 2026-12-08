# گزارش اتصال proof دعوت و regression دوفرانت — 2026-12-02

## خلاصه

پذیرش دعوت به Identity proof معتبر متصل نشد، چون در کد جاری verifier سمت سرور و قرارداد قابل‌مصرفی وجود ندارد که proof را به نشست actor، دعوت، purpose، business، مخاطب، expiry و replay متصل کند. endpoint یا UI موفقیت‌نمای دعوت ایجاد نشد و مسیر مصرف دعوت همچنان fail-closed است.

کار مستقل قابل اجرا، ایزوله‌سازی پورت‌های harness و اجرای مجدد regression واقعی BFF دوفرانت بود. اجرای Chromium با offset برابر 20000 و اجرای suite کامل P01 موفق شدند. این شواهد به معنی پذیرش دعوت، تکمیل B02/B03 یا F-I01 نیستند.

## وضعیت اولیه و revisionها

وضعیت Git و کد در شروع کار بررسی شد. ریپوهای مشترک از قبل تغییر محلی داشتند؛ آن‌ها حفظ شدند و هیچ reset، stash، commit، push، merge یا deploy انجام نشد.

| ریپو | Branch | HEAD |
|---|---|---|
| SmartCorePlatform | `codex/unified-console` | `ced09c3bf78d35cb259c2f74ef4243b673f366ac` |
| SmartCoreBusiness | `codex/business-domain-validation` | `193353848bcd427195bb71529f0cd8b0ce1a3493` |
| SmartCoreIdentity | `codex/unified-identity-ui` | `dee9693985fb586c3bbc99841a10b57a41c64d7c` |
| SmartCoreBusinessCapability | `codex/business-capability-validation` | `b9904e53f85be43b269b6ea56f4661982cec0f76` |
| arazgoldgalery | `main` (بدون commit/HEAD) | ندارد |
| faghihyar | `main` (بدون commit/HEAD) | ندارد |

تغییرات قبلی در working treeها مانع شناخت قراردادها و اجرای harness نشد، اما مجموعه revision مشترک pin نشده است. D01 آراز و گیت‌های انتشار Identity همچنان بازند؛ recovery اپراتوری Identity نیز Linux-only باقی ماند.

## بررسی مرز proof و رفتار فعلی

- Business در [BUSINESS_INVITATIONS.md](../repos/SmartCoreBusiness/docs/BUSINESS_INVITATIONS.md) و migration موجود، domain/persistence دعوت را دارد؛ این برش شامل verifier تماس یا endpoint پذیرش عمومی نیست.
- نشست BFF و Identity `/me` هویت حساب و تماس تأییدشدهٔ خود حساب را نشان می‌دهند، اما به‌تنهایی اثبات مخاطب یک دعوت معین نیستند.
- proof دعوت با اتصال PartyAssertion به حساب دو عملیات متفاوت است؛ هیچ‌کدام از کد ملی، موبایل، PersonId یا role ارسالی مرورگر به‌عنوان proof استفاده نشد.
- Party-account link، proof issuer، endpoint دعوت و پذیرش آراز/فقیه ساخته نشدند. به همین علت آزمون مرورگری دعوت معتبر/نامعتبر، replay دعوت یا رابطه محصولی قابل اجرا نبود؛ regression ورود BFF جایگزین این پذیرش نیست.
- در این نوبت منطق production حساب/recovery، grant حقوقی، Workforce، API پرونده یا قواعد تجاری برندها تغییر نکرد؛ تغییرات Identity مربوط به ابزارها و آزمون‌های harness بودند.

## پیاده‌سازی harness

پورت‌های آزمون اکنون با `SMARTCORE_E2E_PORT_OFFSET` یا overrideهای مستقل انتخاب می‌شوند؛ originهای مرورگر به پورت‌های انتخاب‌شده وصل‌اند. preflight برخورد را پیش از راه‌اندازی listener رد می‌کند و فرایند فعال را متوقف نمی‌کند. برای جداسازی cookie/session، originهای loopback مجزا حفظ می‌شوند.

فایل‌های تغییرکرده/ایجادشده:

- [p01.mjs](../repos/SmartCorePlatform/tools/p01/p01.mjs) و [README.md](../repos/SmartCorePlatform/tools/p01/README.md): انتقال پورت‌های آزمون و دستورهای اجرا.
- [bff_test_ports.py](../repos/SmartCoreIdentity/tools/bff_test_ports.py) (جدید): host/port، offset و preflight برخورد غیرمخرب.
- [bff-account-smoke.py](../repos/SmartCoreIdentity/scripts/bff-account-smoke.py)، [bff-account-checks.py](../repos/SmartCoreIdentity/scripts/bff-account-checks.py)، [bff-business-checks.py](../repos/SmartCoreIdentity/scripts/bff-business-checks.py)، [bff-registration-checks.py](../repos/SmartCoreIdentity/scripts/bff-registration-checks.py)، [bff-recovery-checks.py](../repos/SmartCoreIdentity/scripts/bff-recovery-checks.py): انتقال پیکربندی پورت و origin به subprocessها.
- [test-origins.mjs](../repos/SmartCoreIdentity/web/identity/e2e/test-origins.mjs) (جدید)، [account.mjs](../repos/SmartCoreIdentity/web/identity/e2e/account.mjs)، [registration.mjs](../repos/SmartCoreIdentity/web/identity/e2e/registration.mjs)، [recovery.mjs](../repos/SmartCoreIdentity/web/identity/e2e/recovery.mjs)، [dual-frontends.mjs](../repos/SmartCoreIdentity/web/identity/e2e/dual-frontends.mjs): originهای پیکربندی‌شده برای Chromium.

### تلاش‌ها و اصلاح harness

1. تلاش اول در B1 به پورت پیش‌فرض Next متصل بود، نه پورت انتخاب‌شده. proxy با `SMARTCORE_NEXT_ORIGIN` به origin واقعی runner متصل شد.
2. تلاش بعدی به نام‌گذاری اشتباه متغیر/تابع پورت BFF فقیه برخورد کرد؛ پیکربندی اصلاح شد.
3. اجرای نهایی با offset مستقل به Chromium رسید و موفق شد. هیچ listener متعلق به کاربر متوقف نشد.

## آزمون‌ها و نتیجه

| فرمان/بررسی | نتیجه |
|---|---|
| `$env:SMARTCORE_E2E_PORT_OFFSET='20000'; node .\repos\SmartCorePlatform\tools\p01\p01.mjs test-bff-dual` | موفق؛ Chromium واقعی دو origin، B1/B2، ورود/خروج، CSRF، رد origin متقاطع و جدایی نشست‌های host-only را آزمود. این آزمون، آزمون دعوت نبود. |
| `node .\repos\SmartCorePlatform\tools\p01\p01.mjs test` | موفق؛ 14 آزمون Capability، آزمون PostgreSQL مربوط به LegalServices، 32 تست واحد Business، 4 تست PostgreSQL Business و 305 بررسی Identity/BFF. |
| بررسی syntax فایل‌های JavaScript تغییرکرده و parse شش فایل Python تغییرکرده | موفق. |
| بررسی مستقل offsetها و `assert_ports_available` با یک loopback listener عمداً اشغال‌شده | موفق؛ پورت اشغال‌شده رد شد و listener بعد از preflight همچنان باز بود. |
| بررسی دعوت در Chromium/API | اجرا نشد؛ endpoint proof و پذیرش سرور وجود ندارد. هیچ PASS دعوت یا fixture به‌جای proof عملیاتی ادعا نمی‌شود. |

PostgreSQL آزمون restart نشد؛ دادهٔ آزمون واقعی/عملیاتی تغییر نکرد و پیام Identity واقعی ارسال نشد. بررسی health سرویس‌ها به‌تنهایی PASS مرورگر تلقی نشد.

### PasswordResetChecks

در اجرای کامل فعلی، بررسی‌های recovery از جمله محدودیت زمان پاسخ، replay و cooldown پاس شدند. سابقهٔ خطای قبلی فقط نتیجهٔ sanitizeشدهٔ `PasswordResetChecks` دارد و stack/check مشخصی برای تعیین علت در دسترس نبود. اجرای سبز امروز علت قبلی را اثبات نمی‌کند؛ علت ریشه‌ای باز می‌ماند و هیچ assertion یا کنترل امنیتی حذف نشد.

## وضعیت محصولی و معیارهای باز

### آراز

- **شاهد تازه:** regression مشترک BFF با Chromium روی پورت ایزوله پاس شد.
- **B02:** domain/persistence قبلی و آزمون‌های PostgreSQL آن برقرارند؛ این نوبت proof مخاطب، endpoint، تحویل یا مجوز مشتری دعوت‌کننده را اضافه/تأیید نکرد.
- **B03/W02:** پذیرش مشتری با همان معرف، تأیید/رد مجاز، منع self-approval و ممنوعیت دسترسی معامله پیش از تأیید هنوز پیاده و آزموده نشده‌اند.
- **باز:** D01 بدون revision pin بسته نمی‌شود؛ B02/B03/I03 و گیت‌های Identity باز می‌مانند.
- **بعدی:** قرارداد proof و سرور verifier را با مالک Identity/Business تثبیت کنید؛ سپس پذیرش transactional را با PostgreSQL و صفحه واقعی دعوت در Chromium جداگانه پیاده و آزمون کنید.

### فقیه‌یار

- **شاهد تازه:** همان regression دوفرانت/BFF برای origin فقیه و نشست مستقل در Chromium پاس شد؛ این شاهد فقیه را از PASS آراز نتیجه‌گیری نمی‌کند.
- **F-B02:** purpose=STAFF و persistence قبلی باقی است؛ proof واقعی مخاطب و پذیرش رابطه فقیه در این نوبت اجرا نشد.
- **F-I01:** باز/not_started؛ اتصال PartyAssertion به حساب و proof issuer پیاده نشد.
- **باز:** F-B01 هنوز readiness واقعی Identity و اثبات persistence را می‌خواهد؛ پذیرش دعوت نباید Position/Assignment، grant حقوقی یا دسترسی پرونده بسازد.
- **بعدی:** F-I01 را با قرارداد سروری proof و گیت انتشار Identity اجرا کنید؛ سپس STAFF acceptance را جدا از سیاست معرف آراز آزمون کنید.

### بخش مشترک

- **شاهد تازه:** پورت‌های قابل تنظیم، preflight غیرمخرب، CSRF، رد origin متقاطع و جدایی نشست دو origin بررسی شدند.
- **باز:** توکن proof مقید به دعوت/purpose/business/audience/expiry و جلوگیری از replay، endpoint مجاز و transaction مصرف دعوت/ایجاد رابطه هنوز نداریم.
- **گیت‌های جدا:** Party-account linking با invitation proof یکی نیست؛ به حساب، سازمان شخصی، Position، grant یا پرونده از صرف پذیرش دعوت دسترسی داده نمی‌شود.
- **بعدی:** ابتدا قراردادهای proof، مالک صدور/اعتبارسنجی، audience و رفتار replay را تصویب و در کد مالک پیاده کنید؛ تا آن زمان مسیر عمومی fail-closed بماند.

## به‌روزرسانی اسناد و نتیجه

هر دو `BACKLOG.json` و `BACKLOG.txt` آراز و فقیه با شاهد Chromium/پورت ایزوله و محدودیت آن به‌روزرسانی شدند. وضعیت‌های B02/B03، F-B02/F-I01، P01/F-P01 همچنان partial/open هستند؛ هیچ معیار دعوتی به‌خاطر regression ورود تیک نخورده است.

**معیارهای بسته‌شده در این نوبت:** پشتیبانی پورت‌های ایزوله در harness و regression دوفرانت BFF در Chromium.

**معیارهای مانع تکمیل:** Identity proof و قرارداد/issuer آن، endpoint و پذیرش transactional، سیاست مستقل رابطه آراز و فقیه، revision pin آراز، readiness واقعی مالک فقیه، و علت تاریخی خطای `PasswordResetChecks`.

هیچ commit، push، merge، deploy، ارسال پیام واقعی، تغییر DNS/VPS یا تغییر دادهٔ واقعی انجام نشد.

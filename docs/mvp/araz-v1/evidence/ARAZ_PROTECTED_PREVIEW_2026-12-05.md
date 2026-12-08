# Araz protected preview follow-up — 2026-12-05

## نتیجهٔ اجرایی

- **پیش‌نمایش قابل استقرار نیست.** artifact بررسی آفلاین ساخته شده، اما فقط shell استاتیک با `bffEnabled=false` است. Identity و BFF در Production راه‌اندازی را رد می‌کنند؛ Nginx موجود فقط loopback/HTTP است و reviewer authentication ندارد.
- **آمادگی استفادهٔ واقعی مشتری و معامله: خیر.** گیت‌های انتشار Identity، SMS واقعی و پذیرش B3 بازند؛ endpoint واقعی معامله در BusinessCapability وجود ندارد. هیچ endpoint یا موفقیت نمایشی اضافه نشد.
- تنظیم migration آزمون به اتصال key/value مورد انتظار Npgsql جدا شد. اجرای دوم `P01 test` با 322 بررسی Identity و آزمون‌های زمان‌بندی سبز شد؛ اجرای اول در یک assertion زمان‌بندی شکست داشت. assertion یا حد زمانی تغییر نکرد.
- اجرای کامل `test-bff` بدون skip Inventory و با Growth/PostgreSQL واقعی در گزارش قبلی همین روز exit 0 داشت؛ این پیگیری آن فرمان را دوباره اجرا نکرد. نتیجهٔ آن فقط شواهد working tree است.
- خروجی مستقل برای بازبینی در `repos/arazgoldgalery/deploy/static-review-20261205` قرار دارد و خروجی قدیمی `deploy/output` overwrite نشد.
- P01 PostgreSQL اختصاصی این پیگیری با `db-stop` متوقف و با `pg_ctl status` و `pg_isready` آفلاین بودنش تأیید شد. `p01.mjs status` پیش از توقف، طبق رفتار runner کلاستر را بالا آورد؛ آن را دوباره متوقف کردم. سپس فقط دایرکتوری اختصاصی همین اجرا (`SmartCorePlatform\P01` در TEMP) شامل DB/credentialهای آزمون حذف شد؛ cacheهای دیگر TEMP دست‌نخورده ماندند. هیچ Identity/Business process ثبت‌شده‌ای باقی نبود.
- روی همین DB آزمون، یک synthetic marker موقت ایجاد شد؛ `pg_dump -Fc` و `pg_restore --exit-on-error` در DB probe جدید موفق شدند و تعداد schema versionها و marker پس از restore تطبیق داشت. DB probe، marker و فایل dump پاک شدند؛ کلاستر دوباره متوقف شد. این شاهد فقط dump/restore دیتابیس آزمون است، نه backup عملیاتی preview.
- هیچ stage/commit/push/merge/deploy، اتصال VPS، تغییر DNS، فعال‌سازی workflow یا پیام واقعی انجام نشد. حذف staged قبلی `SmartCoreIOT` دست‌نخورده ماند. هیچ secret یا credential در این گزارش نیست.

## گیت‌های Identity و علت بازماندن preview

این گیت‌ها بر اساس کد و [فهرست release gates](../repos/SmartCoreIdentity/docs/implementation/RELEASE_GATES.md) بررسی شدند. صرف تغییر `ASPNETCORE_ENVIRONMENT` یا حذف شرط آن‌ها مجاز و کافی نیست.

| گیت جاری | علت/پیش‌نیاز | مسیر رفع واقعی |
|---|---|---|
| Identity API در `Program.cs` فقط Development/Testing را می‌پذیرد. | خود startup صریحاً تحویل، recovery، session و release gates را ناقص می‌داند. | ابتدا گیت‌های جدول release را با شواهد ببندید؛ سپس طراحی و آزمون production host/configuration انجام شود. شرط فعلی حذف یا با نام environment دور زده نشد. |
| BFF در `HostConfiguration.Load` فقط Development/Testing، HTTPS loopback ثابت، Identity loopback، listener loopback و certificate/key-ring خصوصی می‌پذیرد. | این B1 scaffold، host عمومی یا reviewer authentication ندارد؛ Business/Inventory/Growth نیز origin خصوصی می‌خواهند. | قرارداد production برای trusted proxy/host، HTTPS، Origin/CSRF، secure host-only cookie، reviewer authentication/allowlist و شبکهٔ داخلی APIها طراحی و به‌صورت واقعی آزموده شود؛ این پیاده‌سازی فعلی به production ارتقا نیافت. |
| Development inbox و recovery adapter محدودند. | inbox فقط opt-in، دارای کلید و loopback در Development است؛ recovery adapter به Linux private operator socket و پورت محلی نیاز دارد. جعل محیط یا public کردن inbox، release gate را دور می‌زند. | inbox فقط fixture آزمون باقی بماند. B3 باید روی Linux مجاز، با socket خصوصی، بدون افشای مسیر operator، تکمیل شود. WSL/Docker/Podman در این اجرا موجود نبودند؛ B3 اجرا نشد. |
| API و BFF مهاجرت را با role جدا می‌خواهند و runtime readiness را کنترل می‌کنند. | `IdentityMigration` و `BffMigration` لازم‌اند؛ runtime نباید CREATE روی database/schema داشته باشد و schema versionهای محدودکننده باید نصب باشند (Identity نسخهٔ 14، BFF نسخهٔ 6). | migration با role جدا اجرا شود؛ role runtime محدود و health check پس از migration بررسی شود. P01 fixture این تفکیک را آزموده، اما استقرار preview و rollback schema هنوز آزموده نشده است. |
| OTP/SMS و محدودیت ارسال/هزینه ناقص است. | Kavenegar انتخاب شده ولی اتصال و trial به تعویق افتاده؛ کشور مجاز، بودجهٔ پیام، hard cap، alert و journal نتیجهٔ مبهم لازم‌اند. | پیاده‌سازی adapter پشت outbox با idempotency/reconciliation، محدودیت مقصد و هزینه، ثبت alert و آزمون provider واقعی؛ هیچ SMSی در این اجرا ارسال نشد. |
| alert، load، failover و restore پذیرفته نشده‌اند. | release gate نیازمند delivery واقعی alert، thresholdهای عددی، failover دیتابیس و restore از backup رمزگذاری‌شده است؛ process-kill test جای آن‌ها نیست. | مالک release باید آستانه و بودجه را تعیین کند؛ سپس load/failover/backup/restore واقعی در محیط مستقل و runbook تکرارپذیر اجرا شود. |
| تماس و retention و مقررات محصول بازند. | خط‌مشی recycled/disputed phone، retention حجم‌محدود LoginFailed و اطلاعیه‌های حریم خصوصی/شرایط/نگهداری هنوز پذیرفته نشده‌اند. | تصمیم و runbook ممیزی‌شده ثبت، کنترل‌ها پیاده و آزمون شوند؛ قبل از این مرحله انتشار به کاربران واقعی مجاز نیست. |
| پیش‌نیاز provenance و browser release باز است. | مرجع canonical Platform 1.2.2، provenance/pin، B1/B2/B3 و پذیرش نهایی host/CSRF/cookie هنوز release evidence کامل ندارند. | revision set ثابت و بازبینی‌شده بسازید، قرارداد و OpenAPI را validate کنید، سپس browser flow کامل را در همان build ثابت اجرا کنید. |

تغییرهای محلی این بسته که قابل انجام بودند، در بخش «تغییرات» آمده‌اند؛ هیچ‌کدام Production gate را حذف نمی‌کنند. محدودیت‌های UI معامله/مالی روشن ماندند. داده و inbox این آزمون‌ها صرفاً synthetic و محلی‌اند؛ حساب/دادهٔ preview عمومی ساخته نشده است.

## آنچه پیاده و اجرا شد

### اصلاح اتصال migration و آماده‌سازی artifact

- `repos/SmartCorePlatform/tools/p01/p01.mjs`: متغیر اختصاصی `SMARTCORE_TEST_IDENTITY_MIGRATION_CONNECTION` برای رشتهٔ Npgsql key/value به Identity smoke داده می‌شود؛ URI مورد استفادهٔ Node/SQL حفظ شده است.
- `repos/SmartCoreIdentity/scripts/bff-account-smoke.py`: ورودی migration را پیش از اجرای migration الزاماً با `Host=` بررسی می‌کند. علت failure قبلی، فرستادن `postgresql://...` به `NpgsqlConnectionStringBuilder` بود، نه منطق referral یا Identity.
- نقش‌های migration/runtime Identity و BFF، startup checks، محدودیت‌های host و UI اعلام‌کنندهٔ قابلیت‌های غیرفعال در کد باقی مانده‌اند؛ این‌ها برای preview production-ready محسوب نمی‌شوند.
- package script خروجی مستقل می‌پذیرد. artifact `deploy/static-review-20261205` فقط برای بازبینی آفلاین است و `app-config.json` آن `bffEnabled:false` دارد. پوشهٔ قبلی `deploy/output` دست‌نخورده ماند.

### فرمان‌های بازتولید

محیط اجرا Windows بود: `global.json` به SDK `10.0.100` نیاز دارد و `.dotnet\dotnet.exe --version` همان `10.0.100` را نشان داد؛ صرف نبود SDK در PATH مبنا قرار نگرفت. Node `24.20.0`، npm `11.19.0` و PostgreSQL `18.6` موجود بودند. WSL، Docker و Podman در دسترس نبودند؛ هیچ Linux-only test یا recovery با mock جایگزین نشد. Identity API، BFF و test project در Release با SDK محلی build شدند: **0 warning، 0 error**.

PowerShell برای بستهٔ static، از `repos/arazgoldgalery`:

```powershell
Set-Location 'E:\miranco.project\SmartCorePlatform\repos\arazgoldgalery'
$env:ARAZ_PACKAGE_OUTPUT_DIR = 'deploy\static-review-20261205'
node .\deploy\package.mjs
```

این مسیر قبلاً در همین اجرا ساخته شده است؛ برای اجرای دوباره، نام پوشهٔ خروجی یکتای تازه انتخاب شود، چون package script عمداً روی پوشهٔ موجود overwrite نمی‌کند. نتیجهٔ واقعی صرفاً static review package است، نه backend فعال.

PowerShell برای مجموعهٔ کامل P01 در اجرای دوم موفق، از `repos/SmartCorePlatform`:

```powershell
Set-Location 'E:\miranco.project\SmartCorePlatform\repos\SmartCorePlatform'
$env:LOCALAPPDATA = Join-Path $env:TEMP 'SmartCore-P01-ProtectedPreview-20261205-02'
$env:P01_POSTGRES_PORT = '55481'
$env:P01_POSTGRES_BIN = 'D:\Program Files\PostgreSQL\18\bin'
$env:SMARTCORE_DOTNET = 'E:\miranco.project\SmartCorePlatform\.dotnet\dotnet.exe'
$env:P01_GROWTH_REFERRAL_E2E = 'yes'
Remove-Item Env:P01_SKIP_INVENTORY_WRITE_E2E -ErrorAction SilentlyContinue
node .\tools\p01\p01.mjs test
```

نتایج این اجرای دوم: exit 0؛ Business unit **54/54**, Business PostgreSQL **5/5**, LegalServices unit **14/14**, LegalServices PostgreSQL **PASS**, Identity **322 check PASS**. در آزمون زمان‌بندی PasswordReset، حداکثر پاسخ‌های اجرای دوم حدود 221–234ms و `overruns=0` بود؛ assertion و threshold تغییر نکرد.

اجرای اول `P01 test` در همین محیط exit 1 شد: آزمون timing دارای حد 300ms چند نمونهٔ `initiation-real` و `initiation-suppressed` را بالاتر از حد دید (حداکثرهای گزارش‌شده 368ms و 445ms). اجرای دوم با همان threshold سبز شد. علت قطعی اجرای اول از شواهد موجود اثبات نشده و به‌عنوان نوسان محیطی قطعی فرض نمی‌شود؛ failure نخست در این گزارش محفوظ است.

### Backup/restore محدود دیتابیس آزمون

کلاستر اختصاصی را با `node .\tools\p01\p01.mjs db-start` بالا آوردم. رمز فقط از `credentials.env` محافظت‌شدهٔ همان P01 خوانده و به‌صورت `PGPASSWORD` به ابزارهای محلی داده شد؛ مقدارش چاپ یا ثبت نشد. در `smartcore_business_test` یک schema/table موقت با یک synthetic marker ساختم، سپس:

```powershell
& 'D:\Program Files\PostgreSQL\18\bin\pg_dump.exe' -h 127.0.0.1 -p 55481 -U p01_admin -d smartcore_business_test -Fc -f $archive
& 'D:\Program Files\PostgreSQL\18\bin\psql.exe' -X -v ON_ERROR_STOP=1 -At -h 127.0.0.1 -p 55481 -U p01_admin -d postgres -c "CREATE DATABASE `"$target`" OWNER p01_admin"
& 'D:\Program Files\PostgreSQL\18\bin\pg_restore.exe' -h 127.0.0.1 -p 55481 -U p01_admin -d $target --no-owner --no-acl --exit-on-error $archive
```

**PASS:** dump/restore exit 0؛ شمارنده‌های source/restore برابر `13 schema versions : 0 businesses : 0 invitations : 0 invitation permissions : 1 synthetic marker` بودند. پس از تطبیق، فقط DB probe، schema marker و archive همین آزمون حذف شدند؛ DB اصلی تا پایان سایر آزمون‌ها تغییر داده نشد و سپس کل دایرکتوری P01 همین اجرا پاک شد. Restore با roleهای ازپیش‌موجود P01 انجام شد و `--no-owner --no-acl` داشت؛ encryption/offsite retention، production roles/grants، بازیابی کامل cluster و migration rollback بررسی نشدند.

آزمون بستهٔ deploy در `repos/arazgoldgalery`:

```powershell
python -m unittest discover -s deploy -p 'test_*.py' -v
```

**4 PASS، 1 SKIP.** Skip مربوط به activation و symlinkهای Linux است؛ activation و rollback واقعی روی Linux اجرا نشدند. بررسی syntax `node --check public/app.js` PASS بود. بررسی طراحی مشترک `node .\tools\sync-design.mjs --araz ..\arazgoldgalery --check` PASS بود؛ hash: `a8949b785e149ba86b5480a0bcdfde1c13475e4c6ce99a5b45a7b457892bb293`.

### نتیجهٔ مسیرهای قبلی و حدود اعتبار

- فرمان کامل `P01_GROWTH_REFERRAL_E2E=yes node .\tools\p01\p01.mjs test-bff` با `P01_SKIP_INVENTORY_WRITE_E2E` unset در اجرای کامل قبلی همین روز exit 0 شد؛ Inventory skip نداشت و Inventory، Identity/BFF، owner/invitation Chromium، کاربر جدید و Growth receiver با PostgreSQL واقعی PASS شدند. جزئیات و فرمان دقیق در [گزارش قبلی](./ARAZ_PREVIEW_READINESS_2026-12-05.md) است؛ این فرمان در follow-up فعلی دوباره اجرا نشده است.
- اجرای full-stack قبلی، Development/Testing loopback و inbox آزمون بود؛ پذیرش Production، reviewer access یا preview سروری نیست.
- backup/restore محدود روی PostgreSQL آزمون PASS شد، اما backup/restore امن full-preview، rollback سازگار با migration و startup/stop سرویس‌های preview اجرا نشدند: stack فعلی package استاتیک است و دستورهای lifecycle/DB برای Araz+Identity/BFF وجود ندارد. `activate.py` فقط activation/rollback فایل static را پشتیبانی می‌کند و Linux symlink لازم دارد؛ آن مسیر skip شد.
- بستهٔ خصوصی Identity در `PRIVATE_VPS_BUNDLE.md` runner loopback آزمایشی مستقل است و اتصال Business/Araz preview یا production migration/runtime separation را اثبات نمی‌کند؛ جایگزین این preview نیست.

## سرویس‌ها، حدود دسترسی و عملیات

| جزء | واقعیت فعلی | وضعیت عملیاتی |
|---|---|---|
| Araz frontend | static shell با اعلان روشن محدودیت؛ `bffEnabled=false` | package build قابل اجراست؛ `/bff/*` در نمونهٔ Nginx، 503 می‌دهد. |
| Identity API و Browser BFF | کد و runner آزمون موجود؛ Production startup رد می‌شود | فرمان server `start/stop` برای preview مجاز/آماده وجود ندارد؛ P01 dev runner، روش deploy نیست. |
| Business/Growth/Inventory | برای پذیرش محلی به PostgreSQL اختصاصی وصل شده‌اند | network عمومی ندارند؛ سرویس‌های preview، runtime deployment و health/restart policy برای این package مستقر نشده‌اند. |
| PostgreSQL | کلاستر P01 فقط روی `127.0.0.1:55481` | dump/restore probe محدود PASS؛ archive و marker/DB موقت پاک شدند. پس از آزمون با `db-stop` متوقف شد؛ `pg_ctl` وضعیت «no server running» و `pg_isready` «no response» داد. دایرکتوری اختصاصی P01 همین اجرا حذف شد؛ cacheهای دیگر TEMP و Development دست‌نخورده ماندند. |
| HTTPS/reviewer | artifact static/Nginx موجود loopback/HTTP است؛ reviewer auth وجود ندارد | هیچ دسترسی بازبین یا اینترنتی فعال نشد؛ TLS/Origin/CSRF/reviewer acceptance هنوز مانع‌اند. |
| migration/runtime | P01 roleهای جدا و startup checks را آزمود | migration کنترل‌شده روی preview، runtime کم‌امتیاز سروری و health gate واقعی اجرا نشده‌اند. |

هیچ template سروری تازه یا سرویس موازی ساخته نشد؛ در وضعیت حاضر نوشتن فرمان‌های fake برای backend، migration، restart یا restore پذیرش را جعل می‌کرد. پس start/stop، backup/restore و rollback full-stack **آماده نیستند**.

## D01: نسخه‌ها، تغییرات و ترتیب بازبینی

تمام سازگاری آزموده‌شده بر مبنای working treeهای dirty است؛ هیچ‌کدام revision set immutable یا مجوز release نیستند. `SmartCorePlatform` همان staged deletion قبلی `SmartCoreIOT` را حفظ کرد.

| Repo | Branch | HEAD | وضعیت جاری |
|---|---|---|---|
| SmartCorePlatform | `codex/unified-console` | `423722f054c0f64ace584229f0f8038a3d22eece` | dirty، چند فایل staged/unstaged/untracked؛ staged deletion `SmartCoreIOT` حفظ شد. |
| SmartCoreIdentity | `codex/unified-identity-ui` | `2ac60e4171a76e74730189b2aa5860890ecff28b` | dirty؛ کد host، API/BFF، migration، smoke و E2E محلی است. |
| SmartCoreBusiness | `codex/business-domain-validation` | `20b0005fe8999e6d8f10e4ad99663dd058c31312` | dirty؛ provisioning roleها و invitation/domain changes محلی‌اند. |
| SmartCoreGrowth | `main` | `ae519960406d4343693a112a3513feed1877e726` | dirty؛ receiver/outbox test path محلی است. |
| SmartCoreBusinessCapability | `codex/business-capability-validation` | `b9904e53f85be43b269b6ea56f4661982cec0f76` | dirty؛ source بررسی شد، transaction/trade endpoint پیدا نشد. |
| SmartCoreInventory | `main` | `e6b2c9ade6e1235d050805cbe3f51646540d4663` | dirty؛ قرارداد و تست‌های مصرف‌شده در پذیرش محلی‌اند. |
| arazgoldgalery | `feat/araz-auth-business-shell` | `dbf60dfe9fbf11f4e71ef533385cf2c289b67337` | dirty؛ UI، E2E و deploy package در working tree هستند. |

هستهٔ فایل/هَنک‌های preview که برای review بعدی کاندیدند (نه دستور stage):

1. **SmartCoreBusiness** — `scripts/provisionLocalPostgres.js`: ایجاد نقش migration/runtime مجزا و grantهای محدود لازم برای P01/Identity.
2. **SmartCoreIdentity** — `src/SmartCore.Identity.Api/Program.cs` و `Database.cs`، `database/014_restricted_runtime_privileges.sql`: gate محیطی و بررسی migration/runtime؛ `src/SmartCore.Identity.Bff.Host/Program.cs` و `HostConfiguration.cs`، `src/SmartCore.Identity.Bff/BffStore.cs` و `src/SmartCore.Identity.Bff/bff-database/006_runtime_privileges.sql`: BFF gate و privilege checks؛ `scripts/bff-account-smoke.py`: فقط تغییر ورودی connection string آزمون.
3. **SmartCorePlatform** — `tools/p01/p01.mjs`: جداسازی connection string مخصوص Npgsql migration؛ مستندات P01 و backlog/report فقط هَنک‌های لازم.
4. **arazgoldgalery** — `public/index.html`, `public/styles.css`, `e2e/owner-flow.mjs`: اعلان/آزمون محدودیت UI؛ `deploy/package.mjs`: خروجی مستقل؛ artifact `deploy/static-review-20261205` برای commit منبع نیست.
5. **Growth/BusinessCapability/Inventory** — فقط revisionهای دقیق مصرف‌شده در تست قبلی پس از review مالک‌ها pin شوند؛ endpoint معامله در BusinessCapability ساخته یا شبیه‌سازی نشد.

ترتیب پیشنهادی review: Business role-provisioning و قراردادهایش با Identity migration؛ Identity API/BFF + SQL/runtime checks؛ Platform runner/connection fix؛ Araz UI/package/E2E؛ سپس pin و compatibility review مالکانهٔ Growth/Inventory/BusinessCapability؛ backlog/report در پایان. فایل‌های mixed-purpose باید با انتخاب هَنک review شوند. تغییرات اضافی dirty هر repo و package تولیدشده خودکار وارد این revision set نیستند. هیچ commit یا stage انجام نشد؛ D01 باز است.

## پوشش همان 11 تسک

معیارها، مخرج‌ها و روش قبلی تغییر نکرده‌اند: clauseهای testable صریح گزارش پیشین شمارش می‌شوند؛ پوشش = clauseهای دارای شاهد ÷ کل clauseهای همان تسک، گرد به نزدیک‌ترین درصد صحیح. این درصد **پوشش معیار است، نه آمادگی انتشار**. معیارهای وابسته/باز جدا هستند و هیچ تسکی `done` نیست.

| تسک | انجام‌شده/کل | پوشش | شاهد فعلی | باز / وابستگی مسدودکننده |
|---|---:|---:|---|---|
| D01 | 4/5 | 80% | مرز مالکیت، branch/HEAD/dirty، owner provisioning/audit، استقلال frontend | revision set سازگار و ثابت/تأییدشده؛ تغییرات محلی commit نشده‌اند. |
| D02 | 2/3 | 67% | موبایل+رمز و تأیید تماس در Identity؛ OTP-only اضافه نشده | B3 recovery روی Linux و SMS/release gates؛ D01. |
| P01 | 3/4 | 75% | runner/DB ایزوله، migration تکرارپذیر، RLS/context و runtime محدود | deployment target و ادغام همهٔ مصرف‌کنندگان؛ D01/P02/I01. |
| P02 | 3/4 | 75% | identity/session سمت سرور، رد actor/Business دستکاری‌شده و مسیرهای read/invitation | همهٔ عملیات حساس و endpoint واقعی معامله؛ I01/P06 و مالک endpoint. |
| P06 | 2/2 | 100% | قرارداد نسخه‌دار، context/error/identifier/idempotency و جدایی transport | dependency نهایی D01 برای بستن status. |
| I01 | 3/4 | 75% | Identity موجود، Pending/Ready، B1/B2 HTTP و Chromium | SMS واقعی، B3 کامل و release gates؛ P01/P06/D02. |
| B01 | 4/4 | 100% | Business canonical، audit/persistence، owner UI و جداسازی چند Business | status به‌علت I01/P02/P03 باز می‌ماند. |
| B02 | 4/4 | 100% | دعوت owner/customer مجاز، grant/revoke و enforcement، expiry/use limits | B01/D01. |
| B03 | 5/6 | 83% | معرف ثابت/audit، self-approval denial، تصمیم معرف مجاز، pending/contact disclosure | denial در endpoint واقعی معامله؛ B02/I02 و مالک BusinessCapability. |
| W01 | 5/6 | 83% | repo مستقل، design sync، setup، BFF/Chromium و server authorization | پوستهٔ کامل عمومی/مشتری/مدیر؛ B01/I01. |
| W02 | 4/4 | 100% | جریان جدید/موجود، pending، تصمیم/refresh، revoke/retry در مرورگر | W01/B03/I03 و نبود endpoint معامله؛ این 4/4 پذیرش انتشار نیست. |

## مانع بعدی و اطلاعات لازم برای استقرار آتی

گام بعدی پیش از هر سرور: تکمیل و پذیرش release gates Identity و production hosting BFF/Business، فراهم‌کردن Linux مجاز برای B3 و activation/rollback، و ساخت revision set ثابت. پس از رفع این موانع، مالک محیط فقط این اطلاعات را باید از مسیر امن بدهد: OS/معماری و runtimeهای تأییدشده؛ hostname و SSH port به‌همراه fingerprint معتبر؛ دامنه/TLS termination و Originهای مجاز؛ روش/فهرست reviewer authentication؛ PostgreSQL خصوصی/نسخه و مسیر/retention backup؛ و revision set/release approval. هیچ credentialی در چت یا گزارش لازم نیست.

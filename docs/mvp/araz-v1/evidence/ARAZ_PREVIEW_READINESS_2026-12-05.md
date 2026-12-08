# Araz Inventory Acceptance and Preview Readiness — 2026-12-05

## نتیجهٔ اجرایی

- در مسیرهای قابل‌اعمال `AGENTS.md` پیدا نشد؛ MVP، backlog، baseline، گزارش پیگیری، P01، Identity release gates و deployment files جاری بررسی شدند.
- خطای `OWNER_ASSIGNMENT` از مجوزدهی محصول نبود؛ fixture آزمون، شخصی را «متعلق به کسب‌وکار دیگر» فرض می‌کرد که پیش‌تر به‌عنوان مشتری فعال همان کسب‌وکار پذیرفته شده بود. قرارداد Inventory اجازهٔ مالکیت موجودی برای Person دارای رابطهٔ فعال در همان Business را می‌دهد؛ مالک کسب‌وکار بودن شرط مالکیت stock نیست. آزمون و مستندات با حفظ رد سخت‌گیرانهٔ Person نامرتبط و Business خارجی اصلاح شدند.
- اجرای کامل `test-bff` با Growth/PostgreSQL واقعی و بدون skip مربوط به Inventory با exit code صفر تمام شد. مسیرهای Inventory، مالک، دعوت و ثبت‌نام تازه، Identity/BFF، PostgreSQL restart و G10 در همان اجرا PASS شدند.
- **آمادگی پیش‌نمایش محدود: خیر.** استقرار موجود فقط shell استاتیک با BFF خاموش است؛ سرویس‌های Identity/BFF فعلی Production را عمداً رد می‌کنند، Nginx نمونه فقط HTTP/loopback است و احراز هویت بازبین ندارد. workflow را فعال یا سرور را تغییر ندادم.
- **آمادگی استفادهٔ واقعی مشتری و معامله: خیر.** Identity release gates/SMS و بازیابی واقعی بازند؛ endpoint واقعی معامله در BusinessCapability وجود ندارد؛ D01 نیز revision set ثابت و بازبینی‌شده ندارد.
- هیچ commit/stage/push/merge/deploy، اتصال سرور، تغییر DNS، ارسال پیام/SMS واقعی یا تغییر Development انجام نشد. حذف staged قبلی SmartCoreIOT حفظ شد. در گزارش هیچ credential یا شناسهٔ کاربر آزمون ثبت نشده است.

## آمادگی پیش‌نمایش محدود

**نتیجه: آماده نیست.** شاهد مثبت فعلی فقط پذیرش محلی HTTPS/BFF/Chromium و بستهٔ static موجود است؛ artifact static در این اجرا تازه build نشد و BFF آن عمداً خاموش است. Identity و Browser BFF فعلی در Production startup را رد می‌کنند؛ Nginx نمونه فقط loopback/HTTP دارد و reviewer web authentication/TLS ندارد. پس sign-in، دعوت و حساب/دادهٔ آزمایشی روی سرور قابل استفاده نیست. گیت‌های Identity، backend امن و reviewer access، HTTPS/CSRF/origin، revision set ثابت و آزمون activation Linux باید پیش از preview بسته شوند.

## آمادگی استفادهٔ واقعی مشتری و معامله

**نتیجه: آماده نیست.** OTP مرورگری فقط از inbox توسعه‌ای آمد و SMS واقعی ارسال نشد؛ B3 بازیابی و release gates هویت همچنان بازند. endpoint واقعی معامله‌ای در `SmartCoreBusinessCapability/src` پیدا نشد و gate معاملاتی قابل اتصال وجود ندارد. D01 هم revision set immutable ندارد. بنابراین هیچ مجوز معامله یا ادعای پذیرش مشتری واقعی از آزمون فعلی نتیجه نمی‌شود.

## علت ریشه‌ای Inventory و اصلاح

`bff-business-checks.py` یک شخص را ابتدا به‌عنوان مشتری در Business هدف می‌پذیرفت و سپس در `OWNER_ASSIGNMENT` همان Person را به‌عنوان «cross-Business» می‌آزمود. در دیتابیس اختصاصی، عضویت او در Business هدف `Active` بود و هم‌زمان مالک کسب‌وکار دیگری نیز بود. بنابراین انتظار 403 برای این درخواست با قرارداد ناسازگار بود؛ 200 برای Personِ دارای رابطهٔ فعال در همان Business رفتار مجاز بود. نقش مالک Business، actor مجاز برای نوشتن Inventory است؛ ولی نقش stock owner می‌تواند Personِ مشتری فعال باشد.

اصلاح، assertion امنیتی را ضعیف نکرد و مجوز دامنه را تغییر نداد:

- P01 اکنون 403 و عدم ایجاد اثر را برای Person غیرفعال/نامرتبط و `BUSINESS` owner خارجی بررسی می‌کند.
- P01 آزمون مجاز جداگانه‌ای دارد که مالکیت stock توسط مشتری فعال همان Business را می‌پذیرد، event را می‌خواند، retry را idempotent بررسی می‌کند و تعداد دقیق item/event/idempotency/effect را تطبیق می‌دهد.
- Business PostgreSQL regression قاعدهٔ actor را از owner reference جدا می‌کند و رد Person نامرتبط و Business خارجی را می‌سنجد.
- قرارداد موجودی در مستندات Inventory و P01 روشن شد.
- **کد مجوزدهی Production تغییر نکرد**؛ علت، fixture و انتظار آزمون اشتباه بود، نه پذیرش cross-tenant در Business/Inventory.

## فایل‌های تغییرکرده در این بسته

فقط فایل‌های زیر از تغییرات موجود برای این بسته بازبینی شدند؛ دیگر تغییرات محلی هر repo عمداً خارج از محدوده‌اند:

1. `repos/SmartCoreIdentity/scripts/bff-business-checks.py` — اصلاح سناریوهای Inventory و assertionهای اثر/تکرار، خطوط حدود 627–754.
2. `repos/SmartCoreBusiness/tests/postgresRls.integration.test.js` — تست PostgreSQL «active same-Business relationship, not Business-owner status» و رد reference نامعتبر، حدود خط 176 به بعد.
3. `repos/SmartCoreInventory/docs/ARAZ_N01_N02.md` — تفکیک Business actor از stock owner، حدود خطوط 20–22.
4. `repos/SmartCorePlatform/tools/p01/README.md` — قاعده و انتظار آزمون P01، حدود خطوط 96–100.
5. `repos/arazgoldgalery/deploy/README.fa.md` — gate و محدودیت بستهٔ preview موجود؛ کد frontend یا workflow برای فعال‌کردن preview تغییر نکرد.
6. `repos/SmartCorePlatform/docs/mvp/araz-v1/BACKLOG.json`, `BACKLOG.txt`, `NEXT_TASK.txt` — نتیجه و مانع بر پایهٔ همین اجرا.

در Business، Identity، Platform و سایر repoها تغییرات محلی دیگری نیز وجود دارد. این فهرست به معنی آماده‌بودن کل آن تغییرات برای commit نیست؛ فایل‌های چندمنظوره باید هنگام بازبینی با hunk انتخابی تفکیک شوند.

## نسخه‌ها و وضعیت Git

آزمون‌ها روی working treeهای زیر اجرا شدند، نه روی revision set immutable:

| Repository | Branch | HEAD | وضعیت مرتبط در پایان بررسی |
|---|---|---|---|
| SmartCorePlatform | `codex/unified-console` | `423722f054c0f64ace584229f0f8038a3d22eece` | ahead 1 و dirty؛ staged deletion قبلی `SmartCoreIOT` دست‌نخورده ماند. |
| SmartCoreInventory | `main` | `e6b2c9ade6e1235d050805cbe3f51646540d4663` | dirty، شامل تغییرات محلی و فایل‌های untracked قبلی. |
| SmartCoreBusiness | `codex/business-domain-validation` | `20b0005fe8999e6d8f10e4ad99663dd058c31312` | dirty، شامل کدهای محلی دعوت و سایر فایل‌های موجود. |
| SmartCoreIdentity | `codex/unified-identity-ui` | `2ac60e4171a76e74730189b2aa5860890ecff28b` | ahead 3 و dirty، شامل تغییرات محلی Identity/BFF. |
| SmartCoreGrowth | `main` | `ae519960406d4343693a112a3513feed1877e726` | ahead 1 و dirty. |
| SmartCoreBusinessCapability | `codex/business-capability-validation` | `b9904e53f85be43b269b6ea56f4661982cec0f76` | dirty؛ در `src/` فقط legal services مشاهده شد، endpoint معامله‌ای پیدا نشد. |
| arazgoldgalery | `feat/araz-auth-business-shell` | `dbf60dfe9fbf11f4e71ef533385cf2c289b67337` | dirty؛ UI، E2E و deploy موجود در working tree هستند. |

`.dotnet/dotnet.exe --version` با `repos/SmartCoreIdentity/global.json` برابر `10.0.100` است (`rollForward=latestFeature`)، نه از روی PATH استنباط شد. نسخه‌های اجرا: Node `v24.20.0`، npm `11.19.0` و PostgreSQL `18.6`.

**D01 باز می‌ماند:** اجرای محلی سازگاری همین working treeها را نشان می‌دهد، نه سازگاری commitهای ثابت/منتشرشدنی. هیچ‌یک stage یا commit نشدند. ترتیب پیشنهادی بازبینی revision set:

1. SmartCoreBusiness: migration/قرارداد/domain/API و تست‌های دعوت موجود؛ برای این بسته فقط hunk آزمون `postgresRls.integration.test.js` مرتبط است.
2. SmartCoreInventory: قرارداد N01/N02 و test adapter مصرف‌شده در P01.
3. SmartCoreIdentity: فقط hunkهای Inventory در `scripts/bff-business-checks.py` به‌علاوه revisionهای BFF/Identity لازم برای مصرف‌کننده.
4. SmartCorePlatform: `tools/p01/README.md`, `tools/p01/p01.mjs` و backlog/report فقط در صورت تأیید hunkها.
5. arazgoldgalery: تغییر deployment README فقط؛ deploy shell را با BFF روشن یا عمومی نکنید.
6. SmartCoreGrowth و BusinessCapability: revisionهای فعلی برای این آزمون، همراه با قراردادهای واقعی مصرف‌شده؛ معامله تا ارائهٔ endpoint مالک، خارج از بسته می‌ماند.

فهرست بالا ترتیب بازبینی است، نه فرمان commit. هیچ تغییری stage یا commit نشده؛ D01 و بازتولید انتشار با revision set ثابت همچنان مسدودند.

## فرمان‌ها و شواهد آزمون

تمام فرمان‌های P01 از `repos/SmartCorePlatform` و با کلاستر مخصوص این اجرا اجرا شدند. حساب‌ها/DBها زیر فضای موقت آزمون P01 قرار داشتند، پورت PostgreSQL `55461` و offset مرورگر `24000` بود؛ Development دست‌نخورده ماند.

### آزمون‌های دامنه و build

- `repos/SmartCoreInventory`: `npm test` — واحد **13/13 PASS**؛ PostgreSQL **11/11 PASS**؛ بدون skip.
- `repos/SmartCorePlatform`: `node .\tools\p01\p01.mjs test` — Business واحد **54/54 PASS**؛ Business PostgreSQL **5/5 PASS**؛ LegalServices واحد **14/14 PASS**؛ LegalServices PostgreSQL PASS؛ Identity **322 check PASS**.
- Identity API، BFF و Identity tests با SDK 10.0.100 ساخته شدند؛ هر سه `dotnet build -c Release` خروجی **0 warning, 0 error** داشتند.
- Python syntax check برای `bff-business-checks.py`، `node --check` برای Business PostgreSQL test و `git diff --check` برای دو فایل آزمون: **PASS**.
- `node .\tools\sync-design.mjs --araz ..\arazgoldgalery --check` — **PASS**, shared design hash `a8949b785e149ba86b5480a0bcdfde1c13475e4c6ce99a5b45a7b457892bb293`.

### اجرای کامل BFF — بدون skip Inventory

فرمان واقعی PowerShell:

```powershell
Set-Location 'E:\miranco.project\SmartCorePlatform\repos\SmartCorePlatform'
$env:LOCALAPPDATA = Join-Path $env:TEMP 'SmartCore-P01-PreviewReadiness-20261205-01'
$env:P01_POSTGRES_PORT = '55461'
$env:P01_POSTGRES_BIN = 'D:\Program Files\PostgreSQL\18\bin'
$env:SMARTCORE_E2E_PORT_OFFSET = '24000'
$env:SMARTCORE_DOTNET = 'E:\miranco.project\SmartCorePlatform\.dotnet\dotnet.exe'
$env:P01_GROWTH_REFERRAL_E2E = 'yes'
Remove-Item Env:\P01_SKIP_INVENTORY_WRITE_E2E -ErrorAction SilentlyContinue
node .\tools\p01\p01.mjs test-bff
```

**کل فرمان exit 0.** Inventory skip فعال نبود. همین اجرا شواهد زیر را تولید کرد:

- Inventory HTTP: Person نامرتبط و Business owner خارجی رد شدند و DB effect نداشتند؛ مشتری فعال همان Business توانست stock owner باشد؛ exact readback، replay conflict، concurrent retry و tenant isolation PASS.
- مالک/دعوت Chromium: login، cookie امن، جداسازی کسب‌وکار، CSRF/دستکاری actor، دعوت معتبر، پذیرش با همان Person ثبت‌شده، Pending approval، منع self-approval، تصمیم معرف، refresh، revoke، نشست نامعتبر و retry تکراری PASS.
- کاربر تازه: registration و OTP از inbox توسعه‌ای، اتصال invitation context به Identity Person و پذیرش همان دعوت در Chromium PASS؛ SMS واقعی ارسال نشد.
- Identity/BFF HTTP/Chromium: cross-Business، ورود/خروج، انقضای نشست، outage، cookie/CSRF و مسیرهای pending/ready PASS.
- مالکیت/audit پس از restart PostgreSQL و migration rerun PASS؛ fixtureهای مالک B1 مطابق خروجی runner پاک شدند.
- **G10 مستقل از Inventory:** Growth receiver به PostgreSQL اختصاصی متصل بود. referral رقابتی، attribution اولیهٔ ثابت، invalid/expired referral، acceptance-before-expiry با تحویل دیرتر outbox، عدم attribution برای proof نامعتبر، و retry/recovery پس از outage همگی PASS شدند. بنابراین G10 همان اجرای کامل نیز PASS است؛ این نتیجه با root cause خطای Inventory یکی نیست.

اجرای قبلی جداشده که Inventory را skip می‌کرد، جایگزین این نتیجه نیست. شکست تاریخی G10 در اجرای قبل در اجرای فعلی بازتولید نشد؛ علت همان شکست تاریخی را نمی‌توان با شواهد حاضر قطعی اعلام کرد. assertion G10 تغییر یا ضعیف نشده است.

### آزمون‌های deploy موجود

`python -m unittest discover -s deploy -p 'test_*.py' -v` در `repos/arazgoldgalery`:

- **4 PASS**: مسیر archive، checksum، secret rejection و الزام BFF-disabled.
- **1 SKIP**: آزمون activation واقعی به Linux symlink نیاز دارد؛ روی Windows اجرا نشد. بنابراین این آزمون، پذیرش activation روی سرور نیست.
- `node deploy/package.mjs` اجرا نشد: `deploy/output/` از قبل وجود داشت و package builder عمداً از overwrite خروجی قبلی خودداری می‌کند. فایل‌های آن دست‌نخورده ماندند.

پس از آزمون، فقط کلاستر اختصاصی P01 با `node .\tools\p01\p01.mjs db-stop` متوقف و نبود `postmaster.pid` آن بررسی شد. بررسی نهایی `p01.mjs status` هیچ سرویس Identity/Business ثبت‌شده‌ای نیافت، اما کلاستر اختصاصی DB را دوباره بالا آورد؛ آن را دوباره با `db-stop` متوقف و نبود PID را تأیید کردم. B1 fixtureها پاک شدند؛ event و اثرهای Inventory مربوط به بازتولید اولیه و داده‌های تصادفی B2/G10 در دیتابیس‌های test ایزوله باقی ماندند، چون reset عمومی ارائه نشده و ledger/eventها append-only هستند. هیچ‌یک از این داده‌ها به Development تعلق ندارد؛ سرویس/دادهٔ Development پاک یا تغییر داده نشد.

## مرور بستهٔ پیش‌نمایش و دستورهای موجود

محدودهٔ deploy فعلی در `repos/arazgoldgalery/deploy` فقط static shell است:

- `deploy/package.mjs` فایل‌های `public/` را بسته‌بندی می‌کند و `app-config.json` را با `bffEnabled:false` تولید می‌کند.
- `.github/workflows/preview.yml` روی Ubuntu 24.04 و Node 24 تست، package، tar و SHA-256 می‌سازد. deploy فقط برای push به `main` و در صورت `PREVIEW_DEPLOY_ENABLED=true`، با SSH host-key verification و artifact checksum اجرا می‌شود.
- `deploy/preview.nginx.conf` فقط روی `127.0.0.1:4181` و HTTP گوش می‌دهد؛ `/bff/*` پاسخ 503 می‌دهد. TLS و reviewer web authentication ندارد.
- `deploy/activate.py` نسخهٔ static را با checksum و health check فعال می‌کند و در شکست health به symlink قبلی بازمی‌گردد؛ service start/stop، Identity/BFF، Business، PostgreSQL، migration، backup/restore یا rollback دستی پایگاه داده را مدیریت نمی‌کند.
- نمونهٔ تنظیم امن موجود برای نگه‌داشتن deploy خاموش:

```text
PREVIEW_DEPLOY_ENABLED=false
VPS_HOST=<approved-host-not-configured>
VPS_PORT=<approved-ssh-port-not-configured>
```

`VPS_SSH_KEY` و `VPS_KNOWN_HOSTS` فقط پس از بازبینی fingerprint باید در GitHub Environment secret باشند؛ مقدارشان در چت/گزارش قرار نمی‌گیرد. این مثال تنظیم سرورِ deployable نیست. برای stack کامل، نمونهٔ env یا start/stop فرضی تولید نکردم، چون Identity/BFF موجود در Production startup را رد می‌کنند و workflow و Nginx فعلی backend ندارند.

در حال حاضر نه backend migration و نه DB server برای preview توسط این bundle ساخته می‌شود؛ بنابراین backup/restore ندارد. پیش از هر نسخهٔ full-stack باید جداگانه تصویب و آزموده شوند: migration control-plane با نقش migration، runtime DB user محدود، backup خارج از webroot با retention تعیین‌شده، restore آزمایشی، rollback هم‌ساز با schema، private network/firewall برای API/PostgreSQL، health/restart policy، log redaction و smoke test. استفاده از tunnel تنها دسترسی shell را محدود می‌کند و جای HTTPS، CSRF/origin policy، secure host-only cookie یا احراز هویت reviewer را نمی‌گیرد.

### سرویس‌ها، lifecycle و smoke test آینده

| جزء | آنچه واقعاً موجود است | build/start/stop و محدودیت |
|---|---|---|
| Static Araz + Nginx | artifact استاتیک و نمونهٔ Nginx loopback | Build فقط در checkout تمیز CI: `node --check public/app.js`, `python3 -m unittest discover -s deploy -p 'test_*.py' -v`, سپس `node deploy/package.mjs`. CI marker/tar/checksum می‌سازد. Nginx نصب/فعال نشده و service unit یا start/stop فرمان برای این نسخه در repo وجود ندارد؛ workflow activation فقط فایل static را تعویض می‌کند. |
| Identity API + Browser BFF | کد و آزمون محلی؛ Production startup رد می‌شود | release build در P01 انجام شد، اما unit systemd، TLS certificate، production settings و روش start/stop سرور موجود/مجاز نیستند. |
| Business API + Growth receiver | مصرف‌کننده‌های آزمون محلی با PostgreSQL اختصاصی | اجرای acceptance فقط روی test cluster بود؛ unitهای server و external routing وجود ندارند. برای preview به DB اختصاصی، runtime role محدود و migration جداگانه نیاز است. |
| PostgreSQL / Commerce / Inventory | migration و runtime جدا در P01 test | دیتابیس عمومی یا server production برای این بسته provision نشده؛ فقط روی network داخلی باید در دسترس باشند. |

`activate.py` checksum، انتقال اتمیک current symlink و health-check static را دارد و هنگام شکست همان activation قبلی را بازمی‌گرداند. کد، command یا rollback دستی برای نسخهٔ موفق/DB ندارد. نسخهٔ static فعلی migration ندارد، بنابراین backup DB برای آن موضوعیت ندارد. برای backend آینده، پس از انتخاب retention و مقصد backup، نمونهٔ فرمان‌های زیر باید با role محدود و DB آزمایشی validate شوند؛ **در این اجرا اجرا نشده‌اند**:

```sh
pg_dump --format=custom --no-owner --file="$BACKUP_PATH" "$DATABASE_URL"
pg_restore --exit-on-error --no-owner --dbname="$RESTORE_TEST_URL" "$BACKUP_PATH"
```

پس از رفع release gateها، smoke test باید فقط در محیط preview مجاز و با دادهٔ synthetic اجرا شود: (1) HTTPS و reviewer authentication، host-only Secure/HttpOnly/SameSite cookie، CSRF/origin و logout؛ (2) مالک مجاز دعوت صادر کند و تست‌کننده با مسیر Identity مجاز ثبت‌نام/ورود، همان دعوت را بپذیرد؛ (3) pending بودن مانع read/write حساس باشد و فقط معرف مجاز approve/reject کند؛ (4) refresh، revoke، idempotent retry و audit بررسی شوند؛ (5) actor/Business متقاطع و نشست نامعتبر رد شوند و state/ledger/outbox موفقی نسازند؛ (6) trade/financial endpoints تا پذیرش واقعی غیرفعال بمانند. این smoke test هنوز روی VPS اجرا نشده و با Development inbox یا mock قابل پذیرش نخواهد بود.

### معیارهای قابلیت پیش‌نمایش

| قابلیت | وضعیت واقعی |
|---|---|
| مشاهدهٔ shell استاتیک به‌صورت آفلاین | قابل build در CI تمیز؛ artifact تازه در این اجرا ساخته نشد. |
| ورود/نشست reviewer احراز‌شده | موجود نیست؛ BFF در artifact خاموش و backend در Production غیرفعال است. |
| حساب/دادهٔ آزمایشی و مسیر دعوت | در bundle استاتیک موجود نیست؛ BFF پاسخ 503 می‌دهد. |
| معامله/عملیات مالی | endpoint واقعی معامله پیدا نشد؛ هیچ endpoint نمایشی یا موفقیت جعلی ساخته نشد. |
| دسترسی عمومی محدود با HTTPS | آماده نیست؛ تنظیم فعلی loopback/HTTP و بدون web auth است. |
| start/stop، DB migration و backup/restore | در deployment فعلی وجود ندارد. |

## جدول پوشش 11 تسک

روش و مخرج عین baseline گزارش قبلی حفظ شده است: هر تسک به بندهای صریح و قابل‌آزمون شکسته می‌شود؛ پوشش = بندهای دارای شاهد ÷ کل بندهای همان تسک، گرد شده به درصد صحیح. این درصد فقط پوشش معیار است، **درصد آمادگی انتشار نیست**. وابستگی‌های مسدودکننده جدا ثبت می‌شوند و تا بسته‌شدن معیار و dependency هیچ status به `done` تغییر نمی‌کند.

| Task | انجام‌شده / کل | پوشش | معیارهای دارای شاهد | باز / وابستگی مسدودکننده |
|---|---:|---:|---|---|
| D01 | 4/5 | 80% | مرز مالکیت، فهرست branch/HEAD/dirty، owner provisioning/audit، استقلال frontendها | revision set سازگار و ثابت/تأییدشده؛ تغییرات local commit نشده‌اند. |
| D02 | 2/3 | 67% | mobile/password و تأیید تماس در Identity؛ OTP-only اضافه نشده | B3 recovery روی Linux و release gates/SMS واقعی؛ D01. |
| P01 | 3/4 | 75% | runner و DB ایزوله، migration تکرارپذیر، RLS/context و runtime محدود | ادغام و deployment target نهایی و همهٔ مصرف‌کنندگان؛ D01/P02/I01. Inventory regression کنونی PASS است و دیگر blocker نیست. |
| P02 | 3/4 | 75% | هویت/session سمت سرور، رد actor/Business دستکاری‌شده، مسیرهای read/invitation | همهٔ عملیات حساس و endpoint واقعی معامله؛ I01/P06 و مالک endpoint. |
| P06 | 2/2 | 100% | قرارداد نسخه‌دار، context/error/identifier/idempotency و جدایی transport | فقط dependency نهایی D01 برای بستن status. |
| I01 | 3/4 | 75% | Identity موجود، Pending/Ready، B1/B2 HTTP و Chromium واقعی | SMS واقعی، B3 کامل و release gate عمومی؛ P01/P06/D02. |
| B01 | 4/4 | 100% | Business canonical، audit/persistence، owner UI و جداسازی چند Business | status به‌دلیل I01/P02/P03 باز می‌ماند. |
| B02 | 4/4 | 100% | دعوت owner/customer مجاز، permission grant/revoke و server enforcement، expiry/revoke/use limits | B01/D01. |
| B03 | 5/6 | 83% | معرف ثابت/audit، self-approval denial، تصمیم معرف مجاز، pending/customer contact disclosure | denial در endpoint واقعی معامله؛ B02/I02 و مالک BusinessCapability. |
| W01 | 5/6 | 83% | repo مستقل، design sync، setup، BFF/Chromium و server authorization | پوستهٔ کامل عمومی/مشتری/مدیر؛ B01/I01. |
| W02 | 4/4 | 100% | جریان جدید/موجود، pending، تصمیم/refresh، revoke/retry در مرورگر | W01/B03/I03 و نبود endpoint معامله؛ coverage کامل این برش، پذیرش انتشار نیست. |

همهٔ 11 تسک در وضعیت قبلی و باز باقی ماندند؛ جدول dependency باز را جدا از درصد criterion coverage نشان می‌دهد. مخرج یا تعریف معیار نسبت به گزارش قبل تغییر نکرده است.

## موانع و اطلاعات لازم برای مرحلهٔ استقرار

**موانع فنی پیش‌نیاز:** رفع Production startup gate هویت با حفظ release gates؛ backend/BFF و reviewer authentication؛ HTTPS، allowed origins/CSRF و secure host-only cookies؛ private service/DB networking، migration و backup/restore/rollback؛ revision set ثابت؛ endpoint واقعی معامله و gate تأیید معرف. Inbox توسعه‌ای یا fixture راه‌حل عمومی نیست. B3 recovery همچنان Linux-only است؛ در این اجرا دور زده نشد.

برای آن‌که مرحلهٔ استقرار قابل برنامه‌ریزی باشد، هنوز این ورودی‌ها باید از مالک محیط تأیید شوند: host/DNS و SSH port؛ fingerprint معتبر SSH؛ OS و runtimeهای نصب‌شده و منابع VPS؛ دامنه/TLS termination و Originهای مجاز؛ روش احراز هویت و فهرست بازبین‌ها؛ محیط PostgreSQL خصوصی، نسخه، DB و مسیر backup/retention؛ و تأیید revision set/release. مقادیر SSH/database credential باید مستقیماً در secret store میزبان قرار گیرند و در گفتگو ارسال نشوند. تا گیت‌های Identity و backend رفع نشوند، ارائهٔ این مشخصات به‌تنهایی مجوز فعال‌سازی deploy نیست.

## ارجاع به کد

- [P01 Inventory test flow](../repos/SmartCoreIdentity/scripts/bff-business-checks.py)
- [Business PostgreSQL ownership regression](../repos/SmartCoreBusiness/tests/postgresRls.integration.test.js)
- [Inventory ownership contract](../repos/SmartCoreInventory/docs/ARAZ_N01_N02.md)
- [P01 documented ownership rule](../repos/SmartCorePlatform/tools/p01/README.md)
- [Araz preview gate](../repos/arazgoldgalery/deploy/README.fa.md)
- [Identity Production release gate](../repos/SmartCoreIdentity/src/SmartCore.Identity.Api/Program.cs)
- [BusinessCapability source tree](../repos/SmartCoreBusinessCapability/src)

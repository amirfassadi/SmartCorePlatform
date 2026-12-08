# اولین برش آراز روی زیرساخت مشترک SmartCore

تاریخ اجرای شواهد: **2026-12-05**
مبنای محصول: `repos/SmartCorePlatform/docs/mvp/araz-v1/MVP_FINAL.txt`
وضعیت: برش انتخاب قابلیت کسب‌وکار در working tree پیاده و آزموده شد؛ این نتیجه نه تکمیل MVP است و نه مجوز انتشار.

## نتیجهٔ اجرایی

- مدل Business/BusinessCapability حفظ شد؛ سرویس یا مدل موازی برای آراز یا Trading ساخته نشد.
- مالک فعال می‌تواند برای Business موجود، `SERVICE`، `COMMERCE` یا هر دو را انتخاب کند. انتخاب در همان ستون JSONB فعلی `business.businesses.capabilities` ذخیره می‌شود؛ migration یا جدول تازه‌ای برای این تنظیم ساخته نشد.
- ورود تغییرات از رابط واقعی آراز به BFF و Business با نشست Identity، CSRF، Origin و کنترل مالکیت سرور آزموده شد. Business ID یا فهرست قابلیت‌های ارسالی مرورگر به‌تنهایی مجوز نیست.
- اجرای کامل `test-bff` با Growth/PostgreSQL واقعی، Chromium و Inventory فعال **exit 0** شد. PostgreSQL regression جداگانه پس از اجرای migration متعلق به BusinessCapability **6/6 PASS** شد.
- این برش Business جدید را از مسیر عمومی محصول ایجاد نمی‌کند؛ جریان واقعی و کاربرمحور ایجاد Business و اتصال مالک، گام بعد است. `TRADING`، معامله و عملیات مالی فعال نشدند.
- D01 باز است: همهٔ مخازن درگیر dirty هستند و revision set سازگار و immutable تثبیت نشده است. هیچ تسکی done نشد و هیچ stage/commit/push/merge/deploy انجام نشد.

## تطبیق مرزهای معماری

| مالک | مسئولیت و شاهد جاری |
|---|---|
| Business | canonical Business، مالک/عضویت/نقش و فیلد پایدار `capabilities` را نگه می‌دارد. مسیر تنظیم قابلیت از نشست Identity، مالک فعال همان Business را در سرور و PostgreSQL بررسی می‌کند. |
| BusinessCapability | معنای قابلیت، کلیدهای مجاز و قواعد استفاده را نگه می‌دارد. `SERVICE` و `COMMERCE` انحصاری نیستند؛ `COMMERCE` به‌تنهایی نه مجوز عملیات برای همهٔ اعضا می‌دهد و نه Trading/معامله را فعال می‌کند. آزمون Service با قابلیت نامرتبط، رد عملیات را حفظ می‌کند. |
| Identity | منبع Person، نشست و actor معتبر است. BFF درخواست را با نشست موجود می‌بندد؛ Business دوباره هویت را resolve و نقش را بررسی می‌کند. Person مشترک دادهٔ تجاری کسب‌وکارها را مشترک نمی‌کند. |
| Growth | انتساب referral پلتفرمی است، نه معرف تجاری. در پذیرش کامل، receiver واقعی و PostgreSQL اختصاصی استفاده شد. |
| فرانت آراز | رابط مصرف‌کنندهٔ BFF است. انتخاب capability از مرورگر فقط ورودی است؛ مجوز و اعتبارسنجی در سرور است. نام برند یا قاعدهٔ طلا در هستهٔ مشترک hardcode نشد. |

مسیر تنظیم:

`مالک فعال → Araz UI → Identity BFF/session + CSRF/Origin → Business owner authorization → BusinessCapability validation → business.businesses.capabilities`

آزمون‌ها `SERVICE`، `COMMERCE` و ترکیبشان را می‌پوشانند؛ مقدار نامعتبر/`TRADING`، Business بیگانه، CSRF غایب و actor غیرمالک رد می‌شوند. تغییر فقط capabilityهای موجود را به‌روزرسانی می‌کند و اطلاعات بقیهٔ Business را بازنویسی نمی‌کند. خاموش‌کردن قابلیت داده یا تعهد قبلی را حذف نمی‌کند؛ سیاست چرخهٔ عمر قابلیت به‌صورت عمومی اضافه نشده است.

## بازبینی ProtectedPreview

| تغییر/سطح | نقش | اقدام | دلیل |
|---|---|---|---|
| `ProtectedPreviewConfiguration`, provisioning بازبین و migrationهای preview | harness محدود و synthetic برای بازبینی | فقط در مسیر خصوصی آزمون نگه‌داری شود؛ به مسیر هویت کاربران واقعی تعمیم داده نشود | حساب synthetic و ازپیش‌ساخته، تأیید تماس واقعی یا release gate Identity نیست. |
| تنظیمات نشست/CSRF/Origin، cookie امن، key ring، readiness نقش runtime و جداسازی migration | کنترل‌های امنیتی و عملیاتی مشترک | حفظ شوند و هر ارتقا با آزمون مسیر عادی محصول انجام شود | این کنترل‌ها نباید با خاموش‌کردن gate یا تغییر نام environment دور زده شوند. |
| Development inbox و fixtureهای ثبت‌نام/reviewer | ابزار آزمون خصوصی | از مسیر عمومی جدا بمانند؛ SMS واقعی یا پذیرش کاربر واقعی فرض نشوند | inbox و fixture جای provider پیام یا release acceptance را نمی‌گیرند. |

در این برش فایل‌های ProtectedPreview تغییر نکردند. gateهای Production، نشست، CSRF و recovery دست‌نخورده‌اند. شکست تاریخی `PasswordResetChecks` در حد زمانی 300ms همچنان با علت اثبات‌نشده در سابقه می‌ماند؛ این برش recovery را اجرا یا آن شکست را رفع/بی‌اثر اعلام نکرد.

## تغییرهای کد و دلیل

### SmartCoreBusinessCapability

- `src/domain/businessCapabilitySelection.js` — اعتبارسنجی انتخاب‌های تعریف‌شدهٔ مشترک؛ بدون افزودن Trading.
- `tests/businessCapabilitySelection.test.js`, `tests/service.test.js` — پوشش سرویس، بازرگانی، ترکیب و رد استفادهٔ نامتناسب.
- `README.md` — مرز و قواعد انتخاب قابلیت.

### SmartCoreBusiness

- `src/domain/business.js`, `src/application/businessApplication.js` — مدل و عملیات پیکربندی capability در همان Business.
- `src/http/businessCapabilityConfigurationHandler.js`, `src/http/businessReadHost.js` — endpoint داخلی مالک‌محور و اعتبارسنجی ورودی.
- `src/storage/postgresBusinessRepository.js` — update شرطی روی Business فعال و مالک همان Business، در ستون موجود.
- `tests/businessCapabilityConfigurationHandler.test.js`, `tests/postgresRls.integration.test.js`, `tests/internalServiceAuthentication.test.js` — رد مالک/Business نادرست، RLS/tenant و احراز سرویس.
- `src/http/internalServiceAuthentication.js`, `package.json`, `docs/BUSINESS_VISION.md` — اتصال و مستندسازی مطابق مرز مالکیت.

### SmartCoreIdentity / BFF

- `src/SmartCore.Identity.Bff.Host/HostConfiguration.cs`, `Program.cs`, `BrowserGuard.cs`
- `src/SmartCore.Identity.Bff.Host/BusinessReadHttp.cs`, `BrowserBusinessRead.cs`
- `contracts/bff-browser-business-read.openapi.yaml`
- `scripts/bff-account-smoke.py`, `scripts/bff-business-checks.py`

این تغییرها BFF موجود را به مسیر Business وصل می‌کنند، session/CSRF/Origin را حفظ می‌کنند و fixture اجرا را فقط در آزمون فعال می‌کنند؛ Identity یا BFF موازی ساخته نشد.

### آراز و Platform

- `repos/arazgoldgalery/public/index.html`, `public/app.js` — پنل تنظیم قابلیت برای مالک و متن محدودیت‌های روشن.
- `repos/arazgoldgalery/e2e/owner-flow.mjs` — پذیرش مرورگری تنظیم قابلیت؛ assertionهای متن با label/copy واقعی رابط هم‌تراز شدند و معیار امنیتی ضعیف نشد.
- `repos/SmartCorePlatform/tools/p01/README.md` — توضیح اجرای پذیرش یکپارچه.
- `repos/SmartCoreIdentity/scripts/bff-business-checks.py` — decode خروجی Chromium با UTF-8 و جایگزینی بایت نامعتبر تا شکست بعدی diagnostic واقعی داشته باشد.

مخازن Growth و Inventory فقط مصرف‌کنندهٔ آزمون بودند و در این برش تغییر کد نداشتند.

## آزمون‌ها و فرمان‌های بازتولید

### آزمون‌های هدفمند

| فرمان/آزمون | نتیجه |
|---|---|
| Business unit tests | **57/57 PASS** در اجرای هدفمند همان working tree. |
| BusinessCapability selection و Service tests | **13/13 PASS**؛ انتخاب‌های `SERVICE`, `COMMERCE`, ترکیب و رد عملیات Service با capability نامرتبط. |
| Identity API/BFF/Tests Release build | **PASS**, SDK محلی `.dotnet/dotnet.exe` نسخه `10.0.100` مطابق `global.json`; صفر warning و صفر error. |
| `node --test .\tests\postgresRls.integration.test.js` در `repos\SmartCoreBusiness` | پس از Business migrations، provision نقش LegalServices و اجرای `migrateLegalServices.js`: **6/6 PASS**, صفر skip. آزمون capability مالک‌محور، RLS، جداسازی tenant، provisioning و دعوت را پوشاند. |
| `node --check` و اجرای Chromium | syntax معتبر؛ اجرای Chromium واقعی آراز کامل شد. |

### اجرای کامل BFF، Growth و Inventory

فرمان اجراشده از `repos/SmartCorePlatform` در PowerShell:

```powershell
$env:LOCALAPPDATA = '<مسیر TEMP یکتای P01 برای همین اجرا>'
$env:P01_POSTGRES_PORT = '55521'
$env:P01_POSTGRES_BIN = 'D:\Program Files\PostgreSQL\18\bin'
$env:SMARTCORE_DOTNET = 'E:\miranco.project\SmartCorePlatform\.dotnet\dotnet.exe'
$env:P01_GROWTH_REFERRAL_E2E = 'yes'
Remove-Item Env:P01_SKIP_INVENTORY_WRITE_E2E -ErrorAction SilentlyContinue
node .\tools\p01\p01.mjs test-bff
```

**نتیجهٔ `test-bff`: exit 0.** Inventory skip فعال نبود. PostgreSQL فقط کلاستر loopback اختصاصی P01 بود. خروجی واقعی شامل این موارد بود:

- Health Identity، دو BFF، Business، Growth receiver، Commerce و Inventory PASS.
- Inventory زنده: رد actor نامعتبر و Business خارجی بدون تغییر DB؛ مالکیت stock برای مشتری فعال همان Business مجاز؛ retry/idempotency و tenant isolation PASS.
- Chromium آراز: login، Business مجاز، cookie امن، رد tampering/CSRF، logout و رد نشست قدیمی؛ پنل تنظیم capability، ذخیرهٔ ترکیب `SERVICE` و `COMMERCE`، رد `TRADING`، Business بیگانه و CSRF غایب.
- دعوت موجود/جدید: Chromium، همان Person، PendingApproval، approval/rejection معرف مجاز، retry، revoke و رد session نامعتبر PASS.
- B2 ثبت‌نام/OTP توسعه‌ای، login مستقل و نشست PASS؛ SMS واقعی ارسال نشد.
- Growth G10 با receiver و PostgreSQL واقعی: attribution نامعتبر/معتبر، رقابت referral، انقضا، outbox تأخیری و outage/recovery PASS.

تاریخچهٔ شکست‌های همین اجرا هم حفظ می‌شود: اجرای مقدماتی بدون `P01_GROWTH_REFERRAL_E2E=yes` در سناریوی معرفی مشتری B02 متوقف شد؛ پس از فعال‌کردن Growth، assertionهای قبلی Chromium با متن/حروف واقعی UI هم‌خوان نبودند. پس از اصلاح assertionهای هم‌راستا با UI و diagnostic UTF-8، اجرای کامل نهایی بالا exit 0 شد. این شکست‌های مقدماتی به‌عنوان PASS گزارش نشده‌اند.

بعد از `test-bff`، اجرای دست‌ساز اولیهٔ PostgreSQL integration **5/6** شد چون آن sequence، جدول `legal_services.capability_grants` را migrate نکرده بود. assertion یا کد برای دورزدن خطا تغییر نکرد؛ setup رسمی نقش/migration LegalServices در P01 اعمال شد و اجرای مجدد هدفمند **6/6** پاس شد. بنابراین exit 1 مربوط به آن اجرای ترکیبی فقط شکست setup آزمون الحاقی بود، نه exit فرمان نهایی `test-bff`.

### پاکسازی

هر دو کلاستر PostgreSQL اختصاصی با `pg_ctl` متوقف و فقط دایرکتوری TEMP مختص همان اجرا حذف شدند. یک توقف اولیهٔ P01 timeout شد؛ همان کلاستر اختصاصی با `pg_ctl stop -m fast` متوقف، سپس دایرکتوری‌اش حذف شد. مسیرهای `node_modules` موقتاً جابه‌جا شده، به محل اولیه برگردانده و بررسی شدند. Development، داده‌های واقعی و cacheهای نامرتبط دست‌نخورده ماندند؛ هیچ secret یا credential در گزارش ثبت نشده است.

## Git و D01

ریشهٔ `E:\miranco.project\SmartCorePlatform` خود repository ترکیبی نیست. وضعیت زمان اجرای گزارش:

| Repository | Branch | HEAD | وضعیت مرتبط |
|---|---|---|---|
| SmartCorePlatform | `codex/unified-console` | `423722f054c0f64ace584229f0f8038a3d22eece` | dirty، ahead 1؛ staged deletion قبلی `SmartCoreIOT` دست‌نخورده ماند. |
| SmartCoreIdentity | `codex/unified-identity-ui` | `2ac60e4171a76e74730189b2aa5860890ecff28b` | ahead 3 و dirty؛ کد BFF، fixture و migrationهای متعدد در working tree هستند. |
| SmartCoreBusiness | `codex/business-domain-validation` | `20b0005fe8999e6d8f10e4ad99663dd058c31312` | dirty؛ دامنه، migrationها، repository و آزمون‌ها محلی‌اند. |
| SmartCoreBusinessCapability | `codex/business-capability-validation` | `b9904e53f85be43b269b6ea56f4661982cec0f76` | dirty؛ انتخاب capability و سایر کدهای محلی commit نشده‌اند. |
| arazgoldgalery | `feat/araz-auth-business-shell` | `dbf60dfe9fbf11f4e71ef533385cf2c289b67337` | dirty؛ UI/E2E/package در working tree است. |
| SmartCoreGrowth | `main` | `ae519960406d4343693a112a3513feed1877e726` | ahead 1 و dirty؛ receiver/outbox واقعی در P01 مصرف شد. |
| SmartCoreInventory | `main` | `e6b2c9ade6e1235d050805cbe3f51646540d4663` | dirty؛ فقط مصرف‌کنندهٔ آزمون، بدون تغییر در این برش. |

آزمون بین مخازن، سازگاری همین working treeها را نشان می‌دهد، نه سازگاری HEADها. D01 به‌علت revision set ثابت/بازبینی‌شده و تغییرات commit‌نشده باز می‌ماند. فهرست بالا صرفاً وضعیت است و مجوز stage یا commit نیست.

## موانع باقیمانده

- مسیر عادی کاربر برای ایجاد Business و اتصال مالک Identity به Business هنوز هدف بعدی است؛ این تغییر فقط پیکربندی Business موجود توسط مالک را پوشش داد.
- D01: نسخهٔ immutable سازگار وجود ندارد.
- Identity برای استفادهٔ واقعی هنوز release gate دارد؛ SMS/provider واقعی و B3 روی Linux با socket خصوصی این اجرا نشدند. Development inbox یا fixture جانشین آن‌ها نیست.
- endpoint واقعی معامله در BusinessCapability در شواهد backlog موجود نیست؛ پس قفل معامله/مالی در UI و سمت سرور باقی است و B03/W02 مجوز معامله ثابت نمی‌کنند.
- این اجرا readiness سرور، preview عمومی، Linux، VPS یا آمادگی استفادهٔ واقعی مشتری را نپذیرفت. هیچ اقدام deploy، DNS، remote CI، stage یا commit انجام نشد.

## پوشش معیارهای 11 تسک

روش و مخرج همان review قبلی حفظ شده است: هر معیار به بندهای صریح و قابل آزمون آن گزارش شکسته می‌شود؛ پوشش = بندهای دارای شاهد ÷ کل بندها، گرد‌شده به درصد صحیح. این درصد **پوشش معیار** است، نه آمادگی انتشار. شواهد جدید این برش معیار مستقل تازه‌ای را کامل نکرد؛ بنابراین درصدها تغییر نکردند. وابستگی‌ها جدا از درصد گزارش می‌شوند.

| تسک | انجام‌شده / کل | پوشش | معیار باز | وابستگی مسدودکننده |
|---|---:|---:|---|---|
| D01 | 4/5 | 80% | revision set سازگار، ثابت و بازبینی‌شده | تغییرات محلی commit‌نشده؛ نبود pin |
| D02 | 2/3 | 67% | B3 واقعی و release gateها | D01، Linux-only private operator socket، SMS/release gates |
| P01 | 3/4 | 75% | استقرار هدف مشترک و شواهد همهٔ مصرف‌کنندگان | D01، P02، I01 |
| P02 | 3/4 | 75% | مجوز همهٔ عملیات حساس، شامل endpoint واقعی معامله | I01، P06 و مالک endpoint در BusinessCapability |
| P06 | 2/2 | 100% | بند باز ندارد | D01 برای بستن status |
| I01 | 3/4 | 75% | SMS واقعی، B3 و release عمومی | P01، P06، D02 و Identity release gates |
| B01 | 4/4 | 100% | بند باز ندارد در شمارش فعلی | I01، P02، P03 |
| B02 | 4/4 | 100% | بند باز ندارد در شمارش فعلی | B01، D01 |
| B03 | 5/6 | 83% | رد معامله روی endpoint واقعی | B02، I02، endpoint واقعی BusinessCapability |
| W01 | 5/6 | 83% | پوستهٔ کامل عمومی/مشتری/مدیر و stateها | B01، I01 |
| W02 | 4/4 | 100% | بند باز ندارد در شمارش فعلی | W01، B03، I03 و endpoint معامله |

هیچ‌یک از 11 تسک `done` نیست؛ معیار 100% بدون بسته‌شدن وابستگی، status را نمی‌بندد.

## گام بعدی و معیار پذیرش

گام بعدی: **مسیر عادی B01 برای ایجاد Business توسط Person معتبر Identity و انتخاب capabilityهای موجود**؛ operator provisioning باقی بماند مسیر عملیاتی امن باشد، نه جانشین UX محصول.

معیار پذیرش این برش بعدی:

1. نشست Identity، Person را از سرور تعیین کند؛ مرورگر نتواند actor، Business یا نقش مالک را جعل کند.
2. Business با همان مدل و repository مالک ساخته و در PostgreSQL اختصاصی پس از restart خوانده شود.
3. مالک مجاز بتواند `SERVICE`، `COMMERCE` یا ترکیب را انتخاب کند؛ گزینهٔ ناشناخته/Trading رد شود.
4. عضو غیرمالک و Person/Business بیگانه نتوانند تنظیمات را تغییر دهند؛ RLS و داده‌های tenantهای دیگر حفظ شوند.
5. قابلیت فعال به‌تنهایی مجوز عملیات تخصصی ندهد؛ regression Service و سایر consumerهای مربوط سبز بماند.

این گام مستقل از بستن D01 است، اما هیچ release یا transaction gate را دور نمی‌زند. فعلاً stage/commit/push/merge، remote CI، deploy، VPS، DNS یا پیام واقعی انجام نشود.

## اجرای مسیر کاربرمحور B01 — 2026-12-05

این بخش به‌عنوان الحاقیه افزوده شده و سابقه بالا را جایگزین نمی‌کند. اجرای کامل P01 در ساعت ثبت‌شدهٔ **15:51:39 -06:00** روی working treeهای محلی انجام شد؛ هیچ‌یک از آن‌ها revision immutable نیست.

### نتیجه

- مسیر واقعی فرانت آراز → BFF موجود → Identity/Business → PostgreSQL اختصاصی، برای ایجاد Business توسط Person احرازشده اجرا شد. کاربر می‌تواند `SERVICE`، `COMMERCE` یا ترکیب هر دو را انتخاب کند؛ گزینه‌ها از قرارداد capability مشترک می‌آیند، نه فهرست مستقل آراز.
- Actor، Organization و مالک از Identity/eligibility سمت سرور resolve می‌شوند. درخواست‌های دارای `personId`، `organizationId`، `businessId` یا `role` جعلی رد شدند؛ `TRADING` نیز همچنان رد می‌شود.
- Chromium مسیر ایجاد و مشاهدهٔ Business مجاز را پوشاند. replay با همان idempotency key تکرار Business/مالکیت نساخت و payload متفاوت با همان کلید رد شد. رد نشست نامعتبر، CSRF/Origin، logout و جداسازی Business نیز در همان برش آزموده شدند.
- آزمون PostgreSQL Business، تراکنش اتمیک، retry هم‌زمان، conflict، rollback با خطای تزریق‌شده در درج رابطهٔ مالک و محدودیت نقش runtime را پوشاند. آزمون persistence در آن suite از pool جدید برای خواندن استفاده می‌کند؛ **این معادل restart خود سرویس PostgreSQL نیست**.
- بنابراین معیار دقیق «رکوردی که از مسیر self-service ساخته شده پس از restart واقعی process PostgreSQL برای همان Person مجاز خوانده شود» هنوز باز است. آزمون persistence مربوط به owner-provisioning، رکورد self-service را پوشش نمی‌دهد.

### فرمان‌ها و نتیجهٔ آزمون

فرمان اجرای کامل از `repos\SmartCorePlatform`:

```powershell
$env:P01_GROWTH_REFERRAL_E2E = 'yes'
Remove-Item Env:P01_SKIP_INVENTORY_WRITE_E2E -ErrorAction SilentlyContinue
node .\tools\p01\p01.mjs test-bff
```

نتیجهٔ ثبت‌شده: **exit 0**؛ Inventory skip نشده بود؛ Growth از receiver و PostgreSQL اختصاصی واقعی استفاده کرد. Chromium مسیر ایجاد Business برای هر سه ترکیب capability را همراه با تکرار idempotent/conflict و کنترل‌های دسترسی آزمود. آزمون‌های دعوت قبلی نیز در همان run باقی ماندند و تغییری در قواعد دعوت ایجاد نشد.

آزمون هدفمند تکرارشده در این تکمیل، از `repos\SmartCoreBusiness`:

```powershell
node --test .\tests\businessCreation.test.js
```

نتیجه: **3/3 PASS، صفر شکست و صفر skip**. آزمون PostgreSQL Business در اجرای P01 همان working tree برابر **6/6 PASS** بود؛ آن شش تست پس از اعمال migrationهای مالک و LegalServices اجرا شدند. این suite شامل retry/rollback self-service است، ولی restart واقعی PostgreSQL پس از ایجاد self-service Business را اجرا نمی‌کند.

### اصلاحات مرتبط در کد

- `repos/SmartCoreBusiness`: مسیر application/HTTP و transaction/repository ایجاد self-service Business، migration `014_self_service_business_creation.sql`، تست‌های `businessCreation.test.js` و `postgresRls.integration.test.js`.
- `repos/SmartCoreIdentity`: عبور مسیر Business در BFF و انتقال idempotency key از HTTPS ingress؛ تست زنده در `scripts/bff-business-checks.py`.
- `repos/arazgoldgalery`: فرم ایجاد Business به‌همراه انتخاب capabilityهای مشترک؛ E2E در `e2e/owner-flow.mjs`. فرم تا پایان درخواست غیرفعال می‌ماند تا پاک‌سازی پاسخ قبلی ورودی درخواست بعدی را از بین نبرد. E2E با شناسهٔ Business برگشتی منتظر نتیجه می‌ماند و برای آزمون نشست منقضی CSRF تازه می‌گیرد. `e2e/invitation-flow.mjs` نیز Business fixture را با شناسهٔ صریح انتخاب می‌کند؛ قرارداد دعوت تغییر نکرد.
- `repos/SmartCorePlatform`: harness موجود P01 برای اجرای همین مسیر از طریق BFF/Chromium استفاده شد؛ سرویس یا backend موازی اضافه نشد.

### Git، D01 و پوشش B01

وضعیت زیر در بازبینی همین تکمیل تأیید شد:

| Repository | Branch / HEAD | Working tree |
|---|---|---|
| SmartCorePlatform | `codex/unified-console` / `423722f054c0f64ace584229f0f8038a3d22eece` | dirty؛ staged deletion قبلی `SmartCoreIOT` دست‌نخورده است. |
| SmartCoreIdentity | `codex/unified-identity-ui` / `2ac60e4171a76e74730189b2aa5860890ecff28b` | dirty؛ ahead 3. |
| SmartCoreBusiness | `codex/business-domain-validation` / `20b0005fe8999e6d8f10e4ad99663dd058c31312` | dirty. |
| SmartCoreBusinessCapability | `codex/business-capability-validation` / `b9904e53f85be43b269b6ea56f4661982cec0f76` | dirty. |
| arazgoldgalery | `feat/araz-auth-business-shell` / `dbf60dfe9fbf11f4e71ef533385cf2c289b67337` | dirty. |
| SmartCoreGrowth | `main` / `ae519960406d4343693a112a3513feed1877e726` | dirty؛ ahead 1. |
| SmartCoreInventory | `main` / `e6b2c9ade6e1235d050805cbe3f51646540d4663` | dirty؛ فقط مصرف‌کنندهٔ P01 در این برش. |

تغییرات تازهٔ B01 در مخازن درگیر commit نشده‌اند؛ موفقیت P01 فقط سازگاری همین working treeها را نشان می‌دهد. D01 همچنان باز است و این گزارش هیچ stage/commit/push انجام نمی‌دهد.

درصد B01 قبلی **4/4 (100%) برای مخرج ناقص** بود: مسیر عادی ایجاد Business از UI برای Person معتبر Identity و دوام همان رکورد پس از restart در شمارش مستقل نبود. معیارها اکنون به شش بند آزمون‌پذیر شکسته شده‌اند: Business canonical و مالک معتبر؛ رابط فروشگاه اول؛ ایجاد فروشگاه بعدی در همان backend؛ جدایی پرونده مشتری؛ ایجاد عادی از Identity/UI با capabilityهای مشترک و retry/rollback امن؛ و readback رکورد self-service پس از restart واقعی PostgreSQL. پنج بند شاهد دارند و بند آخر باز است: **5/6 = 83%**. این کاهش به معنی regression کد نیست؛ مخرج/دقت سنجش اصلاح شده و درصد، آمادگی انتشار نیست. وضعیت B01 همچنان `in_progress/partial` می‌ماند؛ وابستگی‌های I01/P02/P03 نیز جداگانه بازند.

## گام بعدی

گام مشخص بعدی B01: در P01، یک Business را از مسیر Chromium/BFF با نشست Identity بساز؛ همان PostgreSQL اختصاصی را واقعاً stop/start کن؛ سپس با همان Person خواندن Business و capabilityهایش را تأیید کن و دسترسی Person/Business بیگانه را رد کن. این آزمون باید رکورد self-service را پیگیری کند، نه fixture مستقل owner-provisioning. معیار قبولی: readback پایدار و tenant-scoped پس از process restart، بدون تغییر دادهٔ Development. تا انجام آن، معیار B01 باز می‌ماند.

## نتیجهٔ نهایی readback پس از restart واقعی PostgreSQL — 2026-12-05

پس از کشف اینکه probe قبلی فقط owner-provisioning را پس از restart بررسی می‌کرد، مسیر P01 اصلاح شد تا Chromium شناسه و capabilityهای هر سه Business خودخدمت‌ساز را تحویل probe بدهد. P01 همان کلاستر PostgreSQL اختصاصی را stop/start کرد، migrationهای Business را دوباره بررسی کرد و سپس probe:

- هر سه Business را از جدول‌های canonical، مالک و رابطهٔ فعال بازیابی کرد؛ هر سه به همان Person احرازشده تعلق داشتند.
- از `PostgresBusinessRepository` با اتصال نقش محدود runtime، هر سه Business و capabilityهای `SERVICE`، `COMMERCE` و ترکیبشان را خواند.
- خواندن هر رکورد با Person مالک Business دیگر را با `NOT_FOUND` رد کرد.
- آزمون قبلی owner-provisioning پس از restart را نیز حفظ کرد؛ Development در این مسیر استفاده نشد.

فرمان کامل:

```powershell
Set-Location 'E:\miranco.project\SmartCorePlatform\repos\SmartCorePlatform'
$env:P01_GROWTH_REFERRAL_E2E = 'yes'
Remove-Item Env:P01_SKIP_INVENTORY_WRITE_E2E -ErrorAction SilentlyContinue
node .\tools\p01\p01.mjs test-bff
```

نتیجهٔ نهایی **exit 0** بود. خروجی صریح `POSTGRES RESTART PASS` ثبت کرد که رکوردهای هر سه Business خودخدمت‌ساز پس از restart برای مالک از طریق runtime محدود قابل‌خواندن و برای Person متقاطع غیرقابل‌خواندن هستند. Chromium، B2، Growth receiver/PostgreSQL واقعی و Inventory نیز PASS شدند و Inventory skip نشده بود. Buildهای Release Identity API/BFF/tests بدون warning/error و build فرانت Identity نیز موفق شدند. آزمون هدفمند `node --test .\tests\businessCreation.test.js` نیز **3/3 PASS** بود.

پس از آزمون، فقط کلاستر P01 با `node .\tools\p01\p01.mjs db-stop` متوقف شد؛ `pg_isready -h 127.0.0.1 -p 55432` پاسخ نداد. سرویس‌ها و دادهٔ Development هدف قرار نگرفتند.

فایل‌های اضافه‌شده/تغییریافته برای اثبات restart:

- `repos/arazgoldgalery/e2e/owner-flow.mjs` شناسه و capability سه Business ایجادشده در UI را به P01 می‌دهد.
- `repos/SmartCoreIdentity/scripts/bff-business-checks.py` شناسه‌ها را در ورودی result ایزولهٔ آزمون نگه می‌دارد.
- `repos/SmartCorePlatform/tools/p01/p01.mjs` پس از restart، اتصال admin برای بررسی وضعیت و اتصال runtime محدود را به probe می‌دهد.
- `repos/SmartCoreBusiness/scripts/ownerProvisioningPersistenceProbe.js` readback مجاز و رد cross-Business را برای رکوردهای واقعی ساخته‌شده از UI بررسی می‌کند.

با این شاهد، مخرج بازبینی‌شدهٔ B01 **6/6 = 100% پوشش معیار** است؛ 100% آمادگی انتشار نیست. B01 همچنان `in_progress/partial` می‌ماند، چون وابستگی‌های صریح I01/P02/P03 بازند. این مقدار بر مبنای معیار ششمِ جدید و آزمون واقعی restart است، نه حفظ 100% قدیمی. B01 بدون تحقق وابستگی‌ها `done` نمی‌شود.

گام بعدی به P03 منتقل می‌شود: ممیزی عملیات حساس موجود در ماژول‌های مالک و ثبت تاریخچهٔ زمان/actor/دلیل/مرجع با رعایت جداسازی کسب‌وکار و redaction؛ پرداخت، تحویل یا معامله‌ای که endpoint واقعی پذیرفته‌شده ندارد فعال یا نمایشی نشود. P02 و I01 نیز وابستگی‌های B01 هستند و جداگانه باز می‌مانند. هیچ commit، stage، push، deploy، تغییر DNS یا پیام واقعی انجام نشد.

## اجرای P03 — audit ایجاد Business در مسیر خودسرویس — 2026-12-05

### پوشش واقعی پیش از تغییر و شکاف انتخاب‌شده

| عملیات | ماژول مالک | تاریخچهٔ موجود | شکاف/نتیجه |
|---|---|---|---|
| ایجاد Business محصولی و مالک اولیه | SmartCoreBusiness | `self_service_creation_requests` برای idempotency؛ `owner_provisioning_audit` فقط برای مسیر operator/provisioner | مسیر محصول audit موفق دامنه نداشت؛ این برش با رویداد جداگانه تکمیل شد. |
| تغییر capability کسب‌وکار | SmartCoreBusiness / BusinessCapability | فقط مقدار فعلی `business.businesses.capabilities` | به‌روزرسانی مالک‌مجاز durable audit ندارد؛ باز است. |
| ایجاد/ابطال/مصرف دعوت | SmartCoreBusiness | `business.invitation_audit` | audit موجود؛ آزمون PostgreSQL قبلی این رخدادها را بررسی می‌کند. |
| اعطا/لغو اجازهٔ دعوت | SmartCoreBusiness | `business.customer_invitation_permission_audit`، درج trigger و هم‌تراکنش | پوشش موجود؛ آزمون owner/cross-Business/revoke و audit قبلاً اجرا شده است. |
| تأیید/رد معرف | SmartCoreBusiness | auditهای مجزای approval و rejection، هم‌تراکنش با تغییر رابطه | پوشش موجود؛ آزمون‌های PostgreSQL actor مجاز و rollback را بررسی می‌کنند. |
| افزایش/کاهش موجودی فیزیکی | SmartCoreInventory | `inventory.events` به‌عنوان ledger تغییرات، idempotency جدا و اثر balance اتمیک | تاریخچهٔ موجود؛ ledger را audit عمومی یا outbox تلقی نکردیم و آن را دوباره نساختیم. |
| انتساب/انتقال مالکیت کالا | SmartCoreInventory | eventهای `OWNER_ASSIGNMENT`/`OWNER_TRANSFER` و ownership balance | رخدادهای مالکیت قابل ردیابی‌اند؛ این به‌تنهایی workflow تجاری امانت/consignment را تعریف نمی‌کند. |
| تغییر قیمت | BusinessCapability | در کد جاری فقط داده/زمینهٔ قیمت در مدل Service؛ mutation endpoint پیدا نشد | عملیات واقعی برای audit وجود ندارد؛ باز، بدون endpoint نمایشی. |
| پرداخت و تحویل | SmartCoreFinance / ماژول‌های مصرف‌کننده | در checkout حاضر Finance/Reservation فقط اسناد طراحی دارند؛ کد اجرایی Payment و endpoint تحویل پیدا نشد | باز؛ endpoint یا رفتار ساختگی اضافه نشد. |

`self_service_creation_requests` و audit دو مسئولیت جدا دارند: اولی replay/fingerprint درخواست را نگه می‌دارد؛ رویداد تازه فقط موفقیت دامنه را ثبت می‌کند. `growth_event_outbox` نیز صرفاً تحویل asynchronous رویداد Growth است و به‌عنوان audit محاسبه نشده است.

### پیاده‌سازی انجام‌شده

- migration جدید `015_self_service_creation_audit.sql` جدول audit متعلق به Business را اضافه می‌کند: `event_id`، `business_id`، actor از context سمت سرور، `request_id`، نوع `BUSINESS_CREATED`، زمان DB و capabilityهای انتخاب‌شده.
- به دلیل نبود فیلد reason در قرارداد ایجاد Business، مقدار ثابت `SELF_SERVICE_REQUEST` فقط مسیر/علت عملیاتی را نشان می‌دهد؛ متن دلیل از کاربر جعل یا ثبت نشده است.
- درج audit در همان تراکنش ایجاد Business، مالک، رابطهٔ OWNER و idempotency request انجام می‌شود. replay از شاخهٔ قبلی برمی‌گردد و audit دوم تولید نمی‌کند. یکتایی Business/operation/request از ثبت دوباره جلوگیری می‌کند.
- RLS اجباری است؛ runtime فقط `INSERT` دارد و `SELECT/UPDATE/DELETE` ندارد. رخداد ردشده به audit موفق تبدیل نمی‌شود.
- طرح audit نام، موبایل، token، رمز، OTP، credential یا payload آزاد ندارد؛ فقط شناسه‌های لازم، نوع عملیات، reason code ثابت و capabilityها ثبت می‌شوند.
- آزمون خرابی عمدی در درج audit نشان می‌دهد Business/owner/relationship/idempotency/audit همگی rollback می‌شوند. آزمون مستقیم runtime، actor و Business context نادرست و دستکاری/حذف تاریخچه را رد می‌کند.

### آزمون‌های این اجرا

| فرمان/مسیر | نتیجه |
|---|---|
| `Set-Location '...\repos\SmartCoreBusiness'; npm test` | **61/61 PASS**؛ 0 شکست، 0 skip. |
| `node .\scripts\migrate.js` در `SmartCoreBusiness` با نقش migrator دیتابیس اختصاصی P01 | migrationهای قبلی checksum-compatible ماندند و `015_self_service_creation_audit.sql` اعمال شد. |
| `node --test .\tests\postgresRls.integration.test.js` با admin/runtime/provisioner دیتابیس اختصاصی P01، پس از افزودن assertion replay/conflict | **7/7 گروه PASS**؛ شامل audit یکتا، conflict بدون رخداد اضافه، rollback هنگام شکست audit، RLS actor/Business، runtime privilege و regression دعوت/معرف. |
| `node .\tools\p01\p01.mjs test-bff` | **FAIL، exit 1** در B1: `POST /bff/business/customers/introductions` برگشت HTTP 503 و پاسخ فاقد error code قابل‌استخراج بود. Inventory write skip unset و Growth opt-in خاموش بود؛ این اجرا PASS کامل P01 نیست. |

اتصال PostgreSQL از کلاستر/DBهای نام‌دار P01 اختصاصی بود؛ Development دست‌نخورده ماند. متغیرهای connection از credential file محلی P01 فقط درون process آزمون بارگذاری شدند و در خروجی یا گزارش ثبت نشدند. assertion نهایی PostgreSQL پس از تغییر تست دوباره اجرا شد و PASS بود. آزمون Inventory مستقل در این اجرا تکرار نشد؛ نتیجهٔ آن فقط به‌عنوان شواهد قبلی در جدول تفکیک شده است.

علت 503 در این اجرا مشخص نشد: `business.stderr.log` خالی بود و جست‌وجوی امن کدهای خطای شناخته‌شده در stdout/stderr شواهدی نداد. بنابراین شکست را به migration/audit جدید نسبت نمی‌دهیم، اما مستقل‌بودنش نیز اثبات نشده است؛ B1 و پذیرش کامل P01 باز می‌مانند تا مسیر معرفی‌ها عیب‌یابی و هدفمند بازآزمون شود.

### پیشرفت P03 و گام بعد

برای P03 جدا از جدول 11 تسک قبلی، هشت دسته معیار محاسبه شد: ایجاد Business/مالک، تغییر capability، دعوت/تصمیم معرف، موجودی فیزیکی، مالکیت کالا، قیمت، پرداخت و تحویل. شواهد فعلی **4/8 = 50% پوشش معیارهای P03** است؛ این عدد پیشرفت کل MVP یا آمادگی انتشار نیست. چهار دستهٔ باز: audit تغییر capability و نبود عملیات واقعی قیمت، پرداخت و تحویل. آزمون BFF شکست‌خورده نیز یک مانع پذیرش P01 است، نه دلیل حذف شواهد آزمون PostgreSQL Business. P03 به دلیل dependency باز P01 همچنان `in_progress/partial` می‌ماند؛ هیچ وضعیت `done` ثبت نمی‌شود. درصدهای جدول قبلی 11 تسک تغییر نکردند.

گام بعد: ابتدا علت HTTP 503 مسیر B1 معرفی‌ها را در همان مسیر موجود مشخص و با آزمون هدفمند بازتولید کن؛ سپس در مسیر `configureCapabilities` متعلق به Business، actor/Business، before/after capabilityها، مرجع درخواست و زمان سرور را اتمیک ثبت کن و retry/rollback را بیازما. تا ساخته‌شدن endpoint واقعی در ماژول مالک، برای قیمت/پرداخت/تحویل چیزی اضافه یا فعال نشود.

هیچ stage/commit/push/merge، remote CI، deploy، اتصال VPS، تغییر DNS یا ارسال پیام واقعی انجام نشد. staged deletion قبلی SmartCoreIOT دست‌نخورده است.

## پیگیری HTTP 503 معرفی‌های مشتری — 2026-12-06

### علت و اصلاح

علت 503 در اجرای شکست‌خوردهٔ 2026-12-05 در BFF بود، نه در Business، Growth یا PostgreSQL: `BrowserGuard` پیش از فراخوانی Business وقتی `Bff:BusinessCustomerIntroductionsEnabled` خاموش بود، خودش `503 BFF_UNAVAILABLE` برمی‌گرداند. harness قبلی، پیکربندی read-only معرفی‌ها را مستقل از مسیر approval/Growth به BFF وصل نکرده بود. در Business نیز approval عمداً به Growth outbox پایدار وابسته است؛ بدون Growth، فعال‌کردن approval هنگام startup مجاز نیست. بنابراین 503 اولیه از gate مسیر read در BFF ناشی شد، نه از خطای persistence؛ این نتیجه با BFF gate و تفکیک تنظیمات read/approval و آزمون‌های بعدی تأیید شد.

اصلاح موجود در working tree حفظ شد: BFF برای read معرفی‌ها تنظیم مستقل دارد و harness آن را برای Business E2E روشن می‌کند؛ Business read از approval جداست و approval تنها با Growth receiver/outbox/PostgreSQL فعال می‌شود. هیچ gate امنیتی خاموش نشد. آزمون هدفمند نیز تقویت شد تا رفتار بدون Growth را صریحاً اثبات کند.

### آزمون‌های تازه و شواهد

| فرمان/مسیر | نتیجه |
|---|---|
| بدون `P01_GROWTH_REFERRAL_E2E` و بدون skip اجباری Inventory: `node .\tools\p01\p01.mjs test-bff-introductions` | **exit 0**. Buildهای Release Identity API/BFF/tests بدون warning/error؛ Business/BFF/Identity به PostgreSQL اختصاصی P01 وصل شدند. معرفی مجاز با وضعیت `PendingApproval` و مشخصات تماس تأییدشده خوانده شد. |
| آزمون‌های امنیتی همان مسیر هدفمند | **PASS**: بدون نشست و نشست نامعتبر 401؛ CSRF نامعتبر و Origin خارجی 403؛ نقش نامجاز و Business دیگر داده معرفی برنگرداندند. آزمون اضافه‌شده نشان داد approval در نبود Growth با 503 بسته است و رابطه پس از درخواست ردشده همچنان `PendingApproval` می‌ماند. |
| با `P01_GROWTH_REFERRAL_E2E=yes` و `P01_SKIP_INVENTORY_WRITE_E2E` unset: `node .\tools\p01\p01.mjs test-bff` | **exit code 0**. Growth receiver واقعی به PostgreSQL اختصاصی خودش متصل بود؛ Inventory skip نشد. B1/B2، Chromium ورود/خروج و دعوت، B02 permission، Inventory write/tenant isolation، restart/readback Business، و Growth G10 شامل expiry، competing referrals، delayed outbox و outage/recovery PASS شدند. |

آزمون بدون Growth و اجرای کامل با Growth دو نتیجهٔ مستقل‌اند؛ PASS کامل، رفتار approval بدون Growth را اثبات نمی‌کند و آزمون هدفمند بدون Growth نیز پذیرش کامل `test-bff` نیست. هر دو جداگانه PASS شدند. آزمون کامل همچنین نشان داد read معرفی‌ها همچنان از نشست معتبر و مجوز معرف استفاده می‌کند و CSRF/Origin و جداسازی Business حفظ شده‌اند؛ approval فقط با پیش‌نیاز پایدار Growth اجرا می‌شود. هیچ پیامی به سرویس بیرونی ارسال نشد؛ حساب‌ها و دیتابیس‌ها اختصاصی آزمون بودند.

### وضعیت و گام بعد

علت قبلی «نامشخص» با شواهد این اجرا جایگزین شد؛ سابقهٔ شکست حذف نشده است. P03 همچنان **4/8 = 50% پوشش دسته‌های تاریخچه** دارد؛ رفع regression معیار audit تازه‌ای را تکمیل نمی‌کند و درصد جدول 11 تسک نیز تغییر نکرده است. P01 همچنان باز است: اجرای محلی working treeها را می‌پذیرد، اما revision set ثابت/تأییدشده و هدف استقرار مشترک هنوز وجود ندارد. گام بعدی P03 همان audit اتمیک تغییر capability در ماژول Business است؛ این کار در این اجرا شروع نشد. قیمت، پرداخت و تحویل فاقد عملیات اجرایی قابل audit هستند و باز می‌مانند.

فرمان بازتولید اجرای کامل:

```powershell
Set-Location 'E:\miranco.project\SmartCorePlatform\repos\SmartCorePlatform'
$env:P01_GROWTH_REFERRAL_E2E = 'yes'
Remove-Item Env:P01_SKIP_INVENTORY_WRITE_E2E -ErrorAction SilentlyContinue
node .\tools\p01\p01.mjs test-bff
```

آزمون هدفمند بدون Growth:

```powershell
Set-Location 'E:\miranco.project\SmartCorePlatform\repos\SmartCorePlatform'
Remove-Item Env:P01_GROWTH_REFERRAL_E2E -ErrorAction SilentlyContinue
Remove-Item Env:P01_SKIP_INVENTORY_WRITE_E2E -ErrorAction SilentlyContinue
node .\tools\p01\p01.mjs test-bff-introductions
```

فقط کدهای محلی آزمون تغییر کرد؛ هیچ stage/commit/push/merge، remote CI، deploy، تغییر داده Development یا ارسال پیام واقعی انجام نشد. staged deletion قبلی SmartCoreIOT حفظ شد.

## P03: audit اتمیک تغییر قابلیت Business — 2026-12-06

### اصلاحات و علت شکست‌های میانی

در اولین Chromium واقعی پس از تکمیل audit، درخواست UI بدنه و UUID معتبر داشت اما پاسخ `400 VALIDATION_FAILED` گرفت. شاهد بررسی کد ingress نشان داد allowlist HTTPS، `Idempotency-Key` را برای ساخت Business و نوشتن Inventory forward می‌کرد، اما مسیر `/bff/business/capabilities` را جا انداخته بود؛ بنابراین BrowserGuard در BFF کلید را دریافت نمی‌کرد. allowlist مسیر دقیق capability اضافه شد. تست HTTPS ingress هم ارسال کلید برای آن مسیر و عدم ارسال آن برای مسیر read را می‌آزماید.

پس از رفع ingress، پاسخ اولیهٔ تنظیم capability برابر 200 بود؛ آزمون replay سپس به‌اشتباه ترتیب ورودی را با ترتیب canonical خروجی برابر می‌گرفت. Business قابلیت‌ها را canonical مرتب می‌کند؛ assertion به مقایسهٔ ترتیب canonical تغییر کرد و مقدارها/تعداد رویدادهای audit همچنان دقیق بررسی می‌شوند.

یک اجرای کامل پس از این اصلاح در B2 و مرحلهٔ `second-referrer-login` timeout شد. همان آزمون Growth مستقل با PostgreSQL واقعی PASS شد و اجرای کامل نهایی نیز exit code 0 گرفت؛ این timeout گذرا به‌عنوان نتیجهٔ موفق اولیه جایگزین نشده است.

### پیاده‌سازی audit و شواهد

مسیر مالک Business `configureCapabilities` از storage عمومی audit موجود استفاده می‌کند؛ سامانه یا storage audit موازی ساخته نشد. تغییرات `SERVICE`، `COMMERCE` یا ترکیب آن‌ها با actor معتبر سمت سرور، Business، زمان DB، before/after، request reference و دلیل ثابت قراردادی `OWNER_CAPABILITY_CONFIGURATION` در همان تراکنش ثبت می‌شوند. replay audit تکراری نمی‌سازد، reuse کلید با payload متفاوت conflict می‌دهد، no-op به‌صورت `CAPABILITIES_UNCHANGED` ثبت می‌شود و قفل ردیف Business، before/after هم‌زمان را سریالی می‌کند. شکست INSERT audit، تغییر دامنه را rollback می‌کند؛ نقش runtime مجوز UPDATE/DELETE تاریخچه ندارد. هیچ دلیل کاربر یا دادهٔ شخصی غیرضروری جعل/ثبت نشده است.

| فرمان/مسیر | نتیجه |
|---|---|
| `node --test tests/businessCapabilityConfigurationHandler.test.js` | **4/4 PASS**؛ کلید idempotency و قرارداد handler. |
| `npm run test:unit` در `SmartCoreBusiness` | **62/62 PASS**. |
| `node --test tests/postgresRls.integration.test.js` با PostgreSQL اختصاصی P01 | **7/7 PASS**؛ replay، conflict، no-op، concurrency، rollback audit، RLS و نقش runtime محدود. |
| `node --test tests/ingress/https-ingress.test.mjs` با OpenSSL نصب‌شدهٔ Git در `PATH` | **1/1 PASS**؛ کلید برای route capability عبور می‌کند و برای read عبور نمی‌کند. تلاش اول فقط به‌علت نبودن `openssl` در PATH اجرا نشد؛ بعد از معرفی مسیر نصب‌شده، تست PASS شد. |
| `node .\tools\p01\p01.mjs test-bff` با `P01_GROWTH_REFERRAL_E2E=yes` و `P01_SKIP_INVENTORY_WRITE_E2E` unset — اجرای نهایی | **exit code 0**. Chromium واقعی مسیر Araz → HTTPS ingress → BFF → Business → PostgreSQL را طی کرد. آزمون capability، رویدادهای DB را برای actor/Business مجاز تأیید کرد: پنج رویداد یکتا برای تغییر UI، no-op، دو تغییر هم‌زمان سریالی و restore؛ replay رویداد اضافه نساخت و conflict رد شد. B1 ساخت Business و ایجاد/مالکیت پس از restart PostgreSQL، دعوت Chromium، Inventory بدون skip، و B2/Growth Chromium و PostgreSQL واقعی نیز PASS شدند. |
| `node .\tools\p01\p01.mjs test-bff-growth-referral` — بازاجرای تشخیصی پس از timeout میانی | **exit code 0**؛ B2/Growth با PostgreSQL واقعی. این نتیجه جدا از اجرای کامل است و جایگزین exit ناموفق میانی نیست. اجرای کامل نهایی نیز مستقلاً exit 0 شد. |

تغییرهای مرتبط این برش در working tree شامل migration و repository/handler/testهای Business (`016_business_operation_audit.sql`, `postgresBusinessRepository.js`, `businessApplication.js`, `businessCapabilityConfigurationHandler.js`, `postgresRls.integration.test.js` و fixture آن)، عبور idempotency در BFF و HTTPS ingress، و مصرف/آزمون UI آراز است. regressionهای مرتبط نیز در `tests/ingress/https-ingress.test.mjs`, `e2e/owner-flow.mjs` و تشخیص امن شکست ورود Growth در `web/identity/e2e/platform-referral.mjs` قرار دارند. فایل‌های هم‌نام با تغییرهای پیشین در working tree حفظ شدند؛ هیچ‌کدام stage نشدند.

### پوشش P03 و موانع باقیمانده

P03 اکنون **5/8 = 63% پوشش دسته‌های تاریخچه** دارد: ایجاد Business/مالک، تغییر capability، دعوت/تصمیم معرف، حرکت موجودی و مالکیت کالا شاهد پذیرفته‌شده دارند. مخرج و روش قبلی ثابت است: دسته‌های دارای شاهد تقسیم بر 8 و گردکردن به درصد صحیح. این درصد نه پیشرفت کل MVP است و نه آمادگی انتشار؛ جدول 11 تسک و درصدهای آن تغییر نکردند. status هیچ taskی `done` نشد.

قیمت، پرداخت و تحویل هنوز endpoint/operation واقعی در ماژول مالک ندارند؛ برای آن‌ها history یا endpoint نمایشی ساخته نشد. P01 نیز به‌دلیل نبود revision set ثابت و هدف استقرار مشترک باز است و مانع بستن P03/B01 می‌ماند. گام بعد: قرارداد و مالکیت اولین عملیات واقعی قیمت را بررسی کن؛ فقط در صورت وجود مسیر دامنه‌ای واقعی، audit آن را در ماژول مالک پیاده و آزمون کن، وگرنه این دسته را باز نگه دار و endpoint audit-only نساز.

فرمان اجرای کامل نهایی:

```powershell
Set-Location 'E:\miranco.project\SmartCorePlatform\repos\SmartCorePlatform'
$env:P01_GROWTH_REFERRAL_E2E = 'yes'
Remove-Item Env:P01_SKIP_INVENTORY_WRITE_E2E -ErrorAction SilentlyContinue
node .\tools\p01\p01.mjs test-bff
```

آزمون‌ها از PostgreSQL/accountهای اختصاصی P01 استفاده کردند؛ Development و دادهٔ واقعی دست‌نخورده ماندند. stage/commit/push/merge، remote CI، deploy، VPS، DNS یا ارسال پیام واقعی انجام نشد. staged deletion قبلی SmartCoreIOT حفظ شد.

## تعیین مسیر واقعی قیمت و دامنه R01 — 2026-12-06

### نتیجه تطبیق MVP با کد و قرارداد

در مسیرهای workspace و ریپوهای مالک بررسی‌شده، `AGENTS.md` قابل‌اعمال پیدا نشد.

در MVP، دستهٔ قیمت P03 به «نرخ خرید و فروش از دید فروشگاه» در R01 اشاره دارد: قیمت خرید/فروش، واحد/مبنای قیمت، ارز، منبع، نسخه و زمان انتشار/اعتبار. مسیرهای ورود دستی، محاسبهٔ محموله+درصد و تابلو+درصد به‌ترتیب R01/R02 هستند؛ preview پیش از انتشار لازم است و نرخ دستی باید نسخهٔ قبلی را حفظ کند. نرخ تابلو خام، تعرفهٔ پایهٔ Service، قیمت پایهٔ محصول Commerce و پیشنهاد قیمتِ یک معامله مفاهیم جدا هستند؛ هیچ‌کدام به‌تنهایی پوشش R01 را ثابت نمی‌کنند.

کد/قراردادهای موجود شاهد عملیات واقعی R01 نیستند:
- قرارداد مشترک `UnitPrice` فقط قالب مقدار را تعریف می‌کند: رشتهٔ عدد صحیح IRR، مضرب 10، با `perUnit` از `g`/`piece`/`banknote`. تنها فرمان Trading در schema، `trading.request.create` با `requestedUnitPrice` است؛ README قرارداد صریحاً آن را مثال/شِمای آینده، نه endpoint پیاده‌شده، اعلام می‌کند.
- Commerce vision مالک معناهای محصول/offer را مشخص می‌کند و قیمت پایهٔ محصول را در roadmap دارد؛ checkout فعلی Commerce فقط مرجع‌خوانی item/lot برای اعتبارسنجی واحد و گام مقدار دارد، نه درج/تغییر قیمت یا تاریخچه.
- `Service` در BusinessCapability تنها `priceContext` اختیاری را در مدل دامنه نگه می‌دارد؛ Kimia `basePrice` و قیمت تعرفهٔ خدمت، نه نرخ خرید/فروش کالای آراز هستند.
- SmartCoreFinance در این checkout README و اسناد طراحی دارد، منبع اجرایی قیمت ندارد و طبق مرز خود سیاست قیمت‌گذاری محصول را مالک نیست.
- در کد جاری آراز نیز مسیر UI/BFF انتشار نرخ وجود ندارد.

بنابراین مسیر معتبرِ قیمت برای تکمیل audit وجود ندارد؛ migration یا endpoint audit-only ساخته نشد. مالک R01 در MVP، SmartCoreBusinessCapability/Trading است؛ R01 به K01 وابستگی دارد و K01 باید هویت canonical کالا/محموله، واحد و مشخصاتش را تعریف کند. دربارهٔ ارجاع quote به item canonical از K01 و ارث‌بری واحد/عیار، از کاربر تصمیم خواسته شد اما پاسخ در دسترس نبود. برای ادامه، ارجاع به K01 انتخاب پیش‌فرض برنامه‌ریزی است چون از هویت/واحد موازی جلوگیری می‌کند؛ این پیش‌فرض تأیید مالک یا مجوز ساخت migration قبل از تکمیل K01 محسوب نمی‌شود.

### برش واقعی پیشنهادی و معیار پذیرش

پس از تعیین item reference و وجود K01، برش اول فقط R01 باشد: نرخ دستی BUY و SELL کسب‌وکار برای item مشخص، preview معتبر، انتشار با نسخهٔ جدید و حفظ نسخه‌های پیشین؛ بدون API تابلو، محاسبهٔ محموله+درصد R02، معامله/پیشنهاد، پرداخت یا تحویل. نمونهٔ پذیرش:
- نرخ به Business و item canonical وصل باشد؛ actor و مجوز انتشار از نشست Identity و عضویت/نقش سمت Business resolve شود، و capability فعال به‌تنهایی اجازهٔ تغییر ندهد.
- quote دارای سمت BUY/SELL، مبلغ صحیح IRR مضرب 10، مبنای واحد هم‌خوان با item، منبع MANUAL، زمان DB و اعتبار صریح باشد؛ preview چیزی را منتشر نکند.
- انتشار/جایگزینی به رکورد version جدید append کند، نسخهٔ قبلی را بازنویسی نکند و دامنه/تاریخچه اتمیک باشند. request reference، دلیل قراردادی، idempotency/replay/conflict و concurrency تعیین و آزموده شوند.
- RLS، cross-Business، دسترسی runtime و rollback در شکست ثبت با PostgreSQL اختصاصی پوشش داده شوند؛ credential/اطلاعات شخصی غیرضروری وارد history/log نشود.

این‌ها طرح slice پیشنهادی‌اند، نه قرارداد یا قابلیت پیاده‌شده. برای اجرای آن، علاوه بر مدل K01 و پیاده‌سازی D03، item/واحد/عیار باید canonical شود. ارجاع به K01 فعلاً پیش‌فرض برنامه‌ریزی است، نه تصمیم تأییدشدهٔ مالک. پیاده‌سازی تا تعیین وابستگی‌ها آغاز نشد؛ رفتار قیمت/DB تست نشده است.

### اعتبارسنجی واقعی این اجرا

| فرمان | نتیجه |
|---|---|
| `npm test` از `repos/SmartCorePlatform/contracts/araz-v1` | **10/10 PASS** برای schema/envelope و مثال‌های request/response. این تست، مسیر quote یا رفتار Trading را نمی‌آزماید. |
| آزمون واحد و PostgreSQL برای نرخ | **اجرا نشد**؛ operation/persistence نرخ وجود ندارد و آزمون فعلی معناداری برای آن نیست. تست legal-services یا Service tariff به‌جای آزمون R01 اجرا نشد. |
| پذیرش مرورگر | **اجرا نشد**؛ UI/BFF انتشار نرخ وجود ندارد. |

P03 همچنان **5/8 = 62.5%، گرد‌شده 63%** است؛ معیار price-history باز ماند و 11 معیار قبلی/درصدهایشان تغییر نکردند. وابستگی P01 باز است. تغییرات این ادامه محدود به گزارش و وضعیت backlog/next task است؛ کد runtime، داده Development، staged deletion SmartCoreIOT، و هیچ deployment/commit تغییر نکردند.


## D03: محاسبات دقیق مبلغ دستی — 2026-12-07

با درخواست ادامه کار، اولین پیش‌نیاز مستقل از schema جدید K01 در ماژول مالک BusinessCapability پیاده شد. مسیر انتشار نرخ R01 هنوز وجود ندارد؛ endpoint، migration یا مدل کالای موازی ساخته نشد.

### تغییرات

- `src/trading/domain/exactPricing.js`: محاسبات BigInt با ورودی/خروجی رشته؛ تبدیل IRR/تومان با ضریب دقیق 10؛ وزن مثبت تا شش رقم با گام پیش‌فرض 0.001 گرم یا گام صریح؛ شمارش صحیح؛ رد نرخ نامعتبر و عدم تطابق واحد؛ HALF_UP فقط یک بار در مبلغ نهایی تا یک تومان.
- نتیجه شامل policyVersion، مقدار و نرخ canonical، کسر دقیق مبلغ IRR پیش از گردکردن، قاعده گردکردن و مبلغ تسویه/نمایش است؛ nested snapshotها frozen و قابل JSON هستند.
- `tests/exactPricing.test.js`: هفت گروه مرزی/رگرسیون، شامل 10000 حالت گردکردن، عدد فراتر از دقت امن Number، مرز نیم‌تومان، گام‌های صریح و رد دقت/واحد/ارز نامعتبر.
- `docs/TRADING_EXACT_PRICING.md` و README: محدوده سیاست نسخه اولیه و مرزهای باز. این کد در مسیر Trading است و قابلیت جدید یا قاعده IRR سراسری برای همه کسب‌وکارها ایجاد نمی‌کند.

### نتیجه واقعی آزمون

`npm test` از `repos/SmartCoreBusinessCapability`: **24/24 PASS، صفر fail/skip**؛ 7 گروه جدید و regressionهای موجود Service، انتخاب capability و PartyAssertion.
اجرای اول هدفمند 6/7 شد چون مقدار مورد انتظار تست عدد بزرگ اشتباه نوشته شده بود؛ حاصل با Python Decimal مستقل بررسی و fixture اصلاح شد. کد گردکردن برای عبور از این تست تغییر نکرد و اجرای نهایی همه 24 تست را پاس کرد.
آزمون DB/API/Chromium این برش اجرا نشد؛ helper خالص هنوز به endpoint یا persistence وصل نشده و تغییری در مسیرهای زنده ایجاد نمی‌کند. نتایج BFF قبلی، اجرای تازه این برش معرفی نمی‌شوند.

### وضعیت و شکاف‌ها

D03 از not_started به **in_progress/partial** رفت. K01 و R01 بازند؛ P03 همان **5/8 (62.5%، گرد‌شده 63%)** و درصدهای 11 تسک قبلی بدون تغییرند. درصد تازه برای D03 تعیین نشد.
تطابق عیار/item/rate version و مجوز باید از مرجع معتبر سمت سرور بیاید؛ تطابق واحد این helper کافی نیست. محموله+درصد و snapshot ذخیره‌شده عملیات پیاده نشده‌اند. snapshot فعلی فقط خروجی در حافظه است. هیچ نرخ منتشرشده یا معامله واقعی پذیرفته نشده است.

## D01 — پذیرش revision set محلی آراز — 2026-12-07

D01 پس از ثبت هفت revision مستقل و اجرای پذیرش یکپارچه از همان checkoutها **done (5/5)** شد. SHAهای کامل، branchها، پایهٔ هر revision، commitهای محلی، فهرست تغییرات، snapshot وضعیت index/working tree مخازن اصلی، نسخه‌های runtime، فرمان‌ها و نتیجهٔ تک‌تک آزمون‌ها در [manifest نسخه‌ها](./ARAZ_D01_REVISION_SET_2026-12-07.json) آمده‌اند.

### Revisionها و حفظ وضعیت کاربر

- revision set شامل SmartCorePlatform، arazgoldgalery، SmartCoreIdentity، SmartCoreBusiness، SmartCoreBusinessCapability، SmartCoreInventory و SmartCoreGrowth است. 13 commit محلی روی شاخه‌های اختصاصی ثبت شد؛ هیچ‌کدام push یا merge نشدند.
- commit نهایی SmartCorePlatform (`0dd5ab918282a565886653e8c431dd108eacc041`) دقیقاً BACKLOG JSON/TXT، FOUNDATION_BASELINE، NEXT_TASK و README ابزار P01 را ثبت می‌کند. commit اصلاح runner (`bfb2f444b1a204276a5c74b084e8634fb8c3e245`) جدا و در همان revision pin شده است.
- 11 سند مرجع MVP در checkout کاندید Platform عمداً unstaged و خارج از commit ماندند. فهرست کامل commitها و فایل‌ها در manifest است.
- snapshot مخازن اصلی با SHA و وضعیت اولیهٔ index/working tree ثبت و پس از آزمون بازبینی شد. هیچ تغییر قبلی آن‌ها بازنویسی نشد؛ حذف staged قبلی `SmartCoreIOT` همچنان در index اصلی SmartCorePlatform باقی است.

### پذیرش از checkoutهای pin‌شده

| فرمان | نتیجهٔ تازه |
|---|---|
| `node .\tools\p01\p01.mjs test` | **PASS، exit 0**؛ Identity: 323 check، Business: 66/66 unit و 8/8 PostgreSQL، BusinessCapability: 48/48 unit و LegalServices با PostgreSQL نقش محدود؛ صفر failure/skip. |
| `node .\tools\p01\p01.mjs test-bff` | **PASS، exit 0**؛ B1/B2 HTTP و Chromium واقعی، مسیرهای Araz Commerce و Inventory، مجوز و جداسازی Business، restart/readback PostgreSQL و Growth/PostgreSQL پذیرفته شدند. `BROWSER_COMMERCE_INVENTORY_POSTGRES PASS` چهار نسخهٔ BUY/SELL، سه مرجع خرید با مبناهای مستقل، snapshot تغییرناپذیر و عدم انتقال موجودی/مالکیت به item جایگزین را از DB تأیید کرد. Inventory skip خاموش و صفر skip بود. |
| `npm.cmd test` در `contracts\araz-v1` | **PASS، 10/10**؛ صفر failure/skip. |
| `node --test .\tests\ingress\https-ingress.test.mjs` | **PASS، 1/1**؛ OpenSSL از PATH موقت همان process و مسیر Git for Windows در دسترس شد؛ PATH سراسری تغییر نکرد. |
| `node --check .\tools\p01\p01.mjs` | **PASS**. |

اولین اجرای کامل `test-bff` پیش‌تر در B2 و با `403 CSRF_REJECTED` در `second-referrer-login` متوقف شد؛ علت، نشت تنظیمات E2E مربوط به Business به اجرای B2 بود. runner در commit `bfb2f444` این دو مسیر را جدا کرد و اجرای نهایی کامل روی revision نهایی Platform با exit 0 تمام شد. اجرای اولیهٔ مستقل ingress قبل از assertion به `spawnSync openssl ENOENT` رسید؛ با PATH موقت دوباره اجرا شد و PASS شد. فرمان اولیهٔ P01 برای ingress نیز فرمان پشتیبانی‌شده نبود و به‌عنوان آزمون موفق شمرده نشد.

در پاک‌سازی، اولین `db-stop` از پوشهٔ اشتباه اجرا شد و اولین probe وضعیت، فایل اختیاری `.env.local` را نیافت؛ هر دو با مسیر checkout و تنظیم P01 جداگانه اصلاح شدند. `db-stop` نهایی exit 0 داشت و `pg_ctl status` با پیام `no server running` و exit code مورد انتظار 3، خاموش بودن cluster اختصاصی P01 را تأیید کرد. hostهای موقت آزمون فقط به PostgreSQL ایزوله روی پورت 55461 متصل بودند؛ Development از قبل موجود، داده‌ها و سرویس‌هایش، SMS واقعی و سرویس‌های دیگر دست‌نخورده ماندند.

### وضعیت وابستگی‌ها و گام بعد

- **D01: done (5/5)**؛ معیار revision ثابت و آزموده از checkoutهای pin‌شده برقرار شد.
- **D03 و P06: done**؛ وابستگی D01 رفع شد و قرارداد P06 برابر 10/10 گذشت.
- **K01: معیارهای پذیرفته‌شدهٔ canonical، ثبات واحد/عیار، رد mutation با runtime و عدم انتقال داده/مالکیت باقی‌اند؛ task فقط به‌دلیل B01 و وابستگی‌های I01/P02/P03 باز می‌ماند.**
- **K02: معیارهای قطعه/LOT و مبنای صریح پذیرفته‌اند؛ فقط به K01 وابسته است.**
- **R01: برش دستی BUY/SELL پذیرفته است؛ فقط به K01 و P03 وابسته می‌ماند.**
- **P03: 6/8 = 75%**؛ payment و delivery و gate استقرار مشترک بازند. این مقدار درصد کل MVP نیست.
- گام اجرایی بعد: روی Linux و با همین manifest، `node ./tools/p01/p01.mjs test-bff-recovery` را در P01 ایزوله اجرا کن. guard مربوط به operator socket در Identity دور زده نشود.

هیچ remote CI، deploy، VPS، DNS یا پیام واقعی انجام نشد.
مرحله بعد: قرارداد کالای canonical موجود و پیوند item/version/واحد/عیار، سپس مبنای محموله/درصد و اتصال به عملیات واقعی با persistence. پیشنهاد K01 قبلی به‌عنوان schema تأییدشده معرفی نشده است.
هیچ stage/commit/push/merge/deploy، remote CI، اتصال VPS، پیام واقعی یا دست‌کاری داده Development انجام نشد. تغییرات قبلی و staged deletion SmartCoreIOT حفظ شدند.


## K01: اولین برش کاتالوگ canonical Commerce — اجرای 2026-12-07

تاریخ بر اساس `Asia/Tehran` است؛ ساعت محلی اجرای ابزار `2026-12-06 15:10 -06:00` بود. هدف، ایجاد و خواندن تعریف پایدار کالا با مدل Commerce موجود و آماده‌کردن مرز resolve سمت سرور برای D03 بود؛ R01، معامله، پرداخت و تحویل شروع نشدند.

### مدل و مرز مالکیت

- Commerce در SmartCoreBusinessCapability مالک `commerce.catalog_items` است؛ شناسه، کد، نوع، واحد، گام مقدار، وضعیت و زمان DB در مدل canonical قرار دارند. `GENERAL`, `GOLD`, `SILVER` و `FOREIGN_BANKNOTE` نوع کالا هستند؛ قطعه/محموله، موجودی فیزیکی و نرخ منتشرشده از آن جدا هستند.
- Trading فقط جزئیات تخصصی طلا/نقره یا اسکناس را در `trading.catalog_item_details` نگه می‌دارد. طلا/نقره وزنی به `g` و integer `purityPpm` بین 1 و 1,000,000 نیاز دارند؛ اسکناس `banknote`، تعداد صحیح، ارز USD/EUR/AED و denomination صحیح رشته‌ای دارد. فرض اجرایی PPM، mass fraction برحسب millionth است: 1,000,000 برابر 100% جرمی و 750,000 برابر 75% جرمی؛ این قرارداد تأییدشدهٔ مالک نیست.
- Business مالک مجوز کسب‌وکار است: API خصوصی create/read از Business می‌خواهد نشست را با Identity resolve کند و فقط به مالک فعال Business دارای COMMERCE اجازه دهد. کلاینت `personId`/role نمی‌فرستد؛ `businessId` در مسیر فقط هدف درخواست است و مجوز را ایجاد نمی‌کند.
- ایجاد کالا، جزئیات تخصصی، رویداد append-only ایجاد و idempotency در یک تراکنش‌اند. uniqueness کد در محدوده Business، request reference، replay/conflict و rollback در شکست audit آزموده شدند؛ runtime حق UPDATE/DELETE تاریخچه/تعریف را ندارد.
- Inventory دیگر PRODUCT را از جدول reference خصوصی به‌عنوان منبع canonical نمی‌خواند؛ به آیتم Commerce resolve می‌کند و واحد/گام را تطبیق می‌دهد. LOT همچنان مدل reference فعلی را دارد. این تغییر در کد هست ولی پذیرش انتهابه‌انتهای Inventory در اجرای P01 فعلی انجام نشد.
- مرز D03 در `catalogPricingInput.js` از آیتم مجاز و ذخیره‌شده unit/quantityStep می‌گیرد و تطابق item ID/type و purity یا currency/denomination را مستقل از رشتهٔ واحد بررسی می‌کند. هیچ rate version، preview/publish، snapshot پایدار عملیات یا معامله‌ای ساخته نشد. خاموش/روشن‌کردن یا تغییر واحد/عیار API ندارد؛ سیاست lifecycle پس از مصرف هنوز تعریف‌نشده است.
- مسیر خصوصی Development/Testing است؛ محصول آراز هنوز BFF/UI برای ایجاد/خواندن کالا ندارد. آزمون handler→service→PostgreSQL انجام شد، نه پذیرش واقعی مرورگر → HTTPS/BFF → Identity/Business/Commerce.

### فایل‌های این برش

- `repos/SmartCoreBusinessCapability/database/003_commerce_catalog_items.sql`, `src/commerce/domain/catalogItem.js`, `src/commerce/application/catalogItemService.js`, `src/commerce/storage/postgresCatalogItemRepository.js`
- `repos/SmartCoreBusinessCapability/src/commerce/application/businessCatalogAuthorizationClient.js`, `src/http/commerceCatalogBffAuthentication.js`, `src/http/commerceCatalogItemHandler.js`, `src/http/commerceInventoryReferenceHost.js`, `src/trading/domain/catalogPricingInput.js`
- `repos/SmartCoreBusiness/src/application/businessCommerceCatalogAuthorization.js`, `src/http/businessCommerceCatalogAuthorizationHandler.js`, `src/http/businessReadHost.js`, `src/http/internalServiceAuthentication.js`, `src/storage/postgresBusinessRepository.js`
- آزمون‌های `catalogItem`, `catalogPricingInput`, `commerceCatalogBffAuthentication`, `commerceCatalogItemHandler`, `commerceCatalogPostgres.integration` و `businessCommerceCatalogAuthorization`; Business PostgreSQL در `tests/postgresRls.integration.test.js`.
- پیکربندی fixture/کلیدهای آزمون مجزا در `repos/SmartCoreIdentity/scripts/bff-account-smoke.py`, `scripts/bff-business-checks.py` و `repos/SmartCorePlatform/tools/p01/p01.mjs`.
- مستندات `repos/SmartCoreBusinessCapability/README.md` و `docs/TRADING_EXACT_PRICING.md`; `docs/mvp/araz-v1/BACKLOG.json`, `BACKLOG.txt`, `NEXT_TASK.txt`.

### فرمان‌ها و نتیجه‌های واقعی

| فرمان | نتیجه |
|---|---|
| `npm run test:unit` از `repos/SmartCoreBusinessCapability` | **37/37 PASS**؛ صفر failure/skip؛ شامل signature نشست Identity برای POST. |
| `npm run test:commerce-postgres` از BusinessCapability | **PASS** روی کلاستر PostgreSQL محلی و ایزوله؛ migration 003، signed HTTP create/read handler، audit atomicity، retry/conflict، code uniqueness، Business isolation، runtime grants و restart readback. همان اجرا host واقعی Commerce را نیز بالا آورد: PRODUCT canonical با assay resolve شد، mismatch واحد 409 و Business متقاطع 404 گرفت. این آزمون host-level جایگزین اجرای Inventory caller در P01 نیست. |
| `npm run test:unit` از `repos/SmartCoreBusiness` | **65/65 PASS**؛ صفر failure/skip. |
| `node --test --test-name-pattern='Commerce catalog authorization' tests/postgresRls.integration.test.js` از Business با `smartcore_business_test` اختصاصی P01 | **1/1 PASS**؛ مالک فعال + COMMERCE مجاز، caller non-owner/cross-Business رد، actor از Identity mock سمت سرویس resolve شد. |
| `node --test tests/postgresRls.integration.test.js` از Business روی همان P01 DB | **7/8 PASS، 1 FAIL**؛ assertion Growth outbox مقدار `claimed=10, recoveryNeeded=4` دید، درحالی‌که انتظار `6, 0` بود؛ delivered=5 و retried=1 برابر انتظار بود. آزمون مجوز Commerce در همین اجرا PASS بود؛ شکست outbox به‌عنوان PASS یا علت قطعی این برش ثبت نمی‌شود. |
| `node .\tools\p01\p01.mjs test` | **exit 1** پیش از اجرای Business/Identity tests؛ LegalServices migration با SQLSTATE `42501`, `must be able to SET ROLE "smartcore_commerce_migrator"` متوقف شد. |
| `node .\tools\p01\p01.mjs test-bff` | **exit 1** در B1 روی assertion خودتأییدی دعوت (انتظار HTTP 409؛ مقدار واقعی از assertion چاپ نشد). مرحلهٔ Inventory اجرا/پذیرفته نشد؛ این اجرا را PASS کامل یا پذیرش Chromium کاتالوگ حساب نکن. |

تغییر HMAC همین برش نیز امضای POST را به `accessToken` و `subject` متصل می‌کند؛ آزمون واحد تغییر header نشست با امضای قبلی را رد کرد. آزمون BFF کامل به endpoint کاتالوگ نمی‌رسد و نتیجهٔ آن برای این قابلیت پذیرش UI نیست. هیچ آزمون skipشده PASS محسوب نشده است.

### Git، معیار و مانع بعدی

وضعیت هنگام اجرا: checkoutهای SmartCoreBusinessCapability (`codex/business-capability-validation`, HEAD `b9904e53`)، SmartCoreBusiness (`codex/business-domain-validation`, HEAD `20b0005f`)، SmartCoreIdentity (`codex/unified-identity-ui`, HEAD `2ac60e41`, ahead 3)، SmartCorePlatform (`codex/unified-console`, HEAD `423722f`, ahead 1) و arazgoldgalery (`feat/araz-auth-business-shell`, HEAD `dbf60dfe`) از قبل تغییر محلی داشتند. این اجرا چیزی را stage/commit نکرد؛ staged deletion `SmartCoreIOT` حفظ شد.

K01 از `not_started` به **in_progress/partial** رفت؛ برای K01 درصد تعریف نشده چون denominator معیار مستقل نداشت. شکاف‌های باقی‌مانده: پذیرش HTTP واقعی Identity→Business→Commerce، فرم BFF/UI آراز و Chromium، اجرای موفق regression مصرف‌کنندهٔ Inventory، تأیید مالک برای مقیاس PPM، و تصمیم lifecycle تغییر واحد/عیار پس از مصرف. تا روشن‌شدن سیاست lifecycle، update/delete اضافه نشد.

D03 همچنان **partial** است: item پایدار و مرز quantity سمت سرور اکنون موجودند، اما item/rate version، مبنای محموله/درصد و snapshot ذخیره‌شده در عملیات واقعی وجود ندارد. R01 قیمت دستی BUY/SELL نسخه‌دار، پرداخت و تحویل بازند. **P03 بدون تغییر 5/8 = 62.5% (63% گرد‌شده)** ماند؛ پیشرفت K01 به price-history اضافه نشد. درصدها و denominator 11 تسک قبلی بدون تغییر ماندند و dependencyهای B01/D03/P06/P01 حذف نشدند.

گام بعد: علت و پاسخ واقعی assertion خودتأییدی B1 را محدود بررسی کن؛ سپس مسیر واقعی Inventory PRODUCT با آیتم canonical را در P01 بپذیر و HTTP Identity→Business→Commerce را آزمون کن. پیش از گسترش UI/معنای تخصصی، PPM و lifecycle را از مالک روشن کن. فقط پس از تکمیل K01، D03 را به عملیات واقعی R01 گسترش بده؛ exactPricing دوباره‌سازی نشود.

## اجرای تازهٔ پذیرش پس از K01 — 2026-12-07

زمان اجرای این نوبت در میزبان: 2026-12-06 با منطقهٔ زمانی UTC-06؛ تاریخ گزارش در Asia/Tehran برابر 2026-12-07 است. آزمون‌ها از PostgreSQLهای اختصاصی P01 یا کلاستر موقت آزمون استفاده کردند؛ دیتابیس‌ها و سرویس‌های Development حفظ شدند.

### علت‌ها و اصلاح‌ها

| شکست | علت ریشه‌ای و شاهد | اصلاح و نتیجه |
|---|---|---|
| self-approval در B1 | اجرای قبلی بدون `P01_GROWTH_REFERRAL_E2E=yes`، approval را در harness غیرفعال می‌کرد؛ پاسخ واقعی `503 / BFF_UNAVAILABLE` بود، نه پاسخ مسیر تصمیم معرف. آن اجرا نمی‌توانست assertion مورد انتظار `409` را بپذیرد. Fixture اکنون actor، inviter، invitee و دعوت مصرف‌شده را جداگانه با رکوردهای Business/PostgreSQL تطبیق می‌دهد. | با Growth واقعی و پرچم لازم، معرفِ خودتأییدکننده رد شد (`409 / RELATIONSHIP_NOT_APPROVABLE`) و معرف مجاز تأیید شد؛ assertion امنیتی تضعیف نشد. آزمون مستقلِ بدون Growth نیز فهرست مجاز را خواند، approval را با `503 / BFF_UNAVAILABLE` بست و رابطه را `PendingApproval` باقی گذاشت. |
| Growth outbox برابر 7/8 | publisher در claim صف، `targetPlatformId` را محدود نمی‌کرد؛ چهار رخداد TEST-ONLY قدیمی برای پلتفرم دیگر به‌اشتباه claim می‌شدند و به recovery می‌رفتند، پس batch به‌جای 6 رخداد، 10 رخداد و 4 مورد recovery نشان می‌داد. این رخدادها متعلق به همان عملیات/Business نبودند و افزایش assertion راه‌حل نبود. | claim به پلتفرم مقصد محدود شد؛ رخداد دارای مقصد خارجی تغییر یا claim نمی‌شود، درحالی‌که رخداد فاقد/نامعتبر همچنان برای quarantine قابل رسیدگی است. regression PostgreSQL هدفمند و مجموعهٔ Business در اجرای P01 هر دو PASS شدند؛ Business PostgreSQL اکنون 8/8 است. |
| LegalServices با SQLSTATE `42501` | runner مشترک، migrationهای Commerce را هم به‌عنوان LegalServices انتخاب می‌کرد. statement شکست‌خورده `CREATE SCHEMA ... AUTHORIZATION smartcore_commerce_migrator` با `smartcore_capability_migrator` اجرا می‌شد؛ این نقش مجاز به `SET ROLE smartcore_commerce_migrator` نبود. | انتخاب migration به فایل‌های LegalServices محدود شد و regression اطمینان می‌دهد schema Commerce وارد این مسیر نشود. آزمون PostgreSQL LegalServices و P01 `test` بعدی PASS شدند؛ نقش migrator/runtime یا RLS گسترش داده نشد. |
| مجوز runtime که در P01 `test` آشکار شد | Identity migration 014 به‌جای schema جاری، `public` را ثابت هدف می‌گرفت؛ اجرای migration با `search_path` موقت در `LegacyMigration` می‌توانست ACL محیط واقعی را ناخواسته تغییر دهد. در BFF migration 008 نیز وجود شرط جمعی برای چند جدول باعث می‌شد REVOKE همه رد شود اگر یکی از جدول‌ها موجود نبود، ولی migration version ثبت شود. | migration 014 به `current_schema()` محدود شد و regression از عدم نشت ACL به `public` اطمینان می‌دهد. migration 009 در BFF برای هر جدول جداگانه محدودیت runtime را اعمال می‌کند. پس از P01، `INSERT/UPDATE/DELETE` نقش runtime روی `preview_reviewers`، `preview_reviewer_audit` و `schema_versions` رد شد؛ هیچ نقش runtime به superuser یا `BYPASSRLS` تبدیل نشد. |

### پذیرش و فرمان‌ها

- `node .\tools\p01\p01.mjs test` — **exit 0**. Identity برابر 335 بررسی؛ Business واحد 65/65 و PostgreSQL برابر 8/8؛ BusinessCapability برابر 37/37؛ migration و آزمون PostgreSQL مربوط LegalServices PASS. خطای قدیمی دیگر در runner اصلاح‌شده بازتولید نشد.
- `$env:P01_GROWTH_REFERRAL_E2E='yes'; node .\tools\p01\p01.mjs test-bff` با `P01_SKIP_INVENTORY_WRITE_E2E` تنظیم‌نشده — **exit 0**. B1 و B2 کامل شدند؛ receiver واقعی Growth به PostgreSQL اختصاصی متصل بود؛ Health سرویس‌های Commerce/Inventory با runtime محدود PASS شد؛ Inventory بدون skip اجرا شد؛ Chromium دعوت، self-approval/approval، BFF، restart/readback و سناریوهای G10/PostgreSQL PASS شدند. اجرای قبلی با timeout/بدون پرچم به‌عنوان PASS حساب نشده است.
- `node .\tools\p01\p01.mjs test-bff-introductions` — **exit 0** برای برش هدفمند بدون Growth. خواندن فهرست با نشست معتبرِ معرف مجاز شد؛ نشست نامعتبر/غایب، CSRF و Origin نامجاز، نقش و Business متقاطع رد یا بدون داده پاسخ گرفتند؛ approval بدون Growth انجام نشد و وضعیت Pending ماند. این فرمان عمداً Inventory، Growth، B2، Chromium و restart را اجرا نمی‌کند و PASS کامل `test-bff` محسوب نمی‌شود.
- `npm test` در `repos\SmartCoreInventory` — **exit 0**؛ unit برابر 13/13 و PostgreSQL برابر 11/11، بدون skip. کلاستر PostgreSQL موقت و مستقل ساخته و پاک شد؛ LOT، ثبت مرجع، جداسازی tenant، idempotency، rollback و ledger تغییرناپذیر پوشش داده شدند.
- در full `test-bff`، fixture آزمون فقط در Commerce test DB یک PRODUCT canonical seed کرد؛ درخواست واقعی BFF→Inventory، resolver خصوصی Commerce و Inventory/PostgreSQL آن را خواند و ثبت موجودی، replay/conflict، مالکیت و جداسازی Business را آزمود. این شاهد پذیرش **مصرف‌کنندهٔ Inventory از PRODUCT canonical** است، نه پذیرش فرم ایجاد کالا در UI؛ fixture مدیریتی test، مسیر ایجاد محصول برای کاربر واقعی نیست.

### وضعیت و گام بعد

بخش PRODUCT canonical مصرف‌شده توسط Inventory از طریق P01 BFF اکنون پذیرفته است؛ آزمون Inventory مستقل نیز LOT و رفتارهای قبلی را حفظ‌شده نشان می‌دهد. K01 همچنان **partial/in_progress و بدون درصد** است: مسیر کاربرمحور ایجاد/خواندن کالا از Identity→Business→Commerce و UI/Chromium کاتالوگ محصول هنوز پذیرفته نشده؛ `purityPpm` هنوز فرض اجرایی و lifecycle تغییر واحد/عیار پس از مصرف تعریف‌نشده است. D03 partial می‌ماند. P03 بدون تغییر **5/8 = 62.5% (63% گرد‌شده)** است؛ این regressionها تاریخچهٔ نرخ، پرداخت یا تحویل را ایجاد نکردند. درصدها و مخرج جدول 11 تسک و dependencyهای باز تغییر نکردند.

گام بعد: مسیر واقعی احراز هویت/مجوز Business برای ایجاد و خواندن کالا را به BFF و فرم آراز وصل و با Chromium/PostgreSQL بپذیر؛ actor/Business از سرور resolve شوند. پیش از ثبت عیار تخصصی، از مالک بپرس: «آیا `purityPpm` در MVP کسر جرمیِ integer millionths باشد؛ به‌طوری‌که 1,000,000 برابر 100% و 750,000 برابر 75% جرمی باشد؟» پیشنهاد پیاده‌سازی همین مقیاس است، اما تا تأیید مالک قرارداد عمومی نشود. برای تغییر واحد/عیارِ کالای مصرف‌شده نیز lifecycle را حدس نزن. نرخ R01، معامله، پرداخت و تحویل در این نوبت شروع نشدند.

### Git و فایل‌های این برش

HEADهای مشاهده‌شده: SmartCoreIdentity `codex/unified-identity-ui` / `2ac60e4` (ahead 3)، SmartCoreBusiness `codex/business-domain-validation` / `20b0005`، SmartCoreBusinessCapability `codex/business-capability-validation` / `b9904e5`، SmartCorePlatform `codex/unified-console` / `423722f` (ahead 1)، arazgoldgalery `feat/araz-auth-business-shell` / `dbf60df`، SmartCoreGrowth `main` / `ae51996` (ahead 1)، و SmartCoreInventory `main` / `e6b2c9a`; این checkoutها تغییر محلی داشتند. staged deletion قبلی `SmartCoreIOT` در SmartCorePlatform حفظ شد. هیچ stage/commit/push/merge انجام نشد.

تغییرهای مرتبط این برش: `SmartCoreBusiness/src/growth/growthEventOutboxPublisher.js` و `tests/postgresRls.integration.test.js`؛ `SmartCoreBusinessCapability/scripts/migrateLegalServices.js` و `tests/legal-services-postgres.integration.js`؛ `SmartCoreIdentity/scripts/bff-business-checks.py`، `database/014_restricted_runtime_privileges.sql`، `tests/SmartCore.Identity.Tests/AuthenticationAdmissionChecks.cs`، `src/SmartCore.Identity.Bff/BffStore.cs` و `src/SmartCore.Identity.Bff/bff-database/009_reapply_identity_preview_runtime_restrictions.sql`. تغییرات قبلی K01 و تغییرات محلی دیگر دست‌نخورده ماندند.

## پذیرش مسیر محصولی کاتالوگ K01 — اجرای 2026-12-07

### نتیجه و رفع مانع آزمون

مسیر ایجاد و خواندن کالای canonical از فرم آراز، با نشست Identity، مجوز owner + COMMERCE در Business، BFF خصوصی Commerce و PostgreSQL اختصاصی با Chromium پذیرفته شد. COMMERCE در fixture از مسیر UI فعال شد؛ body مرورگر actor یا role ندارد و BFF پاسخ را با actor resolveشده سمت سرور به Commerce می‌رساند.

دو اجرای میانی `test-bff` هنگام آزمون replay کالا exit 1 داشتند. پاسخ واقعی replay برابر HTTP 200 با `replayed: true` بود؛ کد Commerce طبق قرارداد بین ایجاد تازه (201) و replay (200) تفاوت می‌گذارد، ولی assertion Chromium برای هر دو 201 انتظار داشت. فقط assertion replay به 200 اصلاح شد؛ کنترل idempotency یا assertion مجوز تغییر نکرد. اجرای نهایی کامل PASS شد.

### شاهدهای کاتالوگ و مجوز

- Chromium دو کالا را از UI ایجاد و سپس از endpoint خواندن دوباره دریافت کرد: طلای 18 عیار با خلوص دقیق 750 در هزار و طلای 24 عیار با خلوص 999.9 در هزار. کنترل مستقیم PostgreSQL اثبات کرد به‌ترتیب `purity_ppm=750000` و `purity_ppm=999900` ذخیره شده‌اند؛ label عیار مستقل از خلوص دقیق ماند و PPM در DTO/UI عادی نمایش داده نشد.
- برای هر کالا DB دقیقاً یک رویداد `ITEM_CREATED` با actor مالک معتبر و یک رکورد idempotency داشت. replay همان item را برگرداند و رویداد/کالای جدید نساخت؛ استفاده مجدد از کلید با payload متفاوت 409 شد.
- ورودی با دقت غیرقابل نمایش دقیق (`999.9999` در هزار) 400/`VALIDATION_FAILED` گرفت. آزمون‌های BFF پس از اجرای UI، نشست غایب/نامعتبر، non-owner، Business متقاطع، CSRF/Origin نامجاز و actor جعلی در body را رد کردند؛ خواندن item خارج Business/بدون مجوز نیز مجاز نشد.
- ورود UI به فرم تا COMMERCE سمت Business مجاز نبود؛ انتخاب capability از UI انجام شد. احراز owner + COMMERCE و رد دسترسی دیگران به معنای اعطای خودکار مجوز تخصصی یا موجودی نیست.

### فرمان و نتیجهٔ اجرای کامل

- `node --check .\e2e\owner-flow.mjs` و parse نحوی `scripts/bff-business-checks.py` — PASS.
- `$env:P01_GROWTH_REFERRAL_E2E='yes'; node ..\SmartCorePlatform\tools\p01\p01.mjs test-bff` از `repos\arazgoldgalery`، با `P01_SKIP_INVENTORY_WRITE_E2E` تنظیم‌نشده — **exit 0**. خروجی نهایی شامل Araz Chromium، BFF/Identity/Business HTTP، اثبات PostgreSQL دو کالای Commerce، Inventory PRODUCT caller واقعی از BFF و Commerce resolver، B1 و restart/readback، B2 Chromium و Growth با PostgreSQL اختصاصی بود. اجرای B2 از inbox آزمون توسعه استفاده کرد و هیچ SMS واقعی نفرستاد. آزمون‌ها از حساب‌ها و دیتابیس‌های اختصاصی P01 استفاده کردند؛ Development تغییر داده نشد.
- پاسخ replay در API HTTP عمداً 200 است؛ create تازه 201 است. خطای اجرای میانی، انتظار اشتباه تست بود و نه 503 یا شکست ذخیره‌سازی.

### تغییرهای این برش و وضعیت

- Araz: فرم و projection امن کاتالوگ در `repos/arazgoldgalery/public/index.html` و `public/app.js`؛ Chromium/replay/conflict و سناریوهای عیار در `e2e/owner-flow.mjs`.
- Identity/BFF: مسیرهای نشست‌محور در `BrowserCommerceCatalog.cs`, `CommerceCatalogHttp.cs`, `Program.cs`, `BrowserGuard.cs`, `HostConfiguration.cs` و تست harness در `scripts/bff-business-checks.py`. ingress HTTPS هدر Idempotency را فقط برای مسیر write کاتالوگ عبور می‌دهد و regression آن در `tests/ingress/https-ingress.test.mjs` است.
- BusinessCapability: مدل و storage canonical/Trading موجود گسترش یافتند، نه بازسازی شدند؛ migration ذخیره karat label، runner، آزمون‌های واحد/PostgreSQL و `scripts/assertBrowserCatalogProof.js` شواهد DB همین Chromium را بررسی کردند.
- مالک پیش‌تر صریحاً تأیید کرد ذخیره integer millionths؛ نمونه 18=750000؛ label عیار از خلوص دقیق جدا؛ مقدار غیرقابل نمایش دقیق بدون گردکردن رد؛ و PPM در UI عادی پنهان باشد. این تصمیم اکنون مبنای همین مسیر است، نه الزام عمومی برای همه کالاهای Commerce.
- K01 همچنان `in_progress/partial` و بدون درصد می‌ماند: سیاست تغییر واحد/عیار پس از مصرف حل نشده و endpoint update یا بازنویسی snapshot ساخته نشد؛ dependencyهای B01/D03/P06 بازند. سؤال بعدی مالک: آیا پس از مصرف، واحد/عیار باید تغییرناپذیر باشد و برای مشخصات تازه item canonical جدید ساخته شود، یا lifecycle نسخه‌دار دیگری لازم است؟ تا تصمیم، API تغییر اضافه نشود.
- D03 همچنان partial است و به عملیات نرخ واقعی/نسخه و snapshot پایدار متصل نیست. R01، پرداخت و تحویل اجرا یا audit نشدند. **P03 بدون تغییر 5/8 = 62.5% (63% گرد‌شده)** است؛ پذیرش کاتالوگ، تاریخچه قیمت محسوب نمی‌شود. جدول 11 تسک و درصدهای قبلی تغییر نکردند.

گام بعد: تصمیم lifecycle واحد/عیار پس از مصرف را بگیر؛ تا آن زمان K01 partial بماند. سپس D03 را فقط با قرارداد و عملیات واقعی نرخ جلو ببر؛ endpoint نرخ نمایشی نساز. تغییرات محلی حفظ شدند؛ stage/commit/push/merge/deploy انجام نشد و staged deletion قبلی SmartCoreIOT دست‌نخورده ماند.

## پذیرش نهایی lifecycle کالای canonical و برش دستی R01 — 2026-12-07

### نتیجه

تصمیم مالک قطعی و اعمال شد: پس از مصرف پایدار، واحد و عیار canonical item تغییر نمی‌کنند؛ مشخصات متفاوت با item canonical جدیدی ثبت می‌شوند که به item قبلی ارجاع دارد. برای قفل‌کردن این سیاست endpoint ویرایش اضافه نشد. نقش `smartcore_commerce_runtime_login` دسترسی UPDATE روی کالای canonical/جزئیات و DELETE روی جزئیات را ندارد؛ آزمون PostgreSQL تغییر واحد، تغییر `purity_ppm` و حذف جزئیات را با SQLSTATE `42501` رد کرد و read بعدی همان مشخصات تاریخی را بازگرداند.

مسیر واقعی Araz با Chromium، BFF/Identity و Business authorization کالای 18 عیار/750 در هزار را انتخاب کرد، Inventory آن را ثبت و یک رسید واقعی 1g ایجاد کرد، سپس کالای جایگزین canonical با مرجع به کالای اصلی ساخت. بازبینی مستقل PostgreSQL item/audit snapshot قدیمی، موجودی و ownership قدیمی را روی شناسه قبلی دید؛ برای item جایگزین Inventory registration، balance یا انتقال مالکیت ساخته نشد. در checkout مدل مستقل تعهدات/commitments یافت نشد؛ بنابراین رفتار انتقال تعهد جداگانه ادعا یا آزموده نشده است. همین‌طور ادعای جداگانه‌ای درباره race با writer ممتاز مهاجرت مطرح نمی‌شود: در مسیر runtime هیچ مجوز mutation و هیچ API ویرایش وجود ندارد.

برش دستی R01 از صفر بازسازی نشد؛ مدل canonical، `exactPricing` و helperهای موجود استفاده شدند. قرارداد preview در `manualRate.js`، سرویس، BFF و Araz یکدست و nested ماند (`calculationSnapshot.quantity` و `calculationSnapshot.display.amountToman`)؛ fallback ساختگی اضافه نشد. به‌علت آن‌که UI برای نمایش از همین nested shape می‌خواند، پاسخ HTTP همان قرارداد صریح را مصرف می‌کند.

Chromium از UI کالای موجود را انتخاب کرد و برای BUY و SELL preview، انتشار، جایگزینی نسخه 2، current و history را اجرا کرد. PostgreSQL مستقیم چهار version/request مستقل را تأیید کرد:

| سمت | نسخه | مبلغ IRR | نمایش Toman |
|---|---:|---:|---:|
| BUY | 1 | 90,000,000 | 9,000 |
| SELL | 1 | 95,000,000 | 9,500 |
| BUY | 2 | 91,000,000 | 9,100 |
| SELL | 2 | 96,000,000 | 9,600 |

رکوردها Business و item مشخص، actor resolveشده، unit/assay معتبر سمت سرور، `MANUAL`, timestamp سرور، validity صریح، idempotency/request، item snapshot و calculation snapshot داشتند. preview هیچ رکورد version/request نساخت؛ نسخه‌های قبلی دست‌نخورده ماندند. current/history همان چهار نسخه را برگرداندند. این برش شامل R02 محموله+درصد، نرخ تابلو، معامله، پرداخت یا تحویل نیست.

### اصلاح مجوز و آزمون‌های واقعی

علت 503 در اجرای میانی preview، whitelist ناقص در `BusinessCatalogAuthorizationClient` بود: مجوزهای `trading.manual-rate.preview/publish/read/history` از Business به سرویس نرسیده بودند. چهار operation موجود به allow-list افزوده شد؛ تست regression همه را عبور می‌دهد و operation ناشناخته را رد می‌کند. مسیر مالک/Business سرور-محور باقی ماند؛ feature capability به‌تنهایی مجوز actor تلقی نشد.

| فرمان/آزمون | نتیجه |
|---|---|
| `node --test tests\\manualRate.test.js tests\\businessCatalogAuthorizationClient.test.js` از `repos\\SmartCoreBusinessCapability` | 6/6 PASS؛ preview بدون write، actor مجاز، یک nested snapshot، item inactive/نامطابق و validity نامعتبر، authorization forwarding و fail-closed. |
| `npm run test:unit` از `repos\\SmartCoreBusinessCapability` | 43/43 PASS، صفر failure و zero skip؛ شامل `exactPricing`، repository `getByCode`، manual-rate و قرارداد snapshot. |
| `npm run test:commerce-postgres` از `repos\\SmartCoreBusinessCapability` | PASS روی کلاستر PostgreSQL اختصاصی و تازه؛ migrationهای 1 تا 7، runtime grants، catalog/Inventory resolver و manual-rate integration. آزمون شامل no-preview-write، snapshot سرور، replay، payload conflict، انتشار هم‌زمان و نسخه یکتا، current/history، rollback، cross-Business، expired/inactive و قفل UPDATE/DELETE بود. |
| `npm test` از `repos\\SmartCoreInventory` | unit 13/13 و isolated PostgreSQL 11/11 PASS؛ صفر failure/skip. Regressionهای exact quantity, receipt/ownership ledger, rollback, replay, tenant scope و runtime immutability تأیید شدند. |
| `$env:P01_GROWTH_REFERRAL_E2E='yes'; Remove-Item Env:P01_SKIP_INVENTORY_WRITE_E2E -ErrorAction SilentlyContinue; node tools\\p01\\p01.mjs test-bff` از workspace root | **Exit 0**؛ Growth receiver واقعی به PostgreSQL آزمون ایزوله متصل بود و Inventory write بدون skip اجرا شد؛ Araz Chromium/BFF، restart/readback PostgreSQL و اثبات مستقیم DB برای itemهای canonical، نرخ‌ها و receipt PASS شدند. خروجی مشخص: `BROWSER_COMMERCE_INVENTORY_POSTGRES PASS`; B1/B2 و G10 نیز PASS. هیچ SMS واقعی فرستاده نشد و Development databaseها preserved شدند. |
| `node --check` فایل‌های owner-flow، proof checker، authorization client و test؛ `py_compile` harness | PASS؛ فایل bytecode مشخص پس از ثبت خروجی پاک‌سازی شد. |
| .NET Release buildهای Identity API/BFF/tests و `next build --webpack` | PASS؛ هر سه build .NET بدون warning/error. Build رابط Next موفق بود؛ warning ابزار درباره package-lock در فولدر والد و warning allow-list install scripts، failure نبودند. |

### شکست‌ها و skipها، جدا از PASS

- اجرای اول `test-bff` پیش از آزمون‌ها متوقف شد: `pg_ctl` گزارش کرد پورت ایزوله P01 یعنی 55432 از قبل listener داشت. هیچ process نامرتبطی متوقف نشد؛ اجرای بعد از مرحله B1 به PostgreSQL رسید و کلاستر ایزوله را برای restart proof مدیریت کرد.
- اجرای بعدی `test-bff` در preview با HTTP 503 متوقف شد؛ علت همان whitelist مجوز بالا بود. پس از اصلاح، اجرای نهایی کامل exit 0 شد.
- نخستین ویرایش regression authorization-test یک `);` جاافتاده داشت؛ پیش از پذیرش اصلاح شد. نخستین اجرای targeted `node --test` نیز از workspace root با مسیر نسبی نامعتبر اجرا شد و exit 1 گرفت؛ هیچ testی شروع نشد، اجرای دوباره از repo درست 6/6 PASS شد.
- `P01_SKIP_INVENTORY_WRITE_E2E` در اجرای نهایی unset بود؛ هیچ skip مربوط به Inventory گزارش نشد. در کل test-bff شکست دیگری باقی نماند.

### وضعیت معیارها و وابستگی‌ها

- **K01**: تصمیم lifecycle، رد mutation با runtime role، حفظ audit/item snapshot تاریخی و عدم انتقال موجودی/ownership به replacement پذیرفته‌اند. تسک همچنان `in_progress/partial` است؛ B01 تا I01/P02/P03 بسته نشوند باز می‌ماند؛ D03 به آزمون مبنای محموله/درصد و D01 revision set ثابت نیاز دارد؛ P06 با قرارداد پذیرفته‌شده منتظر D01 است. K01 denominator مشخصی ندارد، پس درصدی ثبت نشد. مدل مستقل تعهدات در checkout نیست و آن بخش از عدم‌انتقال آزمایش جدا ندارد.
- **D03**: نرخ دستی از exactPricing استفاده می‌کند و دقت IRR/Toman، rounding، مقدار/گام و snapshot persist شده در این برش آزموده‌اند. تسک `in_progress/partial` می‌ماند چون **مبنای محموله/درصد** و وابستگی **D01 (revision set ثابت و سازگار)** کامل نشده‌اند. محاسبه R02 خارج از این برش بود.
- **R01**: معیارهای manual preview/publish/current/history این برش، مجوز، item-derived metadata، exact amounts، validity، versioning و idempotency پذیرش شده‌اند. وضعیت task `in_progress` باقی است تا K01 (B01/D03/P06)، D03 (مبنای محموله/درصد و D01) و P03 (P01 و تاریخچه‌های payment/delivery) هرکدام طبق شرط خود بسته شوند؛ R01 به‌صورت صوری از dependency graph حذف نشد.
- **P03**: `price-history` اکنون پذیرفته شد و شمارش دسته‌ها **6/8 = 75%** است. دسته‌های payment و delivery همچنان بازند؛ P03 هم به‌دلیل **P01** (revision set ثابت و هدف استقرار مشترک) `in_progress` باقی می‌ماند. این درصد، درصد کل MVP نیست؛ جدول و مخرج 11 تسک تغییر نکردند.

گام بعدی: **D03/K02** را با `exactPricing` و item canonical موجود برای مبنای مقدار/قیمت محموله ادامه بده و PostgreSQL snapshot آن را به عملیات واقعی K02 متصل کن؛ تا پذیرش آن، R02 درصد/تابلو و موتور قیمت‌گذاری موازی نساز. هیچ مرحله/commit/push/merge/deploy، remote CI، تغییر Development، VPS، DNS یا پیام واقعی انجام نشد؛ staged deletion قبلی `SmartCoreIOT` دست‌نخورده ماند.

## پیگیری نهایی K02 و مبنای خرید D03 — 2026-12-07

این پیگیری وضعیت «K02/D03 هنوز کدنویسی نشده» را اصلاح می‌کند: مدل، endpointها، snapshot و مسیر UI از قبل موجود بودند؛ این اجرا شکاف‌های واقعی را اصلاح و پذیرش واقعی را تکمیل کرد.

### نتیجهٔ K02/D03

- از مدل موجود Commerce برای `LOT` و `UNIQUE_PIECE` استفاده شد؛ هویت یا جدول LOT موازی ساخته نشد. هر مرجع به item canonical موجود و مشخصات معتبر آن در سمت سرور متصل است. تعداد، گام/دقت مقدار، یکتایی کد، item غیرفعال یا ناسازگاری واحد/عیار در تست‌های دامنه و PostgreSQL پوشش داده شدند.
- مبنای ورودی خرید صریح باقی ماند: `TOTAL_AMOUNT` یا `UNIT_PRICE`، هر دو با IRR؛ تبدیل خاموش میان مبناها انجام نمی‌شود. محاسبه از `exactPricing` استفاده می‌کند و snapshot عملیات، ورودی، مقدار، قیمت دقیق و سیاست را حفظ می‌کند.
- Chromium واقعی آراز دو LOT برای همان item canonical با مبناهای مستقل ساخت: مبلغ کل 30,000 IRR برای 0.003g و قیمت واحد 10,000,000 IRR/g برای 0.003g که مبلغ کل دقیق 30,000 IRR شد. یک `UNIQUE_PIECE` وزنی نیز با مقدار 0.002g و مبلغ کل 50,000 IRR ساخته شد.
- PostgreSQL مستقل وجود سه مرجع، Business و actor مجاز، شناسه و snapshot کالای canonical، واحد/گام/عیار زمان ثبت، مبناها و snapshotهای خرید مستقل و ثبت idempotency را تأیید کرد. تعریف مرجع به‌تنهایی موجودی، مالکیت، دریافت فیزیکی یا پرداخت ایجاد نکرد؛ هزینه نیز در resolve موجودی بازگردانده نشد.
- همان Chromium/PostgreSQL یک دریافت واقعی جداگانه را به item قبلی محدود دید: snapshot، موجودی و ownership قدیمی ثابت ماندند و برای item جایگزین Inventory registration/balance یا انتقال خودکار ایجاد نشد. مدل مستقل commitment در این checkout وجود ندارد؛ دربارهٔ انتقال تعهد جداگانه ادعایی نمی‌شود.
- دو ناسازگاری مسیر واقعی اصلاح شد: HTTPS ingress هدر `Idempotency-Key` را برای create مرجع خرید از allowlist جا انداخته بود؛ و مصرف‌کنندهٔ Araz پاسخ کامل read را به renderer به‌شکل نادرست می‌داد. Allowlist مسیر create کامل شد و UI اکنون همان projection کامل BFF را می‌خواند. آزمون Chromium اکنون response read را نیز جداگانه می‌سنجد.

### فرمان‌های تازه و نتیجه

| فرمان | نتیجه |
|---|---|
| `npm run test:unit` در `repos/SmartCoreBusinessCapability` | **51/51 PASS**، صفر failure و skip؛ شامل `exactPricing`، اعتبارسنجی LOT/قطعه، snapshot و مسیرهای authorization. |
| `npm run test:commerce-postgres` در `repos/SmartCoreBusinessCapability` | **PASS** روی PostgreSQL ایزوله؛ PRODUCT/LOT/UNIQUE_PIECE، مبناهای دقیق و snapshotهای immutable، signed HTTP create/read/history، replay/conflict/rollback، جداسازی Business و runtime grants. |
| `npm test` در `repos/SmartCoreInventory` | **PASS**؛ unit 13/13 و PostgreSQL 11/11، صفر failure و skip؛ مسیرهای PRODUCT و LOT/ledger حفظ شدند. |
| `$env:SMARTCORE_DOTNET='C:\Program Files\dotnet\dotnet.exe'; $env:P01_GROWTH_REFERRAL_E2E='yes'; Remove-Item Env:P01_SKIP_INVENTORY_WRITE_E2E -ErrorAction SilentlyContinue; node .\tools\p01\p01.mjs test-bff` در `repos/SmartCorePlatform` | **Exit 0**؛ Growth receiver/PostgreSQL ایزوله فعال، Inventory write skip نشده؛ Chromium واقعی، B1/B2، restart/readback و اثبات مستقیم PostgreSQL گذشتند. خروجی مشخص: `BROWSER_COMMERCE_INVENTORY_POSTGRES PASS` برای سه مرجع، نرخ‌ها، item replacement و عدم اثر Inventory هنگام تعریف مرجع. |
| `node --check .\public\app.js; node --check .\e2e\owner-flow.mjs` از `repos/arazgoldgalery`؛ `node --check .\deploy\development\https-ingress.mjs` از `repos/SmartCoreIdentity` | **PASS**، بدون خطای syntax. Buildهای Release API/BFF/tests و `next build --webpack` نیز در اجرای کامل P01 بدون warning/error build گذشتند. |
| `node .\tests\ingress\https-ingress.test.mjs` از `repos/SmartCoreIdentity` | نتوانست به assertions برسد: `spawnSync openssl ENOENT`. این محیط OpenSSL executable ندارد؛ Chromium full `test-bff` مسیر idempotency واقعی را end-to-end پذیرفت. |

### شکست‌های میانی و skip

- اجرای P01 پیش از اصلاح ingress در create مرجع خرید HTTP 400 گرفت؛ علت، عبور نکردن هدر idempotency از proxy بود.
- اجرای بعدی سه مرجع را واقعاً در PostgreSQL ساخت، اما Chromium در انتظار history row timeout شد؛ علت، مصرف projection کامل read به‌عنوان reference داخلی UI بود.
- پس از دو اصلاح، اجرای کامل نهایی بالا exit 0 شد و checker مستقیم PostgreSQL گذشت. `P01_SKIP_INVENTORY_WRITE_E2E` unset بود؛ **هیچ skip مربوط به Inventory گزارش نشد**. Development databaseها در runner preserved شدند.
- آزمون مستقل ingress به‌علت نبود executable `openssl` در محیط اجرا نشد؛ این مورد از PASS اجرای کامل P01 جداست و به‌عنوان PASS ادعا نشده است.
- دو `node --check` اولیه از workspace root با مسیر نسبی اجرا شدند و `MODULE_NOT_FOUND` دادند؛ تکرار از repoهای مالک exit 0 شد. این‌ها خطای مسیر فرمان بودند، نه شکست syntax. هیچ سرویس یا process نامرتبطی متوقف نشد.
- بررسی نهایی مستندات: `BACKLOG.json` با parser معتبر است؛ وضعیت‌های K02/D03/R01 و وابستگی‌های D01 در JSON با BACKLOG.txt و NEXT_TASK هم‌راستا هستند؛ P03 همچنان 6/8 است.

### وضعیت مستقل معیارها

- **K02**: تمام معیارهای مستقیم قطعه/محموله، اعتبارسنجی، مبنای خرید و snapshot عملیات پذیرفته‌اند؛ `implementationStatus=completed`. status تسک `in_progress` می‌ماند فقط به‌خاطر وابستگی‌های معتبر K01 و D03؛ این وابستگی‌ها برای بستن صوری حذف نشدند.
- **D03**: تبدیل دقیق، گردکردن، مقدار/گام، شمارش و دو مبنای صریح خرید محموله به K02 متصل و آزموده‌اند؛ implementation کامل است. status تسک فقط به‌خاطر **D01: تصویب و ثبت revision set ثابت و سازگار** باز است. درصد/تابلو متعلق به R02 و خارج از این slice است.
- **K01**: تصمیم lifecycle واحد/عیار، runtime UPDATE/DELETE rejection، حفظ معنای تاریخی و عدم انتقال موجودی/ownership پذیرفته‌اند؛ task به‌علت B01/P06 و وابستگی‌های B01 (`I01/P02/P03`) و D01 باز است. تعهد مستقل در مدل فعلی وجود ندارد و آزمون جداگانه‌ای ادعا نمی‌شود.
- **R01**: برش دستی BUY/SELL همچنان پذیرفته و implementation-complete است؛ وضعیت تسک تنها با بستن وابستگی‌های K01/D03/P03 بسته می‌شود. هیچ تغییر دامنه‌ای به نرخ دستی داده نشد.
- **P03**: `price-history` پذیرفته است؛ **6/8 = 75%** می‌ماند. Payment و delivery و gate وابسته به P01 بازند. این مقدار درصد کل MVP نیست.

گام اجرایی بعد: **D01** — پس از مجازشدن ثبت نسخه‌ها، revisionهای دقیق و سازگار مخازن درگیر بازبینی و به‌صورت immutable ثبت شوند. چون مخازن اکنون dirty هستند و این اجرا stage/commit را منع می‌کرد، D01 و taskهای وابسته صوری بسته نشدند. هیچ stage/commit/push/merge/deploy، remote CI، تغییر Development، اتصال VPS/DNS یا پیام واقعی انجام نشد؛ staged deletion قبلی `SmartCoreIOT` حفظ شد.

## اصلاح نهایی D01 پس از کشف نشت مجوز runtime — 2026-12-07

این بخش، نتیجهٔ نهایی D01 و وضعیت‌های انتهای گزارش پیشین را supersede می‌کند. آزمون مجدد روی نسخهٔ Platform `2208a7621d75edeaa90a6bc348aeb6ea4a685430` و Identity `db8b4d2233a32ab2ae5ecaa43aaf37b6dbd05213` نشان داد BFF migration 006 بعد از Identity migration 016 مجوزهای INSERT/UPDATE/DELETE را دوباره روی سه جدول محافظت‌شدهٔ `preview_reviewers`، `preview_reviewer_audit` و `schema_versions` اعطا می‌کند. `AuthenticationAdmissionChecks` این وضعیت را رد کرد و پرس‌وجوی مستقیم PostgreSQL وجود مجوزها را تأیید کرد؛ بنابراین آن اجرا PASS محسوب نشد.

اصلاح محدود در SmartCoreIdentity commit `c0ecf82dd663fb52e2f0ba761ca2515fd3ff66be` انجام شد: migration جدید BFF با شمارهٔ 007 محدودیت‌های runtime را بعد از migration 006 دوباره اعمال می‌کند؛ readiness سرویس BFF اکنون نسخهٔ 7 را لازم می‌داند و readiness Identity نسخهٔ 16 را. migrationهای قبلی و مسیر API ویرایش یا grant عمومی تازه ساخته نشدند. در دیتابیس اختصاصی `smartcore_identity_test`، نسخهٔ BFF برابر 7 بود و runtime برای هر سه جدول بالا INSERT/UPDATE/DELETE نداشت.

### پذیرش نهایی از revisionهای دقیق

Platform روی `773514240ffbdc1fa3aa8fd2af192f01afdf133c` و Identity روی `c0ecf82dd663fb52e2f0ba761ca2515fd3ff66be` بود؛ پنج SHA دیگر، branchها، پایه‌ها و فهرست commitها در [manifest نهایی](./ARAZ_D01_REVISION_SET_2026-12-07.json) ثبت شده‌اند. revision set هفت مخزن و 16 commit محلی دارد؛ 11 سند مرجع MVP در Platform همچنان untracked و خارج از commit ماندند.

| فرمان/بررسی از checkout نهایی | نتیجه |
|---|---|
| `node .\tools\p01\p01.mjs test` با PostgreSQL اختصاصی P01 روی 55461 | **PASS، exit 0**؛ Identity: 323 checks، Business: 66/66 unit و 8/8 PostgreSQL، BusinessCapability: 48/48 unit، LegalServices PostgreSQL PASS؛ صفر failure/skip. |
| `$env:P01_GROWTH_REFERRAL_E2E='yes'; Remove-Item Env:P01_SKIP_INVENTORY_WRITE_E2E -ErrorAction SilentlyContinue; node .\tools\p01\p01.mjs test-bff` | **PASS، exit 0**؛ B1/B2 و Araz Chromium، Growth/PostgreSQL، Inventory بدون skip، restart/readback و جداسازی Business گذشتند. `BROWSER_COMMERCE_INVENTORY_POSTGRES PASS` پایداری کالا/مبنای خرید، چهار نسخهٔ BUY/SELL، سه مرجع خرید و عدم انتقال موجودی/مالکیت به کالای جایگزین را از PostgreSQL تأیید کرد. |
| پرس‌وجوی read-only ACL در `smartcore_identity_test` | **PASS**؛ BFF schema version 7؛ INSERT/UPDATE/DELETE runtime برای هر سه جدول محافظت‌شده `false`. |
| `npm.cmd test` در `contracts\araz-v1` | **PASS، 10/10**؛ صفر failure/skip. |
| `node --test .\tests\ingress\https-ingress.test.mjs` از Identity با PATH موقت همان process به `D:\Program Files\Git\usr\bin` | **PASS، 1/1**؛ OpenSSL در دسترس بود و PATH سراسری تغییر نکرد. |
| `node --check .\tools\p01\p01.mjs` | **PASS**. |

### شکست‌های همین پذیرش

- اجرای P01 پیش از migration اصلاحی 007 با `AuthenticationAdmissionChecks` شکست خورد؛ علت و رفع ریشه‌ای آن در بالا آمده و در manifest ثبت شده است.
- نخستین `P01 test` پس از اصلاح ACL به‌علت آزمون توزیع زمان‌بندی `PasswordResetChecks` شکست خورد: صدک 90 شروع واقعی 345ms بود و از آستانهٔ 300ms گذشت. هیچ کد یا آستانه‌ای برای دورزدن آن تغییر نکرد؛ اجرای کامل بعدی و اجرای نهایی از Platform SHA بالا هر دو 323 بررسی را با صفر skip پاس کردند.
- اجرای نهایی `test-bff` نیز از SHA نهایی exit 0 شد؛ Inventory skip unset بود. شکست اولیهٔ B2 و تلاش نخست ingress با OpenSSL که در بخش D01 پیشین ثبت شده‌اند، به‌عنوان PASS شمرده نشدند.

### وضعیت پس از پذیرش

- **D01: done (5/5)**؛ نسخه‌های immutable از checkout خودشان آزموده و manifest با HEADها تطبیق داده شد.
- **D03 و P06: done**؛ مبنای خرید K02 پذیرفته و قرارداد P06 برابر 10/10 است.
- **K01**: معیارهای canonical، ثبات واحد/عیار، رد mutation با نقش runtime، حفظ معنای سوابق و عدم انتقال موجودی/مالکیت پذیرفته‌اند؛ وضعیت task فقط به‌دلیل B01 و وابستگی‌های I01/P02/P03 باز است.
- **K02**: معیارهای قطعه/LOT و snapshot مبنای صریح پذیرفته‌اند؛ status فقط منتظر K01 است.
- **R01**: معیارهای دستی BUY/SELL preview/publish/current/history پذیرفته‌اند؛ status به K01 و P03 وابسته است. P03 روی **6/8 = 75%** می‌ماند؛ پرداخت، تحویل و استقرار مشترک بازند. این درصد، درصد کل MVP نیست.

پس از آزمون‌ها، فقط کلاستر و دایرکتوری موقت P01 اختصاصی متوقف/حذف شد؛ `pg_ctl status` گزارش `no server running` داد. snapshot وضعیت هفت worktree اصلی با مبنای manifest برابر ماند و staged deletion قبلی `SmartCoreIOT` حفظ شد. Development و داده‌های آن تغییر نکردند. گام بعد: اجرای `node ./tools/p01/p01.mjs test-bff-recovery` روی Linux با P01 ایزوله؛ guard مربوط به operator socket دور زده نشود. هیچ push، merge، remote CI، deploy، VPS، DNS یا پیام واقعی انجام نشد.

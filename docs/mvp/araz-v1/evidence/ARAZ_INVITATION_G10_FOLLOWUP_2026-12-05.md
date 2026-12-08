# پیگیری G10 و پذیرش دعوت آراز

تاریخ اجرا: **2026-12-05**  
مبنای محصول: `repos/SmartCorePlatform/docs/mvp/araz-v1/MVP_FINAL.txt`  
گزارش مبنا: [ARAZ_INVITATION_ACCEPTANCE_2026-12-05.md](./ARAZ_INVITATION_ACCEPTANCE_2026-12-05.md)

## جمع‌بندی

- مسیر دعوت برای **Person موجود و Person تازه‌ثبت‌نام‌شده** در Chromium واقعی از HTTPS/BFF و Identity موجود تا Business و PostgreSQL اختصاصی آزموده شد. پذیرش Person جدید با نشست همان Person انجام شد و وضعیت `PendingApproval` بود؛ پذیرش تکراری idempotent ماند.
- `P01_GROWTH_REFERRAL_E2E=yes` با Growth receiver واقعی و PostgreSQL اختصاصی، در اجرای جداشده از Inventory، exit 0 داد. سناریوی رقابت referral، انقضا، fallback، زمان رویداد و retry/outage همه PASS شدند.
- اجرای استاندارد بدون skip هنوز exit 1 دارد: آزمون Inventory یک `OWNER_ASSIGNMENT` با Person متعلق به کسب‌وکار دیگر را با HTTP 200 پذیرفت. این شکست پیش از سناریوهای دعوت B1 و مستقل از G10 است؛ به حوزه دعوت تعمیم داده نشده و در این بسته تغییر Inventory داده نشد.
- خطای تاریخی G10 با متن `Growth PostgreSQL attribution evidence did not match the BFF registration outcome` در اجرای جدید بازتولید نشد. **علت ریشه‌ای همان اجرای تاریخی اثبات نشده است.** assertion و منطق G10 ضعیف یا تغییر نکردند؛ تا داشتن شواهد خطای اصلی، آن را علت‌یابی‌شده گزارش نمی‌کنیم.
- هیچ‌یک از 11 تسک گزارش‌شده `done` نشد. D01، B02، B03 و W02 باز می‌مانند؛ برای B02/B03/W02 پوشش معیار بالا رفته، اما وابستگی‌های status-closure بازند.

## تغییرهای این پیگیری

### Identity — fixture خصوصی آزمون B1

در `repos/SmartCoreIdentity/scripts/bff-account-smoke.py`، B1 اکنون registration را در host آزمون خصوصی فعال می‌کند و OpenAPI extension ثبت‌نام را برای اعتبارسنجی همان route بار می‌کند. قرارداد قبلیِ fixture باعث می‌شد `/bff/register` در B1 عمداً 404 باشد، درحالی‌که همان B1، Chromium دعوتِ کاربر تازه را اجرا می‌کرد. readiness probe اکنون برای GET روی route ثبت‌نامِ POST-only، 405 انتظار دارد.

این تغییر فقط در harness اجرای P01 است؛ هیچ feature flag عمومی یا route تولیدی تغییر نکرده است. بدون فعال‌کردن registration در همین fixture، بازتولید سناریوی درخواست‌شده ممکن نبود.

### Araz — آزمون Chromium

در `repos/arazgoldgalery/e2e/invitation-flow.mjs`:

- پاک‌شدن fragment دعوت از URL و نبود token/رمز/OTP در URL، `localStorage`، `sessionStorage` و console مرورگر بررسی می‌شود؛ browser console پیام‌ها را برای این مقادیر بازرسی می‌کند.
- فرد جدید از لینک ثبت‌نام می‌کند، OTP را از inbox آزمون می‌گیرد، با همان حساب وارد می‌شود و همان دعوت را می‌پذیرد. `/bff/me` برای مرورگر PersonId داخلی برنمی‌گرداند؛ آزمون خصوصی Identity رکورد Person را برای تطبیق نتیجه به harness گزارش می‌کند. آن marker شامل token، رمز یا OTP نیست.
- یک دعوت جداگانه پس از ثبت‌نام/تأیید OTP و پیش از پذیرش توسط مالک باطل می‌شود؛ تلاش پذیرش رد می‌شود.

OTP فقط از inbox توسعه‌ای/آزمون خوانده شد؛ SMS یا پیام واقعی ارسال نشد. آزمون مرورگر پاک‌بودن **console مرورگر** را درباره token/credential می‌سنجد؛ ادعای ممیزی کامل لاگ‌های سرور یا محیط production نداریم.

## G10: بازتولید، تحلیل و نتیجه

### اجرای فعلی مستقل از Inventory

از `repos/SmartCorePlatform` و با P01 اختصاصی:

```powershell
$env:LOCALAPPDATA = 'C:\Users\Amir\AppData\Local\Temp\SmartCore-P01-ArazFollowup-20261205-02'
$env:P01_GROWTH_REFERRAL_E2E = 'yes'
$env:P01_SKIP_INVENTORY_WRITE_E2E = 'yes'
node .\tools\p01\p01.mjs test-bff
```

**Exit 0.** خروجی runner صریحاً اعلام کرد Inventory write acceptance skip شده است؛ بنابراین این اجرا **PASS کامل `test-bff` نیست**. همین اجرای موفق شامل B1، B2 و G10 واقعی بود:

- Growth receiver خصوصی به PostgreSQL test خود متصل و health-check شد.
- G10 PostgreSQL: referral نامعتبر attribution نساخت؛ attribution معتبر پایدار و evidence پذیرفته‌شده را نگه داشت.
- referral رقیب ترتیبی: نخستین پذیرش Growth primary ماند؛ پذیرش بعدی BFF به‌عنوان conflict evidence ذخیره شد و هر دو رخداد در PostgreSQL باقی ماندند.
- referral منقضی پیش از resolve رد شد؛ ثبت‌نام واقعی Identity به Ready رسید، بدون attribution.
- در outbox با تأخیر، زمان پذیرش پیش از expiry ثبت شد هرچند تحویل به Growth دیرتر رسید.
- Chromium آراز: issue/resolve/revoke از HTTPS/BFF، OTP واقعی inbox، ثبت‌نام Ready و شواهد رقابت در Growth PostgreSQL PASS شدند.
- token خراب/باطل مانع Ready شدن ثبت‌نام نشد و attribution نساخت.
- با توقف receiver، outbox متعهدشده retryable ماند و پس از restart receiver بدون attribution تکراری تحویل شد.

### خطای تاریخی

قرارداد مورد انتظار G10 همچنان سخت‌گیرانه است: اول Identity outbox تا `ReferralSettled == ReferralCount` و شمار مورد انتظار صبر می‌کند؛ سپس assertion مستقل Growth PostgreSQL، attribution یکتا، referrer اصلی، دو رویداد پذیرفته‌شده و resolutionهای `PRIMARY`/`CONFLICT` را بررسی می‌کند. اجرای اخیر با همین assertion‌ها پاس شد. در این پیگیری هیچ تغییری در assertion یا منطق Growth/Identity G10 انجام نشد.

از متن و خروجی باقی‌ماندهٔ اجرای تاریخی فقط شکست assertion در دسترس بود؛ جزئیات rowهای همان run برای تشخیص علت باقی نمانده است. تغییر B1 در این پیگیری رفع ناسازگاری fixture ثبت‌نام تازه است و شواهدی وجود ندارد که علت G10 بوده باشد. نتیجهٔ قابل اتکا: **G10 در اجرای فعلی PASS؛ علت خطای تاریخی نامشخص و هنوز نیازمند RCA در صورت بازگشت.**

## پذیرش دعوت جدید و موجود

فرمان بالا، پس از build و اجرای واقعی Chromium، شواهد زیر را تولید کرد:

- Owner-only issuance؛ رد صدور cross-Business و actor جعلی؛ صدور/ابطال idempotent مجوز دعوت مشتری فعال توسط مالک؛ رد customer غیرفعال/Business بیگانه/خودمدیریتی/Person دلخواه و صدور پس از لغو مجوز.
- مسیر قبلی مالک و Person موجود PASS؛ نشست opaque/HttpOnly، CSRF، logout، session قدیمی/نامعتبر و درخواست‌های cross-Business رد شدند.
- ثبت‌نام Person جدید با OTP inbox، ورود مستقل با موبایل/رمز، اتصال نشست به همان Person و پذیرش دعوت PASS؛ وضعیت انتظار معرف نمایش داده شد، refresh و پذیرش تکراری بدون اثر دوم PASS.
- self-approval رد شد؛ تصمیم approve/reject از مسیر معرف مجاز و auditدار، وضعیت تازه‌شده و رد دسترسی هنگام انتظار PASS شدند.
- نام و موبایل تأییدشده به معرف مجاز همان Business نمایش داده می‌شود. دعوت‌شونده پیش از پذیرش این disclosure را می‌بیند و consent لازم است؛ درخواست cross-Business برای فهرست معرفی‌ها داده‌ای برنمی‌گرداند.
- لغو دعوت پس از ثبت‌نام و OTP و پیش از پذیرش همان Person، پذیرش را رد کرد. انقضا در PostgreSQL/Business tests پوشش دارد؛ این run ادعای سناریوی مرورگری انقضا نمی‌کند.
- هیچ endpoint واقعی معامله‌ای در `SmartCoreBusinessCapability` پیدا نشد؛ بنابراین پیام UI دربارهٔ عدم مجوز پیش از تأیید، اثبات enforcement در endpoint واقعی نیست. endpoint نمایشی ایجاد نشد.

## آزمون‌ها و نتیجهٔ کل فرمان‌ها

### PASS

```powershell
node .\tools\p01\p01.mjs test
```

از `repos/SmartCorePlatform` با همان `LOCALAPPDATA` اختصاصی: **exit 0**؛ Business unit **54/54** و Business PostgreSQL **4/4**؛ LegalServices unit **14/14** و PostgreSQL integration PASS؛ بررسی‌های Identity/BFF اجرا و همهٔ assertionهای چاپ‌شده PASS، بدون skip. کلاستر پس از اجرا با `db-stop` متوقف و `pg_ctl status` برابر `no server running` شد.

```powershell
node .\tools\sync-design.mjs --araz ..\arazgoldgalery --check
```

**PASS**؛ طراحی مشترک دو app تأیید شد، SHA-256:
`a8949b785e149ba86b5480a0bcdfde1c13475e4c6ce99a5b45a7b457892bb293`.

در اجرای موفق `test-bff`، buildهای Identity API، BFF، Identity tests assembly و Araz/Identity browser موفق بودند؛ buildهای .NET صفر warning/error گزارش کردند. Chromium نصب‌شدهٔ محلی اجرا شد.

### FAIL — اجرای استاندارد، بدون skip

```powershell
$env:P01_GROWTH_REFERRAL_E2E = 'yes'
node .\tools\p01\p01.mjs test-bff
```

**Exit 1؛ PASS کامل نیست.** شکست در `bff-business-checks.py` هنگام آزمون cross-Business Inventory رخ داد: درخواست `OWNER_ASSIGNMENT` برای مالک کسب‌وکار دیگر به جای 403، **HTTP 200** و رویداد ایجادشده برگرداند. این مانع اجرای ادامهٔ B1 invitation و G10 در همان فرمان شد. پیش از شکست، healthهای Identity/Business/BFF و B02 permission scenario PASS شدند. اجرای جداشدهٔ بالا، G10 و مسیر دعوت را بعداً اجرا کرد.

رویداد شکست‌خورده فقط در `smartcore_inventory_test` محلی قرار دارد. کلاستر P01 متوقف شد؛ هیچ Development database یا سرویس کاربر متوقف/تغییر داده نشد. Owner fixture این اجرا پس از restart پاک شد؛ حساب‌های تصادفی ثبت‌نام B2/G10 و attributionهای آزمونی در دیتابیس‌های اختصاصی test باقی می‌مانند، چون runner پاک‌سازی per-run یا reset عمومی ارائه نمی‌کند. جدول Inventory append-only است و برای حفظ audit، رویداد را با bypass کردن trigger حذف نکردم. داده‌های باقی‌مانده فقط در DBهای test هستند و باید در اجرای P01 اختصاصی بعدی با reset مجازِ test database یا cleanup طراحی‌شده مدیریت شوند؛ هیچ Development data تغییر نکرد.

### آزمون اولیهٔ assertion harness

اولین اجرای نسخهٔ تازهٔ E2E پس از افزودن assertion امنیتی، به‌علت حذف marker خصوصی `ARAZ_NEW_INVITATION_ACCEPTED` شکست خورد؛ والد P01 برای تطبیق Person آزمون این marker را لازم دارد. marker PersonId آزمونی (بدون token/password/OTP) برگردانده شد و اجرای بعدی کامل PASS شد. این شکست محصول نبود و assertionهای امنیتی حذف نشدند.

## پوشش معیارهای 11 تسک

روش و مخرج همان گزارش قبلی حفظ شده است: هر معیار پذیرش به بندهای قابل‌آزمون شکسته می‌شود؛ درصد برابر بندهای دارای شاهد تقسیم بر کل بندهای همان تسک، گرد‌شده به عدد صحیح است. این **درصد پوشش معیار پذیرش** است، نه آمادگی انتشار. ده تسک اولیه و W02 به‌عنوان یازدهمین تسک جداگانه گزارش شده‌اند. تغییر مخرج نداریم.

| تسک | شواهد انجام‌شده / کل | پوشش معیار | باز / وابستگی مسدودکننده |
|---|---:|---:|---|
| D01 | 4/5 | 80% | revision set مشترک و immutable تأیید نشده؛ working treeها dirty و commit نشده‌اند. |
| D02 | 2/3 | 67% | B3 recovery روی Linux و SMS/release gates واقعی؛ وابسته به D01 و socket خصوصی Linux-only. |
| P01 | 3/4 | 75% | full test-bff استاندارد در Inventory رد می‌شود؛ استقرار هدف و D01/P02/I01 نیز بازند. |
| P02 | 3/4 | 75% | authorization همهٔ عملیات حساس، مخصوصاً endpoint واقعی معامله، اثبات نشده؛ I01/P06 و مالک BusinessCapability لازم‌اند. |
| P06 | 2/2 | 100% | بندهای قرارداد شاهد دارند؛ D01 همچنان dependency بستن status است. |
| I01 | 3/4 | 75% | SMS واقعی، B3 و release gateها باز؛ وابسته به P01/P06/D02. |
| B01 | 4/4 | 100% | معیارهای شمارش‌شده شاهد دارند؛ I01/P02/P03 dependencyهای status-closure باقی‌اند. |
| B02 | 4/4 | 100% | owner و customer فعال با مجوز owner، grant/revoke و enforcement server-side PASS؛ B01/D01 بازند. SMS واقعی جداگانه ارسال/پذیرفته نشد. |
| B03 | 5/6 | 83% | پذیرش Person موجود/جدید، disclosure/consent، معرف ثابت، audit، منع self-approval و رفتار تعلیق شاهد دارند؛ gate endpoint واقعی معامله باز است. وابستگی‌های B02/I02 و مالک endpoint. |
| W01 | 5/6 | 83% | پوستهٔ عمومی/مشتری/مدیر کامل نیست؛ B01/I01 بازند. |
| W02 | 4/4 | 100% | Person موجود/جدید، approve/reject، انتظار/refresh و توضیح عدم مجوز UI در Chromium شاهد دارند؛ W01/B03/I03 و endpoint معامله dependencyهای مسدودکننده‌اند. |

تغییر ارزیابی نسبت به گزارش قبل: B02 از 3/4 به 4/4 به‌دلیل اجرای grant/revoke/issue برای مشتری فعال مجاز؛ B03 از 3/6 به 5/6 به‌دلیل E2E جدید و disclosure روشن با consent؛ W02 از 3/4 به 4/4 به‌دلیل ثبت‌نام/OTP و پذیرش همان Person در مرورگر. denominatorها تغییر نکردند. `done` برای هیچ موردی مجاز نیست چون dependencyها و gateها باز هستند.

## D01 و وضعیت Git جاری

وضعیت‌های زیر در `2026-12-05` با `git status --short --branch`, `git branch --show-current` و `git rev-parse HEAD` بازخوانی شدند. HEAD نسخهٔ commit است؛ فایل‌های dirty/untracked پس از HEAD، شواهد working tree هستند و pin محسوب نمی‌شوند.

| Repo مالک/مصرف‌کننده | Branch | HEAD | وضعیت مرتبط |
|---|---|---|---|
| SmartCorePlatform | `codex/unified-console` | `423722f054c0f64ace584229f0f8038a3d22eece` | ahead 1 و dirty؛ staged deletion قبلی `SmartCoreIOT` دست‌نخورده است. |
| SmartCoreIdentity | `codex/unified-identity-ui` | `2ac60e4171a76e74730189b2aa5860890ecff28b` | ahead 3 و dirty؛ اصلاح fixture این اجرا در working tree است. |
| SmartCoreBusiness | `codex/business-domain-validation` | `20b0005fe8999e6d8f10e4ad99663dd058c31312` | dirty؛ مسیر دعوت/permission/approval محلی با آزمون‌هاست. |
| arazgoldgalery | `feat/araz-auth-business-shell` | `dbf60dfe9fbf11f4e71ef533385cf2c289b67337` | dirty؛ app و invitation E2E در working tree هستند. |
| SmartCoreGrowth | `main` | `ae519960406d4343693a112a3513feed1877e726` | ahead 1 و dirty؛ receiver واقعی test/PostgreSQL در اجرای G10 استفاده شد. |
| SmartCoreBusinessCapability | `codex/business-capability-validation` | `b9904e53f85be43b269b6ea56f4661982cec0f76` | dirty؛ endpoint واقعی Trading یافت نشد. |
| SmartCoreInventory | `main` | `e6b2c9ade6e1235d050805cbe3f51646540d4663` | dirty؛ آزمون استاندارد، پذیرش cross-Business را با HTTP 200 آشکار کرد. |

سازگاری محلی فقط برای working treeهای dirty آزموده شده، نه revision set immutable. تغییرهای این follow-up در repoهای جدا:

1. **SmartCoreBusiness** — مالک دعوت/معرف: migrations، application/HTTP/storage، تست‌های permission/acceptance/approval (تغییرهای محلی موجود؛ در این follow-up فایل محصول جدیدی اضافه نشد).
2. **SmartCoreIdentity** — `scripts/bff-account-smoke.py` برای fixture ثبت‌نام خصوصی B1؛ BFF/Identity proof و routeهای محلی قبلی در working tree.
3. **arazgoldgalery** — `e2e/invitation-flow.mjs` برای secret exposure، ثبت‌نام تازه و revoke-after-registration؛ UI و flow محصول محلی.
4. **SmartCorePlatform** — `docs/mvp/araz-v1/BACKLOG.json`, `BACKLOG.txt`, `NEXT_TASK.txt`, `FOUNDATION_BASELINE.md` و این گزارش.

ترتیب پیشنهادی بررسی/commit (هیچ‌کدام انجام نشده): Business schema/domain/tests، سپس Identity proof/BFF/tests و fixture، سپس Araz UI/E2E، سپس Platform runner/docs/backlog. Growth G10 و Inventory شکست‌خورده را به‌عنوان تغییرهای مستقل نگه دارید؛ BusinessCapability trade gate فقط پس از قرارداد و endpoint واقعی مالک آن. فهرست کامل candidate file groups قبلی در گزارش پذیرش 2026-12-05 آمده است.

SDK `.dotnet/dotnet.exe` برابر `10.0.100` با `global.json` Identity سازگار است و buildهای همین اجرا از آن استفاده کردند؛ نبود SDK در PATH مبنا قرار نگرفت. هیچ stage/commit/push/merge/deploy انجام نشد. هیچ branch، HEAD یا تغییر محلی قبلی revert نشد.

## کارهای باز بعدی

1. در SmartCoreInventory، علت و اصلاح پذیرش OWNER_ASSIGNMENT متقاطع را در test DB بررسی کنید؛ assertion استاندارد 403 و عدم تغییر داده را ضعیف نکنید. سپس full `test-bff` را بدون skip اجرا کنید.
2. G10 را با receiver/PostgreSQL اختصاصی نگه دارید؛ علت تاریخی فقط اگر دوباره رخ داد با stderr و row evidence همان run ثبت شود. اجرای حاضر سبز است و assertion تغییر نکرده.
3. از مالک BusinessCapability قرارداد/endpoint واقعی Trading را بگیرید؛ پس از تأیید معرف، همان endpoint را به gate وصل و پیش/پس از approval بیازمایید. endpoint نمایشی نسازید.
4. D01 را فقط پس از انتخاب/تأیید revision set immutable و بازبینی file/hunkها ببندید. Linux-only B3 و SMS واقعی نیز mock نمی‌شوند.


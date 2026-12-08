# گزارش پیشروی مشترک Business آراز و فقیه‌یار

تاریخ اجرا: 2026-12-02  
محدوده: ادامهٔ برش B01/F-B01 و آماده‌سازی مستقل persistence دعوت B02/F-B02 در SmartCoreBusiness؛ بدون endpoint عمومی، ارسال پیام، تغییر دادهٔ واقعی یا انتشار.

## وضعیت شروع و حفظ تغییرات

در مسیرهای ریپوهای بررسی‌شده AGENTS.md قابل اعمالی پیدا نشد. هیچ commit، push، merge، deploy یا تغییر فرانت انجام نشد. working treeهای زیر پیش از این بسته dirty بودند؛ تغییرات موجود حفظ شدند.

| ریپو | branch | HEAD | وضعیت |
|---|---|---|---|
| SmartCorePlatform | `codex/unified-console` | `ced09c3bf78d35cb259c2f74ef4243b673f366ac` | dirty از قبل؛ فقط بک‌لاگ‌های آراز و فقیه به این بسته به‌روزرسانی شدند. |
| SmartCoreBusiness | `codex/business-domain-validation` | `193353848bcd427195bb71529f0cd8b0ce1a3493` | dirty از قبل؛ تغییرات provisioning محلی حفظ و slice دعوت در همین ریپو افزوده شد. |
| SmartCoreIdentity | `codex/unified-identity-ui` | `dee9693985fb586c3bbc99841a10b57a41c64d7c` | دو commit جلوتر از upstream و dirty از قبل؛ فقط fixture آزمون Business تغییر کرد؛ کد runtime هویت/BFF تغییر نکرد. |
| SmartCoreBusinessCapability | `codex/business-capability-validation` | `b9904e53f85be43b269b6ea56f4661982cec0f76` | dirty از قبل؛ فقط schema grant موجود برای assertion آزموده شد؛ فایل آن ریپو تغییر نکرد. |

P01 فقط از دیتابیس‌های test استفاده کرد. سرویس PostgreSQL روی `55432` فعال بود و باقی ماند. پیش از اجرا، listenerهای `5081`, `5171`, `5172`, `5180`, `7443`, `7444` نیز فعال بودند؛ بنابراین آزمون BFF/Chromium با پورت‌های ثابت اجرا نشد و هیچ process فعالی متوقف نشد. این گزارش ادعای browser PASS جدید ندارد.

## SmartCoreBusiness مشترک

### دعوت و رابطه

- migration شمارهٔ 003 جدول‌های `business.invitations` و audit تغییرناپذیر را اضافه می‌کند؛ RLS اجباری است. ایجاد اولیه فعلاً فقط برای مالک فعال کسب‌وکار باز است؛ اجازهٔ دعوت مشتری فعال با مجوز مالک هنوز پیاده نشده است.
- purposeهای مشترک `CUSTOMER` و `STAFF` نوع رابطهٔ موردنظرند، نه مجوز یا نقش محصولی. برای مخاطب فقط شناسهٔ Person موجود یا روش proof ذخیره می‌شود؛ contact خام ذخیره نمی‌شود.
- توکن با 256 بیت تصادفی ساخته و فقط SHA-256 digest ذخیره می‌شود. expiry اجباری، سقف مصرف یک‌بار، revoke و audit در schema/domain/repository وجود دارد؛ مقدار خام در لاگ یا گزارش ثبت نشده است.
- `consumeAndApply` مصرف را با callback رابطه در همان تراکنش اجرا می‌کند: شکست callback مصرف را rollback می‌کند و رقابت/replay فقط یک callback را عبور می‌دهد. مخاطب contact-bound تا وقتی Identity proof و اتصال حساب فراهم نشده قابل مصرف نیست و fail-closed می‌ماند.
- endpoint، delivery، handler محصولی یا مجوزدهی جدید اضافه نشد. قرارداد و محدودیت‌ها در `repos/SmartCoreBusiness/docs/BUSINESS_INVITATIONS.md` ثبت شده‌اند.

### ایجاد کسب‌وکار و مالک

- مسیر موجود `OwnerProvisioningService`، `OwnerEligibilityClient` و `PostgresBusinessRepository.provisionOwner` مصرف شد؛ مدل Business یا provisioner موازی ساخته نشد.
- تست PostgreSQL با fixtureهای صریحاً TEST-ONLY یک فروشگاه آراز و یک مؤسسه فقیه با ownerهای جدا می‌سازد. اجرای مجدد فقط یک Business/owner/relationship موفق نگه می‌دارد، audit ثبت می‌شود و owner هر tenant از tenant دیگر خواندن نمی‌تواند.
- در همان تست، owner مؤسسه فقیه بدون grant در `legal_services.capability_grants` باقی می‌ماند. مالک Business به‌طور خودکار مجوز حقوقی/پرونده نمی‌گیرد.
- تست‌های واحد موجود، readiness Identity و رد `PERSON_NOT_READY`/`IDENTITY_UNAVAILABLE` را در مرز سرویس بررسی می‌کنند. fixture PostgreSQL مستقیماً repository را فراخوانی می‌کند؛ بنابراین آن به‌تنهایی اثبات Identity Ready واقعی برای هر دو محصول نیست.

## آراز — B01/B02

**پیاده شد:** شاهد persistence و جدایی ownerهای fixture آراز/فقیه به B01 افزوده شد. برای B02 برش مشترک `CUSTOMER`، digest توکن، expiry، revoke، یک‌بارمصرف و ساخت رابطهٔ مشتری با وضعیت `PendingApproval` و همان `introducer_person_id` در تست transaction callback اضافه شد.

**آزموده شد:** P01 روی دیتابیس test، Business unit/PostgreSQL، RLS، owner replay/audit، رد دسترسی متقاطع و رقابت دو مصرف‌کننده را بررسی کرد. آزمون callback تنها یک رابطهٔ pending ساخت و audit مصرف تنها یک‌بار ثبت شد.

**باز:** B01 هنوز به I01/P02/P03، اثبات پایداری موردنیاز و مسیر کامل مالک وابسته است. B02 هنوز مجوز سمت سرور برای مشتری دعوت‌کننده، delivery، proof مخاطب و اتصال به endpoint ندارد. تأیید همان معرف، رد self-approval و منع معامله تا تأیید در B03 پیاده/پذیرفته نشده است؛ B03 و D01 آراز بسته نیستند.

## فقیه‌یار — F-B01/F-B02

**پیاده شد:** fixture پایگاه داده یک مؤسسهٔ TEST-ONLY فقیه با owner مستقل از فروشگاه آراز provision کرد؛ rerun، audit و جدایی tenant آزموده شد. برای F-B02 دعوت `STAFF` با روش `VerifiedMobile` قابل ذخیره است، ولی مصرفش بدون proof/اتصال مخاطب رد می‌شود و ایجاد invitation به‌تنهایی هیچ رابطهٔ STAFF نمی‌سازد.

**آزموده شد:** آزمون PostgreSQL صفر grant حقوقی برای owner فقیه را پس از provisioning نشان داد. آزمون دعوت بررسی کرد که contact-bound invitation بدون Identity proof مصرف نشود؛ هیچ Position/Assignment، LegalServices grant یا دسترسی پرونده ساخته نشد.

**باز:** این شواهد، پذیرش عملیاتی مالک از مسیر Identity Ready/BFF برای فقیه نیست؛ fixture مالک در تست persistence مستقیماً repository را فراخوانی می‌کند. F-P01 و F-I01، proof/اتصال حساب، handler فقیه و پذیرش F-B02 باقی‌اند. policy تأیید معرف آراز به فقیه تحمیل نشده است.

## اعتبارسنجی

| فرمان | نتیجه |
|---|---|
| `npm run test:unit` از `repos\SmartCoreBusiness` | موفق؛ 32/32 تست واحد. |
| `node .\tools\p01\p01.mjs test` از `repos\SmartCorePlatform` | اجرای نهایی موفق؛ migration 003 با checksum موجود/پایدار، 14 تست Capability، 32 تست Business و 4 تست PostgreSQL Business پاس؛ آزمون‌های PostgreSQL LegalServices و مجموعهٔ Identity نیز پاس شدند. |
| `node --check` روی domain/repository/testهای JavaScript تغییرکرده | موفق. |
| `ast.parse` روی `SmartCoreIdentity\scripts\bff-business-checks.py` | موفق؛ fixture آینده به دو owner مجزا برای Araz/Faghih و عضویت customer فقط در Araz تنظیم شد. خود harness به دلیل listenerهای فعال اجرا نشد. |
| parse دو `BACKLOG.json` | موفق. |

یک اجرای میانی کامل P01 در مرحلهٔ Identity با exception sanitised در `PasswordResetChecks` exit غیرصفر داشت؛ اجرای کامل بعدی موفق شد. گزارش خطای میانی پنهان نشده و در شمار پذیرش نهایی لحاظ نشده است. هیچ‌یک از گیت‌های امنیتی Identity تغییر نکردند. مرورگر واقعی جدید اجرا نشد؛ health جایگزین آن شمرده نشده است.

## فایل‌های تغییرکرده در این بسته

- SmartCoreBusiness: `database/003_business_invitations.sql`, `src/domain/businessInvitation.js`, `src/storage/postgresBusinessInvitationRepository.js`, `tests/businessInvitation.test.js`, `tests/postgresRls.integration.test.js`, `package.json`, `docs/BUSINESS_INVITATIONS.md`, `docs/BUSINESS_PERSON_RELATIONSHIP.md`.
- SmartCoreIdentity: `scripts/bff-business-checks.py` (فقط fixture پذیرش؛ اجرا نشده).
- SmartCorePlatform: `docs/mvp/araz-v1/BACKLOG.json`, `BACKLOG.txt`, `docs/mvp/faghih-v1/BACKLOG.json`, `BACKLOG.txt`.

## معیارهای باز و بستهٔ بعدی

- تکمیل اعلام نشد: Araz B01/B02/B03؛ Faghih F-B01/F-B02؛ F-P01/F-I01؛ و هیچ معیار frontend یا پرونده‌ای.
- D01 آراز بدون revision pin بسته نشد. recovery و release gateهای Identity، از جمله مسیر recovery مبتنی بر Linux، تغییر نکردند.
- بعدی: F-I01 برای proof و اتصال حساب؛ اجرای مجدد fixture مالک فقیه از مسیر واقعی Identity Ready و BFF دوفرانت وقتی پورت‌ها آزاد باشند؛ سپس handlerهای مستقل B02 و F-B02 با proof و مجوز محصولی. در آراز، همان معرف باید قبل از دسترسی معامله تأیید کند؛ در فقیه پذیرش دعوت فقط رابطهٔ مؤسسه را ایجاد کند و به‌تنهایی شغل، grant یا دسترسی پرونده نسازد. F-W01/F-A01 پیش‌نیازهای مربوط به ادامهٔ LegalServices می‌مانند.

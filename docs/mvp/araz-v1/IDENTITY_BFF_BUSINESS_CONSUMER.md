# مصرف جریان Identity، BFF و Business در آراز

وضعیت: قرارداد اجرایی محلی Development/Testing؛ تأیید انتشار یا تکمیل D01/P01/I01/P02 نیست.

مرجع مجوز سمت سرور، نشست opaque در BFF و قراردادهای موجود Identity و Business هستند:

- `repos/SmartCoreIdentity/contracts/bff-browser.openapi.yaml`
- `repos/SmartCoreIdentity/contracts/bff-browser-business-read.openapi.yaml`
- `repos/SmartCorePlatform/contracts/araz-v1/openapi.yaml`

مرورگر فقط با BFF هم‌مبدأ ارتباط می‌گیرد. به Identity خصوصی یا Business داخلی مستقیم درخواست ندهید. توکن‌های Identity و کلیدهای سرویس در سرور می‌مانند؛ `businessId` انتخاب منبع است و مجوز محسوب نمی‌شود.

## قرارداد مرورگر

همه مسیرها زیر Origin پیکربندی‌شده BFF هستند؛ در محیط محلی فعلی `https://localhost:7443`. درخواست‌های تغییردهنده باید `POST` با `Content-Type: application/json`، `credentials: "same-origin"` و `X-CSRF-Token` معتبر داشته باشند. خود مرورگر `Origin` و `Sec-Fetch-Site` را می‌فرستد؛ آن‌ها را در جاوااسکریپت جعل یا دستی تنظیم نکنید. CORS یا دسترسی cross-origin بخشی از این قرارداد نیست.

ابتدا `GET /bff/csrf` را صدا بزنید؛ پاسخ `200` به شکل `{ "requestToken": "..." }` است. نگه‌داری توکن فقط در حافظهٔ همان tab باشد؛ آن را در localStorage، sessionStorage، URL یا log قرار ندهید. پس از ورود و خروج، دوباره CSRF بگیرید.

| مسیر | درخواست | پاسخ موفق |
|---|---|---|
| `POST /bff/login` | دقیقاً یکی از `{ "mobile": "+989121234567", "password": "..." }` یا `{ "email": "...", "password": "..." }` | `200` با `{ "person": { "displayName", "email", "mobile", "status", "recoveryEnrollmentRequired" } }` |
| `POST /bff/me` | `{}` | `200` با همان شکل امن `person` |
| `POST /bff/business/read` | `{ "businessId": "<uuid>" }` و فقط همین فیلد | `200` با `{ "business": { "id", "status", "defaultLocale", "supportedLocales", "displayName", "membership": { "personId" }, "organizationId"? } }` |
| `POST /bff/logout` | `{}` | `204` بدون بدنه؛ cookie نشست و CSRF پاک می‌شوند |

Cookie نشست `__Host-smartcore-session` توسط سرور ساخته می‌شود و `Secure`, `HttpOnly`, `SameSite=Lax`, `Path=/` و بدون `Domain` است. جاوااسکریپت نباید آن را بخواند یا جایگزین کند. هر درخواست Business هویت زنده Identity و عضویت فعال در همان Business را دوباره بررسی می‌کند. پاسخ غیرقابل‌مشاهده بودن فروشگاه برای فرد، `404 NOT_FOUND` است؛ `organizationId` نه شناسه فروشگاه است و نه مجوز.

نمونهٔ حداقلی:

```js
let requestToken;

async function refreshCsrf() {
  const response = await fetch("/bff/csrf", { credentials: "same-origin" });
  if (!response.ok) throw new Error("BFF unavailable");
  requestToken = (await response.json()).requestToken;
}

async function post(path, body) {
  const response = await fetch(path, {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-Token": requestToken,
    },
    body: JSON.stringify(body),
  });
  if (response.status === 204) return null;
  const payload = await response.json();
  if (!response.ok) throw Object.assign(new Error(payload.code), { status: response.status });
  return payload;
}

await refreshCsrf();
const account = await post("/bff/login", { mobile, password });
await refreshCsrf();
const business = await post("/bff/business/read", { businessId });
```

پس از login، ثبت‌نام، logout یا دریافت `401`، وضعیت auth را از BFF دوباره بخوانید؛ دادهٔ profile را به عنوان اختیار قابل‌ارسال به سرور استفاده نکنید. `401 REAUTHENTICATION_REQUIRED` یعنی نشست معتبر نیست و کاربر باید وارد شود؛ `404 NOT_FOUND` یعنی Business وجود ندارد یا برای این Person قابل مشاهده نیست؛ `503 BFF_UNAVAILABLE` یا `503 BFF_BUSY` خطای موقت سرویس است و پاسخ upstream نباید نمایش داده یا log شود.

خطاهای محافظت مرورگر شامل `400 VALIDATION_FAILED`، `403 ORIGIN_REJECTED` یا `CSRF_REJECTED`، `413 REQUEST_TOO_LARGE` و `415 UNSUPPORTED_MEDIA_TYPE` هستند. ورود ناموفق با `401 UNAUTHORIZED` برمی‌گردد؛ `409 SESSION_ALREADY_ACTIVE` نیازمند پایان/بازخوانی نشست جاری است؛ `429 RATE_LIMITED` و `503` ممکن است `retryAfterSeconds` داشته باشند. به متن خطای localized یا جزئیات سرویس داخلی وابسته نشوید؛ کد ماشین و HTTP status ملاک‌اند.

## ثبت‌نام، تأیید تماس و وضعیت ورود

ثبت‌نام مرورگری با opt-in محیط Development/Testing در `POST /bff/register` انجام می‌شود؛ DTO شامل `flowId`, دقیقاً یکی از `mobile`/`email`، `password` و `displayName` است. `202 AwaitingVerification` ایجاد حساب آماده یا نشست نیست. کد OTP فقط در inbox توسعه‌ای محافظت‌شده برای آزمون محلی خوانده می‌شود و پیامک واقعی ارسال نمی‌شود.

`POST /bff/register/verify` ممکن است `{ "status": "PendingCredential" }` برگرداند. در این وضعیت حساب هنوز مجاز به ورود یا خواندن Business نیست و login باید با `401 UNAUTHORIZED` رد شود؛ هیچ cookie نشست صادر نمی‌شود. فقط پس از تکمیل مسیر موجود Credential/Provisioning و پاسخ `{ "status": "Ready" }`، ورود با موبایل و رمز قابل انجام است. تأیید OTP مسیر تأیید مالکیت تماس است، نه روش ورود OTP-only. پاسخ‌های `SetupRequired` و `SignInRequired` وضعیت‌های گردش کارند و نباید به‌عنوان نشست فعال تفسیر شوند.

## فرمان تکرار آزمون محلی

از ریشهٔ workspace، پس از آماده‌سازی یک‌باره P01:

```powershell
node .\repos\SmartCorePlatform\tools\p01\p01.mjs doctor
node .\repos\SmartCorePlatform\tools\p01\p01.mjs prepare
node .\repos\SmartCorePlatform\tools\p01\p01.mjs test-bff
```

`test-bff` فقط دیتابیس‌های `smartcore_identity_test` و `smartcore_business_test` را استفاده می‌کند و B1/B2 را با PostgreSQL واقعی، TLS loopback، BFF و Chromium اجرا می‌کند. Development DB پاک یا reset نمی‌شود. در تست B1، Chromium همچنین فرانت‌اند مستقل `repos/arazgoldgalery` را با ورود مالک، نمایش فروشگاه مجاز و خروج واقعی می‌آزماید؛ B2 Chromium مربوط به وب Identity است. release gateهای Identity، ارسال SMS واقعی و محدودیت عمومی‌سازی دست‌نخورده‌اند. D01 همچنان ناقص است؛ اجرای این مسیر، P01 یا I01/P02 را به‌طور کلی نمی‌بندد.

## رابط فعلی آراز

در اجرای محلی `p01 start`، صفحهٔ فارسی و راست‌به‌چپ آراز در `https://localhost:7443/` سرو می‌شود. از کد رابط واقع در `repos/arazgoldgalery/public` استفاده کنید؛ صفحهٔ ورود فقط موبایل و رمز می‌گیرد، وضعیت نشست موجود BFF را می‌خواند، فهرست کسب‌وکارهای مجاز را از `POST /bff/business/list` می‌گیرد و جزئیات را با `POST /bff/business/read` می‌خواند. انتخاب یا دست‌کاری `businessId` مجوز جدید نمی‌دهد؛ Business دسترسی را سمت سرور و در هر درخواست می‌سنجد. خروج از `POST /bff/logout` انجام می‌شود. پیام‌های صفحه، انقضای نشست، نبود عضویت و خطای سرویس را از وضعیت پاسخ‌های BFF تفکیک می‌کنند.

برای بازتولید UI و اتصال زنده:

```powershell
node .\repos\SmartCorePlatform\tools\p01\p01.mjs start
node .\repos\SmartCorePlatform\tools\p01\p01.mjs status
```

آزمون کامل و fixtureهای ایزولهٔ دو مالک/دو فروشگاه را با فرمان `test-bff` در بخش قبل اجرا کنید. آن آزمون Chromium واقعی است؛ دادهٔ provisioning در دیتابیس test ساخته و پس از اثبات ماندگاری PostgreSQL پاک می‌شود. خود رابط به هیچ token یا password در `localStorage`/`sessionStorage` متکی نیست. این پذیرش محلی، baseline commit برای فرانت‌اند، release approval یا تکمیل D01 نیست.

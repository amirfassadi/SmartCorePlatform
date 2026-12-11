# هماهنگی برش W01/B04/K03 — 2026-12-11

این سند فقط تجمیع و ارجاع است؛ کد و مستند اختصاصی هر قابلیت در مخزن مالک آن
نگهداری می‌شود.

| تسک | مخزن مالک | شاخهٔ بازبینی | سند اختصاصی |
| --- | --- | --- | --- |
| B04 مدیریت مشتری و دسترسی معامله | SmartCoreBusiness | `review/2026-12-11-b04` | `docs/mvp/B04_CUSTOMER_TRADE_ACCESS.md` |
| K03 سند ورود اولیه و خرید محدود | SmartCoreBusinessCapability | `review/2026-12-11-k03` | `docs/mvp/K03_PURCHASE_DOCUMENTS.md` |
| مسیرهای BFF | SmartCoreIdentity | `review/2026-12-11-bff` | `docs/mvp/BFF_B04_K03_ROUTES.md` |
| W01 رابط فارسی و موبایل | arazgoldgalery | `review/2026-12-11-w01` | `docs/W01_UI_SLICE.md` |

SHAهای کامل و نسخه‌های مبنا در `COMPATIBLE_MANIFEST.json` همین پوشه است.

## وضعیت

- B04 و K03 در سطح سرویس مالک و PostgreSQL ایزوله پذیرفته شدند
  (`npm test` 70/70 و 56/56؛ PostgreSQL B04 10/10 و K03 10/10).
- BFF با شش مسیر تازه build شد (0 warning/0 error) و رابط آراز به همان
  مسیرها وصل است.
- B1/B2 محلی (`tools/p01/p01.mjs test-bff`) تا مرحلهٔ بررسی معرف به خطا رسید:
  رد خودتأییدی به‌جای 409 `RELATIONSHIP_NOT_APPROVABLE` پاسخ 503 گرفت. این
  مسیر بخشی از تسک‌های این برش نیست و بدون تصمیم مالک تغییر داده نشد؛ لذا
  مسیر کامل مرورگر → BFF → سرویس → PostgreSQL برای مسیرهای تازه تأیید نشده
  است و به‌عنوان پذیرش integration گزارش نمی‌شود.
- آزمون متمرکز `test-bff-introductions` پاس شد (خواندن جزئیات pending بدون
  Growth؛ تأیید در آن هدف در دسترس نیست و رابطه pending می‌ماند). این نتیجه
  خطای full-B1 را رفع نمی‌کند و آن خطا باز است.

## معیارهای باز

- endpoint واقعی معامله وجود ندارد؛ gate مجوز معامله آماده است ولی enforcement
  روی endpoint غایب اثبات نشده.
- I01، P02، P03 و B01 باز هستند؛ K03 به موجودی وصل نشد.
- Linux، GitHub Actions، deploy، VPS/DNS و پیامک واقعی خارج از دامنهٔ این دور.

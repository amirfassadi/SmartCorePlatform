# شاخص نسخه‌های D01

این پوشه دو فایل دارد و نباید با هم اشتباه شوند:

| فایل | نقش | قابل مصرف؟ |
| --- | --- | --- |
| `REVISION_SET_2026-12-08.json` | baseline تاریخی D01، ثبت‌شده در 2026-12-07 | **نه** |
| `CONSUMABLE_REVISION_SET_2026-12-08.json` | نسخهٔ اصلاح‌شده و قابل fetch از remote | بله |

`REVISION_SET_2026-12-08.json` را حذف یا بازنویسی نکردیم چون سند تاریخی است، اما دیگر نسخهٔ مصرفی نیست: `Growth@bee4f4f` با SyntaxError از اجرا می‌افتد و `Identity@c0ecf82` مهاجرت نسخهٔ ۱۰ را ندارد. فیلد `baseline.consumable=false` در فایل مصرفی همین را صریح ثبت می‌کند.

## چگونه مصرف شود

1. `CONSUMABLE_REVISION_SET_2026-12-08.json` را بخوانید؛ هر ورودی `remote`، `reviewBranch` و `commit` کامل دارد.
2. هر مخزن را در چیدمان `<bundle>/repos/<repository>` قرار دهید؛ `SmartCorePlatform` باید sibling بقیه باشد چون `tools/p01/p01.mjs` مسیر `repos/<repository>` را از ریشهٔ workspace حل می‌کند.
3. برای بازتولید خودکار از remote: `bash tools/verification/reproduce.sh` از ریشهٔ مخزن Platform، یا همان دنبالهٔ دستی `git fetch origin <commit> && git checkout --detach FETCH_HEAD`.
4. بعد از fetch، `node ./repos/SmartCorePlatform/tools/p01/p01.mjs doctor` نقطهٔ شروع بررسی محیط است.

## خودارجاعی SHA

SHA کامیت حامل همین فایل نمی‌تواند داخل همان کامیت نوشته شود. بنابراین:

- برای `SmartCorePlatform` مقدار `commit` برابر `branch-tip` است و `contentCommit` جدا ثبت شده است.
- `reproduce.sh` نوک شاخه را fetch می‌کند و **sha256 همین فایل** را با نسخهٔ داخل کامیت مقایسه می‌کند؛ اگر یکی نباشد بازتولید شکست می‌خورد.
- SHA انتشار در گزارش بیرونی `maintenance/review-2026-12-08-round2/README.fa.txt` ثبت می‌شود.

## Provenance

- مقادیر `commit` شاخه‌های `review/*` هستند؛ `d01/*` بازنویسی نشدند.
- `arazgoldgalery` تا 2026-12-08 فقط محلی بود (`upload-pack: not our ref`); با push معمولی در شاخهٔ `review/2026-12-08-d01` منتشر و با `ls-remote` تطبیق داده شد.
- منبع تاریخی: `../evidence/ARAZ_D01_REVISION_SET_2026-12-07.json` (کپی بدون ویرایش).

## چه چیزی در این شاخص نیست

`node_modules`، خروجی build، فایل محیطی واقعی، دادهٔ دیتابیس، کلید و توکن.

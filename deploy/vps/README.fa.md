# آماده‌سازی VPS برای دو سایت جدید

نسخه محلی آراز و فقیه‌یار مبناست. تا تأیید کاربر، هیچ کد، commit یا workflow
به GitHub فرستاده نمی‌شود. این بسته فقط زیرساخت انتشار آینده را آماده می‌کند.

| سایت | حساب بدون sudo | مسیر | ورودی داخلی |
| --- | --- | --- | --- |
| فقیه‌یار | `faghihyar-deploy` | `/srv/faghihyar` | `127.0.0.1:4180` |
| آراز | `araz-deploy` | `/srv/araz` | `127.0.0.1:4181` |

هیچ دامنه عمومی، دیتابیس، فایروال یا سرویس برنامه فعلی تغییر نمی‌کند. برای
بارگذاری دو فایل **جدید** Nginx یک reload لازم است؛ پیش و پس از آن تنظیمات
بررسی می‌شوند. در خطا فقط فایل‌های جدید همین اجرا حذف می‌شوند و مسیرها و
حساب‌های ساخته‌شده برای بررسی حفظ می‌شوند. restart انجام نمی‌شود.

اسکریپت روی Debian 12 به ابزارهای نصب‌شده فعلی وابسته است؛ بسته نصب نمی‌کند.
مقصد، کاربر، گروه، فایل تنظیمات یا پورت متعارض باعث توقف قبل از ایجاد منابع
می‌شود. اجرای مجدد موفق چیزی را بازنویسی نمی‌کند. در قطع‌شدن حین ساخت حساب یا
پوشه‌ها، ادامه خودکار تضمین نمی‌شود؛ خروجی را بررسی کنید، چیزی را حذف نکنید.

## انتقال از PowerShell کامپیوتر

بسته از فایل‌های همین پوشه ساخته شده و شامل کد محصول یا secret نیست:

```powershell
scp -P 22022 E:\miranco.project\SmartCorePlatform\maintenance\vps-sites-infra-20261202.tar.gz amir@87.107.54.244:
```

در VPS، ابتدا بررسی و سپس اعمال را جداگانه انجام دهید:

```sh
test ! -e "$HOME/vps-sites-infra-20261202" && mkdir "$HOME/vps-sites-infra-20261202"
```

فقط اگر دستور بالا موفق بود ادامه دهید:

```sh
tar -xzf "$HOME/vps-sites-infra-20261202.tar.gz" -C "$HOME/vps-sites-infra-20261202" --no-same-owner
cd "$HOME/vps-sites-infra-20261202"
sha256sum -c SHA256SUMS
sudo bash bootstrap.sh check
```

فقط پس از موفقیت checksum و preflight:

```sh
sudo bash bootstrap.sh apply
```

خروجی باید `Infrastructure ready` داشته باشد. در صورت هر خطا، همان‌جا توقف
کنید و خروجی را بفرستید؛ هیچ سرویس دیگری را restart نکنید.

## کلیدهای استقرار مستقل

این مرحله را می‌توان بعد از بررسی اولیه انجام داد. در PowerShell محلی دو
کلید اختصاصی بسازید. اگر فایل از قبل وجود داشت آن را overwrite نکنید:

```powershell
ssh-keygen -t ed25519 -f "$env:USERPROFILE\.ssh\github-faghihyar-vps" -C "github-faghihyar-vps"
ssh-keygen -t ed25519 -f "$env:USERPROFILE\.ssh\github-araz-vps" -C "github-araz-vps"
```

برای اجرای غیرتعاملی Actions، passphrase این دو کلید اختصاصی را خالی بگذارید.
فقط فایل‌های **`.pub`** را به VPS منتقل کنید:

```powershell
scp -P 22022 "$env:USERPROFILE\.ssh\github-faghihyar-vps.pub" "$env:USERPROFILE\.ssh\github-araz-vps.pub" amir@87.107.54.244:
```

سپس روی VPS:

```sh
cd "$HOME/vps-sites-infra-20261202"
sudo bash install-key.sh faghihyar "$HOME/github-faghihyar-vps.pub"
sudo bash install-key.sh araz "$HOME/github-araz-vps.pub"
```

از کامپیوتر اتصال را بررسی کنید؛ خروجی باید نام همان کاربر باشد:

```powershell
ssh -i "$env:USERPROFILE\.ssh\github-faghihyar-vps" -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=yes -p 22022 faghihyar-deploy@87.107.54.244 id -un
ssh -i "$env:USERPROFILE\.ssh\github-araz-vps" -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=yes -p 22022 araz-deploy@87.107.54.244 id -un
```

## فعال‌سازی آینده GitHub

پس از تأیید نسخه محلی و انتشار روی شاخه `main` هر مخزن:

- environmentهای مجزا `faghihyar-preview` و `araz-preview`، با شاخه مجاز `main`.
- repository variables: `VPS_HOST=87.107.54.244`، `VPS_PORT=22022` و در ابتدا
  `PREVIEW_DEPLOY_ENABLED=false`.
- environment secrets: `VPS_SSH_KEY` از کلید خصوصی اختصاصی همان سایت، و
  `VPS_KNOWN_HOSTS` برای کلید عمومی میزبان. هیچ‌کدام را در چت یا Git ننویسید.
- fingerprint میزبان با `sudo ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`
  از اتصال مورد اعتماد مقایسه شود؛ خروجی اسکن شبکه به‌تنهایی مورد اعتماد نیست.
- سپس `PREVIEW_DEPLOY_ENABLED=true`؛ pushهای بعدی به `main` پس از CI موفق،
  artifact را با همان کلید به همان مسیر می‌فرستند.

انتشار عادی بدون reload انجام می‌شود و release قبلی حفظ می‌شود. فعلاً مقصد
فقط داخلی است؛ برای نمایش روی دامنه اصلی باید اتصال دامنه/TLS و مصرف‌کنندگان
فعلی `dgm.co.ir` بررسی شوند. `/bff/*` در این زیرساخت 503 می‌دهد؛ Identity،
Business و ورود واقعی هنوز مستقر نشده‌اند. runner توسعه محلی P01 روی VPS اجرا
نمی‌شود. آماده‌بودن این زیرساخت معادل آماده‌بودن کامل محصول نیست.

## بررسی پس از اعمال

```sh
curl --noproxy '*' -fsS http://127.0.0.1:4180/__infra_health
curl --noproxy '*' -fsS http://127.0.0.1:4181/__infra_health
sudo nginx -t
systemctl is-active nginx dgm-portfolio kimia roya-store roya-preview
```

علاوه بر این، صفحات سایت‌های فعلی را قبل و بعد از اعمال در مرورگر بررسی کنید.
تاریخ بسته: ۲ دسامبر ۲۰۲۶. دسترسی مستقیم عامل به VPS پذیرفته نشده و اجرای زنده
این بسته هنوز تأیید نشده است.

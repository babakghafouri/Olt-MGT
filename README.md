# Olt-MGT

پنل فارسی مدیریت Huawei MA5683T با صفحهٔ اپراتور، مدیریت دستگاه‌ها و FTTH.

نسخهٔ اولیهٔ وب از [مخزن OLT](https://github.com/babakghafouri/-OLT---MA5683T/tree/a883897b8add21a560b9f5d037094ac6bf4842ab/web-source) منتقل شده است. کدهای Python، قراردادهای API و کنترل‌های دسترسی همان نسخه حفظ شده‌اند. اطلاعات دستگاه‌ها، رمزها و پایگاه دادهٔ عملیاتی در این مخزن قرار ندارند.

## اجرای محلی

با Python 3.10 یا بالاتر از ریشهٔ مخزن اجرا کنید.

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r web-source/requirements.txt
python web-source/app.py
```

[پنل اپراتور](http://127.0.0.1:8080/)، [مدیریت دستگاه‌ها](http://127.0.0.1:8080/management) و [مدیریت FTTH](http://127.0.0.1:8080/ftth) در دسترس خواهند بود. سرور توسعه را روی شبکهٔ عمومی منتشر نکنید.

## ظاهر

از دکمهٔ رنگی در نوار بالا یکی از ۲۶ گزینهٔ تم را انتخاب کنید. تنظیم ظاهر برای صفحات همین مبدأ در مرورگر ذخیره می‌شود. در پالت‌هایی که نسخهٔ روشن ندارند، دکمهٔ روشنایی به تم روشن پیش‌فرض می‌رود.

رنگ‌ها، نمونه‌های تم، گیج‌ها و دارایی‌های بصری از [MikroDash](https://github.com/SecOps-7/MikroDash/tree/14a79fddb984f0e2d91b419d8592a6b8ef66e0ef/web) گرفته شده‌اند. [مجوز](web-source/static/mikrodash/LICENSE) و [اطلاعیه‌های وابستگی‌ها](web-source/static/mikrodash/THIRD_PARTY_NOTICES.md) در پوشهٔ دارایی‌ها قرار دارند.

## آزمون‌های آفلاین

```bash
python -m unittest discover -s web-source
python -m pip install playwright
python -m playwright install chromium
python web-source/browser_autofind.py
```

گردش‌کار GitHub Actions فقط اعتبارسنجی انجام می‌دهد.

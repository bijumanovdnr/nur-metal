# V6 sinovlari

2026-12-22. Linux, Python 3.12. Tekshirish uchun virtual muhitda python check.py ishlating. Sinov vaqtinchalik SQLite bazasini yaratadi. FastAPI TestClient httpx bo‘yicha deprecation ogohlantirishi berdi.

## SQLite

OK
PASS auth, CSRF, admin access, RU
PASS image, rejected invalid image, quote, guest isolation, recovery
PASS chat, revisions, admin notes, contract versions, payments, review moderation
PASS backup, xlsx, promotion expiry
PASS restored order and media

## Boshqa sinovlar

- PostgreSQL 16.2 lokal TCP serverida check.py dagi API, avtorizatsiya, buyurtma, media, chat, shartnoma, to‘lov, moderatsiya, aksiya, XLSX va backup tekshiruvlari o‘tdi. Restore faqat SQLite bilan sinaldi.
- V5 kodidan yaratilgan standart bo‘sh nur.db katalogini V6 ga import qilish o‘tdi. Jonli bazaga tegilmadi.
- FFmpeg bilan sinov videolari MOV, WEBM, MP4 dan MP4 ga o‘tdi. Range so‘rovi HTTP 206 qaytardi.
- Chromium 1440 × 870 va 390 × 870 o‘lchamlarda bosh sahifa, kalkulyator va gorizontal sig‘ish tekshirildi. 390 × 844 ruscha rejimda slayd, model, o‘lchamni almashtirish, buyurtma, chat, admin login, besh bo‘lim, narx saqlash, rasm yuklash va mahsulot qo‘shish sinovdan o‘tdi.
- Windows START.bat va real telefon sinalmadi. Har bir tugma, barcha tarjimalar, PDF chop etish, barcha xatolik holatlari, 2FA, jonli Kaspi, TikTok, Google, Render, tashqi WhatsApp, katta fayllar va bir vaqtning o‘zida yuqori yuklama to‘liq sinovdan o‘tmagan. Mustaqil xavfsizlik auditi bajarilmadi.

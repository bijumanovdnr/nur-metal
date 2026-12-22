# GitHub va Render sinov versiyasi

GitHub Desktop orqali v6-premium branchini Publish branch bilan yuboring. main.py va render.yaml repozitoriy ildizida bo‘lsin. Render Dashboard → New → Blueprint orqali shu repo va v6-premium branchini tanlang. Faqat nur-metal-v6-preview va Free ko‘rsatilganini tekshiring. Eski xizmatni o‘zgartirmang.

Render ichida ikki xil, kamida 12 ta lotin harfi, raqam va belgidan tuzilgan tasodifiy parol kiriting. NM_PREVIEW_PASSWORD saytga kirish uchun, foydalanuvchi nomi preview. NM_PASSWORD esa /admin/ uchun. Parollarni kodga yozmang. Render URL avtomatik olinadi. Sinovdagi SQLite va fayllar vaqtinchalik. Faqat sun’iy ma’lumot bilan tekshiring. Har push qayta deploy qiladi.

Pullik konfiguratsiya render-production.yaml ichida alohida. Uni xarajat va ma’lumot saqlash joyi tasdiqlanmaguncha ishga tushirmang.

# NUR METAL V6 PREMIUM

## Windowsda ochish

1. ZIPni yangi papkaga to‘liq chiqaring. V5 papkasiga yozmang. Python 3.11 yoki 3.12 va Windows py launcher tavsiya etiladi.
2. START.bat faylini ikki marta bosing. Birinchi safar paketlar uchun internet kerak. Parol so‘ralganda kamida 12 belgili yangi, yagona parolni ikki marta yozing. Kiritayotganda belgilar ko‘rinmaydi. Parolning Argon2id xeshi bazaga yoziladi.
3. Brauzer avtomatik ochiladi. Mijoz sahifasi http://127.0.0.1:8000/ va ruscha variant http://127.0.0.1:8000/ru/ . Admin panel http://127.0.0.1:8000/admin/ . Har safar aynan 127.0.0.1 orqali oching. Boshqa origin bilan yozish so‘rovlari bloklanadi.
4. Server oynasini ochiq qoldiring. To‘xtatish uchun Ctrl+C. Keyingi safar yana START.bat. data papkasini saqlang. Unda v6.db va media joylashadi. Paketlarni qayta o‘rnatish uchun .venv/ready faylini olib tashlang.

## Birinchi sinov

- 4 × 2 m darvoza uchun 8 m² va 144 000–360 000 ₸. Boshqa turda tarif bo‘lmasa so‘rov bo‘yicha. Katalogdagi tayyor mahsulot summasi m² tarifidan alohida. Metall, ishlab chiqarish, yetkazish va montaj qayta qo‘shilmaydi. Rang, bo‘yoq va qalinlik tanlovi ustaga yuboriladi. Qo‘shimcha haq faqat admin yozgan qo‘shimcha xizmatlar orqali qo‘shiladi.
- Buyurtmani sinov raqami bilan yuboring. Tasdiq oynasidagi raqam va maxfiy kodni saqlang. Kodni bilgan odam buyurtmaga kira oladi. Uni WhatsApp xabariga kiritmang. Boshqa qurilmada kabinet ichidagi tiklash formasidan foydalaning. Mehmon sessiyasi 30 kun, admin sessiyasi 8 soat. Profil, saqlangan hisob va sevimlilar shu sessiyaga bog‘liq. Chiqishdan oldin kodlarni saqlang. Tiklash alohida buyurtmani ochadi.
- Mijoz va adminni alohida brauzerlarda sinang. Chat 15 soniyada yangilanadi. Xabar, rasm, video, PDF qo‘shiladi. PDF hujjat sifatida yuklanadi. Chat tarixi va smeta uchun PDF tugmasini bosib brauzerda Save as PDF ni tanlang. Brauzer kolontitullarini o‘chiring.
- Asosiy rasmdagi darvoza maxsus yaratilgan vizual namuna. Qolgan 19 rasm va 18 katalog yozuvi V5 dan. Narx, o‘lcham, kafolat va sharhlar to‘qib chiqarilmagan. Rang va bo‘yoq ro‘yxatini usta tasdiqlasin. Eski Google verification fayli o‘z nomida saqlandi.

## Admin uchun qisqa qo‘llanma

1. Bosh sahifa real tashrif hodisalarini ko‘rsatadi. Qayta yuklash ham tashrif hisoblanadi. Konversiya barcha buyurtmalar sonining tashriflarga nisbati. Noyob odamlar bo‘yicha tahlil yo‘q.
2. Mahsulotlar ichida turini tanlang. Material, bo‘yoq va ranglarni yangi qatordan yozing. Rang shakli #242629. Rasmlar ketma-ket yuklanadi. Yuqoriga tugmasi muqovani tanlaydi. Tahrirda fayllarni qayta tartiblang. Aksiya sanalari Almaty vaqti bo‘yicha. Bitta fayl 80 MB gacha. FFmpeg yoki imageio-ffmpeg kerak. Server rasmlarni WebP, videoni MP4 ga o‘tkazadi. Ommaviy yuklamaning manzilini bilgan odam uni mahsulot yashirilganda ham ko‘ra oladi. Shaxsiy fayllarni faqat buyurtmaga kiriting.
3. Buyurtmalarda mijoz nomi, telefon yoki raqamni qidiring. Holat, muddat va kelishilgan narxni saqlang. Kalendar shu sanani ko‘rsatadi. Har bosqichga media qo‘shish mumkin. To‘lov va shartnoma uchun avval summani kiriting. Shartnomada ish boshlanish va tugash sanalarini kiriting, andozadagi barcha bandlarni to‘ldiring. Mijoz oxirgi versiyani tasdiqlaydi. Yangilash yangi nusxa yaratadi. Versiyadagi avans o‘sha vaqtdagi sof to‘lovdir. Talab yoki summa o‘zgarsa yangi versiya yuboring. Buyurtma tugagach mijoz bir marta izoh qoldiradi. Admin ommaga chiqarishdan avval rozilik va faylni tekshiradi.
4. Moliyada kerakli buyurtmani tanlang. Faqat tasdiqlangan tushum yoki xarajatni yozing. Kaspi tugmasi to‘lov qayd etmaydi. Foyda tushum minus qaytarish va kiritilgan xarajatlar. Soliq hisoboti o‘rnini bosmaydi. Excel ikki varaqdan iborat. Haftalik hisob dushanbadan boshlanadi.
5. Sozlamalarda telefonlarni faqat raqam bilan kiriting. Kaspi uchun rasmiy kaspi.kz yoki uning subdomenidagi HTTPS manzil kerak. Bo‘sh qoldirilsa raqam nusxalanadi. WhatsApp va TikTok manzillari berilgan ma’lumotlar asosida. Lokatsiya hozir shahar bo‘yicha xarita qidiruvini ochadi. Aniq manzil, ish vaqti, tasdiqlangan kafolat va Kaspi havolasini egasi kiritsin. Qo‘shimcha xizmat uchun har satrda nom=butun summa. FAQ satri qozoqcha savol|ruscha savol|qozoqcha javob|ruscha javob. Ko‘p tilli erkin matnni egasi to‘ldiradi. Google teglari faqat ID yozilib foydalanuvchi ruxsat bersa ulanadi. Search Console egasi domenni tekshirib sitemap.xml ni yuboradi.

## Zaxira, ko‘chirish va ishga tushirish

- Admin sozlamalaridagi Backup ZIP orqali baza va barcha media nusxasini oling. Sessiyalar kirmaydi. Arxiv shaxsiy ma’lumot va parol xeshini saqlaydi. Uni shifrlangan, ruxsati cheklangan joyda saqlang. GitHubga yubormang.
- Tiklashda serverni to‘xtating. Avval boshqa bo‘sh papka va yangi bazani tanlang. .env da NM_DATA, NM_PASSWORD va kerak bo‘lsa DATABASE_URL ni sozlang. Paketlarni o‘rnatgan muhitda python restore.py backup.zip buyrug‘ini bajaring. Faqat o‘zingiz olgan ishonchli V6 arxivini ishlating. Arxivdagi admin paroli tiklanadi. NM_TOTP alohida boshqariladi. Natijani sinab, keyin serverni yangi bazaga ulang.
- V5 ZIP ichida jonli nur.db yo‘q. Eski serverdan olingan ishonchli data papkasi bo‘lsa, yangi bo‘sh muhitda birinchi ishga tushirishdan oldin python migrate_v5.py "D:/V5/data" ishlating. V5 katalogi, qo‘shimcha rasmlari va aloqa ma’lumotlari import bo‘ladi. Eski buyurtma, tarix, sharh va promo yozuvlari alohida admin JSON arxiviga olinadi. Eski maxfiy havolalar, videofayllar va moliya holatlari avtomatik faol buyurtmaga aylanmaydi. Eski data va V5 nusxasini saqlang. Ochiq buyurtmalarni usta bilan solishtiring.
- GitHub uchun yangi branch v6-premium. ZIPda .git, data, .env va .venv yo‘q. Mavjud serverni almashtirmasdan alohida staging sayt yarating.
- Python FastAPI va SQLAlchemy. pip install -r requirements.txt bilan o‘rnating. PostgreSQL uchun DATABASE_URL ni postgresql:// shaklida, NM_URL ni aynan tashqi HTTPS origin shaklida oxirgi slashsiz kiriting. NM_PASSWORD faqat yangi bazadagi dastlabki parol. NM_TOTP ixtiyoriy Base32 maxfiy kalit. Authenticator dasturiga shu kalitni xavfsiz kanalda qo‘lda kiriting. Kalitlarni repozitoriyga yozmang.
- Bitta server, bitta worker va doimiy NM_DATA disk kerak. Ishga tushirish buyrug‘i render-production.yaml ichida. Ko‘p worker uchun tashqi rate limiter va yozuvlarni tranzaksion bloklash kerak. Hozir yozishlar bir jarayonda navbatlanadi. Yuklash limitlarini reverse proxyda ham qo‘ying. Katta videoda timeout, disk kvotasi va zaxira hajmini tekshiring.
- Render konfiguratsiyasi starter tarif va 1 GB doimiy diskni ko‘zda tutadi. Bular hamda tashqi PostgreSQL xarajat talab qilishi mumkin. Hech qanday xizmat sotib olinmadi yoki ishga tushirilmadi. Diskni vaqtinchalik fayl tizimiga almashtirmang. Render namunasini sun’iy ma’lumotlar bilan sinang.

## Jonli sayt oldidan

Qozog‘istondagi mijozlarning shaxsiy ma’lumotlarini saqlash uchun mamlakat ichidagi mos infratuzilmani tanlang. Server, baza, media, loglar, zaxira va tashqi xizmatlarga uzatishni yurist bilan tekshiring. Render konfiguratsiyasi o‘zi bu talabni kafolatlamaydi. Rozilik matni, ma’lumotni saqlash muddati, o‘chirish tartibi va maxfiylik siyosatini tashkilot tasdiqlashi kerak. Avtomatik huquqiy o‘chirish va arxiv muddati sozlanmagan. Internetga chiqarishdan oldin mustaqil xavfsizlik auditi, zararli fayllarni skanerlash, zaxira jadvali va tiklash sinovini tashkil qiling.

Shartnoma andozasi yurist ko‘rib chiqishi kerak bo‘lgan loyiha. Tasdiqlash tugmasi rasmiy elektron raqamli imzo emas. SHA-256 hujjat JSON nusxasini tekshiradi. Bazani to‘liq boshqaruvchi shaxsdan mustaqil isbot bermaydi. Rasmiy imzo uchun alohida provayder, shaxsni aniqlash va imzo tekshiruvi kerak. Kaspi API, SMS, tashqi push va elektron imzo xizmatlari ulanmagan.

## Ko‘rib chiqilgan manbalar

- https://adilet.zan.kz/rus/docs/Z1300000094 — shaxsiy ma’lumot, 12-modda.
- https://adilet.zan.kz/rus/docs/K2600000255 — raqamli kodeks va elektron imzo shartlari.
- https://rplast.kz/raschet-stoimosti/ — o‘lcham noma’lum bo‘lsa usta bilan bog‘lanish yo‘li.
- https://shyimkent.alutech-official.kz/ — mahsulotlar va o‘lchamlar bo‘yicha ma’lumot berish.
- Meta namuna havolasi ochilmadi. Dizayn yozma talablar asosida ishlab chiqildi.

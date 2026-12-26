# LevelUp

Ingliz tili o‘zbek o‘quvchilari uchun: rasmli lug‘atlar, sxemali grammatika mavzulari va belgilash mumkin bo‘lgan kitoblar.

**Sayt:** https://kamolbekmuzaffarov.github.io/LevelUp/

## Bo‘limlar

- **Lug‘atlar** (`#/lugat`): 8 ta manzarali to‘plam, 30 ta unitdagi 600 so‘z (`#/unit/1` … `#/unit/30`), maktab mavzulari (`#/vocab/3`, `6`, `9`), noto‘g‘ri fe’llar guruhlar bo‘yicha yoki A–Z tartibda (`#/verbs`), 50 ta kundalik savol (`#/phrases`).
- **Mavzular** (`#/mavzu`): 28 ta grammatika mavzusi. Sxema, rangli qolip, tipik xatolar, javobi tekshiriladigan mashqlar va chizish topshirig‘i.
- **Kitoblar** (`#/kitob`): 4 ta kitobcha va 30 ta hikoya, matn ko‘rinishida. Bo‘yash, tagiga yoki ustidan chizish, qalam, eslatma, xatcho‘p. Hamma belgilar bitta joyda: `#/belgilar`.
- **Qidiruv**: butun saytdagi so‘z, mavzu, matn, savol va fe’llar.

Umumiy test, takroriy so‘rash va kunlik natija ataylab qo‘shilmagan. Usullar va manbalar: `#/eslab`.

## Tuzilishi

```
index.html, css/, js/   sahifa (oddiy HTML/CSS/JS modullar)
content/                darslar va lug‘atlar (JSON, tools/build_content.py yaratadi)
js/schemes.js           28 ta mavzu sxemasi (SVG, kod bilan chizilgan)
tools/pictures.py       qaysi so‘z va bobga qaysi surat tegishli
images/, audio/         Wikimedia Commons suratlari va so‘zlar talaffuzi
js/config.js            Google bilan kirish sozlamasi
tools/                  kontentni yig‘ish skripti va eski lug‘at ma’lumotlari
mobile/                 Android ilovasi (saytni ochadi)
```

Sayt `gh-pages` tarmog‘idan chiqadi, u `main` bilan bir xil turadi:

```
git push origin main main:gh-pages
```

Eski ko‘rinish `eski-sayt` tarmog‘ida saqlangan.

## Belgilar qayerda saqlanadi

O‘quvchining belgilari brauzer xotirasida turadi (`re-marks:<bet>`). Kitob va hikoya xatboshilarining `id` si o‘zgarmasin: belgilar shunga bog‘langan.

Google bilan kirgan o‘quvchining belgilari Firebase’da ham turadi (`rasmli-english` loyihasi, Firestore, `users/<uid>/`). Qoidalar `firestore.rules` da, sozlama `js/config.js` da.

## Manbalar

- 1–30-unitlardagi so‘zlar ro‘yxati va tartibi: Paul Nation, *4000 Essential English Words 1*. Izoh, misol, tarjima va hikoyalar shu sayt uchun yangidan yozilgan, kitob matni va rasmlari yo‘q.
- Suratlar: Wikimedia Commons, to‘liq ro‘yxat [CREDITS.md](CREDITS.md) da.
- Talaffuz: [Piper TTS](https://github.com/OHF-Voice/piper1-gpl), `en_US-libritts_r-medium` ([LibriTTS-R](https://www.openslr.org/141/), CC BY 4.0); *throw* so‘zlari [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache-2.0).
- Shriftlar: Urbanist, Literata (OFL). Ikonkalar: [Lucide](https://lucide.dev/) (ISC). Litsenziyalar `LICENSES/` da.

---

Content by [Sunnatova Nilufar](https://t.me/Lily_0222)

Created by [Kamolbek Muzaffarov](https://kamolbek.com)

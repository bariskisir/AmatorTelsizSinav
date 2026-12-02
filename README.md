# Amatör Telsiz Sınav Hazırlığı

Türkiye Amatör Telsizcilik A ve B sınıfı sınavlarına hazırlanmak için geliştirilmiş, tamamen istemci tarafında çalışan açık kaynaklı soru bankası ve deneme sınavı uygulaması. Kıyı Emniyeti Genel Müdürlüğü (KEGM) tarafından yayımlanan 390 soruluk resmi soru bankalarını, teknik devre şemalarını ve resmi puanlama kurallarına göre rastgele 50 soruluk deneme sınavlarını tek arayüzde sunar.

**Canlı Demo:** [amatortelsiz.bariskisir.com](https://amatortelsiz.bariskisir.com)

> **Not:** Sorular KEGM Telsiz İşletme Müdürlüğü A-B sınıfı resmi soru bankalarından derlenmiştir. Uygulama herhangi bir sunucuya veri göndermez; tüm çalışma ilerlemesi, deneme sonuçları ve ayarlar yalnızca tarayıcınızdaki `localStorage` alanında saklanır.

## Özellikler

- **Soru Bankaları (390 Soru):** İşletme (151), Teknik (172) ve Ulusal ve Uluslararası Düzenlemeler (67) bankalarını ayrı ayrı veya birleşik olarak gezme, metin ya da soru numarasıyla arama, çözülmemiş / yanlış / işaretli filtresi, Liste ve Odak çalışma görünümleri.
- **Devre Şemaları ve Görsel Şıklar:** Teknik soru bankasındaki tüm devre çizimleri ve şık diyagramları yüksek netlikte görüntülenir; tıklandığında tam boy pencere içinde büyütülebilir.
- **Rastgele Deneme Sınavı:** Alan kotalarına göre (20 İşletme, 15 Teknik, 15 Kanun) rastgele 50 soruluk sınav üretimi. Şıkların orijinal sırası (`a, b, c, d`) hiçbir zaman değiştirilmez.
- **Sınav Sonucu ve İnceleme:** Sınav bitiminde 100 üzerinden puan, A / B belge yeterlilik durumu, alan bazlı doğru-yanlış-boş dökümü ve soru bazlı inceleme ekranı.
- **Sınav Ayarları:** Cevap sonrası otomatik sonraki soruya geçiş ve seçim sonrası doğru cevabı anında gösterme seçenekleri (her ikisi de varsayılan açık, ayarlardan değiştirilebilir).
- **Resmi PDF İndirme:** Üç soru bankasının orijinal PDF dosyaları doğrudan Sınav Rehberi ve Soru Bankası üzerinden indirilebilir.
- **Tema ve Dil Desteği:** Varsayılan Koyu (Dark) ve Açık (Light) tema; varsayılan Türkçe ve İngilizce arayüz seçeneği (soru metinleri orijinal Türkçe kalır).
- **Klavye Kısayolları ve Responsive Tasarım:** Mobil ve masaüstü uyumlu yerleşim; `A–D` / `1–4` ile şık seçimi, `←` / `→` ile soru geçişi, `F` ile işaretleme.

## Sınav Kuralları

| Alan | Soru Havuzu | Sınavdaki Soru | Soru Puanı | Maksimum Puan |
| --- | ---: | ---: | ---: | ---: |
| İşletme | 151 | 20 | 2 | 40 |
| Teknik | 172 | 15 | 2 | 30 |
| Ulusal ve Uluslararası Düzenlemeler (Kanun) | 67 | 15 | 2 | 30 |
| **Toplam** | **390** | **50** | **2** | **100** |

- Her sınav 50 sorudan oluşur ve her doğru yanıt 2 puandır.
- Yanlış veya boş bırakılan sorular doğru yanıtları götürmez.
- **60 – 74 puan:** B Sınıfı Amatör Telsizcilik Belgesi.
- **75 – 100 puan:** A Sınıfı Amatör Telsizcilik Belgesi.

## Geliştirme

```bash
npm install
npm run test
npm run build
npm run dev
```

Tarayıcıda [http://localhost:5173](http://localhost:5173) adresini açın.

`public/pdf/` altındaki PDF'ler güncellendiğinde `PyMuPDF` kurulu Python ortamında soru ve diyagram verilerini yeniden üretmek için:

```bash
npm run extract
npm run test
```

## Mimari

Uygulama mantığı birbirinden ayrılmış, doğrudan test edilebilir modüller halinde kurgulanmıştır:

- `src/domain/examRules.ts` sınav kotalarını, puanlama sabitlerini, belge eşiklerini ve PDF indirme yollarını tek kaynak olarak tanımlar.
- `src/domain/examEngine.ts` Fisher-Yates karıştırmasıyla alan kotalarına uygun 50 soruluk oturum üretir, şık sırasını sabit tutar ve alan bazlı puanlamayı hesaplar.
- `src/services/storage.ts` sürüm kontrollü ve bozuk veriye dayanıklı `localStorage` okuma, yazma ve sıfırlama işlemlerini yönetir.
- `src/context/AppContext.tsx` tema, dil, aktif sınav, sınav geçmişi ve soru bankası ilerlemesini tek merkezden senkronize eder.
- `src/i18n/` Türkçe ve İngilizce arayüz sözlüklerini tip güvenli biçimde barındırır.
- `src/styles/` Sass token, koyu/açık tema değişkenleri ve responsive mixin katmanlarını içerir; bileşen ve görünümler kendi `.module.scss` dosyalarıyla izole edilir.
- `scripts/extract_questions.py` resmi PDF'lerden 390 soruyu, Türkçe karakter düzeltmelerini ve 61 teknik devre diyagramını çıkarır.

Vitest test paketi (`src/__tests__/`) 390 soruluk veri ve varlık bütünlüğünü, sınav oluşturma ve puanlama eşiklerini, `localStorage` varsayılanlarını ve kaynak kod kurallarını doğrular.

## Teknoloji Yığını

- React 19
- TypeScript
- Vite
- Sass / SCSS Modules
- Vitest & Testing Library
- PyMuPDF (çevrimdışı PDF veri çıkarımı)
- Vercel (statik SPA yayınlama)

## Veri Kaynağı ve Depolama

Orijinal KEGM soru bankası PDF'leri `public/pdf/` klasöründe tutulur ve uygulama içinden doğrudan indirilebilir. Çıkarılan JSON bankaları `src/data/` altında, kırpılmış teknik devre ve şık diyagramları ise `public/diagrams/` altında paketlenir.

Kullanıcının yarım kalan deneme sınavı, tamamlanmış sınav geçmişi, soru bankası yanıtları, işaretli soruları ve ayarları `ham_radio_exam_state_v2` anahtarıyla yalnızca tarayıcı `localStorage` üzerinde saklanır ve Ayarlar penceresinden tek işlemle sıfırlanabilir.

# Google Play: closed test yükünden kurtulma planı (SIE Prep)

Bu doküman, `com.burakkyl.sieprep` uygulamasını kişisel Play Console hesabından yayına alma
sürecinde **12 tester / 14 gün** kapısını en az eziyetle geçmek için yazıldı. Tarih: 2026-11.

---

## 0. Kısa cevap (30 saniye)

1. **Kişisel hesapta bu kuralın yasal bir "skip"i yok.** Tek gerçek çıkış kapısı hesabı
   **organization** tipine çevirmek. Organization hesaplar bu şartın kapsamı dışında tutuluyor
   (Google kuralı "kişisel hesaplar" diye yazıyor). Abinin şirketi bunun için tam uygun.
2. **"Günde milletin uygulamasını açma" yükü Google'ın kuralı değil**, tester-takas gruplarının
   âdeti. Google'ın istediği tek sayısal şey: **12 tester'ın 14 gün boyunca *opt-in* kalması.**
   Günlük açma kotası, seans süresi, "her gün gir" şartı **yayımlanmış hiçbir yerde yok.**
   O yükü tamamen bırakabilirsin.
3. **İkisini paralel yürüt, bugün:**
   - Bugün closed test track'ine build at (14 günlük saat, 12. tester opt-in olduğu gün işlemeye başlar).
   - Bugün D-U-N-S başvurusunu başlat (babanın/abinin şirketi adına).
   Hangisi önce biterse o kazanır. 14 gün "boşa bekleme" değil; org dönüşümü gecikirse sigortan olur.

> Senin gördüğün "16 gün" muhtemelen kurulum/ilk inceleme payı. Resmî rakam **14 gün** + üretim
> erişimi incelemesi (Google: "genelde 7 gün veya daha az"). Yani gerçek takvim ~3 hafta.

---

## 1. Kural tam olarak ne diyor / ne demiyor

Kaynak: [App testing requirements for new personal developer accounts](https://support.google.com/googleplay/android-developer/answer/14151465)

| İddia | Gerçek |
| --- | --- |
| "12 tester 14 gün açık tutmalı" | ✅ Doğru. Kişisel hesap, 13 Kasım 2023 sonrası açıldıysa. |
| "Her gün uygulamayı açmaları şart" | ❌ Yayımlanmış bir şart değil. Ölçüt **opt-in sürekliliği**. |
| "20 tester gerekiyor" | ❌ 11 Aralık 2024'te 12'ye düşürüldü. |
| "Internal testing sayılır" | ❌ Sayılmaz. Sadece **closed** track sayılır. |
| "Open testing ile atlarım" | ❌ Kişisel hesapta open testing, üretim erişimi geldikten sonra açılır. |
| "Bir kere geçtim, tüm uygulamalarım kurtuldu" | ❌ Uygulama başına. Aynı tester'lar tekrar kullanılabilir ama her yeni paket kendi 14 gününü ister. |
| "Aynı uygulamanın güncellemeleri için tekrar gerekir" | ❌ Gerekmez. Üretim erişimi bir kez alınınca güncellemeler serbest. |
| "Test bitti, otomatik yayına çıkar" | ❌ 12×14 tamamlanınca **başvuru** açılır; Google ayrıca inceler. |
| "Emülatör/bot ile doldurulur" | ❌ Tespit edilir; hesap riski. |

**Başvuruda gerçekten bakan şey:** tester engagement + toplanan geri bildirim + ona göre ne
düzelttiğin. Bu yüzden 12 kişiyi "aç-kapa" için değil, **uygulamanın gerçek hedef kitlesi** arasından
seçmek en kârlı yol: hem review cevapları gerçek olur, hem ilk kullanıcıların olur.

---

## 2. Yol A — Organization'a geçiş (kalıcı çözüm, önerilen)

Kişisel hesabı **kapatmıyorsun**, mevcut hesabı dönüştürüyorsun. Uygulama, incelemeler, geçmiş
aynı hesapta kalır; yeni $25 ödemezsin, uygulama transferi yapmazsın.
Kaynak: [Update developer identity details](https://support.google.com/googleplay/android-developer/answer/16260648)

### Adımlar

1. **D-U-N-S numarası** (şirket adına). Önce var mı diye ara: <https://service.dnb.com> — birçok
   şirketin zaten vardır (ihracat, e-ihracat, devlet işi yaptıysa).
   - Yoksa: <https://www.dnb.com/duns/get-a-duns.html> üzerinden **ücretsiz** talep. Google'ın
     uyarısı: bu işlem ücretsizdir, "yüksek idari ücret" isteyen aracılara para verme.
   - Türkiye'de D&B ağı **CRIF Türkiye** üzerinden yürüyor (`dunstalep@crif.com`,
     <https://www.crif.com.tr/duns-numarasi/>). Standart süre **30 iş gününe kadar**; ücretli
     hızlandırma ile ~5-8 iş günü.
   - ⚠️ Numaradaki **ünvan + adres**, Play'e gireceğin bilgilerle **birebir** aynı olmalı. En sık
     red nedeni bu (adres kısaltması, "Ltd. Şti." vs "Limited Şirketi"). Uyuşmuyorsa önce D&B
     kaydını düzelttir.
2. **Şirket web sitesi + doğrulama.** Play Console istiyor: gerçek, erişilebilir, şirketin adı/
   adresi/iletişimi görünen bir site. Abinin şirketinin sitesi varsa onu kullan; yoksa basit bir
   kurumsal sayfa aç (Vercel'de 20 dakikalık iş). Uygulamanın kendi sitesini "şirket sitesi"
   diye göstermek riskli — Google şirketi doğruluyor.
3. **Play Console → Developer account → Account details → About you:**
   - Siteyi gir → **Send verification request** → doğrulanmasını bekle (site seçeneği ancak
     doğrulamadan sonra açılır).
   - **Change account type** → *Create / select payments profile* → yeni **organization** payments
     profile (D-U-N-S, ünvan, adres, vergi bilgileri). Mevcut kişisel ödeme profili org'a çevrilemez,
     yeni profil gerekir.
   - Profil doğrulanınca: **Link your payments profile** → **Confirm and Save**.
4. **72 saat bekle** — Google yeni uygulama göndermeden önce en az 72 saat beklemeyi istiyor.
5. Play Console Dashboard'u kontrol et: kapı kalktı mı? (Dönüşen hesaplarda kural bazen uygulama
   bazında görünmeye devam edebiliyor — Dashboard ne diyorsa o.)

### Hazır olması gereken belgeler

- Vergi levhası / ticaret sicil gazetesi (şirket ünvanı + adres net görünsün)
- Yetkili kişi kimlik belgesi (gerektiğinde)
- Şirket telefonu ve alan adı e-postası (doğrulama kodu gelecek)
- Şirket banka hesabı (ödeme profili için)

### Artılar / eksiler

| Artı | Eksi |
| --- | --- |
| 14 gün + tester koordinasyonu **tamamen kalkar** | D-U-N-S + doğrulama **1–6 hafta** sürebilir |
| Gelecekteki **her** uygulaman için de geçerli | Uygulamanın "satıcısı" artık **şirket** görünür: ünvan, adres, telefon herkese açık |
| Play'de kurumsal görünüm, ekip erişimi | Gelir şirketin ödeme profiline gider → **muhasebe/vergi** tarafını abinle netleştir |
| Uygulama + $25 + geçmiş korunur | **Geri dönüş yok**: org → personal çevrilemiyor |

### İki uyarı (bunları atlama)

- **Sahiplik:** Play'de uygulamanın sahibi artık abinin şirketi olur. Kendi aranızda yazılı ve basit
  bir anlaşma yap (uygulama/IP senin, yayın hakları şirkette; şirket kapanırsa ne olur). Aile
  içinde bile sonradan sorun çıkan tipik konu.
- **iOS'u karıştırma:** App Store tarafında böyle bir kural yok. iOS'u şimdilik kişisel hesabında
  bırakabilirsin. İki platformda farklı "satıcı" adı görünür ama bu teknik bir engel değil.

---

## 3. Yol B — Kişisel hesapta 14 günü bitirme (paralel sigorta)

Bugün başlat. 14 gün boyunca senin yapman gereken tek şey: **haftada bir dashboard'a bakmak ve
bir kişi düştüyse yerine koymak.** Günlük angarya yok.

### Gün gün

| Gün | Yapılacak |
| --- | --- |
| **0** | Closed testing track oluştur → AAB yükle (`versionCode` artır) → tester listesi (Google Group kur, email listesinden kolay) → kendini de ekle. İlk build Google incelemesinden geçer (birkaç saat – 3 gün). |
| **0–2** | 15–18 kişiyi davet et (12 değil; 5-6 kişilik tampon şart). Opt-in linkini herkesin tek tek açması lazım. |
| **2–4** | 12. kişi opt-in olduğu gün saat başlar. Dashboard'da sayıyı doğrula. Gecikenlere tek tek yaz. |
| **~7** | Ara kontrol: kaç kişi hâlâ opt-in? Kimseye "bugün uygulamayı aç" demen gerekmez; sadece "kurulu ve kayıtlı kalsın" hatırlat. |
| **7–12** | Gelen geri bildirimlerden **en az 1–2 gerçek düzeltme** yap ve yeni build at. Bu, başvuruda "ne değiştirdin" sorusunun cevabı olur. |
| **14+** | **Apply for production** → 3 bölümlük form → inceleme (genelde ≤7 gün). Tester'ları **onay gelene kadar** opt-in tut. |

### Tester nasıl bulunur (takas grubu kullanmadan)

Uygulaman zaten niş: FINRA SIE'ye çalışan Türkçe/İngilizce kaynak arayan insanlar. Bu, tester
bulmayı kolaylaştırır çünkü **onlara gerçekten yarayan bir şey veriyorsun**.

- Reddit `r/SIE`, `r/Series7`, LinkedIn Türk finans grupları, üniversite finans kulüpleri (ODTÜ/Ankara/Bilkent),
  Discord/X çalışma grupları, kendi çevren.
- Teşvik: test bitince **ömür boyu erişim** ver. Bedava ve gerçek kullanım yaratıyor.
- 15–18 kişi hedefle, hepsi farklı Google hesabı + gerçek Android cihaz.
- Hazır mesajlar: [`TESTER-KIT-TR.md`](TESTER-KIT-TR.md) · takip tablosu: [`tester-tracker.csv`](tester-tracker.csv)

### Tester'lara söylenecek 5 şey (kısa versiyon)

1. Android telefon + Play Store'da kullandığın Google hesabı lazım (iPhone olmaz).
2. Linke gir → daveti kabul et → Play'den kur.
3. **En az 14 gün** kayıtlı kal, uygulamayı silme/opt-out olma. Erken çıkan kişi sayılmıyor.
4. 2 hafta içinde birkaç kez aç, birkaç bölüm/soru çöz — kurup hiç açmayan tester işe yaramıyor.
5. Bir şey tuhaf gelirse sana yaz (ekran görüntüsü + hangi ekran).

### Yapılmaması gerekenler

- ❌ **Emülatör, bot, sahte hesap, "12 hesap bende" hizmetleri** → hesap kapatma riski.
- ❌ Tek bir kişinin birden fazla hesabıyla sayı şişirmek.
- ❌ 14 gün dolmadan tester'ların opt-out olması (saat o kişi için sıfırlanır; 12'nin altına düşersen şart bozulur).
- ❌ Başvuru formuna "takas grubundan buldum, kimse açmadı" yazmak. Dürüst + somut yaz.
- ❌ Ücretli "12 tester" hizmetlerine peşin para. Birçoğu sahte hesapla çalışıyor; Google bunu
  "fabricated engagement" olarak görüyor. Kullanacaksan bile gerçek kullanıcı ağı olanı seç ve
  formda saklama (Google "hizmet kullandım" cevabını cezalandırmıyor, yalanı cezalandırıyor).

### Subscription testleri

Uygulama ücretli planlar içeriyor. Tester'ların satın alma akışını **ücretsiz** denemesi için
Play Console → **Settings → License testing** altına tester'ların Google hesaplarını ekle.
Eklenmezse gerçek kartla satın alma denemek zorunda kalırlar.

---

## 4. Production access başvurusu — cevap taslakları

Form 3 bölüm: *About your closed test*, *About your app/game*, *About your production readiness*.

**About your closed test**
- Tester bulmak ne kadar kolaydı: *"Orta. Hedef kitle FINRA SIE'ye çalışan öğrenciler; LinkedIn ve
  Reddit üzerinden ulaştım. 15 kişi davet ettim, 14'ü opt-in oldu."*
- Tester'lar tüm özellikleri kullandı mı: *"Evet: pratik modu (4 bölüm × 3 zorluk), 85 soruluk
  zamanlı deneme sınavı, flashcard'lar, hızlı başvuru ve dil değiştirme (TR/EN) test edildi.
  Satın alma akışını lisans tester hesaplarıyla denedik."*
- Geri bildirim özeti: *"X kişi şu 3 konuyu bildirdi: … (madde madde, gerçek maddeler). WhatsApp +
  uygulama içi destek sayfası üzerinden topladım, 2 build yayınlayarak düzelttim."*

**About your app/game**
- Hedef kitle: *"FINRA SIE sınavına hazırlanan, ağırlıklı olarak Türkçe konuşan adaylar ve
  İngilizce çalışmak isteyen yeni finans profesyonelleri."*
- Değer: *"102 özgün soru, bölüm bazlı analiz, zamanlı 85 soruluk deneme, flashcard ve hızlı
  başvuru tek uygulamada; çevrimdışı çalışıyor, üyelik/hesap gerektirmiyor."*
- İlk yıl kurulum tahmini: dürüst bir aralık ver (ör. 5.000–20.000).

**About your production readiness**
- Neyi değiştirdin: **gerçekten değiştirdiğin** 1–3 madde (ör. deneme sınavında süre bitince
  cevapların kaybolması, TR çeviri taşmaları, sonuç ekranında geri dönüş).
- Neden hazır: *"Pre-launch report'ta kritik hata kalmadı, 2 build üzerinde 14 gün test edildi,
  açık kalan geri bildirim yok."*

> Kural: kısa ve genel değil, **spesifik** yaz. "Testler iyi geçti" en sık reddedilen cevap tipi.

---

## 5. "Daha fazla test gerekli" derse ne yapılır

Google'ın yayımladığı iki gerekçe: (a) 14 günü dolduran 12 tester yok, (b) tester katılımı yetersiz.

- Sayı eksikse: kim düştü tespit et, yerine koy, o kişiler için süre yeniden işler → 14 gün daha.
  Tampon kadro bu yüzden önemli.
- Katılım yetersizse: gerçek kullanıcılardan geri bildirim topla, 1–2 düzeltme yayınla, bir hafta
  daha açık tut, sonra **yeni bir başvuru** yap. İkinci başvuruyu hemen tekrarlamak işe yaramaz.

---

## 6. Karşılaştırma

| | Yol A: Org dönüşümü | Yol B: 14 gün | Yol A+B paralel (önerilen) |
| --- | --- | --- | --- |
| Süre | 1–6 hafta (D-U-N-S'a bağlı) | ~3 hafta | Hangisi önce biterse |
| Emek | Belge toplama + 1 gün form | 15 kişi koordine + haftada 1 kontrol | Başta 2 gün, sonra minimum |
| Maliyet | D-U-N-S ücretsiz (hızlandırma ücretli), $25 yok | $0 | Aynı |
| Kalıcı mı | ✅ Tüm gelecek uygulamalar | ❌ Her yeni uygulamada tekrar | ✅ |
| Gelir/sahiplik | Şirkete geçer | Sende kalır | Aşamalı |

**Önerim:** Bugün Yol B'yi başlat (ufak maliyet, hemen başlıyor), aynı gün D-U-N-S'ı sorgula/başvur.
D-U-N-S zaten varsa Yol A'yı öne al — muhtemelen 14 günden önce biter ve kapı kalıcı olarak kalkar.
Dönüşüm gelene kadar test devam eder; dönüşüm gelirse Dashboard'daki kapıyı kontrol et, kalktıysa
sadece yayına geç.

**Bugünkü ilk üç iş:**
1. Play Console → Internal testing ile build'i atıp uygulamanın gerçekten yüklendiğini gör (5 dk).
2. Google Group kur + tester listesini ekle + closed track'e aynı build'i yükle.
3. Abini ara: D-U-N-S var mı, şirket sitesi hangisi, vergi levhası elinde mi.

---

## 7. Kaynaklar

- [App testing requirements for new personal developer accounts](https://support.google.com/googleplay/android-developer/answer/14151465)
- [Choose a developer account type](https://support.google.com/googleplay/android-developer/answer/13634885)
- [Required information to create a Play Console developer account](https://support.google.com/googleplay/android-developer/answer/13628312)
- [Update developer identity details (personal → organization)](https://support.google.com/googleplay/android-developer/answer/16260648)
- [Test with a Google Group or email list](https://support.google.com/googleplay/android-developer/answer/9845334)
- D-U-N-S: <https://www.dnb.com/duns/get-a-duns.html> · Türkiye: <https://www.crif.com.tr/duns-numarasi/>

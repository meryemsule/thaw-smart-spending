# THAW 🧊

**Bir satın alma kararını zamana bırak.** THAW, bir ürünün fiyatını çalışma süresine çeviren ve alışveriş öncesinde düşünmek için süre tanıyan mobil bir uygulama.

Örneğin saatlik gelirin 350 TL ise 30.000 TL değerindeki bir kulaklık yaklaşık 86 saatlik emeğe karşılık gelir. Ürünü bir notla birlikte soğuma odasına alabilir, süre dolunca kararını kaydedebilirsin.

<p align="center">
 <img src="docs/intro.png" alt="THAW karşılama ekranı" width="30%">
 <img src="docs/calc.png" alt="Saatlik gelir hesaplama" width="30%">
 <img src="docs/home.png" alt="Soğuma odası" width="30%">
</p>

## Ekran görüntüsünden ürün tanıma

Ana ekranda **Ekran görüntüsünden ekle** seçeneğine dokun. Web sürümünde ekran görüntüsünü panodan da yapıştırabilirsin. Bulunan ad ve fiyat düzenlenebilir. Birden fazla tutar algılandığında fiyat seçeneklerini kontrol et. Taksitler, indirimler ve eski fiyatlar yanlış okunabilir. En iyi sonuç için tek ürünün adını ve satış fiyatını gösteren bir görüntü kullan. **Ürünü Dondur** seçilene kadar ürün taslakta kalır.

Web'de Türkçe Tesseract, mobilde ML Kit görüntüdeki yazıyı cihaz üzerinde okur. Görsel sunucuya gönderilmez. Mobilde galeri ve OCR için uygulamayı yeniden derle. Expo Go içinde ML Kit bulunmaz. `npm ci` sırasında `scripts/prepare.mjs` yerel web OCR dosyalarını `public/ocr` klasörüne kopyalar. Kurulum betiklerini atladıysan `npm run prepare` çalıştır. Web dışa aktarımında paket bölmeyi kapatıp `node scripts/preview.mjs dist THAW-preview.html` ile çevrimdışı önizleme oluşturabilirsin. Canlı bağlantı sorguları için API yapılandırılmış sürümü kullan.

Ürün adındaki anahtar sözcüklere göre telefon, tablet, bilgisayar, saat, kamera, kıyafet, kitap, kahve, parfüm, gözlük ve oyun kumandası çizimleri seçilir. Mevcut kulaklık, ayakkabı ve çanta çizimleri korunur. Tanınmayan ürünlere kutu atanır. Görseller analizde kullanılan kategori sayısını değiştirmez.

**Profil → avatarın üzerindeki kalem** ile sekiz seçenekten birini seç. Tercih mevcut hesap veya misafir ayarlarıyla saklanır.

<p align="center">
<img src="docs/screenshot.png" width="36%" alt="Ekran görüntüsünden okunan ürün adı ve fiyatı">
<img src="docs/avatars.png" width="36%" alt="Profil avatar seçimi">
</p>

## Hızlı ürün ekleme

- **Link Yapıştır** mobilde düğmeye dokunduğunda panodan ürün bağlantısını alır. Web'de alana veya ana ekrandayken doğrudan Ctrl+V ile yapıştır. Ürün adı, türü ve fiyatı otomatik doldurulmaya çalışılır. Adı veya fiyatı seçerek değiştirebilirsin.
- **Elle ekle** bağlantı istemez. Fiyatı yaz. Ürün adını boş bırakırsan kayıt “Ürün” olarak görünür.
- **Ürünü Dondur** tek dokunuşta kaydeder. Süreyi değiştirmek, kategori seçmek, not veya neden eklemek için önce **Süre ve not** yolunu kullan. Varsayılan süre ve bildirimler **Profil → Ayarlar** altında.

API açıksa desteklenen adreslerde güncel TRY fiyatı aranır. Paylaşım metninde tek bir açık TL tutarı varsa taslağa alınabilir. Canlı yanıt alınamadığında son görülen fiyat tarihiyle gösterilir. Eski gözlem güncel fiyat yerine bildirim üretmez. Daha önce görülmemiş ve fiyatı okunamayan ürün için fiyat alanı boş kalır. Kaydetmeden önce satıcı, renk ve kapasiteyi kontrol et.

Cihazda hesap başına son 50 başarılı mağaza sorgusunun ad, bağlantı yolu, tutar ve tarih bilgisi şifreli saklanır. Örnek [Hepsiburada ürününün](https://www.hepsiburada.com/apple-iphone-18-pro-256-gb-burgonya-p-HBCV0000IOFEJR) 27 Aralık 2026 tarihli kamuya açık fiyat gözlemi `src/domain/catalog.json` dosyasındadır. Yalnızca eşleşen ürün için kullanılır. Bu dosya kullanıcı hesabına ait kayıt içermez.

## Mobil kısayollar ve paylaşım

Android ana ekranında boş bir alana basılı tutup widget listesinden **THAW** öğesini ekle. Başlık ana sayfayı açar. Alt düğmeler ürün formuna ve hedeflere gider. Widget kişisel veri göstermez. Android cihazın dilini izler. Widget ve gelen paylaşım yerel Android derlemesini gerektirir.

- Android'de mağazadan bir metin bağlantısı paylaşırken THAW'ı seç. İlk HTTP veya HTTPS adresi taslakta açılır. Fiyat sorgusu otomatik çalışır. Kaydetmek için Ürünü Dondur’a dokun.
- Ürün detayındaki **Ürünü paylaş** Android ve iOS'ta sistem paylaşım menüsünü açar. Web tarayıcısı desteklemiyorsa panoya kopyalar. Paylaşım ürün adını ve varsa bağlantının sorgu ve parça çıkarılmış hâlini içerir. Varyant bilgisi sorgudaysa kaybolabilir. iOS için gelen paylaşım uzantısı eklenmedi.
- Özel uygulama bağlantıları `thaw://home`, `thaw://add`, `thaw://goals`, `thaw://profile` ve `thaw://product/KAYIT_ID` biçiminde. Ürün bağlantısı açık hesapta kayıtlı ve bekleyen ürünler içindir. `thaw://add?url=https%3A%2F%2Fexample.org%2Furun` taslak açar. Web örneği `http://127.0.0.1:8081/#thaw://goals`. Bağlantı kilidi atlamaz.
- Ekran okuyucu için ürün durumu, ayarlanabilir alan birimleri, başlık ve yükleme durumları tanımlandı. Başlatma ve ürün sorgusu sırasında sabit yükleme yer tutucuları gösterilir. Kaydetme ve karar işlemlerinde cihaz destekliyorsa başarı titreşimi verilir.

## Çevrimdışı eşitleme

Misafir kayıtları yalnızca cihazda kalır. Hesap açıkken bağlantı kesilirse değişiklikler mevcut şifreli yerel kayda yazılır. Uygulama açıkken bağlantı geri geldiğinde veya yeniden açıldığında Firestore sunucu görüntüsü ile karşılaştırılır. Güncelleme zamanı daha yeni olan kayıt kazanır. Eşitlikte sunucu tercih edilir. Yazma sırasında işlem içinde sürüm yeniden kontrol edilir. Cihaz saatleri arasındaki farklar ve aynı kayda yapılan eşzamanlı alan değişiklikleri veri kaybına yol açabilir. Arka planda sürekli çalışan servis yok.

Emülatörler ve Expo açıkken Playwright ile `node tests/mobile.cjs` iki ayrı oturumda bağlantı kesme, ürün ekleme, yeniden bağlanma ve geçici hesabı silme akışını sınar. Canlı hesap kullanma.

## Android demo APK ve ölçüm

GitHub Actions içinde **Android demo APK → Run workflow** seç veya `demo-*` etiketi gönder. İş akışı kontrolleri çalıştırır, Android kaynaklarını oluşturur, widget yapılandırmasını denetler ve ARM64 için APK ile SHA-256 dosyasını yedi günlük iş akışı çıktısı olarak saklar. Uygulama mağazasına yükleme yapılmaz. Expo şablonundaki test imzası kullanılır. Paket çevrimdışı misafir demosudur. Canlı Firebase ve API bilgileri eklenmez.

Yerel derleme için JDK 17 ve Android SDK ile `npm ci`, `npx expo prebuild --platform android --no-install` ve `node tests/android.cjs` çalıştır. Android klasöründe Windows için `gradlew.bat :app:assembleRelease -PreactNativeArchitectures=arm64-v8a` kullan. APK `android/app/build/outputs/apk/release/` altında oluşur.

Fiziksel Android test telefonuna demoyu kur. ADB erişimini onayla, ekranı açık tut ve kilitsiz bir test profili kullan. Kaydedilmemiş taslakları kapat. `npm run perf:android` yalnızca THAW'ı beş kez durdurup yeniden açar, ardından kısayollar arasında gezinir. `device-report.json` dosyasına Android başlatma sürelerini, medyanı, çizilen ve takılan kare sayılarını ve PSS belleğini kaydeder. Android başlatma süresi tam etkileşime hazır olma süresini ölçmez. Sonuçları aynı cihaz ve koşullarda karşılaştır. Ölçüm dosyası Git dışında tutulur.

## Ürünü tara ve fiyatını karşılaştır

**Link Yapıştır → Kod veya fiyat tara** ile barkod ya da HTTPS bağlantısı içeren QR okut. Kayıtlı bir barkod ürün bulmayı kolaylaştırır. Yeni barkod için ad ve fiyatı sen girersin. Tarayıcıda elle giriş kullanılabilir. **Etiket oku** mobilde fotoğrafı ML Kit ile cihaz üzerinde işler. Okunan fiyatı onaylamadan önce etiketi kontrol et.

Ürün detayından **Fiyat takibi** aç. Aynı ürün, varyant ve para birimi için mağaza adı ve fiyat kaydet. Mağazanın son fiyatı ile önceki gözlemi karşılaştırılır. Son 60 gözlem tutulur. İlk dondurulan tutar değişmez.

- API açıkken Apple, Amazon Türkiye, Hepsiburada ve Trendyol için desteklenen www ürün adreslerini ekleyebilirsin. Mevcut okuyucu sayfadaki ürün verisini kullanır. Resmî fiyat akışı yok. Erişim engeli, dinamik içerik ve varyant farkları nedeniyle fiyatı mağazada doğrula.
- **Fiyatları yenile** tek kontrol yapar. **Fiyat düşüşünü izle** açık ürünleri uygulama ön plandayken saatlik kontrol eder. Yerel uyarılar için bildirim iznini aç. Kapalı uygulamaya sunucu bildirimi gönderilmez.
- Kamera ve biyometri testi için fiziksel cihaz kullan. OCR ve iOS Face ID için yerel derleme gerekir. Android SDK ile `npm run android`, macOS ve Xcode ile `npm run ios` çalıştır. Kurulum sırasında `scripts/prepare.mjs` ML Kit 2.0 Android modülüne Gradle namespace ekler. [Expo biyometri belgeleri](https://docs.expo.dev/versions/v54.0.0/sdk/local-authentication/).

## Gizlilik ve API erişimi

**Profil → Ayarlar** içinde cihaz destekliyorsa biyometrik kilidi aç. Yerel ürün, hedef ve gelir kayıtları AES-256-GCM ile saklanır. Mobil anahtar SecureStore'da, web anahtarı IndexedDB'de tutulur. Eski veriler ilk başarılı okumada taşınır. Tarayıcıda localhost veya HTTPS kullan. Site verilerini silmek yerel anahtarı da kaybettirir. Web anahtarı aynı kaynaktaki çalışan koddan koruma sağlamaz.

**Verilerimi dışa aktar** geçerli kayıtları şifresiz JSON olarak paylaşır. Misafir silme yalnızca yerel misafir kayıtlarını etkiler. Hesap silme mevcut parolayla tekrar doğrular, Firestore kayıtlarını partiler halinde, ardından bu cihazdaki kayıtları ve Firebase Auth hesabını siler. Bu işlemler tek işlemde gerçekleşmez. Bağlantı kesilirse kısmi silme olabilir. Diğer cihazlardaki çevrimdışı kopyalar ve önceden alınan dosyalar ayrıca temizlenmelidir.

- Testte `THAW_FIREBASE_PROJECT_ID` boş bırakılır. Bu mod anonim POST kabul eder. İnternete açma. Canlı kullanım için istemcide `EXPO_PUBLIC_FIREBASE_MODE=live`, HTTPS API ve aynı Firebase projesini yapılandır. Sunucuda `THAW_FIREBASE_PROJECT_ID` değerini ortam değişkeni olarak ayarla. Compose bu değeri .env'den de alır. API imzalı Firebase ID token, proje, yayıncı ve zaman alanlarını denetler. İptal listesi sorgulanmaz. [Firebase doğrulama belgeleri](https://firebase.google.com/docs/auth/admin/verify-id-tokens).
- `THAW_RATE_LIMIT` işlem başına IP bazlı dakikalık POST sınırıdır. Varsayılan 60. Çoklu sunucuda ortak sayaç gerekir.
- Sentry varsayılan olarak kapalı. `EXPO_PUBLIC_SENTRY_DSN` tanımlanırsa hata takibi başlar. Özel anahtarları veya yönetici kimlik bilgilerini istemciye ekleme.

## Geliştirme ve model laboratuvarı

Ürün kuralları ve Zod şemaları `src/domain`, takip akışı `src/application`, depolama ve TanStack Query istemcisi `src/infrastructure`, yeni ekran parçaları `src/presentation` altında. Eski ekranların bir bölümü App.tsx içinde. Katmanlara geçiş kademeli.

- `npm run check` TypeScript, ESLint, Prettier, birim ve bileşen testlerini çalıştırır. Git kökünde `npm ci` Husky kancasını kurar. Git sonradan başlatıldıysa `npm run prepare` çalıştır.
- `npm run storybook` ürün alanını ve düğmeleri açık, koyu ve devre dışı durumlarıyla gösterir. `npm run build-storybook` statik çıktı üretir.
- Türkçe temiz test kurulumunda `maestro test .maestro/scan.yaml` elle barkod girişini sınar. Maestro CLI ve bağlı cihaz gerekir. Kamera görüntüsünü taklit etmez.
- `python -m pip install -r api/requirements.txt -r ml/requirements.txt jupyterlab` ardından `jupyter lab ml/THAW.ipynb` çalıştır. `python api/synthetic.py --count 200 --seed 42` tekrar üretilebilir örnek istek verir.
- Model sürümü, özellik ve değerlendirme kodunun sürümüdür. Her istekte model yeniden eğitilir. Logistic Regression ve Random Forest aynı kronolojik doğrulama kümesinde karşılaştırılır. Brier hatası, doğruluk, kesinlik, duyarlılık, F1, hata matrisi ve permütasyon önemi birlikte değerlendirilir. Model seçimi için kullanılan küme bağımsız test değildir. Defter sentetik veri kullanır.

## Dil, tema ve hesap

**Profil → Ayarlar (dişli) → Görünüm ve dil** bölümünde Türkçe veya İngilizce ve açık veya koyu tema seçebilirsin. Varsayılan görünüm Türkçe ve açıktır. Tercihler cihazda saklanır. Zustand, oturum verisini ve görünüm tercihlerini yönetir.

Firebase yapılandırıldığında **Hesaba bağlan → Parolamı unuttum** ile sıfırlama bağlantısı isteyebilirsin. Oturum açınca profilden **E-postamı doğrula** seçeneğini kullan. Bağlantıyı açtıktan sonra **Doğrulamayı kontrol et** düğmesine dokun. Yerel emülatör gerçek e-posta göndermez. Test bağlantılarını emülatör terminalinde gösterir. Hesap doğrulaması isteğe bağlıdır.

## Rozetler ve finansal analiz

Ana sayfada sağ üstteki profil simgesine dokun. **Rozetlerim** içinde bir rozete dokunarak ilerlemeni görebilirsin. İlk Buz, Soğukkanlı, Buz Dağı, Zaman Ustası ve Hedef Avcısı güncel kayıtlarından hesaplanır. Hedef Avcısı için hedefe ayırdığın gerçek tutar kullanılır. Bir hedefi silmek rozet durumunu değiştirebilir.

**Finansal analiz ve PDF** içinde ay veya yıl seç. Yıllık grafikte bir aya, aylık haritada bir güne dokun. Harcama tutarları yalnızca aldığını işaretlediğin ürünlerdir. Vazgeçtiğin ürünlerin değeri potansiyel tasarruf olarak gösterilir. Aylık limitler profil ayarlarına kaydedilir ve geçmiş aylara da aynı limit uygulanır. Gelir senaryosu ayarlarını değiştirmez. Gider tutarı sabit, birikim hedefi ise senaryodaki gelire orantılıdır.

**PDF raporu oluştur** web tarayıcısında yazdırma penceresini açar. Burada **PDF olarak kaydet** seçilebilir. Telefonda Expo Print ve Expo Sharing kullanılır. PDF yalnızca dönem toplamlarını, kategori dağılımını, grafikleri ve varsa aylık limitleri içerir. Örnek veriler kişisel kayıtlardan ayrıdır ve raporda işaretlenir.

## Kişisel tahmin

Ürün fiyatı dolunca **Süre ve not** seçeneğine dokun. Süre ekranında **Alma nedeni ve tahmin** bölümünü aç. Ardından **Bu üründen vazgeçer miyim?** bölümünü aç. Tahmin için çalışan FastAPI servisi ve en az 40 tamamlanmış, başlangıç zamanı bilinen karar gerekir. Örnek rapordaki kayıtlar kullanılmaz. Bu özellik satın alma kararını tahmin etmeyi dener. Bir kişinin dürtüselliğini ölçmez.

- Yalnızca **Gönder ve hesapla** seçildiğinde `POST /v1/prediction` isteği yapılır. En yeni 300 uygun karar, eskiden yeniye sıralı olarak gönderilir. Kategori, seçilen neden, yerel saat, fiyat ve çalışma süresi aralıkları, varsa gelire oran aralığı ve geçmiş karar sonuçları kullanılır. Ürün adı, bağlantı, not, hesap kimliği, tam fiyat, gelir ve tarihler bu istekte yer almaz. Servis kayıtları veya modeli saklamaz.
- Scikit-learn ile lojistik regresyon ve Random Forest aynı eski kararlarla eğitilir. Son dörtte birlik bölüm ayrı tutulur. Her iki sonuç için eğitim bölümünde en az 8, değerlendirme bölümünde en az 2 örnek gerekir.
- **Modelleri karşılaştır** bölümünde iki modelin Brier skorları ile doğru ve hatalı sınıflandırmalar gösterilir. En düşük skorlu modelin Brier skoru, eğitim verisindeki sabit vazgeçme oranının skorundan 0,01'den fazla düşükse model tüm geçmişle yeniden eğitilir ve yeni ürünün tahmini gösterilir. Aksi halde yüzde verilmez. Yedi günlük bekleme önerisi basit bir arayüz kuralıdır. Bekleme süresinin etkisi modellenmez.
- Açıklamalar için bir seferde tek bir özellik geçmiş değerleriyle değiştirilir. Saatin sinüs ve kosinüs bileşenleri birlikte değiştirilir. İlk tahmin ile bu alternatiflerin ortalaması arasındaki en büyük üç fark yüzde puan cinsinden gösterilir. Bu farklar nedensel değildir ve toplanmaz. Model seçiminde kullanılan son dönem bağımsız bir nihai test kümesi değildir.
- Bu deneysel bir özelliktir. Sentetik testler yazılımın davranışını doğrular. Gerçek kullanıcılardaki doğruluk veya olasılık kalibrasyonu henüz ölçülmedi.

## Neler yapabilirsin?

- Gelir ve mesai bilgilerinle saatlik kazancını hesapla.
- Ürünü 7, 14 veya 30 gün beklet. Akışı denemek için 1 dakika seç.
- Süre sonunda notunu tekrar oku. Üründen vazgeç, aldığını kaydet veya beklemeyi uzat.
- Vazgeçtiğin ürünlerin fiyat toplamını ve çalışma süresi karşılığını takip et. Tutarlar kullanıcının kararlarına dayalı tahminlerdir.

## Nedenler ve hedefler

<p align="center">
 <img src="docs/quick.png" alt="Hızlı ürün ekleme" width="30%">
 <img src="docs/profile-quick.png" alt="Profil" width="30%">
 <img src="docs/awards.png" alt="Rozetler" width="30%">
</p>

1. **Link Yapıştır** veya **Elle ekle** ile başla. **Süre ve not** ekranında altı nedenden birini seçebilir veya seçimi boş bırakabilirsin.
2. **1 dakika · kısa deneme** ile buzun erimesini izle. Son 15 saniyede çatlaklar belirir. Uzun sürelerde bu aşama son 24 saatte başlar. Uygulama kapalıyken de başlangıç ve bitiş zamanları korunur.
3. **Vazgeçtim → Hedefe bağla** ile ürün tutarını tek bir hedefle ilişkilendir. Hedeflerim ekranında tutarı başka bir hedefe taşıyabilir veya bağlantıyı kaldırabilirsin. Bu işlem ürünün karar tarihini değiştirmez.
4. **Profil → Hedeflerim** ekranındaki Hayal kumbarası yalnızca gerçekten ayırdığın tutarları sayar. 20.000 TL hedefin için 10.000 TL ayırdıysan ilerleme %50 olur. 2.400 TL’lik kulaklığı hedefe bağladığında potansiyel tasarruf olarak görünür. **Bu tutarı ayırdım** ile ilerleme %62 olur. Ürüne dokunarak kaydı geri alabilirsin. Birikimi düzenlerken kumbara tutarlarını tekrar ekleme. Uygulama para transferi yapmaz.

## Mobil demo

Ürün eklerken kamera simgesinden bir fotoğraf seç. Küçültülmüş görsel ürünle birlikte saklanır. Beklerken buzu yatay sürükleyerek döndürebilirsin. Vazgeçtiğinde buz parçalanır. Hareketi azalt ayarı parçalanmayı kapatır.

İlk açılışta internet gerekir. Profil → Ayarlar altında çevrimdışı kullanım hazır olduğunda Ana ekrana ekle seçeneğine dokun. Tarayıcı verilerini temizlemek yerel kayıtları ve çevrimdışı dosyaları silebilir. Geri bildirimde alıcıyı sen seçersin. Paylaşım menüsü yoksa metni kopyalayabilirsin.

Statik demo için EXPO_NO_DOTENV=1 ve EXPO_NO_BUNDLE_SPLITTING=1 ortam değişkenleriyle boş bir dizine web çıktısı al. Genel erişime açık dizine yalnızca aşağıdaki son demo çıktısını koy. Ağ bağlantısı gerektiren servisler çevrimdışıyken çalışmaz.

```sh
npx expo export --platform web --output-dir web-export
node scripts/demo.mjs web-export demo-dist
```

İstatistikler ekranı, her satın alma nedeni için vazgeçilen ürün sayısını ve aynı nedenle tamamlanan karar sayısını gösterir. Neden belirtilmeyen kayıtlar yalnızca genel istatistiklere katılır. Sonuçlar geçmiş davranışları özetler.

## İstatistikleri dene

**Atla → Profil → Dürtü Analizi & İstatistikler → Örnek raporu incele** yoluyla kaydolmadan raporu aç. Örnekler hesabına yazılmaz. Kendi kararların varsa rapor doğrudan onları gösterir.

- Son 7, 30 veya 90 günü önceki aynı uzunluktaki dönemle karşılaştır. Bir sütuna dokunarak tarih aralığını, tutarı ve karar sayısını gör.
- Halka, tamamlanan kararların kaçında üründen vazgeçildiğini gösterir. Bekleyen ve silinen ürünler hesaba katılmaz. Kategoriler seçilen ürün simgesine dayanır.
- Tutarlar kuruş cinsinden toplanır. Zaman karşılığı ürünün dondurulduğu andaki saatlik kazanca göre hesaplanır. Dönemler cihazın yerel takvim günlerine göre belirlenir.
- Örnek haftada altı kararın beşinde üründen vazgeçilir. Korunan tutar 4.020 TL, vazgeçme oranı yaklaşık %83 olur.

## Mimari ve test stratejisi

React Native verileri önce cihazda saklar. Firebase etkinse her hesap ayrı Firestore belgeleri kullanır. FastAPI, kayıtları tek geçişte dönemlere ve kategorilere ayırır. API yanıt vermediğinde aynı hesap cihazda yapılır. Python testi aynı kayıtları Node.js ile de işleyip iki raporun bütün alanlarını karşılaştırır.

| Katman | Doğrulanan davranış |
| --- | --- |
| Jest ve React Native Testing Library | Düğme durumu, neden seçimi, hedef formu, rapor dönemleri ve çevrimdışı hesaplama |
| TypeScript | Zaman kilidi, kayıt birleştirme, kuruş hassasiyeti, yerel gün sınırları ve grafik toplamları |
| Python | API sözleşmesi, 29 Şubat, önceki dönem, veri sınırları ve taklit mağaza yanıtları |
| Firebase Emulator Suite | Belge sahibine izin, diğer hesaplara ve oturum açmamış istemcilere ret |
| Playwright | Örnek kayıtların ayrılığı, sütun seçimi, API yanıtı ve bağlantı kesintisi |

## Proje yapısı

| Dosya | Görevi |
| --- | --- |
| `App.tsx`, `src/ui.tsx`, `src/Ice.tsx` | React Native, Expo ve TypeScript ile arayüz ve SVG animasyonları |
| `src/preferences.ts`, `src/english.ts` | Zustand tercihleri, renkler ve İngilizce çeviriler |
| `src/EstimatePanel.tsx`, `src/prediction.ts`, `api/prediction.py` | İsteğe bağlı kişisel tahmin ve zaman sıralı değerlendirme |
| `src/domain.ts` | Süre, karar ve tasarruf hesapları |
| `src/store.ts`, `src/firebase.ts` | AsyncStorage, Firebase Authentication ve Cloud Firestore |
| `src/reminders.ts`, `withShare.js` | Yerel hatırlatmalar ve Android paylaşım menüsü |
| `src/InsightsScreen.tsx`, `src/insights.ts` | Etkileşimli rapor ve çevrimdışı hesaplama |
| `api/main.py`, `api/insights.py` | Python ve FastAPI ile ürün bilgisi ve karar analizi |
| `tests/`, `api/test_main.py` | Hesaplama, veri erişimi ve API testleri |

## Hızlı başlangıç

Proje kökünde aşağıdaki komutlarla web arayüzünü çalıştırabilirsin. İlk deneme için Firebase hesabı veya Python sunucusu gerekmez.

```sh
npm ci
npm run web
```

## Telefonda çalıştırma

Node.js 22 veya 24 ve npm kurulu bir bilgisayarda bu klasörde `npm ci` ve ardından `npm start` çalıştır. Expo SDK 54 ile uyumlu Expo Go veya bir geliştirme derlemesi kullan. Proje varsayılan olarak çevrimdışı başlar. Android Studio, JDK 17, Android SDK 36 ve gerekli yerel araçlarla `npm run android` çalıştırılabilir. iOS derlemesi için macOS ve Xcode gerekir. Web arayüzünü `npm run web` ile deneyebilirsin.

Başlayalım ile gelir ve mesaiyi seç. Saatlik değer dört haftalık ay varsayımıyla net gelirden hesaplanır. Atla seçeneği örnek değerleri kullanır. Elle ekle ile açılan ekranda fiyatı 30000 şeklinde yaz. Süre ve not → Alma nedeni ve tahmin bölümündeki kısa deneme seçeneği bir dakika sonra açılır. Kararı değiştirmek için süreyi uzatabilirsin. Bildirimler Profil → Ayarlar üzerinden cihaz izniyle açılır. En yakın 50 hatırlatma planlanır. Bildirimler web sürümünde yoktur.

## Yerel Firebase ve Python testi

Projede bulunan .firebaserc, firebase.json, firestore.rules ve .env.example dosyaları demo-thaw-mobile adlı yerel proje için hazır. Bu ortamda gerçek kişisel bilgiler veya gerçek parolalar kullanma. Kayıtlar emülatör kapanınca silinebilir.

1. .env.example dosyasını .env adıyla kopyala. Canlı hizmet anahtarları gerekmez.
2. JDK 17 veya üzeri ile proje kökünde `npx firebase-tools@14.17.0 emulators:start --only auth,firestore --project demo-thaw-mobile` çalıştır.
3. Python 3.12 ile ayrı bir terminalde `python -m venv .venv` çalıştır, sanal ortamı etkinleştir. `python -m pip install -r api/requirements.txt` ardından `python -m uvicorn main:app --app-dir api --port 8000` çalıştır.
4. `npm run web` ile aynı bilgisayarda aç. Profil > Hesaba bağlan > Yeni hesap oluştur yoluyla bir test hesabı oluştur. Cihaz ve hesap kayıtları ayrıdır. Oturum açmak cihaz kayıtlarını otomatik olarak yüklemez. Bir kayıt birden çok yerde değişirse güncelleme zamanı daha yeni olan kazanır.
5. USB ile bağlı Android geliştirme cihazında 9099, 8088 ve 8000 portlarını ayrı ayrı `adb reverse tcp:9099 tcp:9099` biçiminde yönlendir. Yerel test sunucularını açık internete bağlama.

## FastAPI'yi Docker ile çalıştırma

Docker Desktop veya Compose v2 ile proje kökünde çalıştır.

```sh
docker compose up --build --wait api
docker compose ps
```

[Sağlık kontrolünü](http://127.0.0.1:8001/health) ve [API belgelerini](http://127.0.0.1:8001/docs) açabilirsin. Web uygulamasını bu servise bağlamak için yerel `.env` dosyasında `EXPO_PUBLIC_API_URL=http://127.0.0.1:8001` ayarla ve Expo'yu `npm run web` ile yeniden başlat. Port doluysa `THAW_PORT` ile başka bir port seç ve API adresini de güncelle. Kapatmak için `docker compose down` çalıştır.

Konteyner yalnızca Python servisini çalıştırır. Expo ve isteğe bağlı Firebase emülatörleri bilgisayarda çalışır. Servis yalnızca yerel makineye açıktır. USB ile Android cihazda denemek için `adb reverse tcp:8001 tcp:8001` kullanabilirsin.

## Python servisinin kapsamı

Yerel sunucu çalışırken [Swagger arayüzü](http://127.0.0.1:8000/docs) üzerinden istek gönderebilirsin.

| Uç nokta | İşlev |
| --- | --- |
| `GET /health` | Servis durumu ve sürüm |
| `POST /v1/insights` | Geçerli ve önceki dönem toplamları, grafik aralıkları, kategori tutarları |
| `POST /product` | Desteklenen mağazada TRY fiyatını ve ürün adını okuyabilirse döndürür |
| `POST /analysis` | Eski istemciler için basit vazgeçme oranı |

Rapor isteği yalnızca tarih, karar, kategori, isteğe bağlı neden kodu, kuruş ve dakika alanlarını taşır. İsim, not, bağlantı, gelir ve hesap kimliği gönderilmez. İki dönemde toplam 5.000 kayıt aşılırsa uygulama veriyi kırpmadan cihazda hesaplar. Örnek rapor her zaman cihazda hesaplanır.

Desteklenen bağlantı yapıştırıldığında mağaza adresi ve ürün yolu yapılandırılan API'ye gider. Sorgu kısmı aktarılmaz. Yalnızca izin listesindeki aynı mağazaya giden sınırlı HTTPS yönlendirmeleri izlenir. Ürün sayfası uygun veri vermiyorsa fiyatı elle gir. Aktif destek listesi api/main.py içinde. Canlı mağazalarla uyumluluk garantisi yoktur. Servis yerel geliştirme içindir. İnternete açmadan önce HTTPS, kimlik doğrulama ve istek sınırları ekle.

## Kontroller

Docker API çalışırken `npm run test:integration` komutu gerçek HTTP üzerinden dönem raporlarını, veri sınırlarını ve sentetik tahmini doğrular. Varsayılan port 8001. Farklı port kullanıyorsan test ortamındaki `THAW_PORT` değerini de ayarla.

`node tests/preferences.cjs` ile tema ve dilin yenileme sonrası korunduğunu denetleyebilirsin. Yalnızca yerel Firebase emülatöründe `THAW_TEST_EMULATOR=1` ayarlanırsa aynı test geçici hesap açar ve emülatörde doğrulama ve parola sıfırlama bağlantıları ister.

`tests/journey.cjs` bir dakikalık gerçek zamanlayıcı ile neden seçimini, erime aşamalarını, hedef bağlantısını, yeniden açıldıktan sonra kaydı ve FastAPI raporunu ayrı bir tarayıcı oturumunda sınar.

Python karşılaştırma testi TypeScript kodunu `tsx` üzerinden çağırır. Önce `npm ci` çalıştır. Firebase komutu kendi emülatörlerini başlatır. Emülatörler zaten çalışıyorsa doğrudan `node tests/firebase.cjs` kullan.

- `npm run typecheck` ile uygulama ve bileşen testlerini sıkı tip denetiminden geçir.
- `npm test` ile birim ve bileşen testlerini birlikte çalıştır. Ayrı çalıştırmak için `npm run test:unit` veya `npm run test:components` kullan.
- `python -m unittest discover -s api`
- `npx firebase-tools@14.17.0 emulators:exec --only auth,firestore --project demo-thaw-mobile "node tests/firebase.cjs"`

Uçtan uca test için yerel Python servisi ve 8081 portunda Expo açık olmalı. `EXPO_PUBLIC_API_URL` değerini `http://127.0.0.1:8000` olarak ayarla.

```sh
npm install --no-save --package-lock=false playwright@1.56.1
npx playwright install chromium
node tests/web.cjs
node tests/preferences.cjs
node tests/finance.cjs
node tests/prediction.cjs
node tests/journey.cjs
```

`.github/workflows/tests.yml` kod gönderiminde ve çekme isteklerinde test ve derleme kontrollerini çalıştırır. Uygulamayı bir sunucuya veya mağazaya yüklemez.

Android paylaşım menüsü için yerel Android derlemesi gerekir. Bu özellik Expo Go içinde çalışmaz. Android ve iOS JavaScript paketleri derlendi. Mobil boyutlu web arayüzü, Firebase emülatörleri ve Python servisi yerelde test edildi. Fiziksel cihazda bildirimler ve paylaşım menüsü henüz doğrulanmadı.

## Akıllı asistan ve kişiselleştirme

- Link Yapıştır ekranı barkod, mağaza kimliği veya benzer başlıkla eşleşen eski ürünleri gösterir. Kontrol kaydı engellemez. Mağazaya yalnızca desteklenen bağlantının alan adı ve yolu iletilir. Uygun mağaza görseli uzaktan yüklenir. Mağazanın sayfaya veya fotoğrafa erişim vermesi gerekir. Fiyat bulunamazsa önceki tarihli değer veya elle giriş korunur.
- Ürün ayrıntısında **Fiyat takibi** üzerinden izlemeyi aç. Uygulama etkin olduğunda aynı mağazanın son fiyatı ile karşılaştırma saatte bir yapılır. Arka planda çalışan bir sunucu zamanlayıcısı yoktur. Demo uygulama içi uyarı verir.
- **Süre ve not → Alma nedeni ve tahmin** bölümünde istek, ihtiyaç ve ruh hâli isteğe bağlıdır. Cihazdaki en yakın komşular algoritması kategoriye, logaritmik fiyat farkına ve belirtilmişse nedene göre en yakın 15 kararı seçer. En az 5 benzer kayıt gerekir. 7, 14 veya 30 günlük gruplarda en az 3 örnekle gözlenen en yüksek vazgeçme oranını önerir. Bu gözlemsel bir öneridir. Kısa demo kararları süre önerisine katılmaz.
- **Profil → Dürtü Analizi & İstatistikler** altında son yedi günde beş karar oluşunca haftalık koç açılır. Zaman dilimleri ürünün ilk dondurulduğu yerel saate göre hesaplanır. Ruh hâli harcamalarında yalnızca satın alınanlar sayılır. Aylık kart işlem tarihlerine göre hesaplanır ve ürün adı içermez. 1080 × 1350 PNG paylaşılır veya indirilir.
- Avatar simgesine dokunarak profil fotoğrafı ve görünen ad değiştirilebilir. Koala ilk dondurmada, kar tavşanı beş kez vazgeçince, kral penguen bir hedef tamamlanınca açılır. **Profil → Ayarlar** içinden temayı ve ana ekranı seç. Tema seçimi açık moda geçer.
- Demo sunucusu için scripts/demo.mjs komutunda çıktı klasörünü client olarak seçip sonuna --shop ekle. scripts/pack.mjs, client dizini ve .openai/hosting.json dosyası bulunan proje kökünü alır. Statik tek HTML sürümünde sunucu işlevleri kapalıdır.

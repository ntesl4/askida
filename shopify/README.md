# Shopify’da Askıda

[English](README.en.md) · [askida.liquid](sections/askida.liquid) · [MIT](../LICENSE)

Online Store 2.0 temaları için [tek dosyayı indir](https://github.com/ntesl4/askida/releases/download/shopify-v1.0.0/askida.liquid). GitHub’daki kaynak kod ZIP’ini tema olarak yüklemeye çalışma.

![Örnek ürün ve temsili fiyatla Askıda vitrini](../preview/shopify.png)

## Kurulum

1. **Online Mağaza → Temalar** altında temayı çoğalt. Kopyada **Kodu düzenle** seçeneğini aç.
2. `sections/askida.liquid` dosyasını oluştur. [Tek dosyanın](sections/askida.liquid) tüm içeriğini yapıştır ve kaydet.
3. Kopya temayı özelleştir. İlgili JSON şablonunda **Bölüm ekle → Askıda** seçeneğini kullan.
4. Her **Ürün / Product** bloğunda bir ürün seç. En fazla 8 bloğu sürükleyerek sırala. Başlık, fiyat veya fiyat aralığı, stok durumu ve bağlantı üründen gelir.

## Görünüm

Fon ve metin renklerini, boyutu ve dikey hizalamayı ayarla. Ahşap veya metal askı seçebilir ya da askıyı gizleyebilirsin.

Ön ve yan fotoğraflar ile dönüş videosu isteğe bağlıdır. Fon otomatik temizlenmez. Şeffaflık için fonu alınmış PNG kullan. Shopify’a sabit kadrajda yandan öne dönüşü gösteren yaklaşık 1 saniyelik küçük bir video yükleyebilirsin. Video yalnızca ürün seçilince oynar. Video zemini opaktır, rengini vitrin fonuyla eşleştir. Ürünü değiştirirken eski özel medyayı temizle.

## Test ve kaldırma

Önizlemede fareyle ürünlerin üzerine gel. Telefonda kaydırıp seçili ürüne dokun. Başlık ve fiyat alanından doğru ürünün açıldığını kontrol et. JavaScript kapalıyken ürün bağlantıları çalışır.

Kaldırırken önce bölümü tüm şablonlardan kaldırıp kaydet. Sonra `sections/askida.liquid` dosyasını sil.

## Geliştirme

Görselde örnek ürünler ve temsili fiyat kullanıldı. Bu sürüm yerelde Dawn içinde Shopify Theme Check ile, örnek ürün verileriyle de Chrome ve WebKit’te sınandı. Yayımlamadan önce kendi temanın kopyasında kontrol et.

Yerel kontroller için `liquid` gem’i (5.14.1) kurulu ortamda depo kökünden `ruby test/shopify.rb` çalıştır.

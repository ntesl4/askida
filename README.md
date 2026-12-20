# Askıda

Ürün fotoğraflarını ve kısa dönüş videolarını tarayıcında bir askıya yerleştir. Fareyle ürünlerin arasında gez, telefonda kaydır veya videoyu sürükleyerek farklı açılardan incele.

**[Canlı demoyu aç](https://ntesl4.github.io/askida/)** · **[Shopify kurulumu](shopify/README.md)** · [English guide](README.en.md) · [Sorun bildir](https://github.com/ntesl4/askida/issues)

[![Askıda vitrini ve ürün yükleme paneli](preview/askida.png)](https://ntesl4.github.io/askida/)

## Shopify

[askida.liquid dosyasını indir](https://github.com/ntesl4/askida/releases/download/shopify-v1.0.0/askida.liquid) ve [temanın bir kopyasına ekle](shopify/README.md). Tema düzenleyicisinde en fazla sekiz ürün seç. Fiyat, stok durumu ve ürün bağlantısı mağazadan gelir. Tarayıcı demosunda yüklediğin görseller mağazaya aktarılmaz.

## Tarayıcı demosunda kendi ürününü dene

1. **Dosya seç** düğmesini kullan veya bir fotoğrafı pencereye sürükle. İlk başarılı yüklemede örneklerin yerini senin ürünlerin alır.
2. Bir ürün seçip adını, boyutunu ve askıdaki konumunu ayarla. Fotoğrafta askı varsa **Ahşap askı ekle** seçeneğini kapatabilirsin.
3. **Vitrini gör** ile düzenleme panelini gizle. Ok tuşlarıyla ürün değiştir. Düzenlemeye dönmek için **Düzenle** düğmesini kullan veya Escape tuşuna bas.

Tek fotoğraf yalnızca çekilen açıyı gösterir. Şeffaf PNG veya düz, zıt renkli fonda çekilmiş ürün fotoğrafı iyi sonuç verir. Fon temizleme, kenarlardan başlayarak benzer renkleri ayırır. Kumaş da silinirse bu ayarı kapat.

Dönüş için sabit kamerayla kaydedilmiş, önden başlayıp ortada yan, sonunda arka görünümü gösteren bir video seç. Oynatıcı 25 kare alır. Videonun açısını sürükleyerek değiştirebilirsin.

| İçerik | Biçimler | Dosya başına sınır |
| --- | --- | --- |
| Fotoğraf | JPG, PNG, WebP | 25 MB ve 50 MP |
| Video | MP4, MOV, WebM | 30 saniye, 100 MB ve 9 MP |

Aynı anda en fazla 8 ürün eklenebilir. Bunların en fazla 2 tanesi video olabilir. Video desteği cihaz ve tarayıcıya bağlıdır. Video açılmazsa H.264 kodlu MP4 dene.

## Gizlilik

Medya tarayıcıda işlenir. Uygulama seçtiğin dosyaları sunucuya göndermez ve koleksiyonunu kalıcı olarak kaydetmez. Sayfayı yenilediğinde veya kapattığında eklediklerin silinir. Demo bağlantısını gönderdiğin kişi örnek koleksiyonla başlar.

## Yerelde çalıştır

Depoyu indirip `docs/index.html` dosyasını aç. Kurulum gerekmez. Yerel sunucu kullanmak için depo kökünde şu komutu çalıştırıp [yerel sayfayı](http://127.0.0.1:8080/) açabilirsin.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory docs
```

Tek dosyalık çevrimdışı kopya üretmek için Node.js ile `node pack.mjs` çalıştır. Çıktı `dist/Askida.html` dosyasıdır. Bu işlem ek paket gerektirmez.

## Kod ve katkı

- `docs/app.js` askı yerleşimini, hareketi ve düzenleyiciyi yönetir.
- `docs/media.js` fotoğraf ve videoyu çözer, arka planı ayırır ve kareleri aynı kadraja getirir.
- `docs/studio.css` masaüstü ve mobil görünümü tanımlar.
- `docs/assets/` bu demo için yapay zekâyla üretilen örnek koleksiyonu içerir.

Bir hata bildirirken tarayıcını, cihazını ve sorunu tekrarlamak için izlediğin adımları ekle. Gerçek müşteri dosyalarını herkese açık sorun kayıtlarına ekleme.

[MIT lisansı](LICENSE)

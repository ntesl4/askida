# Askıda

Arrange your own product photos and turntable videos on an interactive clothing rack. Hover, swipe or use the arrow keys to browse. The demo interface is in Turkish.

**[Open the demo](https://ntesl4.github.io/askida/)** · **[Shopify installation](shopify/README.en.md)** · [Türkçe](README.md) · [Report an issue](https://github.com/ntesl4/askida/issues)

[![Askıda clothing rack and editor](preview/askida.png)](https://ntesl4.github.io/askida/)

## Shopify

[Download askida.liquid](https://github.com/ntesl4/askida/releases/download/shopify-v1.0.0/askida.liquid) and [add it to a duplicate of your theme](shopify/README.en.md). Pick up to eight products in the theme editor. The storefront uses catalog prices, availability and product links. The browser demo and the store have separate media settings.

## Try the browser demo

1. Click **Dosya seç** to choose a file, or drag a photo into the window. Your first successful import replaces the sample rack.
2. Select an item to rename, resize or reposition it. Turn off **Ahşap askı ekle** if the photo already includes a hanger.
3. Click **Vitrini gör** to hide the controls. Click **Düzenle** or press Escape to return.

A single photo shows one view. Start with a transparent PNG or a contrasting, solid background. The optional background tool removes similar colors connected to the edges. If it removes part of the garment, turn off **Görselin fonunu temizle**.

For multiple angles, record a steady clip with the front at the start, the side halfway through and the back at the end. The viewer samples 25 frames. Drag the product to scrub through them.

| Media | Formats | Per-file limits |
| --- | --- | --- |
| Photo | JPG, PNG, WebP | 25 MB and 50 MP |
| Video | MP4, MOV, WebM | 30 seconds, 100 MB and 9 MP |

Up to eight items can be displayed at once, including up to two videos. Codec support varies by browser. Try an H.264 MP4 if a clip fails to load.

## Privacy

The app processes your files in the browser. It does not upload them or save your collection. Reloading or closing the page clears your changes. Anyone you send the demo link to starts with the sample collection.

## Run locally

Open `docs/index.html` in a browser or serve the `docs` folder from the repository root and visit [localhost](http://127.0.0.1:8080/).

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory docs
```

To build a standalone copy, run `node pack.mjs`. It writes `dist/Askida.html` using only Node.js built-ins.

The UI lives in `docs/app.js` and `docs/studio.css`. Media processing lives in `docs/media.js`. The sample clothing images were generated with AI for this demo. When reporting a bug, include your browser, device and steps to reproduce. Please keep private files out of public issues.

[MIT license](LICENSE)

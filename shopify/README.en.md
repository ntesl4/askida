# Askıda for Shopify

[Türkçe](README.md) · [askida.liquid](sections/askida.liquid) · [MIT](../LICENSE)

[Download the section](https://github.com/ntesl4/askida/releases/download/shopify-v1.0.0/askida.liquid) for an Online Store 2.0 theme. Use the single Liquid file. The repository ZIP contains source code and cannot be uploaded as a theme.

![Askıda with sample products and demo pricing](../preview/shopify.png)

## Install

1. Under **Online Store → Themes**, duplicate your theme. Choose **Edit code** on the copy.
2. Create `sections/askida.liquid`, paste the entire [Liquid file](sections/askida.liquid) and save.
3. Customize the copy. In the desired JSON template, choose **Add section → Askıda**.
4. Pick a product per **Ürün / Product** block. Drag to reorder up to 8 blocks. Each product supplies its title, price or price range, stock status and link.

## Appearance

Adjust background and text colors, size and vertical alignment. Choose a wooden or metal hanger, or hide it.

Front and side photos and rotation videos are optional. Backgrounds stay intact. For transparency, use a PNG with the background removed. For video, upload a small one-second clip to Shopify. Keep the camera still as the product turns from side to front. Playback starts only on selection. Match the opaque video background to the rack. Clear custom media when switching products.

## Test and remove

Preview on desktop and hover over products. On mobile, swipe and tap the selected item. Check the product link in the title and price area. Standard product links work with JavaScript disabled.

To uninstall, remove Askıda from all templates and save. Then delete `sections/askida.liquid`.

## Development

The screenshot uses sample products. This version was checked locally with Shopify Theme Check in Dawn and with simulated product data in Chrome and WebKit. Verify the section in a duplicate theme before publishing.

From the repository root, run `ruby test/shopify.rb` with the `liquid` gem (5.14.1) for basic render checks.

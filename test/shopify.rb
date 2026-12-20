# Run with Ruby 3.1+ and the liquid gem. No Shopify account or network needed.
require 'json'
require 'liquid'

# Only the Shopify filters that the open-source Liquid engine doesn't provide.
# URLs are synthetic and all outputs stay in memory.
module ThemeFilters
  def image_url(image, _options)
    image.fetch('src')
  end

  def image_tag(url, options)
    %(<img class="#{options.fetch('class')}" src="#{url}">)
  end

  def video_tag(video, options)
    %(<video src="#{video.fetch('src')}" preload="#{options.fetch('preload')}"></video>)
  end

  def placeholder_svg_tag(_name, css)
    %(<svg class="#{css}"></svg>)
  end

  def money_with_currency(amount)
    format('%.2f USD', amount / 100.0)
  end
end

source = File.read(File.join(__dir__, '../shopify/sections/askida.liquid'))
schema = JSON.parse(source.match(/{% schema %}(.*?){% endschema %}/m)[1])
raise 'Invalid preset' unless schema.fetch('presets').first.fetch('name') == 'Askıda'
raise 'Unexpected product limit' unless schema.fetch('max_blocks') == 8
markup = source.gsub(/{% (stylesheet|javascript|schema) %}.*?{% end\1 %}/m, '')
env = Liquid::Environment.build { |e| e.register_filter(ThemeFilters) }
template = Liquid::Template.parse(markup, environment: env, error_mode: :strict)
defaults = ->(settings) { settings.to_h { |s| [s['id'], s['default']] } }

render = lambda do |rows, lang: 'tr', editor: false, prices: true|
  blocks = rows.each_with_index.map do |row, index|
    { 'id' => index.to_s, 'shopify_attributes' => %(data-block="#{index}"),
      'settings' => defaults.call(schema.fetch('blocks').first.fetch('settings')).merge(row) }
  end
  context = {
    'section' => { 'id' => 'demo', 'blocks' => blocks,
                   'settings' => defaults.call(schema.fetch('settings')).merge('show_price' => prices) },
    'request' => { 'locale' => { 'iso_code' => lang }, 'design_mode' => editor }
  }
  template.render!(context, strict_filters: true)
end

product = { 'url' => '/products/shirt', 'title' => 'Shirt <sale>', 'available' => false,
            'price_min' => 1500, 'price_max' => 2100, 'price_varies' => true,
            'featured_image' => { 'src' => '/shirt.webp', 'aspect_ratio' => 0.8 } }
row = { 'product' => product }
raise 'Empty live section' unless render.call([{}]).strip.empty?
raise 'Missing editor hint' unless render.call([{}], editor: true).include?('bir ürün seçin')
one = render.call([row, {}])
raise 'Empty product not skipped' unless one.scan('class="ak-slot"').length == 1
raise 'Single product has navigation' if one.include?('data-step=')
raise 'Unsafe title' if one.include?('<sale>')
['Shirt &lt;sale&gt;', 'Tükendi', '/shirt.webp', '/products/shirt', '15.00 USD – 21.00 USD'].each do |value|
  raise "Expected #{value}" unless one.include?(value)
end

extra = row.merge('front' => { 'src' => '/cutout.webp' }, 'hanger' => 'none',
                  'video' => { 'preview_image' => { 'src' => '/side.webp' }, 'src' => '/turn.mp4' })
many = render.call(Array.new(8, extra), lang: 'en-US', prices: false)
raise 'Wrong product count' unless many.scan('class="ak-slot"').length == 8
raise 'Unexpected default content' if many.match?(%r{USD|/shirt.webp|class="ak-hook"})
raise 'Missing deferred clips' unless many.scan(/<template>\s*<video [^>]*preload="none"/).length == 8
['/cutout.webp', '/side.webp', 'Sold out', 'Next product', 'data-block="7"'].each do |value|
  raise "Expected #{value}" unless many.include?(value)
end
puts 'Shopify section render checks passed'

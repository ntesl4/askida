// Build a single-file copy with the same UI and behavior as the hosted demo.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const site = new URL('./docs/', import.meta.url);
const read = (path, enc = 'utf8') => readFile(new URL(path, site), enc);
function replaceOnce(content, marker, value) {
  if (content.split(marker).length !== 2) throw Error('Unexpected template structure at ' + marker);
  return content.replace(marker, () => value);
}
let html = (await read('index.html')).replace(/^.*<link rel="preload".*\n/gm, '');
const style = await read('studio.css');
html = replaceOnce(
  html,
  '<link rel="stylesheet" href="studio.css" />',
  '<style>\n' + style + '</style>'
);
for (const name of ['media.js', 'app.js']) {
  let source = await read(name);
  if (name === 'app.js') {
    for (const image of ['assets/collection.png', 'assets/profile.png']) {
      source = replaceOnce(source, image, 'data:image/png;base64,' + (await read(image, 'base64')));
    }
  }
  html = replaceOnce(
    html,
    '<script src="' + name + '"></script>',
    '<script>\n' + source + '</script>'
  );
}
const out = new URL('./dist/', import.meta.url);
await mkdir(out, { recursive: true });
await writeFile(new URL('Askida.html', out), html);
console.log('dist/Askida.html');

// Run from the project root after the Vite build. All files are read from the local build.
import fs from 'node:fs'
const read = (p) => fs.readFileSync('dist/' + p, 'utf8')
function uri(file, type) {
  return (
    'data:' +
    type +
    ';base64,' +
    fs.readFileSync('dist/' + file).toString('base64')
  )
}
let html = read('index.html')
const source = html.match(/<script[^>]*src="\.\/([^"]+\.js)"[^>]*><\/script>/)
const style = html.match(/<link[^>]*href="\.\/([^"]+\.css)"[^>]*>/)
let js = read(source[1])
let css = read(style[1])
for (const f of fs
  .readdirSync('dist/fonts')
  .filter((f) => f.endsWith('.woff2'))) {
  css = css.replaceAll('../fonts/' + f, uri('fonts/' + f, 'font/woff2'))
}
for (const f of fs.readdirSync('dist/scenes')) {
  js = js.replaceAll('./scenes/' + f, uri('scenes/' + f, 'image/webp'))
}
const icon = uri('brand/daynity.svg', 'image/svg+xml')
js = js.replaceAll('./brand/daynity.svg', icon)
if (js.includes('./scenes/') || css.includes('../fonts/'))
  throw Error('Unresolved assets')
html = html
  .replace('./brand/daynity.svg', icon)
  .replace(/<link[^>]*rel="manifest"[^>]*>/i, '')
  .replace(source[0], '')
  .replace(style[0], () => '<style>' + css + '</style>')
const notices = [
  'fonts/dm-sans-OFL.txt',
  'fonts/fraunces-OFL.txt',
  'third-party.txt',
]
  .map(read)
  .join('\n')
html =
  html.replace(
    '</body>',
    () =>
      '<script>' + js.replace(/<\/script/gi, '<\\/script') + '</script></body>',
  ) +
  '\n<!-- ' +
  notices.replaceAll('--', '—') +
  ' -->'
fs.writeFileSync('Daynity-Preview.html', html)

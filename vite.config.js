import fs from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'daynity-offline-shell',
      apply: 'build',
      writeBundle({ dir }) {
        const assets = [
          './',
          './index.html',
          './manifest.webmanifest',
          './brand/daynity.svg',
        ]
        for (const folder of ['assets', 'fonts', 'scenes']) {
          const names = fs
            .readdirSync(dir + '/' + folder)
            .filter((name) => /\.(css|js|woff2|webp)$/.test(name))
          assets.push(...names.map((name) => './' + folder + '/' + name))
        }
        const source = fs.readFileSync('public/sw.js', 'utf8')
        fs.writeFileSync(
          dir + '/sw.js',
          source.replace('/* bundle */ []', JSON.stringify(assets)),
        )
      },
    },
  ],
})

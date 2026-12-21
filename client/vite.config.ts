import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'
// @ts-expect-error - planSummary.mjs is a plain Node module without types
import { printPlanToConsole } from '../scripts/planSummary.mjs'

// Prints the setup profile input, the raw AI plan, and the workspace summary
// to the Vite dev server terminal whenever the client posts to /print-plan.
function printPlanPlugin(): Plugin {
  return {
    name: 'print-plan',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url || !req.url.startsWith('/print-plan')) {
          next()
          return
        }

        let body = ''
        req.on('data', (chunk: string) => {
          body += chunk
        })
        req.on('end', () => {
          try {
            const payload = JSON.parse(body)
            printPlanToConsole(payload)
            res.statusCode = 204
            res.end()
          } catch {
            res.statusCode = 400
            res.end('Invalid JSON')
          }
        })
      })
    },
  }
}

export default defineConfig({
  // The experimental devtools dock renders an auth overlay in this environment.
  devtools: false,
  plugins: [react(), tailwindcss(), printPlanPlugin()],
  server: {
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
})

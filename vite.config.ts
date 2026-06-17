import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { generateCreativePrompt, generateDailyChallenge } from './api/prompt-generator'

function generateApiPlugin(): Plugin {
  return {
    name: 'local-generate-api',
    configureServer(server) {
      server.middlewares.use('/api/generate', async (request, response) => {
        if (request.method !== 'POST') {
          response.statusCode = 405
          response.setHeader('Allow', 'POST')
          response.setHeader('Content-Type', 'application/json')
          response.end(JSON.stringify({ error: 'Method not allowed' }))
          return
        }

        try {
          const prompt = await generateCreativePrompt()
          response.statusCode = 200
          response.setHeader('Content-Type', 'application/json')
          response.end(JSON.stringify({ prompt }))
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Prompt generation failed'
          response.statusCode = 500
          response.setHeader('Content-Type', 'application/json')
          response.end(JSON.stringify({ error: message }))
        }
      })

      server.middlewares.use('/api/challenge', async (request, response) => {
        if (request.method && request.method !== 'GET') {
          response.statusCode = 405
          response.setHeader('Allow', 'GET')
          response.setHeader('Content-Type', 'application/json')
          response.end(JSON.stringify({ error: 'Method not allowed' }))
          return
        }

        try {
          const now = new Date()
          const seed = now.getUTCFullYear() * 10000 + (now.getUTCMonth() + 1) * 100 + now.getUTCDate()
          const challenge = await generateDailyChallenge(seed)
          response.statusCode = 200
          response.setHeader('Content-Type', 'application/json')
          response.end(JSON.stringify({ challenge }))
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Daily challenge generation failed'
          response.statusCode = 500
          response.setHeader('Content-Type', 'application/json')
          response.end(JSON.stringify({ error: message }))
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  process.env.OPENAI_API_KEY = process.env.OPENAI_API_KEY ?? env.OPENAI_API_KEY

  return {
    plugins: [react(), generateApiPlugin()],
    server: {
      port: process.env.PORT ? parseInt(process.env.PORT) : undefined,
      strictPort: !!process.env.PORT,
    },
  }
})

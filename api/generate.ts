import { generateCreativePrompt } from './prompt-generator.js'

type ApiRequest = {
  method?: string
  body?: {
    mode?: string
  }
}

type ApiResponse = {
  status: (code: number) => ApiResponse
  json: (body: unknown) => void
  setHeader: (name: string, value: string) => void
  end: () => void
}

export default async function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST')
    response.status(405).json({ error: 'Method not allowed' })
    return
  }

  try {
    const mode = request.body?.mode === 'kids' ? 'kids' : 'artist'
    const prompt = await generateCreativePrompt(mode)
    response.status(200).json({ prompt })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Prompt generation failed'
    response.status(500).json({ error: message })
  }
}

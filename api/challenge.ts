import { generateDailyChallenge } from './prompt-generator.js'

type ApiRequest = {
  method?: string
}

type ApiResponse = {
  status: (code: number) => ApiResponse
  json: (body: unknown) => void
  setHeader: (name: string, value: string) => void
  end: () => void
}

// A stable numeric seed for the current UTC day (e.g. 20260617).
function utcDaySeed(now: Date): number {
  return now.getUTCFullYear() * 10000 + (now.getUTCMonth() + 1) * 100 + now.getUTCDate()
}

// Seconds remaining until the next UTC midnight, so the edge cache expires
// exactly when a new day's challenge should appear.
function secondsUntilUtcMidnight(now: Date): number {
  const nextMidnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
  return Math.max(60, Math.floor((nextMidnight - now.getTime()) / 1000))
}

export default async function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method && request.method !== 'GET') {
    response.setHeader('Allow', 'GET')
    response.status(405).json({ error: 'Method not allowed' })
    return
  }

  try {
    const now = new Date()
    const challenge = await generateDailyChallenge(utcDaySeed(now))

    // Cache the response at Vercel's edge until UTC midnight so every visitor
    // gets the same challenge for the day, generated at most once per region.
    const maxAge = secondsUntilUtcMidnight(now)
    response.setHeader('Cache-Control', `public, s-maxage=${maxAge}, stale-while-revalidate=86400`)
    response.status(200).json({ challenge })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Daily challenge generation failed'
    response.status(500).json({ error: message })
  }
}

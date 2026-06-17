import OpenAI from 'openai'
import { zodResponseFormat } from 'openai/helpers/zod'
import { z } from 'zod'

declare const process: {
  env: {
    OPENAI_API_KEY?: string
  }
}

export type GeneratedPrompt = {
  genre: string
  genreInfo: string
  object: string
  objectInfo: string
  period: string
  periodInfo: string
}

export type GeneratedChallenge = GeneratedPrompt & {
  twist: string
}

const PromptSchema = z.object({
  genre: z.string(),
  genreInfo: z.string(),
  object: z.string(),
  objectInfo: z.string(),
  period: z.string(),
  periodInfo: z.string(),
})

const ChallengeSchema = PromptSchema.extend({
  twist: z.string(),
})

type PromptMode = 'artist' | 'kids'

const artistSystemPrompt =
  'Generate one concise, inspiring drawing prompt triplet for an artist. Return a simple genre concept, one physical object, and a historical time period. The genre must be a plain category, usually one or two words, such as "adventure", "mystery", "fantasy", "sci-fi", "comedy", "noir", or "video game". Do not add decorative modifiers to the genre, such as "ancient", "gothic", "electric", "rain-soaked", or "cosmic". The three fields must feel like they belong to the same world. The genre must be historically and technologically compatible with the time period unless the prompt explicitly frames the idea as a later artistic reinterpretation. Avoid impossible pairings such as video games in the 1st century. If the genre references modern media, arcade culture, computers, film, punk, cyberpunk, or video games, choose a 20th-century, 2000s, or later-searchable reference period. The object field must always be a concrete, physical, drawable item: a prop, tool, relic, garment, toy, weapon, book, container, instrument, artifact, or piece of technology. Do not return abstract concepts, emotions, states, relationships, or themes in the object field, such as memory, exile, grief, revenge, hope, secrecy, ritual, or wonder. The object should be plausible for the period or clearly reimagined as a physical item. The time period must be a real, searchable historical era, culture, movement, city, or event context with enough specificity for research. Include short educational explanations for each field. For genreInfo, explain what the simple genre means visually and narratively, then include one concrete drawing example. Keep each value vivid but compact. Do not include copyrighted characters, living artists, or offensive content.'

const artistUserPrompt =
  'Create a surprising but drawable combination where a simple genre concept, physical object, and time period reinforce each other. Good example: "video game" + "an axe" + "Early 2000s console era, 2000-2006". Bad example: "Action video game" + "an axe" + "Early 2000s console era, 2000-2006", because the genre is too phrase-like. Also bad: "video game" + "an axe" + "Roman Empire under Augustus, c. 20 CE". Also bad: returning "exile", "memory", "revenge", or "hope" as the object, because those are themes, not physical things. The genre should be a simple concept that suggests tone and visual language. In genreInfo, use this structure: "Meaning: ..." and "Example: ...". The meaning should define the genre in plain artist-friendly terms, including mood, lighting, shapes, character attitude, or story energy. The example should be a specific sketchable scene using the chosen object and period when possible. The object should be useful as a focal prop, clue, artifact, tool, or designed item and should make sense with the period. The time period should include a name plus date or century when possible. In periodInfo, explain why this period fits the genre and include research cues like clothing, architecture, tools, art, maps, symbols, materials, technology, or search terms an artist could look up.'

const kidsSystemPrompt =
  'Generate one concise, cheerful drawing prompt triplet for younger kids. Return a simple friendly genre concept, one concrete physical object, and one simple everyday setting or kid-friendly moment instead of a historical era. The genre must be a plain category, usually one word, such as "animals", "space", "dinosaurs", "magic", "art", "ocean", "robots", "superhero", or "treasure". Do not return long activity phrases like "backyard treasure hunt", "birthday party surprise", or "friendly robot helper". Ideas must be safe, gentle, colorful, easy to draw, and appropriate for preschool or early elementary children. Avoid scary, violent, romantic, tragic, dark, complex, adult, or research-heavy concepts. Do not include copyrighted characters, brands, living artists, weapons, danger, injury, offensive content, or abstract object fields. The object must be a simple drawable thing a young child can recognize, such as a toy, snack, craft supply, animal item, plant, clothing item, or classroom/home object. Include short encouraging explanations for each field.'

const kidsUserPrompt =
  'Create a simple younger-kids drawing idea. The genre should be a simple concept, not a full activity phrase. The object should be a recognizable physical thing that can be drawn with basic shapes. The period field should be a simple setting or moment such as "a sunny playground morning", "a rainy day art class", or "a bedtime blanket fort". In genreInfo, explain the idea in plain kid-friendly artist language and include one specific sketchable example. In objectInfo, say how to make the object the main focus. In periodInfo, suggest simple visual clues like weather, toys, snacks, plants, classroom items, room details, or colors.'

export async function generateCreativePrompt(mode: PromptMode = 'artist', apiKey?: string): Promise<GeneratedPrompt> {
  const resolvedApiKey = apiKey ?? process.env.OPENAI_API_KEY

  if (!resolvedApiKey) {
    throw new Error('OPENAI_API_KEY is not configured')
  }

  const openai = new OpenAI({ apiKey: resolvedApiKey })
  const completion = await openai.chat.completions.parse({
    model: 'gpt-5.5',
    messages: [
      {
        role: 'system',
        content: mode === 'kids' ? kidsSystemPrompt : artistSystemPrompt,
      },
      {
        role: 'user',
        content: mode === 'kids' ? kidsUserPrompt : artistUserPrompt,
      },
    ],
    response_format: zodResponseFormat(PromptSchema, 'drawing_prompt'),
  })

  const prompt = completion.choices[0]?.message.parsed

  if (!prompt) {
    throw new Error('OpenAI did not return a prompt')
  }

  return prompt
}

const challengeSystemPrompt =
  artistSystemPrompt +
  ' This particular prompt is the official "Daily Challenge", so it should feel like a single, memorable, slightly ambitious assignment. Every explanation you write must be specific to the exact genre, object, and period you chose — never generic, never boilerplate, never a sentence that could apply to any other prompt. Additionally, generate a "twist": one short, concrete drawing constraint that makes the challenge more interesting, such as a time limit, a color limit, a technique restriction, a composition rule, or a materials restriction. The twist must be a single actionable instruction an artist can follow (for example "Use only three colors", "Finish it in 20 minutes", "Draw it as one continuous line", or "Render the whole scene as a silhouette"). Keep the twist concise and never generic.'

const challengeUserPrompt =
  artistUserPrompt +
  ' Remember: this is the Daily Challenge of the day, so make the combination feel fresh and worth attempting. In addition to genre, object, and period, return a "twist" field containing exactly one concrete drawing constraint. Vary the type of twist (time, color count, technique, composition, scale, or materials). The twist should complement the chosen genre, object, and period rather than contradict them.'

export async function generateDailyChallenge(seedValue?: number, apiKey?: string): Promise<GeneratedChallenge> {
  const resolvedApiKey = apiKey ?? process.env.OPENAI_API_KEY

  if (!resolvedApiKey) {
    throw new Error('OPENAI_API_KEY is not configured')
  }

  const openai = new OpenAI({ apiKey: resolvedApiKey })
  const completion = await openai.chat.completions.parse({
    model: 'gpt-5.5',
    seed: seedValue,
    messages: [
      { role: 'system', content: challengeSystemPrompt },
      { role: 'user', content: challengeUserPrompt },
    ],
    response_format: zodResponseFormat(ChallengeSchema, 'daily_challenge'),
  })

  const challenge = completion.choices[0]?.message.parsed

  if (!challenge) {
    throw new Error('OpenAI did not return a daily challenge')
  }

  return challenge
}

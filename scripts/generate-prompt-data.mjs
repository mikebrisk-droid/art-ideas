#!/usr/bin/env node
// Run: OPENAI_API_KEY=sk-... node scripts/generate-prompt-data.mjs

import OpenAI from 'openai'
import { writeFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))

if (!process.env.OPENAI_API_KEY) {
  console.error('OPENAI_API_KEY environment variable is required')
  process.exit(1)
}

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

async function ask(prompt) {
  const res = await client.chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
    temperature: 0.95,
  })
  return JSON.parse(res.choices[0].message.content)
}

// ─── EXISTING DATA (used in prompts to prevent duplicates) ────────────────────

const EXISTING_KIDS_GENRES = [
  'animals','art','birthday','camping','dinosaurs','dress-up','fairy tale','food',
  'friendship','garden','jungle','magic','mystery','ocean','parade','playground',
  'robots','space','superhero','treasure',
]

const EXISTING_KIDS_OBJECTS = [
  'a balloon','a beach bucket','a birthday cupcake','a box of crayons','a butterfly net',
  'a cardboard crown','a chalk drawing','a colorful kite','a cookie jar','a cozy blanket',
  'a dinosaur toy','a flower pot','a friendship bracelet','a funny hat','a giant lollipop',
  'a glow-in-the-dark star','a jar of buttons','a jump rope','a lunchbox','a magic marker',
  'a paper boat','a paper crown','a puppet','a rainbow umbrella','a red wagon',
  'a rubber duck','a sandcastle mold','a soap bubble wand','a sticker sheet','a stuffed bear',
  'a tiny treasure chest','a toy camera','a toy rocket','a toy train','a wooden block',
]

const EXISTING_KIDS_PERIODS = [
  'a sunny playground morning','a rainy day art class','a bedtime blanket fort',
  'a backyard picnic afternoon','a school field trip day','a summer sidewalk chalk day',
  'a snowy morning indoors','a library story hour','a preschool music circle',
  'a treehouse playdate','a beach vacation day','a birthday party afternoon',
  'a garden after spring rain','a pretend space mission','a cozy kitchen baking day',
  'a neighborhood costume parade','a camping night with flashlights','a quiet morning at home',
]

const EXISTING_ARTIST_OBJECTS = [
  'a baseball','a bent spoon','a bicycle bell','a birdcage','a blank theater ticket',
  'a brass astrolabe','a brass diving helmet','a broken compass','a broken crown',
  'a broken pocket watch','a broom','a candle stub','a cassette tape','a ceremonial mask',
  'a chess knight','a clay cup','a clay tablet','a clock key','a coin purse',
  'a compass rose','a cracked bell','a cracked mirror','a cricket bat','a crystal radio',
  'a deck of cards','a door knocker','a dried flower','a feather quill','a field journal',
  'a fishing lure','a folding fan','a fossil shell','a fountain pen','a glass bottle',
  'a glass greenhouse key','a gold button','a grocery receipt','a hand mirror',
  'a hand-sewn flag','a handwritten recipe','a horseshoe','a hotel room key','a houseplant',
  'a jar of buttons','a lantern','a leather glove','a library card','a lock of hair',
  'a magnifying glass','a map stitched onto fabric','a marble','a matchbox',
  'a mechanical bird','a milk bottle','a moonlit lantern','a music box',
  'a newspaper clipping','a painted egg','a paper airplane','a paper crown',
  'a paper lantern','a pencil sharpener','a porcelain automaton bird','a prayer bead',
  'a pressed leaf','a radio dial','a red scarf','a rusted padlock','a sailor\'s knot',
  'a school lunch tray','a sea glass shard','a sealed envelope','a silver spoon',
  'a single boot','a snow globe','a spool of thread','a stone chessboard',
  'a sword hidden inside an umbrella','a tarnished medal','a tea cup','a theater mask',
  'a tin lunchbox','a toy rocket','a train ticket','a traveling painter\'s trunk',
  'a violin case','a wax seal','a weather vane','a weathered field journal',
  'a wooden comb','a wooden spoon','a worn baseball glove','an anchor','an apple core',
  'an arrowhead','an eclipse chart','an egg timer','an empty bird nest',
  'an enchanted tea set','an hourglass','an old camera','an opera glass','an umbrella rib',
  'a weathered backpack','a locked diary','a silver locket','a coded letter',
  'a brass keyring','a pocket knife','a ceramic tile','a woven basket','a carved idol',
  'a bronze dagger','a factory punch card','a coal shovel','a mixtape',
  'a polaroid photograph','a signal beacon','a space helmet','a circuit board',
  'an axe','a baseball bat','a cartridge','a controller','a cracked health potion',
  'a dungeon key','a glowing sword','a memory card','a pixel heart','a power-up mushroom',
  'a rhythm game note','a save point crystal','a skateboard','a worn strategy guide',
]

const EXISTING_ARTIST_PERIODS = [
  'Neolithic Anatolia, c. 7500 BCE','Sumerian city-states, c. 3000 BCE',
  'Old Kingdom Egypt, c. 2600 BCE','Indus Valley Civilization, c. 2500 BCE',
  'Minoan Crete, c. 1700 BCE','Shang dynasty China, c. 1200 BCE',
  'New Kingdom Egypt, c. 1300 BCE','Mycenaean Greece, c. 1250 BCE',
  'Olmec civilization, c. 900 BCE','Neo-Assyrian Empire, c. 700 BCE',
  'Achaemenid Persia, c. 500 BCE','Classical Athens, c. 450 BCE',
  'Maurya Empire India, c. 250 BCE','Ptolemaic Egypt, c. 200 BCE',
  'Han dynasty China, 1st century BCE','Roman Republic, 1st century BCE',
  'Roman Empire under Augustus, c. 20 CE','Kushan Empire, 2nd century CE',
  'Moche culture Peru, c. 300 CE','Gupta Empire India, 5th century',
  'Byzantine Empire under Justinian, 6th century','Tang dynasty China, 8th century',
  'Abbasid Baghdad, 9th century','Maya Classic Period, 8th century',
  'Viking Age Scandinavia, 10th century','Fatimid Cairo, 10th century',
  'Heian Japan, 11th century','Chola Empire South India, 11th century',
  'Norman England, 11th century','Angkor Empire, 12th century',
  'Song dynasty China, 12th century','Medieval Europe, 13th century',
  'Mali Empire under Mansa Musa, 14th century','Yuan dynasty China, 14th century',
  'Inca Empire, 15th century','Italian Renaissance Florence, late 1400s',
  'Aztec Empire, early 1500s','Tudor England, 16th century',
  'Safavid Persia, 16th century','Mughal India under Akbar, late 1500s',
  'Elizabethan England, 1590s','Dutch Golden Age, 17th century',
  'Edo Japan, 17th century','Qing dynasty China under Kangxi, 17th century',
  'Baroque Rome, 17th century','Ottoman Istanbul, 17th century',
  'Versailles under Louis XIV, late 1600s','Rococo France, mid-1700s',
  'American Revolutionary era, 1770s','French Revolution, 1790s',
  'Regency Britain, 1810s','Edo Japan, 18th century',
  'Napoleonic Europe, early 1800s','Industrial Revolution Britain, 1840s',
  'California Gold Rush, 1849','Victorian London, 1880s',
  'Meiji Japan, 1890s','Belle Epoque Paris, 1890s',
  'Edwardian Britain, 1900s','Mexican Revolution, 1910s',
  'Harlem Renaissance, 1920s','Bauhaus Germany, 1920s',
  'Art Deco New York, 1930s','Dust Bowl United States, 1930s',
  'World War II home front, 1940s','Postwar Paris, late 1940s',
  'Space Race era, 1960s','Civil Rights Movement America, 1960s',
  'Swinging London, 1960s','Post-independence Ghana, 1960s',
  'Tokyo economic boom, 1970s','New York punk scene, 1970s',
  'Early personal computer era, 1980s','Memphis design movement, 1980s',
  'Fall of the Berlin Wall era, 1989','Early internet era, 1990s',
  'Golden age arcade era, early 1980s','16-bit console era, early 1990s',
  'Early 3D console era, late 1990s','Y2K design era, 1999-2002',
  'Early 2000s console era, 2000-2006','Flash game web era, 2000s',
  'Digital camera and MP3 player era, 2000s',
]

// ─── PROMPTS ──────────────────────────────────────────────────────────────────

const kidsGenrePrompt = `
Generate 90 new theme categories for a kids drawing idea app targeting ages 4–8.
Rules:
- Each item is 1–3 words, friendly, and appropriate for preschool/early elementary.
- Assign each item to exactly one pack from: "friendly animals", "make believe", "art table", "little mysteries"
  - "friendly animals": nature, animals, pets, gardens, weather
  - "make believe": fantasy, pretend play, superheroes, sci-fi, adventure, dress-up
  - "art table": crafts, food, music, movement, everyday activities, celebrations
  - "little mysteries": surprises, quests, discoveries, holidays, problem-solving
- Do NOT include any of these already-existing items: ${EXISTING_KIDS_GENRES.join(', ')}
- Avoid: violence, scary things, adult topics, complex ideas, brand names.

Return JSON: { "items": [{ "value": "pirates", "pack": "make believe" }, ...] }
`.trim()

const kidsObjectPrompt = `
Generate 100 simple physical objects for a kids drawing app (ages 4–8).
Rules:
- Format each as "a [object]" — e.g. "a toy drum", "a pinwheel", "a starfish".
- Objects should be things a young child can recognize and draw with basic shapes.
- Categories to draw from: toys, craft supplies, food items, outdoor/nature items, animals/pets, simple household items, art supplies, clothing, musical instruments, sports equipment.
- Assign each to exactly one pack: "friendly animals", "make believe", "art table", "little mysteries"
- Do NOT include any of these already-existing items: ${EXISTING_KIDS_OBJECTS.join(', ')}
- Avoid: weapons, scary objects, complex machinery, abstract concepts, brand names.

Return JSON: { "items": [{ "value": "a toy drum", "pack": "art table" }, ...] }
`.trim()

const kidsPeriodPrompt = `
Generate 90 simple, cozy settings or moments for a kids drawing app (ages 4–8).
Rules:
- Each is a short phrase like "a sunny playground morning", "a rainy day art class".
- Settings should feel friendly, simple, and easy for young kids to visualize.
- Assign each to exactly one pack: "friendly animals", "make believe", "art table", "little mysteries"
- Do NOT include any of these already-existing items: ${EXISTING_KIDS_PERIODS.join(', ')}
- Avoid: anything dark, scary, adult, or requiring complex background knowledge.

Return JSON: { "items": [{ "value": "a morning in the garden", "pack": "friendly animals" }, ...] }
`.trim()

const artistObjectPrompt = `
Generate 120 evocative physical objects suitable as focal props in historical artwork drawings.
Rules:
- Format each as "a [object]" or "an [object]" — e.g. "a bronze helmet", "a silk scroll".
- Objects should be: tools, artifacts, instruments, clothing items, containers, weapons, books, technology, food vessels, religious items, navigation tools, scientific instruments, toys, textiles.
- Assign each item to one or more eras: "ancient" (prehistory–300 CE), "medieval" (300–1400), "early-modern" (1400–1800), "industrial" (1800–1920), "modern" (1920–1990), "digital" (1990+), "game" (gaming/sci-fi themed)
- Do NOT include any of these already-existing items: ${EXISTING_ARTIST_OBJECTS.join(', ')}
- Objects must be concrete, physical, and drawable. No abstract concepts.

Return JSON: { "items": [{ "value": "a bronze helmet", "eras": ["ancient", "medieval"] }, ...] }
`.trim()

const artistPeriodPrompt = `
Generate 70 specific historical time periods, cultures, movements, or eras for an artist reference app.
Rules:
- Format: "Culture/Place/Event, date" — e.g. "Ming Dynasty China, 15th century", "Weimar Republic Germany, 1920s"
- Must be real, searchable historical eras with enough specificity for visual research (clothing, tools, architecture).
- Assign each to one era bucket: "ancient" (prehistory–300 CE), "medieval" (300–1400), "renaissance-revolution" (1400–1800), "nineteenth" (1800–1900), "twentieth" (1900–1990), "digital" (1990+)
- Do NOT include any of these already-existing periods: ${EXISTING_ARTIST_PERIODS.join(', ')}
- Good examples: "Joseon Korea, 18th century", "Ptolemaic Egypt under Cleopatra, 1st century BCE"
- Spread across global cultures — include Africa, South/Southeast Asia, Americas, Oceania, not just Europe.

Return JSON: { "items": [{ "value": "Ming Dynasty China, 15th century", "era": "medieval" }, ...] }
`.trim()

// ─── MAIN ─────────────────────────────────────────────────────────────────────

console.log('Generating prompt data in parallel...')

const [kidsGenreData, kidsObjectData, kidsPeriodData, artistObjectData, artistPeriodData] = await Promise.all([
  ask(kidsGenrePrompt).then(d => { console.log(`✓ kids genres: ${d.items?.length ?? 0}`); return d }),
  ask(kidsObjectPrompt).then(d => { console.log(`✓ kids objects: ${d.items?.length ?? 0}`); return d }),
  ask(kidsPeriodPrompt).then(d => { console.log(`✓ kids periods: ${d.items?.length ?? 0}`); return d }),
  ask(artistObjectPrompt).then(d => { console.log(`✓ artist objects: ${d.items?.length ?? 0}`); return d }),
  ask(artistPeriodPrompt).then(d => { console.log(`✓ artist periods: ${d.items?.length ?? 0}`); return d }),
])

// ─── MERGE & DEDUPLICATE ──────────────────────────────────────────────────────

function dedup(existing, newItems) {
  const existingSet = new Set(existing.map(s => s.toLowerCase().trim()))
  return newItems.filter(item => !existingSet.has(item.value.toLowerCase().trim()))
}

const newKidsGenres = dedup(EXISTING_KIDS_GENRES, kidsGenreData.items ?? [])
const newKidsObjects = dedup(EXISTING_KIDS_OBJECTS, kidsObjectData.items ?? [])
const newKidsPeriods = dedup(EXISTING_KIDS_PERIODS, kidsPeriodData.items ?? [])
const newArtistObjects = dedup(EXISTING_ARTIST_OBJECTS, artistObjectData.items ?? [])
const newArtistPeriods = dedup(EXISTING_ARTIST_PERIODS, artistPeriodData.items ?? [])

// ─── BUILD PACK ADDITIONS ─────────────────────────────────────────────────────

const kidsPacks = {
  'friendly animals': { genres: [], objects: [], periods: [] },
  'make believe':     { genres: [], objects: [], periods: [] },
  'art table':        { genres: [], objects: [], periods: [] },
  'little mysteries': { genres: [], objects: [], periods: [] },
}

for (const item of newKidsGenres) {
  if (kidsPacks[item.pack]) kidsPacks[item.pack].genres.push(item.value)
}
for (const item of newKidsObjects) {
  if (kidsPacks[item.pack]) kidsPacks[item.pack].objects.push(item.value)
}
for (const item of newKidsPeriods) {
  if (kidsPacks[item.pack]) kidsPacks[item.pack].periods.push(item.value)
}

const artistObjects = {
  ancient:       [],
  medieval:      [],
  'early-modern':[],
  industrial:    [],
  modern:        [],
  digital:       [],
  game:          [],
}

for (const item of newArtistObjects) {
  for (const era of (item.eras ?? [])) {
    if (artistObjects[era]) artistObjects[era].push(item.value)
  }
}

const artistPeriods = {
  ancient:                [],
  medieval:               [],
  'renaissance-revolution':[],
  nineteenth:             [],
  twentieth:              [],
  digital:                [],
}

for (const item of newArtistPeriods) {
  if (artistPeriods[item.era]) artistPeriods[item.era].push(item.value)
}

// ─── BUILD OUTPUT ─────────────────────────────────────────────────────────────

function arr(items) {
  return `[\n${items.map(s => `  '${s.replace(/'/g, "\\'")}'`).join(',\n')},\n]`
}

const allKidsGenres = [...EXISTING_KIDS_GENRES, ...newKidsGenres.map(i => i.value)]
const allKidsObjects = [...EXISTING_KIDS_OBJECTS, ...newKidsObjects.map(i => i.value)]
const allKidsPeriods = [...EXISTING_KIDS_PERIODS, ...newKidsPeriods.map(i => i.value)]

// Artist objects — merge into era buckets
const ancientObjects = [
  'an axe','an arrowhead','a bronze mirror','a bronze dagger','a carved idol','a clay cup',
  'a clay tablet','a ceremonial mask','a broken crown','a prayer bead','a fossil shell',
  'a hand-sewn flag','a lantern','a ritual drum','a stone chessboard','a weather vane','a woven basket',
  ...artistObjects['ancient'],
]
const earlyModernObjects = [
  'a feather quill','a wax seal','a broken compass','a folding fan','a hand mirror',
  'a map stitched onto fabric','an opera glass','a theater mask','a violin case',
  'a tarnished medal','a locked diary','a silver locket','a coded letter',
  ...artistObjects['medieval'],
  ...artistObjects['early-modern'],
]
const industrialObjects = [
  'a brass diving helmet','a broken pocket watch','a bicycle bell','a train ticket',
  'a fountain pen','a matchbox','a newspaper clipping','a tin lunchbox','an old camera',
  'a magnifying glass','a factory punch card','a coal shovel',
  ...artistObjects['industrial'],
]
const modernObjects = [
  'a baseball','a worn baseball glove','a cassette tape','a crystal radio',
  'a grocery receipt','a hotel room key','a library card','a milk bottle',
  'a paper airplane','a pencil sharpener','a radio dial','a toy rocket','an egg timer',
  'a mixtape','a polaroid photograph',
  ...artistObjects['modern'],
]
const gameObjects = [
  'an axe','a baseball bat','a cartridge','a cassette tape','a controller',
  'a cracked health potion','a dungeon key','a glowing sword','a memory card',
  'a pixel heart','a power-up mushroom','a rhythm game note','a save point crystal',
  'a skateboard','a toy rocket','a worn strategy guide',
  ...artistObjects['game'],
  ...artistObjects['digital'],
]
const sciFiObjects = [
  'a crystal radio','a mechanical bird','a porcelain automaton bird','a radio dial',
  'a toy rocket','an eclipse chart','an old camera','a sealed envelope','a glass bottle',
  'a signal beacon','a space helmet','a circuit board',
  ...artistObjects['digital'],
]

// Artist periods — merge into era buckets
const ancientPeriods = [
  'Neolithic Anatolia, c. 7500 BCE','Sumerian city-states, c. 3000 BCE',
  'Old Kingdom Egypt, c. 2600 BCE','Indus Valley Civilization, c. 2500 BCE',
  'Minoan Crete, c. 1700 BCE','Shang dynasty China, c. 1200 BCE',
  'New Kingdom Egypt, c. 1300 BCE','Mycenaean Greece, c. 1250 BCE',
  'Olmec civilization, c. 900 BCE','Neo-Assyrian Empire, c. 700 BCE',
  'Achaemenid Persia, c. 500 BCE','Classical Athens, c. 450 BCE',
  'Maurya Empire India, c. 250 BCE','Ptolemaic Egypt, c. 200 BCE',
  'Han dynasty China, 1st century BCE','Roman Republic, 1st century BCE',
  'Roman Empire under Augustus, c. 20 CE','Kushan Empire, 2nd century CE',
  'Moche culture Peru, c. 300 CE',
  ...artistPeriods['ancient'],
]
const medievalPeriods = [
  'Gupta Empire India, 5th century','Byzantine Empire under Justinian, 6th century',
  'Tang dynasty China, 8th century','Abbasid Baghdad, 9th century',
  'Maya Classic Period, 8th century','Viking Age Scandinavia, 10th century',
  'Fatimid Cairo, 10th century','Heian Japan, 11th century',
  'Chola Empire South India, 11th century','Norman England, 11th century',
  'Angkor Empire, 12th century','Song dynasty China, 12th century',
  'Medieval Europe, 13th century','Mali Empire under Mansa Musa, 14th century',
  'Yuan dynasty China, 14th century','Inca Empire, 15th century',
  ...artistPeriods['medieval'],
]
const renaissanceToRevolutionPeriods = [
  'Italian Renaissance Florence, late 1400s','Aztec Empire, early 1500s',
  'Tudor England, 16th century','Safavid Persia, 16th century',
  'Mughal India under Akbar, late 1500s','Elizabethan England, 1590s',
  'Dutch Golden Age, 17th century','Edo Japan, 17th century',
  'Qing dynasty China under Kangxi, 17th century','Baroque Rome, 17th century',
  'Ottoman Istanbul, 17th century','Versailles under Louis XIV, late 1600s',
  'Rococo France, mid-1700s','American Revolutionary era, 1770s',
  'French Revolution, 1790s',
  ...artistPeriods['renaissance-revolution'],
]
const nineteenthCenturyPeriods = [
  'Regency Britain, 1810s','Edo Japan, 18th century','Napoleonic Europe, early 1800s',
  'Industrial Revolution Britain, 1840s','California Gold Rush, 1849',
  'Victorian London, 1880s','Meiji Japan, 1890s','Belle Epoque Paris, 1890s',
  ...artistPeriods['nineteenth'],
]
const twentiethCenturyPeriods = [
  'Edwardian Britain, 1900s','Mexican Revolution, 1910s','Harlem Renaissance, 1920s',
  'Bauhaus Germany, 1920s','Art Deco New York, 1930s','Dust Bowl United States, 1930s',
  'World War II home front, 1940s','Postwar Paris, late 1940s',
  'Space Race era, 1960s','Civil Rights Movement America, 1960s',
  'Swinging London, 1960s','Post-independence Ghana, 1960s',
  'Tokyo economic boom, 1970s','New York punk scene, 1970s',
  'Early personal computer era, 1980s','Memphis design movement, 1980s',
  'Fall of the Berlin Wall era, 1989','Early internet era, 1990s',
  ...artistPeriods['twentieth'],
]
const digitalPeriods = [
  'Golden age arcade era, early 1980s','16-bit console era, early 1990s',
  'Early 3D console era, late 1990s','Y2K design era, 1999-2002',
  'Early 2000s console era, 2000-2006','Flash game web era, 2000s',
  'Digital camera and MP3 player era, 2000s',
  ...artistPeriods['digital'],
]

// Kids packs — merge new items into existing packs
const kidsPacksExisting = {
  'friendly animals': {
    genres: ['animals', 'friendship', 'jungle', 'ocean'],
    objects: ['a butterfly net', 'a cozy blanket', 'a flower pot', 'a rubber duck', 'a stuffed bear', 'a toy camera'],
    periods: ['a backyard picnic afternoon', 'a garden after spring rain', 'a beach vacation day', 'a library story hour'],
  },
  'make believe': {
    genres: ['dress-up', 'fairy tale', 'robots', 'space', 'superhero'],
    objects: ['a cardboard crown', 'a colorful kite', 'a funny hat', 'a glow-in-the-dark star', 'a magic marker', 'a toy rocket'],
    periods: ['a bedtime blanket fort', 'a pretend space mission', 'a neighborhood costume parade', 'a treehouse playdate'],
  },
  'art table': {
    genres: ['art', 'food', 'magic', 'parade', 'playground'],
    objects: ['a box of crayons', 'a chalk drawing', 'a giant lollipop', 'a paper boat', 'a rainbow umbrella', 'a sticker sheet'],
    periods: ['a rainy day art class', 'a summer sidewalk chalk day', 'a preschool music circle', 'a cozy kitchen baking day'],
  },
  'little mysteries': {
    genres: ['birthday', 'dinosaurs', 'mystery', 'treasure'],
    objects: ['a birthday cupcake', 'a cookie jar', 'a dinosaur toy', 'a lunchbox', 'a tiny treasure chest', 'a wooden block'],
    periods: ['a sunny playground morning', 'a birthday party afternoon', 'a school field trip day', 'a quiet morning at home'],
  },
}

for (const [packName, additions] of Object.entries(kidsPacks)) {
  kidsPacksExisting[packName].genres.push(...additions.genres)
  kidsPacksExisting[packName].objects.push(...additions.objects)
  kidsPacksExisting[packName].periods.push(...additions.periods)
}

function packArr(items) {
  return `[\n${items.map(s => `      '${s.replace(/'/g, "\\'")}'`).join(',\n')},\n    ]`
}

const baseObjectsAll = [
  'a baseball','a bent spoon','a bicycle bell','a birdcage','a blank theater ticket',
  'a brass astrolabe','a brass diving helmet','a broken compass','a broken crown',
  'a broken pocket watch','a broom','a candle stub','a cassette tape','a ceremonial mask',
  'a chess knight','a clay cup','a clay tablet','a clock key','a coin purse',
  'a compass rose','a cracked bell','a cracked mirror','a cricket bat','a crystal radio',
  'a deck of cards','a door knocker','a dried flower','a feather quill','a field journal',
  'a fishing lure','a folding fan','a fossil shell','a fountain pen','a glass bottle',
  'a glass greenhouse key','a gold button','a grocery receipt','a hand mirror',
  'a hand-sewn flag','a handwritten recipe','a horseshoe','a hotel room key','a houseplant',
  'a jar of buttons','a lantern','a leather glove','a library card','a lock of hair',
  'a magnifying glass','a map stitched onto fabric','a marble','a matchbox',
  'a mechanical bird','a milk bottle','a moonlit lantern','a music box',
  'a newspaper clipping','a painted egg','a paper airplane','a paper crown',
  'a paper lantern','a pencil sharpener','a porcelain automaton bird','a prayer bead',
  'a pressed leaf','a radio dial','a red scarf','a rusted padlock','a sailor\'s knot',
  'a school lunch tray','a sea glass shard','a sealed envelope','a silver spoon',
  'a single boot','a snow globe','a spool of thread','a stone chessboard',
  'a sword hidden inside an umbrella','a tarnished medal','a tea cup','a theater mask',
  'a tin lunchbox','a toy rocket','a train ticket','a traveling painter\'s trunk',
  'a violin case','a wax seal','a weather vane','a weathered field journal',
  'a wooden comb','a wooden spoon','a worn baseball glove','an anchor','an apple core',
  'an arrowhead','an eclipse chart','an egg timer','an empty bird nest',
  'an enchanted tea set','an hourglass','an old camera','an opera glass','an umbrella rib',
  'a weathered backpack','a locked diary','a silver locket','a coded letter',
  'a brass keyring','a pocket knife','a ceramic tile','a woven basket','a carved idol',
  'a bronze dagger','a factory punch card','a coal shovel','a mixtape',
  'a polaroid photograph','a signal beacon','a space helmet','a circuit board',
  ...newArtistObjects.map(i => i.value),
]

// ─── WRITE FILE ───────────────────────────────────────────────────────────────

const output = `export const genreForms = [
  'adventure',
  'allegory',
  'comedy',
  'detective story',
  'drama',
  'epic',
  'fable',
  'fantasy',
  'folk tale',
  'ghost story',
  'heist',
  'horror',
  'legend',
  'mystery',
  'noir',
  'quest',
  'romance',
  'satire',
  'sci-fi',
  'slice of life',
  'tragedy',
  'travelogue',
]

const modernMediaGenres = [
  'arcade',
  'boss battle',
  'cyberpunk',
  'fighting game',
  'platformer',
  'rhythm game',
  'skate game',
  'stealth',
  'video game',
]

export const genres = [...genreForms, ...modernMediaGenres]

const baseObjects = ${arr(baseObjectsAll)}

const objectQualities = [
  'a cracked',
  'a ceremonial',
  'a child\\'s',
  'a forgotten',
  'a glass',
  'a handmade',
  'a hidden',
  'a miniature',
  'a painted',
  'a rain-soaked',
  'a red',
  'a rusted',
  'a sealed',
  'a silver',
  'a tiny',
  'a worn',
]

const objectNouns = [
  'baseball',
  'basket',
  'bell',
  'book',
  'bottle',
  'box',
  'brush',
  'button',
  'camera',
  'candle',
  'chair',
  'coin',
  'comb',
  'cup',
  'dice',
  'door',
  'drum',
  'egg',
  'fan',
  'flag',
  'flower',
  'glove',
  'hat',
  'key',
  'knife',
  'lamp',
  'letter',
  'mask',
  'mirror',
  'needle',
  'notebook',
  'oar',
  'paint tube',
  'pencil',
  'photograph',
  'plate',
  'ring',
  'rope',
  'shoe',
  'spoon',
  'stone',
  'ticket',
  'toy',
  'trunk',
  'umbrella',
  'vase',
  'watch',
  'whistle',
]

export const objects = [...baseObjects, ...objectQualities.flatMap((quality) => objectNouns.map((noun) => \`\${quality} \${noun}\`))]

const ancientPeriods = ${arr(ancientPeriods)}

const medievalPeriods = ${arr(medievalPeriods)}

const renaissanceToRevolutionPeriods = ${arr(renaissanceToRevolutionPeriods)}

const nineteenthCenturyPeriods = ${arr(nineteenthCenturyPeriods)}

const twentiethCenturyPeriods = ${arr(twentiethCenturyPeriods)}

const digitalPeriods = ${arr(digitalPeriods)}

export const periods = [
  ...ancientPeriods,
  ...medievalPeriods,
  ...renaissanceToRevolutionPeriods,
  ...nineteenthCenturyPeriods,
  ...twentiethCenturyPeriods,
  ...digitalPeriods,
]

const ancientObjects = ${arr(ancientObjects)}

const earlyModernObjects = ${arr(earlyModernObjects)}

const industrialObjects = ${arr(industrialObjects)}

const modernObjects = ${arr(modernObjects)}

const gameObjects = ${arr(gameObjects)}

const sciFiObjects = ${arr(sciFiObjects)}

function makeGenres(forms: string[]) {
  return forms
}

export const compatiblePromptPacks = [
  {
    name: 'ancient myth',
    genres: makeGenres(['adventure', 'allegory', 'epic', 'fable', 'legend', 'quest', 'tragedy', 'travelogue']),
    objects: ancientObjects,
    periods: [...ancientPeriods, ...medievalPeriods.slice(0, 5)],
  },
  {
    name: 'medieval folklore',
    genres: makeGenres(['fable', 'fantasy', 'folk tale', 'ghost story', 'horror', 'legend', 'mystery', 'quest']),
    objects: [...ancientObjects, ...earlyModernObjects],
    periods: medievalPeriods,
  },
  {
    name: 'courtly drama',
    genres: makeGenres(['comedy', 'detective story', 'drama', 'heist', 'mystery', 'romance', 'satire']),
    objects: earlyModernObjects,
    periods: renaissanceToRevolutionPeriods,
  },
  {
    name: 'industrial mystery',
    genres: makeGenres(['adventure', 'detective story', 'drama', 'ghost story', 'heist', 'horror', 'mystery', 'noir']),
    objects: industrialObjects,
    periods: [...nineteenthCenturyPeriods, ...twentiethCenturyPeriods.slice(0, 8)],
  },
  {
    name: 'modern pop culture',
    genres: makeGenres(['comedy', 'detective story', 'drama', 'heist', 'mystery', 'noir', 'satire', 'slice of life']),
    objects: modernObjects,
    periods: twentiethCenturyPeriods,
  },
  {
    name: 'science fiction',
    genres: makeGenres(['adventure', 'drama', 'mystery', 'quest', 'sci-fi', 'travelogue']),
    objects: sciFiObjects,
    periods: [...twentiethCenturyPeriods.slice(4), ...digitalPeriods],
  },
  {
    name: 'game cabinet',
    genres: modernMediaGenres,
    objects: gameObjects,
    periods: digitalPeriods,
  },
]

export const kidsGenres = ${arr(allKidsGenres)}

export const kidsObjects = ${arr(allKidsObjects)}

export const kidsPeriods = ${arr(allKidsPeriods)}

export const kidsPromptPacks = [
  {
    name: 'friendly animals',
    genres: ${packArr(kidsPacksExisting['friendly animals'].genres)},
    objects: ${packArr(kidsPacksExisting['friendly animals'].objects)},
    periods: ${packArr(kidsPacksExisting['friendly animals'].periods)},
  },
  {
    name: 'make believe',
    genres: ${packArr(kidsPacksExisting['make believe'].genres)},
    objects: ${packArr(kidsPacksExisting['make believe'].objects)},
    periods: ${packArr(kidsPacksExisting['make believe'].periods)},
  },
  {
    name: 'art table',
    genres: ${packArr(kidsPacksExisting['art table'].genres)},
    objects: ${packArr(kidsPacksExisting['art table'].objects)},
    periods: ${packArr(kidsPacksExisting['art table'].periods)},
  },
  {
    name: 'little mysteries',
    genres: ${packArr(kidsPacksExisting['little mysteries'].genres)},
    objects: ${packArr(kidsPacksExisting['little mysteries'].objects)},
    periods: ${packArr(kidsPacksExisting['little mysteries'].periods)},
  },
]
`

const outPath = join(__dirname, '../src/promptData.ts')
writeFileSync(outPath, output, 'utf8')
console.log(`\n✓ Written to ${outPath}`)
console.log(`  Kids genres:   ${allKidsGenres.length}`)
console.log(`  Kids objects:  ${allKidsObjects.length}`)
console.log(`  Kids periods:  ${allKidsPeriods.length}`)
console.log(`  Artist objects: ${baseObjectsAll.length} base + quality expansions`)
console.log(`  Artist periods: ${ancientPeriods.length + medievalPeriods.length + renaissanceToRevolutionPeriods.length + nineteenthCenturyPeriods.length + twentiethCenturyPeriods.length + digitalPeriods.length} total`)

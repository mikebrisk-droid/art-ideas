import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react'
import { compatiblePromptPacks, genres, kidsGenres, kidsObjects, kidsPeriods, kidsPromptPacks, objects, periods } from './promptData'
import './App.css'

type Prompt = {
  genre: string
  genreInfo: string
  object: string
  objectInfo: string
  period: string
  periodInfo: string
}

type Challenge = Prompt & {
  twist: string
}

type PromptKey = 'genre' | 'object' | 'period'
type PromptMode = 'artist' | 'kids'

const emptyPrompt: Prompt = {
  genre: '',
  genreInfo: '',
  object: '',
  objectInfo: '',
  period: '',
  periodInfo: '',
}

type ActiveTab = 'ideas' | 'challenge'

const dailyConstraints = [
  'Draw it in under 20 minutes',
  'Use only 3 colors',
  'No reference photos',
  'Draw with your non-dominant hand',
  'Work from memory only',
  'Fit the entire scene inside a circle',
  'Use only straight lines',
  'No erasing or undoing',
  'Draw it upside down on the page',
  'Limit to 30 pencil strokes',
  'Work much larger than usual',
  'Silhouette only — no internal lines',
  'One continuous line, never lift the pen',
  'Start with an unexpected detail, not the main subject',
  'Use only the side of your pencil or marker',
]

function getDaySeed(): number {
  const d = new Date()
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()
}

function seededPick<T>(list: T[], seed: number, offset: number): T {
  return list[Math.abs(seed * offset) % list.length]
}

function getChallengeStorageKey(): string {
  const d = new Date()
  return `w2d-challenge-${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

function getTodayLabel(): string {
  return new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' })
}

const mainBackgrounds = [
  '/assets/sketchbook-background.png',
  '/assets/abstract.webp',
  '/assets/gaming.webp',
  '/assets/painting.webp',
  '/assets/retro.webp',
]

function pick<T>(list: T[]) {
  return list[Math.floor(Math.random() * list.length)]
}

const genreDefinitions: Record<string, string> = {
  adventure: 'Propulsive storytelling built around characters pursuing goals through physically or emotionally dangerous terrain. Visually it favors motion, scale contrast, and wide environmental vistas — the world should feel bigger than the figure moving through it.',
  allegory: 'Every visible element carries a second meaning; objects, figures, and settings stand in for abstract ideas like justice, greed, or mortality. Composition becomes argument — the placement and relationship of elements communicate the symbolic point as clearly as the surface image.',
  comedy: 'Humor in visual art comes from incongruity, timing, and exaggeration. Mismatched scales, characters caught mid-mistake, or absurd objects used with total sincerity are the primary tools; rounded shapes and open body language tend to read as funny.',
  'detective story': 'Built on evidence and environmental storytelling, where the scene rewards close looking. Lighting is often harsh and directional to create zones of revelation and concealment — the viewer should feel like an investigator scanning for what doesn\'t belong.',
  drama: 'Rooted in human emotional tension, where the visual focus falls on faces, gestures, and the charged space between people. Strong directional light externalizes internal states; who is close, who turns away, and who holds stillness tells the story.',
  epic: 'Operates at the scale of history or myth, measuring small human figures against enormous environments, forces, or architecture. Grandeur is the point — compositions feel monumental, as if recording events larger than any single person\'s experience.',
  fable: 'A simple moral encoded in a legible, often anthropomorphized scene. Animals or objects standing in for human types, with clean compositions that make the lesson inferable from the image alone.',
  fantasy: 'Imagines rules that differ from physical reality — magic, impossible geography, invented creatures — then renders them with internal visual consistency. The best fantasy art looks less like "magical" and more like a technical illustration of something real from a different world.',
  'folk tale': 'Rooted in a specific community\'s inherited visual vernacular — regional clothing, tools, materials, and landscape. The supernatural, when present, is matter-of-fact rather than spectacular; the image should feel handed down, not invented.',
  'ghost story': 'Relies on suggestion rather than spectacle — the most effective ghost imagery doesn\'t show the threat directly. Atmosphere does more work than content: a shape at the edge of visibility, a detail that violates expectation, an empty space that recently held something.',
  heist: 'Built on geometry and planning — sightlines, routes, timing, and the layered gap between what appears to be happening and what actually is. Visual interest comes from the precision of the scheme rather than from action or conflict.',
  horror: 'Uses familiarity made wrong. The most durable horror takes something recognizable — a face, a domestic space, a common object — and introduces one element that violates its expected rules. Scale, proportion, and texture are more effective tools than explicit threat.',
  legend: 'Blurs historical record with mythic amplification, producing figures that feel larger than realistic — idealized, monstrous, or simply too significant to render at ordinary scale. Settings carry symbolic weight: ancient, ruined, or sacred, as if carved from collective memory.',
  mystery: 'Organizes the composition around withheld information. The viewer\'s eye is guided toward incomplete evidence — a figure whose face is turned away, an object whose context is hidden, a space partially in shadow. Resolution is deliberately deferred.',
  noir: 'Hard chiaroscuro, rain-slicked surfaces, smoke, and moral ambiguity made visible. Shadows do as much compositional work as light; the palette runs toward black, grey, amber, and cold blue. Characters exist in the space between impulse and consequence.',
  quest: 'A figure measured against the scale and difficulty of what they\'re pursuing. The object or destination — literal or symbolic — should be implied by the composition even if not yet reached; distance, both physical and emotional, is the central visual tension.',
  romance: 'Focuses on the charged space between people — what is almost said, almost touched, almost resolved. Composition draws attention to hands, eyes, and the gap or absence of gap between figures; warmth of light and softness of line support the mood without sentimentality.',
  satire: 'Exaggerates reality to expose its absurdities. Proportions are distorted with intent — powerful figures made grotesque, trivial things made monumental. The image should be funny and cutting simultaneously; the target of the critique should be unmistakable.',
  'sci-fi': 'Extrapolates from known science or technology into unfamiliar territory, then renders the result with material specificity. The best sci-fi imagery feels like engineering documentation from a different timeline — not vague "futurism" but a specific, internally consistent world with its own logic.',
  'slice of life': 'The subject is the specific, unremarkable texture of everyday experience — a particular quality of light, a mundane object with accumulated personal history. The goal is to make the ordinary feel noticed and, by extension, meaningful.',
  tragedy: 'Shows the moment or aftermath of irreversible loss. Visual weight accumulates toward stillness — a slumped figure, a broken object, an empty space that was recently occupied. The image carries the full weight of what cannot be undone.',
  travelogue: 'Documents the specific visual character of an encountered place — its architecture, light, materials, and incidental human activity. Accuracy and close observation are values even when the rendering style is loose; the artist is a recorder and interpreter, not an inventor.',
  arcade: 'High-energy, readable-at-a-glance visuals built for instant clarity. Bold flat colors, chunky shapes, hard outlines, and exaggerated motion cues; everything is tuned for legibility and punch rather than realism, as if the image could be parsed in a fraction of a second.',
  'boss battle': 'A confrontation of dramatically unequal scale — a small protagonist against an overwhelming antagonist that fills the frame. Composition emphasizes threat and spectacle: looming silhouettes, glowing weak points, debris and energy, and a clear sense of an impossible challenge about to be met.',
  cyberpunk: 'High tech layered over low life. Dense neon-lit cityscapes, rain and reflective surfaces, holographic signage, and bodies augmented by technology. The palette runs saturated magenta-cyan against deep shadow; the mood is crowded, commercial, and quietly dystopian.',
  'fighting game': 'Two figures locked in dynamic combat, rendered with extreme attention to pose, momentum, and impact. Strong silhouettes, foreshortened limbs, motion trails, and a charged moment of contact; character design and stance communicate personality before any move lands.',
  platformer: 'A world built from clear, navigable geometry — floating platforms, ledges, hazards, and collectibles arranged with rhythmic spacing. Side-on clarity and bright, friendly shapes dominate; the image should read like a level you could imagine moving through left to right.',
  'rhythm game': 'Music made visible. Pulsing geometry, synchronized bursts of color, flowing lanes and beat markers, and a sense of timing locked to an unheard track. Composition favors motion, repetition, and energy radiating outward from a strong central beat.',
  'skate game': 'Street culture energy — concrete textures, ramps and rails, graffiti, mid-trick poses caught at the apex of motion. The look is loose, kinetic, and confident, with grit, bold type, and a deliberate sense of attitude and balance frozen in midair.',
  stealth: 'Tension built from light and shadow. Pools of darkness, guard sightlines, cover, and a single figure moving carefully through a space designed to be avoided. The composition hides as much as it reveals; the drama is in what has not yet been noticed.',
  'video game': 'Interactive-world logic made visual — HUD-style framing, clear focal objectives, stylized environments built to be traversed, and characters posed mid-action. Everything reads as designed-for-play: legible, purposeful, and inviting the eye to imagine controlling it.',
}

function createGenreInfo(genre: string) {
  const normalizedGenre = genre.toLowerCase()
  const matchedKey = Object.keys(genreDefinitions).find((key) => normalizedGenre.endsWith(key))

  return matchedKey ? genreDefinitions[matchedKey] : `${genre} sets the mood, visual logic, and narrative rules for the piece — let it guide your lighting, shapes, character attitude, and overall atmosphere.`
}

// Offline resilience only: if the live AI endpoint is unreachable, fall back to a
// deterministic, date-seeded challenge. These descriptions are specific to the chosen
// genre/object/period — never the generic placeholder line.
function getFallbackChallenge(): Challenge {
  const seed = getDaySeed()
  const pack = seededPick(compatiblePromptPacks, seed, 1)
  const genre = seededPick(pack.genres, seed, 7)
  const object = seededPick(pack.objects, seed, 13)
  const period = seededPick(pack.periods, seed, 3)
  const twist = seededPick(dailyConstraints, seed, 5)

  return {
    genre,
    genreInfo: createGenreInfo(genre),
    object,
    objectInfo: `Use ${object} as the focal prop, clue, relic, tool, or designed item. Make it feel like it could plausibly exist in, be made from, or be reimagined through ${period}.`,
    period,
    periodInfo: `Search for "${period}" artwork, clothing, tools, and architecture to build visual reference. Let what you find ground the ${genre} mood and the ${object} motif.`,
    twist,
  }
}

async function fetchDailyChallenge(): Promise<Challenge> {
  try {
    const response = await fetch('/api/challenge')

    if (!response.ok) {
      throw new Error('Challenge request failed')
    }

    const data = (await response.json()) as { challenge?: Partial<Challenge> }
    const c = data.challenge

    if (!c?.genre || !c.genreInfo || !c.object || !c.objectInfo || !c.period || !c.periodInfo || !c.twist) {
      throw new Error('Challenge response was incomplete')
    }

    return {
      genre: c.genre,
      genreInfo: enrichGenreInfo(c.genre, c.genreInfo),
      object: c.object,
      objectInfo: c.objectInfo,
      period: c.period,
      periodInfo: c.periodInfo,
      twist: c.twist,
    }
  } catch {
    return getFallbackChallenge()
  }
}

function enrichGenreInfo(genre: string, info: string) {
  const cleanedInfo = info.trim()

  return cleanedInfo || createGenreInfo(genre)
}

function createArtistPrompt(): Prompt {
  const pack = pick(compatiblePromptPacks)
  const genre = pick(pack.genres)
  const object = pick(pack.objects)
  const period = pick(pack.periods)

  return {
    genre,
    genreInfo: createGenreInfo(genre),
    object,
    objectInfo: `Use ${object} as the focal prop, clue, relic, tool, or designed item. Make it feel like it could plausibly exist in, be made from, or be reimagined through ${period}.`,
    period,
    periodInfo: `Search for "${period}" artwork, clothing, tools, and architecture to build visual reference. Let what you find ground the ${genre} mood and the ${object} motif.`,
  }
}

function createKidsPrompt(): Prompt {
  const pack = pick(kidsPromptPacks)
  const genre = pick(pack.genres)
  const object = pick(pack.objects)
  const period = pick(pack.periods)

  return {
    genre,
    genreInfo: `${genre} is a gentle, playful story idea for a younger kid. Keep the scene friendly, colorful, simple to draw, and easy to understand.`,
    object,
    objectInfo: `Use ${object} as the main thing in the picture. Make it big enough to notice, with soft shapes, bright colors, and a happy little detail.`,
    period,
    periodInfo: `Set the drawing during ${period}. Add simple clues like weather, clothes, toys, snacks, art supplies, plants, or room details so a young kid can picture it right away.`,
  }
}

function createPrompt(mode: PromptMode): Prompt {
  return mode === 'kids' ? createKidsPrompt() : createArtistPrompt()
}

function getModeFromPath(): PromptMode {
  return window.location.pathname === '/kids' ? 'kids' : 'artist'
}

function getPathForMode(mode: PromptMode) {
  return mode === 'kids' ? '/kids' : '/'
}

function delay(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

async function withTimeout<T>(promise: Promise<T>, ms: number, fallback: () => T): Promise<T> {
  return Promise.race([promise, delay(ms).then(fallback)])
}

async function fetchGeneratedPrompt(mode: PromptMode): Promise<Prompt> {
  try {
    const response = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode }),
    })

    if (!response.ok) {
      throw new Error('API request failed')
    }

    const data = (await response.json()) as { prompt?: Partial<Prompt> }
    const generated = data.prompt

    if (!generated?.genre || !generated.genreInfo || !generated.object || !generated.objectInfo || !generated.period || !generated.periodInfo) {
      throw new Error('API response was incomplete')
    }

    return {
      genre: generated.genre,
      genreInfo: enrichGenreInfo(generated.genre, generated.genreInfo),
      object: generated.object,
      objectInfo: generated.objectInfo,
      period: generated.period,
      periodInfo: generated.periodInfo,
    }
  } catch {
    return createPrompt(mode)
  }
}

function App() {
  const [prompt, setPrompt] = useState<Prompt>(emptyPrompt)
  const [isRolling, setIsRolling] = useState(false)
  const [rollingField, setRollingField] = useState<PromptKey | null>(null)
  const [activeInfo, setActiveInfo] = useState<PromptKey | null>(null)
  const [mode, setMode] = useState<PromptMode>(() => getModeFromPath())
  const [isFluffyOpen, setIsFluffyOpen] = useState(false)
  const [isHelpOpen, setIsHelpOpen] = useState(false)
  const [mainBackgroundIndex, setMainBackgroundIndex] = useState(0)
  const [activeTab, setActiveTab] = useState<ActiveTab>('ideas')
  const [challengeDone, setChallengeDone] = useState(() => {
    try { return localStorage.getItem(getChallengeStorageKey()) === 'done' } catch { return false }
  })
  const [challengeActiveInfo, setChallengeActiveInfo] = useState<'genre' | 'object' | 'period' | null>(null)
  const [dailyChallenge, setDailyChallenge] = useState<Challenge | null>(null)
  const fluffyVideoRef = useRef<HTMLVideoElement | null>(null)
  const fluffyAudioRef = useRef<HTMLAudioElement | null>(null)

  const isKidsMode = mode === 'kids'
  const availableGenres = isKidsMode ? kidsGenres : genres
  const availableObjects = isKidsMode ? kidsObjects : objects
  const availablePeriods = isKidsMode ? kidsPeriods : periods
  const pageStyle = {
    '--main-background-image': `url('${mainBackgrounds[mainBackgroundIndex]}')`,
  } as CSSProperties

  useEffect(() => {
    function syncModeToPath() {
      setMode(getModeFromPath())
      setPrompt(emptyPrompt)
      setRollingField(null)
      setActiveInfo(null)
      setIsRolling(false)
    }

    window.addEventListener('popstate', syncModeToPath)

    return () => window.removeEventListener('popstate', syncModeToPath)
  }, [])

  useEffect(() => {
    document.body.classList.toggle('kids-mode-body', isKidsMode)

    return () => document.body.classList.remove('kids-mode-body')
  }, [isKidsMode])

  useEffect(() => {
    let cancelled = false

    fetchDailyChallenge().then((challenge) => {
      if (!cancelled) {
        setDailyChallenge(challenge)
      }
    })

    return () => {
      cancelled = true
    }
  }, [])

  const closeFluffy = useCallback(() => {
    fluffyAudioRef.current?.pause()

    if (fluffyAudioRef.current) {
      fluffyAudioRef.current.currentTime = 0
    }

    setIsFluffyOpen(false)
  }, [])

  function startFluffyAudio() {
    if (!fluffyAudioRef.current) return

    fluffyAudioRef.current.currentTime = 0
    fluffyAudioRef.current.play().catch(() => undefined)
  }

  function openFluffy() {
    startFluffyAudio()
    setIsFluffyOpen(true)
  }

  function cycleMainBackground() {
    setMainBackgroundIndex((currentIndex) => (currentIndex + 1) % mainBackgrounds.length)
  }

  useEffect(() => {
    if (!isFluffyOpen) return

    fluffyVideoRef.current?.play().catch(() => undefined)

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeFluffy()
      }
    }

    window.addEventListener('keydown', closeOnEscape)

    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [closeFluffy, isFluffyOpen])

  function updateMode(checked: boolean) {
    const nextMode: PromptMode = checked ? 'kids' : 'artist'
    const nextPath = getPathForMode(nextMode)

    if (window.location.pathname !== nextPath) {
      window.history.pushState(null, '', nextPath)
    }

    setMode(nextMode)
    if (nextMode === 'kids') {
      setActiveTab('ideas')
    }
    setPrompt(emptyPrompt)
    setRollingField(null)
    setActiveInfo(null)
    setIsRolling(false)
    setIsFluffyOpen(false)
  }

  function renderRollingValue(key: PromptKey, value: string) {
    if (rollingField !== key || !value) return <>{value}</>
    return (
      <>
        {value.split('').map((char, i) => (
          <span key={i} className="rolling-char" style={{ '--char-i': i } as CSSProperties}>
            {char === ' ' ? '\u00a0' : char}
          </span>
        ))}
      </>
    )
  }

  async function rollField(key: PromptKey, options: string[], finalPrompt: Prompt, ticks = 3) {
    setRollingField(key)
    const finalValue = finalPrompt[key]
    const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

    // Brief full-word flips to bridge from the waiting phase
    for (let tick = 0; tick < ticks; tick++) {
      setPrompt((cur) => ({ ...cur, [key]: pick(options) }))
      await delay(100)
    }

    // Scramble all characters randomly
    const scramble = (locked: number) =>
      finalValue.split('').map((char, i) => {
        if (char === ' ' || i < locked) return char
        return CHARS[Math.floor(Math.random() * CHARS.length)]
      }).join('')

    for (let tick = 0; tick < 5; tick++) {
      setPrompt((cur) => ({ ...cur, [key]: scramble(0) }))
      await delay(55)
    }

    // Lock characters in left to right
    for (let i = 1; i <= finalValue.length; i++) {
      setPrompt((cur) => ({ ...cur, [key]: scramble(i) }))
      await delay(42)
    }

    setPrompt((cur) => ({
      ...cur,
      [key]: finalValue,
      [`${key}Info`]: finalPrompt[`${key}Info` as keyof Prompt],
    }))
  }

  async function generatePrompt() {
    if (isRolling) return

    setIsRolling(true)
    setPrompt(emptyPrompt)
    setActiveInfo(null)

    const currentMode = mode
    const finalPromptPromise = withTimeout(fetchGeneratedPrompt(currentMode), 2600, () => createPrompt(currentMode))
    let finalPrompt: Prompt | null = null
    finalPromptPromise.then((generatedPrompt) => {
      finalPrompt = generatedPrompt
    })

    setRollingField('genre')
    while (!finalPrompt) {
      setPrompt((current) => ({ ...current, genre: pick(availableGenres) }))
      await delay(115)
    }

    await rollField('genre', availableGenres, finalPrompt, 4)
    await delay(160)
    await rollField('object', availableObjects, finalPrompt)
    await delay(160)
    await rollField('period', availablePeriods, finalPrompt)

    window.setTimeout(() => {
      setRollingField(null)
      setIsRolling(false)
    }, 160)
  }

  function markChallengeComplete() {
    try { localStorage.setItem(getChallengeStorageKey(), 'done') } catch { /* ignore */ }
    setChallengeDone(true)
  }

  return (
    <main className={`page ${isKidsMode ? 'is-kids-mode' : ''}`} style={pageStyle}>
      <div className="card-shell">
        {!isKidsMode && (
          <nav className="tab-nav" role="tablist">
            <button
              className={`tab-btn ${activeTab === 'ideas' ? 'is-active' : ''}`}
              role="tab"
              aria-selected={activeTab === 'ideas'}
              type="button"
              onClick={() => setActiveTab('ideas')}
            >
              Ideas
            </button>
            <button
              className={`tab-btn ${activeTab === 'challenge' ? 'is-active' : ''}`}
              role="tab"
              aria-selected={activeTab === 'challenge'}
              type="button"
              onClick={() => setActiveTab('challenge')}
            >
              Challenge
            </button>
          </nav>
        )}

        <section className={`prompt-card ${activeTab === 'challenge' ? 'is-challenge-tab' : ''}`} aria-live="polite">
          {activeTab === 'ideas' ? (
            <>
              <label className="kids-toggle">
                <input type="checkbox" checked={isKidsMode} disabled={isRolling} onChange={(event) => updateMode(event.target.checked)} />
                <span>Kids Mode</span>
              </label>

              <p className="label">{isKidsMode ? 'Younger Kids' : 'Drawing'}</p>
              <h1>
                {isKidsMode ? (
                  <>
                    <button className="title-easter-egg" type="button" aria-label="Open fluffy surprise" onPointerDown={startFluffyAudio} onClick={openFluffy}>
                      Kids
                    </button>{' '}
                    Idea Helper
                  </>
                ) : (
                  <>
                    What to{' '}
                    <button className="title-easter-egg main-title-easter-egg" type="button" aria-label="Switch background image" onClick={cycleMainBackground}>
                      Draw
                    </button>
                  </>
                )}
              </h1>

              <dl className="result-list">
                <div className={`result-item ${rollingField === 'genre' ? 'is-rolling' : ''} ${prompt.genre ? 'is-filled' : ''}`}>
                  <dt>
                    <span>Genre</span>
                    {prompt.genreInfo && (
                      <button className="info-button" type="button" aria-label="Learn about genre" onClick={() => setActiveInfo(activeInfo === 'genre' ? null : 'genre')}>
                        i
                      </button>
                    )}
                  </dt>
                  <dd>{renderRollingValue('genre', prompt.genre)}</dd>
                  {activeInfo === 'genre' && <p className="info-note">{prompt.genreInfo}</p>}
                </div>
                <div className={`result-item ${rollingField === 'object' ? 'is-rolling' : ''} ${prompt.object ? 'is-filled' : ''}`}>
                  <dt>
                    <span>Object</span>
                    {prompt.objectInfo && (
                      <button className="info-button" type="button" aria-label="Learn about object" onClick={() => setActiveInfo(activeInfo === 'object' ? null : 'object')}>
                        i
                      </button>
                    )}
                  </dt>
                  <dd>{renderRollingValue('object', prompt.object)}</dd>
                  {activeInfo === 'object' && <p className="info-note">{prompt.objectInfo}</p>}
                </div>
                <div className={`result-item ${rollingField === 'period' ? 'is-rolling' : ''} ${prompt.period ? 'is-filled' : ''}`}>
                  <dt>
                    <span>Time period</span>
                    {prompt.periodInfo && (
                      <button className="info-button" type="button" aria-label="Learn about time period" onClick={() => setActiveInfo(activeInfo === 'period' ? null : 'period')}>
                        i
                      </button>
                    )}
                  </dt>
                  <dd>{renderRollingValue('period', prompt.period)}</dd>
                  {activeInfo === 'period' && (
                    <p className="info-note">
                      {prompt.periodInfo}{' '}
                      <a
                        className="info-search-link"
                        href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(prompt.period + ' artwork paintings')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Search Google Images →
                      </a>
                    </p>
                  )}
                </div>
              </dl>

              <button className="generate-button" type="button" onClick={generatePrompt} disabled={isRolling}>
                {isRolling ? 'Generating...' : "Let's Go"}
              </button>
            </>
          ) : (
            <>
              <p className="label">Daily Challenge</p>
              <h1 className="challenge-date">{getTodayLabel()}</h1>

              {!dailyChallenge ? (
                <div className="challenge-loader">
                  <div className="challenge-loader-shape" />
                  <p className="challenge-loader-text">Getting today’s challenge</p>
                </div>
              ) : (
                <>
                  <dl className="result-list">
                    <div className="result-item is-filled">
                      <dt>
                        <span>Genre</span>
                        <button className="info-button" type="button" aria-label="Learn about genre" onClick={() => setChallengeActiveInfo(challengeActiveInfo === 'genre' ? null : 'genre')}>
                          i
                        </button>
                      </dt>
                      <dd>{dailyChallenge.genre}</dd>
                      {challengeActiveInfo === 'genre' && <p className="info-note">{dailyChallenge.genreInfo}</p>}
                    </div>
                    <div className="result-item is-filled">
                      <dt>
                        <span>Object</span>
                        <button className="info-button" type="button" aria-label="Learn about object" onClick={() => setChallengeActiveInfo(challengeActiveInfo === 'object' ? null : 'object')}>
                          i
                        </button>
                      </dt>
                      <dd>{dailyChallenge.object}</dd>
                      {challengeActiveInfo === 'object' && <p className="info-note">{dailyChallenge.objectInfo}</p>}
                    </div>
                    <div className="result-item is-filled">
                      <dt>
                        <span>Time Period</span>
                        <button className="info-button" type="button" aria-label="Learn about time period" onClick={() => setChallengeActiveInfo(challengeActiveInfo === 'period' ? null : 'period')}>
                          i
                        </button>
                      </dt>
                      <dd>{dailyChallenge.period}</dd>
                      {challengeActiveInfo === 'period' && (
                        <p className="info-note">
                          {dailyChallenge.periodInfo}{' '}
                          <a
                            className="info-search-link"
                            href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(dailyChallenge.period + ' artwork paintings')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Search Google Images →
                          </a>
                        </p>
                      )}
                    </div>
                  </dl>

                  <div className="challenge-twist">
                    <p className="challenge-twist-label">Today’s Twist</p>
                    <p className="challenge-twist-text">{dailyChallenge.twist}</p>
                  </div>
                </>
              )}

              {dailyChallenge && (
                <button
                  className={`generate-button ${challengeDone ? 'is-challenge-done' : ''}`}
                  type="button"
                  onClick={markChallengeComplete}
                  disabled={challengeDone}
                >
                  {challengeDone ? 'Done for Today ✓' : 'Mark Complete'}
                </button>
              )}
            </>
          )}
        </section>
      </div>

      {isKidsMode && isFluffyOpen && (
        <div className="fluffy-modal" role="dialog" aria-modal="true" aria-label="Fluffy surprise" onClick={closeFluffy}>
          <div className="fluffy-window" onClick={(event) => event.stopPropagation()}>
            <button className="fluffy-close" type="button" aria-label="Close fluffy surprise" onClick={closeFluffy}>
              x
            </button>
            <video ref={fluffyVideoRef} className="fluffy-video" src="/assets/fluffy.mp4" autoPlay loop muted playsInline />
          </div>
        </div>
      )}

      {isKidsMode && <audio ref={fluffyAudioRef} src="/assets/fluffy-pop.mp3" preload="auto" loop />}

      <button className="help-fab" type="button" aria-label="How this works" onClick={() => setIsHelpOpen(true)}>
        ?
      </button>

      {isHelpOpen && (
        <div className="help-modal" role="dialog" aria-modal="true" aria-label="How this works" onClick={() => setIsHelpOpen(false)}>
          <div className="help-panel" onClick={(e) => e.stopPropagation()}>
            <button className="help-close" type="button" aria-label="Close" onClick={() => setIsHelpOpen(false)}>
              ×
            </button>
            <h2 className="help-title">How it works</h2>
            <p className="help-body">
              <strong>What to Draw</strong> is a drawing idea generator for artists and kids who want a creative nudge.
            </p>
            <p className="help-body">
              Hit <strong>Let's Go</strong> and you'll get three things: a <strong>genre</strong> (the mood and story angle), an <strong>object</strong> (your focal prop), and a <strong>time period</strong> (your visual research anchor). Put them together and you have a scene worth drawing.
            </p>
            <p className="help-body">
              Tap the <strong>i</strong> next to any result to learn more about it — the time period info links directly to Google Images so you can pull up visual reference.
            </p>
            <p className="help-body">
              Toggle <strong>Kids Mode</strong> for simpler, friendlier prompts aimed at younger artists.
            </p>
          </div>
        </div>
      )}
    </main>
  )
}

export default App

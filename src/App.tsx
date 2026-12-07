import { lazy, Suspense, useEffect, useState } from 'react'
import type { MouseEvent } from 'react'
import { normalizePath, sitePaths } from './routes'
import './App.css'
import Feedback from './Feedback'
const Weapons = lazy(() => import('./games/weapons/Weapons'))
const Characters = lazy(() => import('./games/characters/Characters'))

const games = [
  {
    id: 'weapons',
    title: 'Weapons',
    description: 'Know your arsenal. Guess a Destiny 2 weapon from its clues.',
    symbol: '◎',
  },
  {
    id: 'characters',
    title: 'Characters',
    description: 'Meet the legends. Identify a character or vendor from the Destiny universe.',
    symbol: '◇',
  },
  {
    id: 'encounters',
    title: 'Encounters',
    description: 'Remember the mechanics. Guess a raid or dungeon encounter from its clues.',
    symbol: '⚔',
  },
  {
    id: 'locations',
    title: 'Locations',
    description: 'Explore familiar worlds. Identify a location as more of its image is revealed.',
    symbol: '⌖',
  },
  {
    id: 'music',
    title: 'Music',
    description: 'Listen closely. Name the track or the activity behind a Destiny audio clip.',
    symbol: '♫',
  },
  {
    id: 'who-said-it',
    title: 'Who Said It?',
    description: 'Recall their words. Match a dialogue line to the character who said it.',
    symbol: '“”',
  },
  {
    id: 'exotics',
    title: 'Exotics',
    description: 'Think beyond the ordinary. Identify exotic weapons and armour from their perks.',
    symbol: '✧',
  },
  {
    id: 'destiny-grid',
    title: 'Destiny Grid',
    description: 'Connect your knowledge. Find the right match for every cell in a 3×3 grid.',
    symbol: '▦',
  },
]

function App() {
  const [page, setPage] = useState(() => normalizePath(window.location.pathname))

  useEffect(() => {
    function updatePage() {
      setPage(normalizePath(window.location.pathname))
    }

    window.addEventListener('popstate', updatePage)
    return () => window.removeEventListener('popstate', updatePage)
  }, [])

  function navigate(event: MouseEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (!(event.target instanceof Element)) return
    const link = event.target.closest('a')
    if (!link || link.hasAttribute('download') || link.target && link.target !== '_self') return
    const url = new URL(link.href)
    if (url.origin !== window.location.origin || url.hash || !sitePaths.includes(normalizePath(url.pathname))) return
    event.preventDefault()
    if (url.href === window.location.href) return
    window.history.pushState(null, '', `${url.pathname}${url.search}`)
    setPage(normalizePath(url.pathname))
    window.scrollTo(0, 0)
    document.getElementById('main-content')?.focus()
  }

  const currentGame = games.find((game) => page === `/${game.id}` || ['weapons', 'characters'].includes(game.id) && [`/${game.id}/practice`, `/${game.id}/daily`].includes(page))

  return (
    <div className="app" onClick={navigate}>
      <header className="site-header">
        <a className="brand" href="/" aria-label="DestinyDoku home">
          Destiny<span>Doku</span>
        </a>
        <nav aria-label="Games">
          {games.map((game) => (
            <a
              key={game.id}
              href={`/${game.id}`}
              aria-current={currentGame?.id === game.id ? 'page' : undefined}
            >
              {game.title}
            </a>
          ))}
        </nav>
      </header>

      <main id="main-content" tabIndex={-1}>
        {page === '/feedback' ? <Feedback /> : currentGame?.id === 'weapons' ? (
          <Suspense fallback={<p role="status">Loading weapon challenges…</p>}><Weapons mode={page === '/weapons/daily' ? 'daily' : 'practice'} /></Suspense>
        ) : currentGame?.id === 'characters' ? (
          <Suspense fallback={<p role="status">Loading character challenges…</p>}><Characters mode={page === '/characters/daily' ? 'daily' : 'practice'} /></Suspense>
        ) : currentGame ? (
          <section className="game-placeholder" key={currentGame.id}>
            <p className="eyebrow">Destiny 2 · Coming soon</p>
            <h1>{currentGame.title}</h1>
            <p>{currentGame.description}</p>
            <p className="placeholder-note">This challenge is under construction. Check back soon, Guardian.</p>
            <a className="back-link" href="/">← All games</a>
          </section>
        ) : !sitePaths.includes(page) ? (
          <section className="game-placeholder">
            <p className="eyebrow">404</p>
            <h1>Page not found</h1>
            <p>This destination doesn’t exist. Head back to choose a challenge.</p>
            <a className="back-link" href="/">← All games</a>
          </section>
        ) : (
          <>
            <section className="intro">
              <p className="eyebrow">Destiny 2 · Knowledge challenges</p>
              <h1>Your next challenge,<br /><span>Guardian.</span></h1>
              <p>Put your knowledge of the Destiny universe to the test. Choose a game to get started.</p>
            </section>
            <section className="games" aria-label="Choose a game">
              {games.map((game) => (
                <a className="game-card" key={game.id} href={`/${game.id}`}>
                  <span className="game-symbol" aria-hidden="true">{game.symbol}</span>
                  <h2>{game.title}</h2>
                  <p>{game.description}</p>
                  <span className="card-link">Explore challenge <span aria-hidden="true">↗</span></span>
                </a>
              ))}
            </section>
          </>
        )}
      </main>

      <footer>
        <p>DestinyDoku · An unofficial Destiny fan project</p>
        <p className="ai-disclosure">I used AI tools to help design parts of this site and research some of the game data.</p>
        <p className="feedback-prompt">Found a bug, spotted incorrect data, or have an idea? <a href="/feedback">Send feedback or suggest an improvement →</a></p>
      </footer>
    </div>
  )
}

export default App

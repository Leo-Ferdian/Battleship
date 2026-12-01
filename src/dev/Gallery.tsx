import { useMemo, useState } from 'react'
import { Board } from '../components/Board/Board'
import { Button } from '../components/Button/Button'
import { Cell, type CellState } from '../components/Cell/Cell'
import { ConsolePanel } from '../components/ConsolePanel/ConsolePanel'
import { ShipSprite } from '../components/ShipSprite/ShipSprite'
import type { ShipState } from '../components/ShipSprite/ShipGlyph'
import { Toast } from '../components/Toast/Toast'
import { TurnIndicator } from '../components/TurnIndicator/TurnIndicator'
import { LanguageSwitch } from '../features/settings/LanguageSwitch'
import {
  FLEET,
  createSeededRng,
  fireShot,
  randomFleet,
  type Coord,
  type PlacedShip,
  type ShotRecord,
} from '../engine'
import { createGame, startBattle, beginPlaying } from '../engine'
import styles from './Gallery.module.css'

/**
 * Developer-only page (open the app with #gallery at the end of the address). It shows every
 * ship state, every cell state, and a few boards, so the look can be checked in one place.
 * It is left out of the production build.
 */

const SHIP_STATES: readonly ShipState[] = [
  'intact',
  'sunk',
  'previewValid',
  'previewInvalid',
]
const CELL_STATES: readonly {
  state: CellState
  locked: boolean
  label: string
}[] = [
  { state: 'empty', locked: false, label: 'Kosong' },
  { state: 'empty', locked: true, label: 'Terkunci' },
  { state: 'miss', locked: false, label: 'Meleset' },
  { state: 'hit', locked: false, label: 'Kena' },
  { state: 'sunk', locked: false, label: 'Tenggelam' },
]

/** A deterministic game with some shots already fired, so the boards have something to show. */
function sampleGame(): {
  playerShips: PlacedShip[]
  aiShips: PlacedShip[]
  atPlayer: ShotRecord[]
  atAi: ShotRecord[]
} {
  const rng = createSeededRng(7)
  const playerShips = randomFleet(rng)
  const started = startBattle(createGame(7), playerShips, rng)
  if (!started.ok) throw new Error('sample game failed')
  let game = beginPlaying({ ...started.state, turn: 'player' })

  // Fire every cell of the AI's destroyer (sinks it), a miss, and a few cells around the player's fleet.
  const destroyer = game.boards.ai.ships.find((s) => s.type === 'destroyer')!
  const dCells: Coord[] =
    destroyer.orientation === 'H'
      ? [
          destroyer.origin,
          { row: destroyer.origin.row, col: destroyer.origin.col + 1 },
        ]
      : [
          destroyer.origin,
          { row: destroyer.origin.row + 1, col: destroyer.origin.col },
        ]
  const playerTargets: Coord[] = [
    ...dCells,
    { row: 9, col: 9 },
    { row: 0, col: 9 },
  ]
  const aiTargets: Coord[] = [
    { row: 5, col: 5 },
    { row: 3, col: 2 },
    { row: 8, col: 1 },
  ]
  const first = playerShips[0]!
  aiTargets.push(first.origin)

  for (let i = 0; i < playerTargets.length; i++) {
    const p = fireShot(game, 'player', playerTargets[i]!)
    if (p.ok) game = p.state
    const a = aiTargets[i]
    if (a !== undefined) {
      const r = fireShot(game, 'ai', a)
      if (r.ok) game = r.state
    }
  }
  return {
    playerShips,
    aiShips: game.boards.ai.ships,
    atPlayer: game.boards.player.incoming,
    atAi: game.boards.ai.incoming,
  }
}

export default function Gallery() {
  const sample = useMemo(() => sampleGame(), [])
  const [locked, setLocked] = useState<Coord | null>({ row: 4, col: 4 })
  const [toast, setToast] = useState<'info' | 'warning' | null>(null)
  const sunkAiShips = sample.aiShips.filter((ship) =>
    sample.atAi.some((s) => s.sunk?.type === ship.type),
  )

  return (
    <main className={styles['page']}>
      <header className={styles['top']}>
        <h1 className={styles['title']}>
          Galeri komponen (hanya untuk pengembangan)
        </h1>
        <LanguageSwitch />
      </header>

      <section>
        <h2 className={styles['h2']}>Kapal: empat kondisi</h2>
        <div className={styles['ships']}>
          <div className={styles['shiprow']}>
            <span />
            {SHIP_STATES.map((state) => (
              <span key={state} className={styles['colhead']}>
                {state}
              </span>
            ))}
          </div>
          {FLEET.map((ship) => (
            <div key={ship.type} className={styles['shiprow']}>
              <span className={styles['name']}>{ship.type}</span>
              {SHIP_STATES.map((state) => (
                <div key={state} className={styles['shipcell']}>
                  <ShipSprite
                    type={ship.type}
                    state={state}
                    className={styles['sprite']}
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className={styles['h2']}>
          Sel: semua kondisi (tekan Tab untuk melihat cincin fokus, arahkan
          kursor untuk hover)
        </h2>
        <div className={styles['cells']}>
          {CELL_STATES.map((item) => (
            <figure key={item.label} className={styles['figure']}>
              <div className={styles['cellbox']}>
                <Cell
                  coord={{ row: 0, col: 0 }}
                  state={item.state}
                  locked={item.locked}
                  label={item.label}
                  tabbable
                  interactive
                  onActivate={() => undefined}
                  onFocusCell={() => undefined}
                />
              </div>
              <figcaption>{item.label}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className={styles['boards']}>
        <div>
          <h2 className={styles['h2']}>
            Radar musuh (klik sel untuk mengunci)
          </h2>
          <Board
            label="Radar musuh"
            ships={sunkAiShips}
            shots={sample.atAi}
            lockedTarget={locked}
            onCellActivate={setLocked}
          />
        </div>
        <div>
          <h2 className={styles['h2']}>Dek Anda (hanya baca)</h2>
          <Board
            label="Dek Anda"
            ships={sample.playerShips}
            shots={sample.atPlayer}
          />
        </div>
      </section>

      <section className={styles['row']}>
        <ConsolePanel title="Tombol">
          <div className={styles['buttons']}>
            <Button variant="primary">Primer</Button>
            <Button variant="secondary">Sekunder</Button>
            <Button variant="danger">Tembak</Button>
            <Button variant="ghost">Ghost</Button>
          </div>
        </ConsolePanel>
        <ConsolePanel title="Giliran">
          <div className={styles['buttons']}>
            <TurnIndicator side="player" />
            <TurnIndicator side="ai" />
          </div>
        </ConsolePanel>
        <ConsolePanel title="Pesan ringan">
          <div className={styles['buttons']}>
            <Button onClick={() => setToast('info')}>Info</Button>
            <Button onClick={() => setToast('warning')}>Peringatan</Button>
          </div>
          {toast !== null && (
            <Toast
              message="Armada diacak"
              tone={toast}
              onDismiss={() => setToast(null)}
            />
          )}
        </ConsolePanel>
      </section>
    </main>
  )
}

import { useEffect, useRef, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { useController } from '../../app/controller'
import { useGame, useStores } from '../../app/stores'
import { Board } from '../../components/Board/Board'
import { Button } from '../../components/Button/Button'
import { FLEET } from '../../engine'
import { deckFleetStatus, shipsAfloat } from '../battle/fleetLamps'
import styles from './ResultScreen.module.css'

/** The end of a game: who won, the numbers, and the enemy fleet uncovered. */
export function ResultScreen() {
  const { t } = useTranslation()
  const { game } = useStores()
  const { controller, sound } = useController()
  const state = useGame((s) => s.game)
  const stats = useGame((s) => s.stats)
  const headingRef = useRef<HTMLHeadingElement>(null)

  // Move focus to the result so screen readers announce it and the keyboard starts here.
  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  const won = state.winner === 'player'
  useEffect(() => {
    sound.play(won ? 'win' : 'lose')
  }, [sound, won])
  const mine = stats.player
  const accuracy =
    mine.shots === 0
      ? t('battle.stats.none')
      : t('battle.stats.percent', {
          value: Math.round((mine.hits / mine.shots) * 100),
        })
  const accuracyShare =
    mine.shots === 0 ? 0 : Math.round((mine.hits / mine.shots) * 100)
  const left = shipsAfloat(
    deckFleetStatus(state.boards.player.ships, state.boards.player.incoming),
  )

  function playAgain() {
    controller.cancel()
    game.getState().newGame(Date.now() >>> 0)
  }

  return (
    <main className={styles['screen']}>
      <section className={styles['summary']} data-result={won ? 'win' : 'lose'}>
        <span aria-hidden="true" className={styles['corner']} />
        <span aria-hidden="true" className={styles['corner']} />
        <p aria-hidden="true" className={styles['stamp']}>
          {t(won ? 'result.stampWin' : 'result.stampLose')}
        </p>
        <h1 ref={headingRef} tabIndex={-1} className={styles['title']}>
          {t(won ? 'result.win' : 'result.lose')}
        </h1>
        <p className={styles['lead']}>
          {t(won ? 'result.winText' : 'result.loseText')}
        </p>
        <dl className={styles['stats']}>
          <div>
            <dt>{t('result.shots')}</dt>
            <dd>{mine.shots}</dd>
          </div>
          <div>
            <dt>{t('result.hits')}</dt>
            <dd>{mine.hits}</dd>
          </div>
          <div>
            <dt>{t('result.accuracy')}</dt>
            <dd>{accuracy}</dd>
            <span
              aria-hidden="true"
              className={styles['meter']}
              style={{ '--value': `${accuracyShare}%` } as CSSProperties}
            />
          </div>
          <div>
            <dt>{t('result.shipsLeft')}</dt>
            <dd>{t('result.ofTotal', { count: left, total: FLEET.length })}</dd>
          </div>
        </dl>
        <div className={styles['actions']}>
          <Button variant="primary" onClick={playAgain}>
            {t('result.playAgain')}
          </Button>
          <Button onClick={() => game.getState().exitToMenu()}>
            {t('common.backToMenu')}
          </Button>
        </div>
      </section>

      <div className={styles['board']}>
        <Board
          label={t('result.boardLabel')}
          ships={state.boards.ai.ships}
          shots={state.boards.ai.incoming}
        />
      </div>
    </main>
  )
}

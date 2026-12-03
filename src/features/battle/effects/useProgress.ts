import { useEffect, useState } from 'react'

/** Progress from 0 to 1 over `durationMs`, updated every animation frame. */
export function useProgress(durationMs: number): number {
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    const start = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / durationMs)
      setProgress(p)
      if (p < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [durationMs])
  return progress
}

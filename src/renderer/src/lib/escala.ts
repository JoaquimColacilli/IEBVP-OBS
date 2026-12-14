import { useLayoutEffect, useRef, useState } from 'react'

const ANCHO = 1920

export function useEscala<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T | null>(null)
  const [scale, setScale] = useState(0.2)

  useLayoutEffect(() => {
    const node = ref.current
    if (!node) return
    const measure = (): void => {
      const next = node.clientWidth / ANCHO
      setScale((current) => (Math.abs(current - next) < 0.0005 ? current : next))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return [ref, scale]
}

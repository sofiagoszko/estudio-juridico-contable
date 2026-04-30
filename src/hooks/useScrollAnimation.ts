import { useEffect, useRef, useState } from 'react'

interface UseScrollAnimationReturn {
  ref: React.RefObject<HTMLDivElement | null>
  isVisible: boolean
}

/**
 * Hook que detecta cuando un elemento entra al viewport.
 * Usado para activar animaciones al hacer scroll.
 */
export function useScrollAnimation(threshold = 0.15): UseScrollAnimationReturn {
  const ref = useRef<HTMLDivElement>(null)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
          observer.unobserve(entry.target) // Solo anima una vez
        }
      },
      { threshold }
    )

    const el = ref.current
    if (el) observer.observe(el)

    return () => observer.disconnect()
  }, [threshold])

  return { ref, isVisible }
}

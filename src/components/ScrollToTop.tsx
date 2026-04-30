import { useState, useEffect } from 'react'
import { ArrowUp } from 'lucide-react'

export default function ScrollToTop() {
  const [visible, setVisible] = useState<boolean>(false)

  useEffect(() => {
    const handleScroll = (): void => setVisible(window.scrollY > 400)
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollUp = (): void => window.scrollTo({ top: 0, behavior: 'smooth' })

  if (!visible) return null

  return (
    <button
      onClick={scrollUp}
      aria-label="Volver al inicio"
      className="fixed bottom-24 right-5 z-40 bg-primary text-white p-3 rounded-full shadow-lg hover:bg-primary-light transition-all duration-200 hover:scale-110"
    >
      <ArrowUp size={18} />
    </button>
  )
}

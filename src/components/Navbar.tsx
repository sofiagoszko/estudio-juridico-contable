import { useState, useEffect } from 'react'
import { Menu, X } from 'lucide-react'
import { ESTUDIO, NAV_LINKS } from '../constants'

export default function Navbar() {
  const [menuAbierto, setMenuAbierto] = useState<boolean>(false)
  const [scrolled, setScrolled] = useState<boolean>(false)

  useEffect(() => {
    const handleScroll = (): void => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const cerrarMenu = (): void => setMenuAbierto(false)

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled ? 'bg-primary shadow-lg py-3' : 'bg-primary/95 py-5'
      }`}
    >
      <nav className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between">

        {/* Logo */}
        <a
          href="#hero"
          className="font-serif text-white text-xl font-semibold tracking-wide hover:opacity-80 transition-opacity"
        >
          {ESTUDIO.nombreCorto}
          <span className="text-cream/60 font-sans text-sm font-normal ml-2 hidden sm:inline">
            Estudio Jurídico
          </span>
        </a>

        {/* Links desktop */}
        <ul className="hidden md:flex items-center gap-8">
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="text-cream/80 hover:text-white text-sm font-medium tracking-wide transition-colors duration-200 relative group"
              >
                {link.label}
                <span className="absolute -bottom-1 left-0 w-0 h-px bg-white transition-all duration-300 group-hover:w-full" />
              </a>
            </li>
          ))}
        </ul>

        {/* CTA desktop */}
        <a
          href="#contacto"
          className="hidden md:inline-flex items-center gap-2 bg-white text-primary px-5 py-2 text-sm font-medium rounded hover:bg-cream transition-colors duration-200"
        >
          Consulta gratuita
        </a>

        {/* Hamburguesa mobile */}
        <button
          onClick={() => setMenuAbierto(!menuAbierto)}
          className="md:hidden text-white p-2 rounded hover:bg-white/10 transition-colors"
          aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
        >
          {menuAbierto ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {/* Menú mobile */}
      <div
        className={`md:hidden overflow-hidden transition-all duration-300 ${
          menuAbierto ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <ul className="bg-primary border-t border-white/10 px-4 py-2 flex flex-col gap-1">
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                onClick={cerrarMenu}
                className="block text-cream/80 hover:text-white py-3 text-sm font-medium border-b border-white/5 transition-colors"
              >
                {link.label}
              </a>
            </li>
          ))}
          <li className="pt-3 pb-2">
            <a
              href="#contacto"
              onClick={cerrarMenu}
              className="block text-center bg-white text-primary px-4 py-2.5 text-sm font-medium rounded hover:bg-cream transition-colors"
            >
              Consulta gratuita
            </a>
          </li>
        </ul>
      </div>
    </header>
  )
}

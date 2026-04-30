import { Mail, MapPin, Clock } from 'lucide-react'
import { ESTUDIO, NAV_LINKS } from '../constants'

export default function Footer() {
  const anio = new Date().getFullYear()

  return (
    <footer className="bg-primary text-cream/70">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">

          {/* Identidad */}
          <div>
            <p className="font-serif text-white text-2xl font-semibold mb-3">
              {ESTUDIO.nombreCorto}
            </p>
            <p className="text-sm leading-relaxed mb-4">{ESTUDIO.slogan}</p>
          </div>

          {/* Navegación */}
          <div>
            <p className="text-white font-medium mb-4 text-sm uppercase tracking-wider">
              Secciones
            </p>
            <ul className="space-y-2">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="text-sm hover:text-white transition-colors duration-200"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contacto */}
          <div>
            <p className="text-white font-medium mb-4 text-sm uppercase tracking-wider">
              Contacto
            </p>
            <ul className="space-y-3">
              <li className="flex items-center gap-2 text-sm">
                <Mail size={15} className="text-cream/50 shrink-0" />
                <a
                  href={`mailto:${ESTUDIO.email}`}
                  className="hover:text-white transition-colors"
                >
                  {ESTUDIO.email}
                </a>
              </li>
              <li className="flex items-start gap-2 text-sm">
                <MapPin size={15} className="text-cream/50 shrink-0 mt-0.5" />
                <span>{ESTUDIO.direccion}</span>
              </li>
              <li className="flex items-center gap-2 text-sm">
                <Clock size={15} className="text-cream/50 shrink-0" />
                <span>{ESTUDIO.horario}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 mt-10 pt-6 text-xs text-cream/40 text-center">
          © {anio} {ESTUDIO.nombre}. Todos los derechos reservados.
        </div>
      </div>
    </footer>
  )
}

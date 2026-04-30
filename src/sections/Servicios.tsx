import { Scale, Briefcase, Users, Calculator, FileText, Building, type LucideIcon } from 'lucide-react'
import { SERVICIOS } from '../constants'
import { useScrollAnimation } from '../hooks/useScrollAnimation'
import type { Servicio } from '../types'

// Mapa tipado de nombre de ícono → componente LucideIcon
const ICONOS: Record<string, LucideIcon> = {
  Scale,
  Briefcase,
  Users,
  Calculator,
  FileText,
  Building,
}

interface TarjetaServicioProps {
  servicio: Servicio
  index: number
}

function TarjetaServicio({ servicio, index }: TarjetaServicioProps) {
  const { ref, isVisible } = useScrollAnimation()
  const Icono = ICONOS[servicio.icono] ?? Scale

  return (
    <div
      ref={ref}
      className={`bg-white border border-primary/8 rounded-lg p-7 hover:shadow-md hover:-translate-y-1 transition-all duration-300 ${
        isVisible ? 'animate-fade-up' : 'opacity-0'
      }`}
      style={{ animationDelay: `${index * 80}ms` }}
    >
      <div className="w-11 h-11 bg-primary/8 rounded-lg flex items-center justify-center mb-5">
        <Icono size={22} className="text-primary" />
      </div>
      <h3 className="font-serif text-lg font-semibold text-primary mb-2">
        {servicio.titulo}
      </h3>
      <p className="text-primary/60 text-sm leading-relaxed">
        {servicio.descripcion}
      </p>
    </div>
  )
}

export default function Servicios() {
  const { ref, isVisible } = useScrollAnimation()

  return (
    <section id="servicios" className="py-20 sm:py-28 bg-cream">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">

        <div
          ref={ref}
          className={`text-center mb-14 ${isVisible ? 'animate-fade-up' : 'opacity-0'}`}
        >
          <p className="text-primary/40 text-xs tracking-[0.2em] uppercase mb-3">Lo que hacemos</p>
          <h2 className="font-serif text-3xl sm:text-4xl text-primary font-semibold mb-4">
            Áreas de práctica
          </h2>
          <p className="text-primary/60 max-w-xl mx-auto text-sm leading-relaxed">
            Cubrimos un amplio espectro de necesidades legales y contables para personas, emprendedores y empresas.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {SERVICIOS.map((servicio, i) => (
            <TarjetaServicio key={servicio.id} servicio={servicio} index={i} />
          ))}
        </div>
      </div>
    </section>
  )
}

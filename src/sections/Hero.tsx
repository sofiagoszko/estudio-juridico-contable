import { ArrowDown } from 'lucide-react'
import { ESTUDIO } from '../constants'

export default function Hero() {
  return (
    <section
      id="hero"
      className="min-h-screen bg-primary flex flex-col items-center justify-center text-center px-4 sm:px-6 pt-20 relative overflow-hidden"
    >
      {/* Patrón decorativo de fondo */}
      <div
        className="absolute inset-0 opacity-5"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, #EDEDE9 1px, transparent 0)`,
          backgroundSize: '40px 40px',
        }}
      />

      <div className="relative z-10 max-w-4xl mx-auto">
        <p className="text-cream/50 text-xs sm:text-sm tracking-[0.25em] uppercase mb-6 animate-fade-up">
          Estudio Jurídico y Contable
        </p>

        <h1 className="font-serif text-white text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-semibold leading-tight mb-6 animate-fade-up delay-100">
          Asesoramiento legal <br className="hidden sm:block" />
          <span className="text-cream/70">con respaldo profesional</span>
        </h1>

        <p className="text-cream/60 text-base sm:text-lg max-w-xl mx-auto leading-relaxed mb-10 animate-fade-up delay-200">
          {ESTUDIO.slogan}. Derecho civil, comercial, laboral y asesoría contable e impositiva.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center animate-fade-up delay-300">
          <a
            href="#contacto"
            className="bg-white text-primary px-8 py-3.5 font-medium text-sm rounded hover:bg-cream transition-colors duration-200"
          >
            Consulta gratuita
          </a>
          <a
            href="#servicios"
            className="border border-white/30 text-white px-8 py-3.5 font-medium text-sm rounded hover:bg-white/10 transition-colors duration-200"
          >
            Ver servicios
          </a>
        </div>
      </div>

      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
        <a href="#servicios" aria-label="Ir a servicios">
          <ArrowDown size={20} className="text-cream/40" />
        </a>
      </div>
    </section>
  )
}

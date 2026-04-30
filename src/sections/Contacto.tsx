import { Mail, MapPin, Clock, MessageCircle } from 'lucide-react'
import ContactForm from '../components/ContactForm'
import { ESTUDIO, EQUIPO } from '../constants'
import { useScrollAnimation } from '../hooks/useScrollAnimation'

export default function Contacto() {
  const { ref, isVisible } = useScrollAnimation()

  return (
    <section id="contacto" className="py-20 sm:py-28 bg-cream">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">

        <div
          ref={ref}
          className={`text-center mb-14 ${isVisible ? 'animate-fade-up' : 'opacity-0'}`}
        >
          <p className="text-primary/40 text-xs tracking-[0.2em] uppercase mb-3">Hablemos</p>
          <h2 className="font-serif text-3xl sm:text-4xl text-primary font-semibold mb-4">
            Contacto
          </h2>
          <p className="text-primary/60 max-w-xl mx-auto text-sm leading-relaxed">
            Completá el formulario o escribinos directamente por WhatsApp. Respondemos a la brevedad.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-12">

          {/* Datos + WhatsApp */}
          <div className="lg:col-span-2 space-y-8">

            <div className="bg-white rounded-lg p-7 border border-primary/8">
              <h3 className="font-serif text-lg text-primary font-semibold mb-5">
                Información de contacto
              </h3>
              <ul className="space-y-4">
                <li className="flex items-start gap-3">
                  <Mail size={16} className="text-primary/40 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-primary/40 mb-0.5">Email</p>
                    <a
                      href={`mailto:${ESTUDIO.email}`}
                      className="text-sm text-primary hover:text-primary/60 transition-colors"
                    >
                      {ESTUDIO.email}
                    </a>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <MapPin size={16} className="text-primary/40 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-primary/40 mb-0.5">Ubicación</p>
                    <p className="text-sm text-primary">{ESTUDIO.direccion}</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <Clock size={16} className="text-primary/40 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-primary/40 mb-0.5">Horario</p>
                    <p className="text-sm text-primary">{ESTUDIO.horario}</p>
                  </div>
                </li>
              </ul>
            </div>

            <div className="bg-white rounded-lg p-7 border border-primary/8">
              <h3 className="font-serif text-lg text-primary font-semibold mb-5">
                WhatsApp directo
              </h3>
              <div className="space-y-3">
                {EQUIPO.map((miembro) => (
                  <a
                    key={miembro.id}
                    href={`https://wa.me/${miembro.whatsapp}?text=${miembro.whatsappMensaje}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-3 rounded-lg border border-green-100 hover:bg-green-50 transition-colors duration-200 group"
                  >
                    <div className="w-9 h-9 bg-green-500 rounded-full flex items-center justify-center shrink-0">
                      <MessageCircle size={16} className="text-white" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-primary group-hover:text-green-700 transition-colors">
                        {miembro.nombre}
                      </p>
                      <p className="text-xs text-primary/50">{miembro.rol}</p>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Formulario */}
          <div className="lg:col-span-3 bg-white rounded-lg p-7 sm:p-10 border border-primary/8">
            <h3 className="font-serif text-lg text-primary font-semibold mb-6">
              Envianos tu consulta
            </h3>
            <ContactForm />
          </div>
        </div>
      </div>
    </section>
  )
}

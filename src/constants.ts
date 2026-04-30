import type { EstudioInfo } from './types/EstudioInfo'
import type { MiembroEquipo } from './types/MiembroEquipo'
import type { Servicio } from './types/Servicio'
import type { NavLink } from './types/NavLink'
import fotoAbogada from './assets/foto-abogada-maslak.webp'

// A COMPLETAR

// ============================================================
// DATOS DEL ESTUDIO
// ============================================================

export const ESTUDIO: EstudioInfo = {
  nombre: 'Estudio Jurídico y Contable',
  nombreCorto: 'EJC',
  slogan: 'Asesoramiento profesional con compromiso real',
  email: 'contacto@estudiojuridico.com.ar', 
  direccion: 'Buenos Aires, Argentina',      
  horario: 'Lunes a Viernes, 9:00 a 18:00',
}

// ============================================================
// EQUIPO 
// ============================================================

export const EQUIPO: MiembroEquipo[] = [
  {
    id: 'abogada',
    nombre: 'Abog. Nadia Nikol Maslak',          
    rol: 'Abogada',
    especialidad: 'Derecho Laboral, Civil y Comercial, Familia y Sucesiones',  
    foto: fotoAbogada,                                 
    whatsapp: '5491168166928',                  
    whatsappMensaje: 'Hola%2C%20me%20contacto%20desde%20la%20página%20%20del%20estudio.',
  },
  {
    id: 'contadora',
    nombre: 'Tatiana Soledad Maslak',           
    rol: 'Asesora Contable',
    especialidad: 'Contabilidad y Asesoría Impositiva', 
    foto: null,                                 
    whatsapp: '5491121786865',                  
    whatsappMensaje: 'Hola%2C%20me%20contacto%20desde%20la%20página%20%20del%20estudio.',
  },
]

// ============================================================
// SERVICIOS
// ============================================================

export const SERVICIOS: Servicio[] = [
  {
    id: 'civil',
    titulo: 'Derecho Civil',
    descripcion: 'Asesoramiento en contratos, familia, sucesiones y responsabilidad civil.',
    icono: 'Scale',
  },
  {
    id: 'comercial',
    titulo: 'Derecho Comercial',
    descripcion: 'Constitución de sociedades, contratos comerciales y resolución de conflictos.',
    icono: 'Briefcase',
  },
  {
    id: 'laboral',
    titulo: 'Derecho Laboral',
    descripcion: 'Representación de empleados y empleadores en conflictos laborales.',
    icono: 'Users',
  },
  {
    id: 'contable',
    titulo: 'Asesoría Contable',
    descripcion: 'Balances, declaraciones impositivas y planificación fiscal.',
    icono: 'Calculator',
  },
  {
    id: 'impositivo',
    titulo: 'Asesoría Impositiva',
    descripcion: 'Optimización fiscal, AFIP y gestión de impuestos para personas y empresas.',
    icono: 'FileText',
  },
  {
    id: 'societario',
    titulo: 'Derecho Societario',
    descripcion: 'Estructuración, reorganización y liquidación de empresas.',
    icono: 'Building',
  },
]

// ============================================================
// LINKS DE NAVEGACIÓN
// ============================================================

export const NAV_LINKS: NavLink[] = [
  { label: 'Inicio',    href: '#hero' },
  { label: 'Servicios', href: '#servicios' },
  { label: 'Equipo',    href: '#equipo' },
  { label: 'Contacto',  href: '#contacto' },
]

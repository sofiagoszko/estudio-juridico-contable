# Estudio Jurídico y Contable — Sitio Web

SPA desarrollada con **React + TypeScript + Vite + Tailwind CSS**.

---

## Inicio rápido

```bash
npm install
cp .env.example .env   
npm run dev
npm run typecheck      
```

---

## Qué hay que cambiar

**`src/constants.ts`** — archivo central con todos los datos:
- Nombre, email, dirección, horario del estudio
- Datos del equipo (nombres, especialidades, fotos)
- Números de WhatsApp: `549` + código sin 0 + número sin 15
- Servicios ofrecidos

**`.env`**:
```
VITE_EMAILJS_SERVICE_ID=service_xxx
VITE_EMAILJS_TEMPLATE_ID=template_xxx
VITE_EMAILJS_PUBLIC_KEY=xxx
```

**Fotos del equipo** — poné las imágenes en `src/assets/` e importalas en `constants.ts`.

---

## Estructura

```
src/
├── components/         Navbar, Footer, ContactForm, WhatsAppButton, ScrollToTop
├── sections/           Hero, Servicios, Equipo, Contacto
├── hooks/              useScrollAnimation.ts
├── types.ts            Interfaces compartidas
├── constants.ts        Datos del estudio
└── vite-env.d.ts       Tipos de variables de entorno
```

---

## Seguridad

- Honeypot anti-spam en el formulario
- Validación tipada con TypeScript
- `rel="noopener noreferrer"` en links externos

---


## 🛠️ Comandos

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor local en localhost:5173 |
| `npm run typecheck` | Verifica tipos sin compilar |
| `npm run build` | Build de producción en /dist |
| `npm run preview` | Preview del build |

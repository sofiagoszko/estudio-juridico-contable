import { Container } from '@/components/Container';
import { Link } from '@/components/Link';
import { ANCHORS, HOME_PATH } from '@/features/layout/navigation';

const LINKS = [
  { label: 'Ir al inicio', href: HOME_PATH },
  { label: 'Servicios jurídicos', href: `${HOME_PATH}#${ANCHORS.juridica}` },
  { label: 'Servicios contables', href: `${HOME_PATH}#${ANCHORS.contable}` },
  { label: 'Contacto', href: `${HOME_PATH}#${ANCHORS.contact}` },
];

export function NotFoundPage() {
  return (
    <div className="pt-header">
      <Container>
        <div className="flex max-w-180 flex-col items-start gap-6 py-section">
          <h1 className="font-serif text-h2 text-night-900">No encontramos esta página</h1>
          <p>Puede que la dirección esté mal escrita o que la página ya no exista.</p>
          <ul className="flex flex-col items-start">
            {LINKS.map(({ label, href }) => (
              <li key={href}>
                <Link variant="action" href={href}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </div>
  );
}

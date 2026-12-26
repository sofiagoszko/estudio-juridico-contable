import { Component, type ReactNode } from 'react';
import { ErrorScreen } from '@/features/content-status/ErrorScreen';

interface ErrorBoundaryProps {
  children: ReactNode;
  onReload?: () => void;
}

const reloadPage = () => window.location.reload();

export class ErrorBoundary extends Component<ErrorBoundaryProps, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (!this.state.failed) {
      return this.props.children;
    }
    return (
      <ErrorScreen
        title="No pudimos mostrar la página"
        message="Puede ser un problema de conexión o que haya una versión nueva del sitio. Recargá la página para volver a intentarlo."
        actionLabel="Recargar"
        onAction={this.props.onReload ?? reloadPage}
      />
    );
  }
}

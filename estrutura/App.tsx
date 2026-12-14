import ErrorBoundary from './ErrorBoundary';
import FluxoTelas from './FluxoTelas';

export default function App() {
  return (
    <ErrorBoundary>
      <FluxoTelas />
    </ErrorBoundary>
  );
}

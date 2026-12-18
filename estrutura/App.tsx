import { SafeAreaProvider } from 'react-native-safe-area-context';

import ErrorBoundary from './ErrorBoundary';
import FluxoTelas from './FluxoTelas';

export default function App() {
  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <FluxoTelas />
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}

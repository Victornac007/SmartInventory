import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { AppFeedbackProvider } from './components/AppFeedbackProvider.tsx';
import { installGenieModalEngine } from './lib/genieMotion.ts';
import { applyColorPaletteToDocument, getStoredColorPalette } from './lib/colorPalettes.ts';
import './index.css';

applyColorPaletteToDocument(getStoredColorPalette());
installGenieModalEngine();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <AppFeedbackProvider>
        <App />
      </AppFeedbackProvider>
    </ErrorBoundary>
  </StrictMode>,
);

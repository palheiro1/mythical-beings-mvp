import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { I18nextProvider } from 'react-i18next';
import './index.css'; // Ensure index.css is imported
import App from './App.js'; // Add .js extension
import { AppErrorBoundary } from './components/AppErrorBoundary.js';
import { changeLocale } from './i18n/changeLocale.js';
import { i18n, i18nReady } from './i18n/i18n.js';
import { resolveInitialLocale } from './i18n/preferences.js';
import { startCloudflareWebAnalytics } from './utils/cloudflareWebAnalytics.js';
import { installGlobalErrorHandlers, startRumCollection } from './utils/telemetry.js';

installGlobalErrorHandlers();
startRumCollection();
startCloudflareWebAnalytics();

/**
 * Bootstrap: wait for the shared i18next instance, then apply the stored or
 * browser-derived locale before the first render so a saved German/Spanish/French
 * choice never flashes English. Startup does not persist the derived preference;
 * only an explicit choice by the user is stored.
 */
async function bootstrap(): Promise<void> {
  await i18nReady;
  const initialLocale = resolveInitialLocale();
  if (initialLocale !== i18n.language) await changeLocale(initialLocale, { persist: false });

  createRoot(document.getElementById('root')!).render(
    <AppErrorBoundary>
      <StrictMode>
        <I18nextProvider i18n={i18n}>
          <App />
        </I18nextProvider>
      </StrictMode>
    </AppErrorBoundary>,
  );
}

void bootstrap();

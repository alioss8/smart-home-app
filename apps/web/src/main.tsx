import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HomeStore, MockAdapter } from '@smart-home/core';
import { HomeStoreProvider } from '@smart-home/core/react';
import { App } from './App';
import './styles.css';

const store = new HomeStore(new MockAdapter({ failureRate: 0.05 }));
void store.start();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HomeStoreProvider store={store}>
      <App />
    </HomeStoreProvider>
  </StrictMode>,
);

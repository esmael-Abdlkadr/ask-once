import './app/zod-without-eval';
import '@fontsource-variable/geist';
import './app/base.css';
import './app/phone.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/app';

const root = document.getElementById('root');
if (!root) {
  throw new Error('The page has no root element.');
}
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

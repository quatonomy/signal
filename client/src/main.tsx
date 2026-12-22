import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const root = document.getElementById('root');

if (!root) {
  throw new Error('Signal root element not found');
}

createRoot(root).render(
  <StrictMode>
    <a href="#main-content">Skip to main content</a>
    <main id="main-content" tabIndex={-1}>
      <h1>Signal</h1>
      <p>The Signal application is ready for development.</p>
    </main>
  </StrictMode>,
);

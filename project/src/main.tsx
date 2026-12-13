import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './themes.css';
import './arcade.css';

// A phone left on the lobby during a deploy may still request the previous
// game bundle. Retry the current room URL once without creating a reload loop.
window.addEventListener('vite:preloadError', (event) => {
  if (!navigator.onLine) return;
  try {
    const key = 'arena:last-bundle-retry';
    const now = Date.now();
    if (now - Number(sessionStorage.getItem(key)) < 60_000) return;
    sessionStorage.setItem(key, String(now));
    event.preventDefault();
    window.location.reload();
  } catch {
    // Let the original error surface when browser storage is blocked.
  }
});

// Safari mobile viewport fix: set --app-height to the actual visible height
// This handles the dynamic toolbar that changes the usable area
function setAppHeight() {
  const vh = window.visualViewport?.height ?? window.innerHeight;
  document.documentElement.style.setProperty('--app-height', `${vh}px`);
}
setAppHeight();
window.addEventListener('resize', setAppHeight);
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', setAppHeight);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

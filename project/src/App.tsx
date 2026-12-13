import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Home } from './pages/Home';
import { initServerTimeOffset } from './lib/firebase';

const Game = lazy(() => import('./pages/Game').then(module => ({ default: module.Game })));
const PubDerby = lazy(() => import('./pages/PubDerby'));

function App() {
  useEffect(() => {
    initServerTimeOffset();
  }, []);

  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen min-h-[100dvh] bg-[var(--felt)] text-[var(--paper)]">
          <Suspense fallback={<div className="arena-night" role="status">Laddar arenan…</div>}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/game/:partyId" element={<Game />} />
              <Route path="/pubderbyt" element={<PubDerby />} />
            </Routes>
          </Suspense>
        </div>
      </MotionConfig>
    </Router>
  );
}

export default App;

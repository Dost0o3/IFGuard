import { useEffect } from 'react';
import { useAuthStore } from './store/authStore';
import { usePinStore } from './store/pinStore';
import { Auth } from './components/Auth';
import { Dashboard } from './components/Dashboard';
import { PinLock } from './components/PinLock';
import { SwUpdateBanner, InstallPrompt, IosInstallHint } from './components/PwaPrompts';
import './styles/global.css';

export default function App() {
  const { user, loading, initialize } = useAuthStore();
  const { isLocked, hasPin, initialize: initPin, checkInactivity } = usePinStore();

  useEffect(() => {
    initialize();
    initPin();
  }, [initialize, initPin]);

  // Periodically check for inactivity-triggered lock
  useEffect(() => {
    const interval = setInterval(checkInactivity, 30_000);
    return () => clearInterval(interval);
  }, [checkInactivity]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', flexDirection: 'column', gap: '20px', background: '#000' }}>
        <div className="app-bg" />
        <div className="grid-overlay" />
        <img
          src="/6f5b4660-e854-40fe-90de-84e94a7bff53.jpg"
          alt="IFGuard"
          style={{
            width: '72px',
            height: '72px',
            borderRadius: '16px',
            objectFit: 'cover',
            border: '1px solid rgba(0,212,255,0.2)',
            animation: 'pulse-glow 2s ease-in-out infinite',
            zIndex: 1,
          }}
        />
        <p style={{ color: 'rgba(0,212,255,0.6)', fontSize: '12px', letterSpacing: '3px', textTransform: 'uppercase', zIndex: 1 }}>
          Initializing...
        </p>
      </div>
    );
  }

  if (!user) return <Auth />;

  // Show PIN lock screen when vault is locked (PIN is set and triggered)
  if (hasPin && isLocked) return <PinLock />;

  return (
    <>
      <Dashboard />
      <SwUpdateBanner />
      <InstallPrompt />
      <IosInstallHint />
    </>
  );
}

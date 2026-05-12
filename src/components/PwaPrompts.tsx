import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

// Fires when a new SW version is available
export function SwUpdateBanner() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegistered(r) {
      // Poll for updates every 60 s while the app is open
      if (r) setInterval(() => r.update(), 60_000);
    },
  });

  if (!needRefresh) return null;

  return (
    <div style={{
      position: 'fixed',
      bottom: '20px',
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 9999,
      background: 'rgba(10,10,10,0.97)',
      border: '1px solid rgba(0,212,255,0.3)',
      borderRadius: '14px',
      padding: '14px 20px',
      display: 'flex',
      alignItems: 'center',
      gap: '16px',
      boxShadow: '0 4px 32px rgba(0,0,0,0.7), 0 0 0 1px rgba(0,212,255,0.1)',
      animation: 'fadeIn 0.3s ease',
      minWidth: '280px',
      maxWidth: '90vw',
    }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: '13px', fontWeight: 600, color: '#fff', letterSpacing: '0.3px', marginBottom: '2px' }}>
          Update Available
        </div>
        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
          A new version of IFGuard is ready.
        </div>
      </div>
      <div style={{ display: 'flex', gap: '8px' }}>
        <button
          onClick={() => setNeedRefresh(false)}
          style={{
            background: 'transparent',
            border: '1px solid rgba(255,255,255,0.1)',
            color: 'var(--text-muted)',
            padding: '7px 12px',
            borderRadius: '8px',
            fontSize: '12px',
            cursor: 'pointer',
          }}
        >
          Later
        </button>
        <button
          onClick={() => updateServiceWorker(true)}
          style={{
            background: 'var(--accent-cyan)',
            border: 'none',
            color: '#000',
            padding: '7px 14px',
            borderRadius: '8px',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            letterSpacing: '0.5px',
          }}
        >
          Update
        </button>
      </div>
    </div>
  );
}

// Install-to-home-screen prompt
export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Don't show if already installed (standalone mode)
    if (window.matchMedia('(display-mode: standalone)').matches) return;
    if (sessionStorage.getItem('ifguard_install_dismissed')) return;

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      // Delay to avoid showing immediately on load
      setTimeout(() => setVisible(true), 3000);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') setVisible(false);
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setVisible(false);
    setDismissed(true);
    sessionStorage.setItem('ifguard_install_dismissed', '1');
  };

  if (!visible || dismissed) return null;

  return (
    <div style={{
      position: 'fixed',
      bottom: '20px',
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 9998,
      background: 'rgba(6,6,6,0.98)',
      border: '1px solid rgba(0,212,255,0.25)',
      borderRadius: '16px',
      padding: '16px 20px',
      display: 'flex',
      alignItems: 'center',
      gap: '14px',
      boxShadow: '0 8px 40px rgba(0,0,0,0.8), 0 0 0 1px rgba(0,212,255,0.08)',
      animation: 'fadeIn 0.4s ease',
      minWidth: '300px',
      maxWidth: '92vw',
    }}>
      <img
        src="/icons/icon-72x72.png"
        alt="IFGuard"
        style={{ width: '44px', height: '44px', borderRadius: '10px', flexShrink: 0 }}
      />
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: '14px', fontWeight: 700, color: '#fff', letterSpacing: '0.3px', fontFamily: 'Rajdhani, sans-serif' }}>
          Install IFGuard
        </div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px', lineHeight: 1.4 }}>
          Add to home screen for a native app experience
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <button
          onClick={handleInstall}
          style={{
            background: 'linear-gradient(135deg, rgba(0,212,255,0.15) 0%, rgba(0,212,255,0.08) 100%)',
            border: '1px solid rgba(0,212,255,0.35)',
            color: 'var(--accent-cyan)',
            padding: '8px 16px',
            borderRadius: '9px',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            letterSpacing: '0.8px',
            whiteSpace: 'nowrap',
          }}
        >
          Install
        </button>
        <button
          onClick={handleDismiss}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-muted)',
            fontSize: '11px',
            cursor: 'pointer',
            padding: '2px',
            textAlign: 'center',
          }}
        >
          Not now
        </button>
      </div>
    </div>
  );
}

// iOS-specific install instructions (Safari doesn't fire beforeinstallprompt)
export function IosInstallHint() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
    const dismissed = sessionStorage.getItem('ifguard_ios_hint_dismissed');

    if (isIos && !isStandalone && !dismissed) {
      setTimeout(() => setVisible(true), 4000);
    }
  }, []);

  if (!visible) return null;

  return (
    <div style={{
      position: 'fixed',
      bottom: '24px',
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 9997,
      background: 'rgba(6,6,6,0.98)',
      border: '1px solid rgba(0,212,255,0.2)',
      borderRadius: '16px',
      padding: '16px 20px',
      maxWidth: '88vw',
      boxShadow: '0 8px 40px rgba(0,0,0,0.8)',
      animation: 'fadeIn 0.4s ease',
    }}>
      <button
        onClick={() => { setVisible(false); sessionStorage.setItem('ifguard_ios_hint_dismissed', '1'); }}
        style={{
          position: 'absolute', top: '10px', right: '12px',
          background: 'none', border: 'none', color: 'var(--text-muted)',
          fontSize: '18px', cursor: 'pointer', lineHeight: 1,
        }}
      >
        ×
      </button>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
        <img src="/icons/icon-72x72.png" alt="" style={{ width: '36px', height: '36px', borderRadius: '8px' }} />
        <div style={{ fontSize: '14px', fontWeight: 700, color: '#fff', fontFamily: 'Rajdhani, sans-serif' }}>
          Install IFGuard on iOS
        </div>
      </div>
      <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
        Tap the{' '}
        <span style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>Share</span>
        {' '}button (
        <svg style={{ display: 'inline', verticalAlign: 'middle' }} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8M16 6l-4-4-4 4M12 2v13"/>
        </svg>
        ), then{' '}
        <span style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>Add to Home Screen</span>.
      </p>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore';

export function Auth() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { signIn, signUp } = useAuthStore();

  const [showIosBanner, setShowIosBanner] = useState(false);
  const [showIosSteps, setShowIosSteps] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [androidInstalled, setAndroidInstalled] = useState(false);

  useEffect(() => {
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
    if (isStandalone) return;

    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (isIos) {
      setShowIosBanner(true);
      return;
    }

    const handler = (e: Event) => { e.preventDefault(); setInstallPrompt(e); };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleAndroidInstall = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') { setAndroidInstalled(true); setInstallPrompt(null); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isSignUp) {
        await signUp(email, password);
      } else {
        await signIn(email, password);
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', padding: '20px', position: 'relative' }}>
      <div className="app-bg" />
      <div className="grid-overlay" />

      <div style={{ width: '100%', maxWidth: '420px', zIndex: 1 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <div style={{ position: 'relative', display: 'inline-block', marginBottom: '20px' }}>
            <img
              src="/6f5b4660-e854-40fe-90de-84e94a7bff53.jpg"
              alt="IFGuard"
              style={{
                width: '120px',
                height: '120px',
                borderRadius: '24px',
                objectFit: 'cover',
                border: '1px solid rgba(0, 212, 255, 0.2)',
                boxShadow: '0 0 40px rgba(0, 212, 255, 0.15), 0 20px 60px rgba(0,0,0,0.8)',
                display: 'block',
                margin: '0 auto',
              }}
            />
            <div style={{
              position: 'absolute',
              inset: -1,
              borderRadius: '25px',
              background: 'linear-gradient(135deg, rgba(0,212,255,0.3) 0%, transparent 50%, rgba(192,192,192,0.1) 100%)',
              pointerEvents: 'none',
            }} />
          </div>

          <h1 style={{
            fontFamily: 'Rajdhani, sans-serif',
            fontSize: '40px',
            fontWeight: 700,
            letterSpacing: '6px',
            background: 'linear-gradient(180deg, #ffffff 0%, #c0c0c0 60%, #888888 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            marginBottom: '6px',
            textTransform: 'uppercase',
          }}>
            IFGUARD
          </h1>
          <p style={{
            fontSize: '13px',
            color: 'rgba(0, 212, 255, 0.7)',
            letterSpacing: '3px',
            textTransform: 'uppercase',
            fontWeight: 500,
          }}>
            Protect the Tribe
          </p>
        </div>

        {/* Card */}
        <div className="card" style={{ padding: '36px' }}>
          <div className="shield-bg-pattern" />
          <h2 style={{
            fontFamily: 'Rajdhani, sans-serif',
            fontSize: '20px',
            fontWeight: 600,
            letterSpacing: '2px',
            color: 'rgba(255,255,255,0.9)',
            marginBottom: '28px',
            textAlign: 'center',
          }}>
            {isSignUp ? 'CREATE ACCOUNT' : 'SECURE ACCESS'}
          </h2>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                required
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                required
                disabled={loading}
              />
            </div>

            {error && (
              <div className="error-message shake">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
                  <path d="M7 0C3.13 0 0 3.13 0 7s3.13 7 7 7 7-3.13 7-7-3.13-7-7-7zm.75 10.5h-1.5v-1.5h1.5v1.5zm0-3h-1.5V3.5h1.5V7.5z"/>
                </svg>
                {error}
              </div>
            )}

            <button
              type="submit"
              className="btn-primary"
              disabled={loading}
              style={{ width: '100%', marginTop: '8px', padding: '15px' }}
            >
              {loading ? (
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                  <svg style={{ animation: 'spin 1s linear infinite' }} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 12a9 9 0 11-6.219-8.56"/>
                  </svg>
                  Authenticating...
                </span>
              ) : isSignUp ? 'Join IFGuard' : 'Access Vault'}
            </button>
          </form>

          <div style={{ marginTop: '20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ flex: 1, height: '1px', background: 'var(--border-default)' }} />
            <span style={{ color: 'var(--text-muted)', fontSize: '12px', letterSpacing: '1px' }}>OR</span>
            <div style={{ flex: 1, height: '1px', background: 'var(--border-default)' }} />
          </div>

          <button
            type="button"
            className="btn-secondary"
            onClick={() => { setIsSignUp(!isSignUp); setError(''); }}
            disabled={loading}
            style={{ width: '100%', marginTop: '16px', textAlign: 'center' }}
          >
            {isSignUp ? 'Already have an account? Sign In' : 'New to IFGuard? Create Account'}
          </button>
        </div>

        {/* iOS install banner */}
        {showIosBanner && (
          <div style={{
            marginTop: '20px',
            background: 'rgba(0,212,255,0.05)',
            border: '1px solid rgba(0,212,255,0.25)',
            borderRadius: '16px',
            overflow: 'hidden',
          }}>
            <button
              onClick={() => setShowIosSteps(!showIosSteps)}
              style={{
                width: '100%',
                background: 'none',
                border: 'none',
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <div style={{
                width: '40px', height: '40px', borderRadius: '10px',
                background: 'rgba(0,212,255,0.1)', border: '1px solid rgba(0,212,255,0.2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
              }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" strokeWidth="1.5">
                  <path d="M12 2v13M8 11l4 4 4-4"/>
                  <rect x="3" y="17" width="18" height="4" rx="1"/>
                </svg>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '14px', fontWeight: 700, color: '#fff', fontFamily: 'Rajdhani', letterSpacing: '1px' }}>
                  Install IFGuard on iPhone
                </div>
                <div style={{ fontSize: '12px', color: 'var(--accent-cyan)', marginTop: '2px' }}>
                  Tap to see how →
                </div>
              </div>
              <svg
                width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(0,212,255,0.5)" strokeWidth="2"
                style={{ transform: showIosSteps ? 'rotate(180deg)' : undefined, transition: 'transform 0.2s', flexShrink: 0 }}
              >
                <path d="M6 9l6 6 6-6"/>
              </svg>
            </button>

            {showIosSteps && (
              <div style={{ padding: '0 20px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {[
                  {
                    step: '1',
                    icon: (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8M16 6l-4-4-4 4M12 2v13"/>
                      </svg>
                    ),
                    text: 'Tap the Share button',
                    sub: 'Bottom center of your Safari browser',
                  },
                  {
                    step: '2',
                    icon: (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <rect x="3" y="3" width="18" height="18" rx="3"/>
                        <path d="M12 8v8M8 12h8"/>
                      </svg>
                    ),
                    text: 'Tap "Add to Home Screen"',
                    sub: 'Scroll down in the share sheet',
                  },
                  {
                    step: '3',
                    icon: (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                    ),
                    text: 'Tap "Add" to confirm',
                    sub: 'IFGuard icon appears on your home screen',
                  },
                ].map(({ step, icon, text, sub }) => (
                  <div key={step} style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                    <div style={{
                      width: '32px', height: '32px', borderRadius: '50%', flexShrink: 0,
                      background: 'rgba(0,212,255,0.1)', border: '1px solid rgba(0,212,255,0.25)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: 'var(--accent-cyan)',
                    }}>
                      {icon}
                    </div>
                    <div style={{ paddingTop: '4px' }}>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: '#fff' }}>{text}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>{sub}</div>
                    </div>
                  </div>
                ))}

                <div style={{
                  marginTop: '4px',
                  padding: '10px 14px',
                  background: 'rgba(255,200,0,0.05)',
                  border: '1px solid rgba(255,200,0,0.15)',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: 'rgba(255,200,0,0.8)',
                  lineHeight: 1.6,
                }}>
                  Must be opened in <strong>Safari</strong> — Chrome on iOS does not support Add to Home Screen.
                </div>
              </div>
            )}
          </div>
        )}

        {/* Android install banner */}
        {installPrompt && !androidInstalled && (
          <div style={{
            marginTop: '20px',
            background: 'rgba(0,212,255,0.05)',
            border: '1px solid rgba(0,212,255,0.25)',
            borderRadius: '16px',
            padding: '16px 20px',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
          }}>
            <div style={{
              width: '40px', height: '40px', borderRadius: '10px',
              background: 'rgba(0,212,255,0.1)', border: '1px solid rgba(0,212,255,0.2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" strokeWidth="1.5">
                <path d="M12 2v13M8 11l4 4 4-4"/>
                <rect x="3" y="17" width="18" height="4" rx="1"/>
              </svg>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '14px', fontWeight: 700, color: '#fff', fontFamily: 'Rajdhani', letterSpacing: '1px' }}>
                Install IFGuard
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                Add to home screen for native app experience
              </div>
            </div>
            <button onClick={handleAndroidInstall} className="btn-primary" style={{ padding: '10px 18px', fontSize: '13px', whiteSpace: 'nowrap' }}>
              Install
            </button>
          </div>
        )}

        <p style={{
          textAlign: 'center',
          marginTop: '24px',
          color: 'var(--text-muted)',
          fontSize: '12px',
          letterSpacing: '1px',
        }}>
          SECURED BY IFGUARD · IFTRIBE ECOSYSTEM
        </p>
      </div>
    </div>
  );
}

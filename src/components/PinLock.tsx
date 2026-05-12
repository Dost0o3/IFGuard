import { useState, useEffect, useRef } from 'react';
import { usePinStore } from '../store/pinStore';

export function PinLock() {
  const { unlock, unlockBiometric, pinError, biometricAvailable } = usePinStore();
  const [digits, setDigits] = useState<string[]>([]);
  const [shaking, setShaking] = useState(false);
  const maxLen = 6;
  const containerRef = useRef<HTMLDivElement>(null);

  const handleDigit = async (d: string) => {
    if (digits.length >= maxLen) return;
    const next = [...digits, d];
    setDigits(next);

    if (next.length === maxLen) {
      const ok = await unlock(next.join(''));
      if (!ok) {
        setShaking(true);
        setTimeout(() => {
          setShaking(false);
          setDigits([]);
        }, 600);
      }
    }
  };

  const handleDelete = () => setDigits((prev) => prev.slice(0, -1));

  const handleBiometric = async () => {
    await unlockBiometric();
  };

  // Keyboard support
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') handleDigit(e.key);
      if (e.key === 'Backspace') handleDelete();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  const padKeys = ['1','2','3','4','5','6','7','8','9','','0','⌫'];

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: '#000',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      padding: '20px',
    }}>
      {/* Background effects */}
      <div className="app-bg" />
      <div className="grid-overlay" />

      <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: '320px', textAlign: 'center' }}>
        {/* Logo */}
        <img
          src="/6f5b4660-e854-40fe-90de-84e94a7bff53.jpg"
          alt="IFGuard"
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '14px',
            objectFit: 'cover',
            border: '1px solid rgba(0,212,255,0.2)',
            marginBottom: '20px',
            display: 'block',
            margin: '0 auto 20px',
          }}
        />

        <h2 style={{
          fontFamily: 'Rajdhani, sans-serif',
          fontSize: '22px',
          fontWeight: 700,
          letterSpacing: '3px',
          color: '#fff',
          marginBottom: '6px',
        }}>
          VAULT LOCKED
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '32px', letterSpacing: '1px' }}>
          Enter your PIN to continue
        </p>

        {/* Dot indicators */}
        <div
          ref={containerRef}
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '14px',
            marginBottom: '8px',
            animation: shaking ? 'shake 0.5s ease' : undefined,
          }}
        >
          {Array.from({ length: maxLen }).map((_, i) => (
            <div key={i} style={{
              width: '14px',
              height: '14px',
              borderRadius: '50%',
              border: '2px solid',
              borderColor: i < digits.length ? 'var(--accent-cyan)' : 'rgba(255,255,255,0.15)',
              background: i < digits.length ? 'var(--accent-cyan)' : 'transparent',
              boxShadow: i < digits.length ? '0 0 8px var(--accent-cyan)' : undefined,
              transition: 'all 0.15s ease',
            }} />
          ))}
        </div>

        {pinError && (
          <p style={{ color: '#ff6b6b', fontSize: '13px', marginBottom: '16px', minHeight: '20px' }}>
            {pinError}
          </p>
        )}
        {!pinError && <div style={{ height: '36px' }} />}

        {/* Number pad */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '12px',
          marginBottom: '20px',
        }}>
          {padKeys.map((key, i) => {
            if (key === '') return <div key={i} />;

            const isDelete = key === '⌫';
            return (
              <button
                key={i}
                onClick={() => isDelete ? handleDelete() : handleDigit(key)}
                style={{
                  height: '64px',
                  borderRadius: '14px',
                  background: isDelete ? 'transparent' : 'rgba(255,255,255,0.05)',
                  border: isDelete ? 'none' : '1px solid rgba(255,255,255,0.08)',
                  color: isDelete ? 'var(--text-muted)' : '#fff',
                  fontSize: isDelete ? '22px' : '24px',
                  fontFamily: 'Rajdhani, sans-serif',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  letterSpacing: '1px',
                }}
                onMouseEnter={(e) => {
                  if (!isDelete) {
                    (e.currentTarget as HTMLButtonElement).style.background = 'rgba(0,212,255,0.1)';
                    (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(0,212,255,0.3)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isDelete) {
                    (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.05)';
                    (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.08)';
                  }
                }}
              >
                {key}
              </button>
            );
          })}
        </div>

        {biometricAvailable && (
          <button
            onClick={handleBiometric}
            style={{
              background: 'transparent',
              border: '1px solid rgba(0,212,255,0.2)',
              color: 'var(--accent-cyan)',
              padding: '12px 24px',
              borderRadius: '10px',
              fontSize: '13px',
              letterSpacing: '1px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              margin: '0 auto',
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/>
              <path d="M12 6c-3.31 0-6 2.69-6 6"/>
              <path d="M12 10c-1.1 0-2 .9-2 2"/>
              <circle cx="12" cy="12" r="1"/>
            </svg>
            Use Biometrics
          </button>
        )}
      </div>
    </div>
  );
}

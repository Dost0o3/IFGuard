import { useState, useEffect } from 'react';
import { generateTOTP, generateHOTP } from '../lib/totp';
import type { Account } from '../types';

interface AccountCardProps {
  account: Account;
  onDelete: (id: string) => void;
  onUpdate: (id: string, updates: Partial<Account>) => void;
}

export function AccountCard({ account, onDelete, onUpdate }: AccountCardProps) {
  const [code, setCode] = useState('------');
  const [remaining, setRemaining] = useState(30);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (account.type === 'TOTP') {
      const updateCode = () => {
        const result = generateTOTP(account);
        setCode(result.code);
        setRemaining(result.remaining);
      };
      updateCode();
      const interval = setInterval(updateCode, 1000);
      return () => clearInterval(interval);
    } else {
      setCode(generateHOTP(account));
    }
  }, [account]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleRefresh = () => {
    if (account.type === 'HOTP') {
      onUpdate(account.id, { counter: (account.counter || 0) + 1 });
    }
  };

  const progress = account.type === 'TOTP' ? (remaining / account.period) * 100 : 100;
  const urgency = progress < 25;

  return (
    <div className="card fade-in" style={{ position: 'relative', padding: '20px' }}>
      <div className="shield-bg-pattern" />

      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
          {/* Service initial avatar */}
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '10px',
            background: 'rgba(0,212,255,0.08)',
            border: '1px solid rgba(0,212,255,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '16px',
            fontFamily: 'Rajdhani',
            fontWeight: 700,
            color: 'var(--accent-cyan)',
            flexShrink: 0,
          }}>
            {account.name.charAt(0).toUpperCase()}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{
              fontFamily: 'Rajdhani',
              fontSize: '16px',
              fontWeight: 600,
              letterSpacing: '1px',
              color: '#fff',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}>
              {account.name}
            </div>
            {account.label && (
              <div style={{
                fontSize: '11px',
                color: 'var(--accent-cyan)',
                letterSpacing: '1.5px',
                textTransform: 'uppercase',
                marginTop: '2px',
              }}>
                {account.label}
              </div>
            )}
          </div>
        </div>

        <button
          onClick={() => onDelete(account.id)}
          style={{
            background: 'transparent',
            border: '1px solid transparent',
            color: 'var(--text-muted)',
            width: '32px',
            height: '32px',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            flexShrink: 0,
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.color = '#ff6b6b';
            (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,60,60,0.3)';
            (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,60,60,0.08)';
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-muted)';
            (e.currentTarget as HTMLButtonElement).style.borderColor = 'transparent';
            (e.currentTarget as HTMLButtonElement).style.background = 'transparent';
          }}
          title="Remove account"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M1 3h12M5 3V1.5h4V3M3 3l.7 9.5h6.6L11 3"/>
          </svg>
        </button>
      </div>

      {/* Code area */}
      <div
        onClick={handleCopy}
        title="Click to copy"
        style={{
          position: 'relative',
          padding: '20px 16px',
          borderRadius: '12px',
          background: 'rgba(0,0,0,0.4)',
          border: `1px solid ${copied ? 'rgba(0,212,255,0.4)' : 'rgba(255,255,255,0.05)'}`,
          cursor: 'pointer',
          textAlign: 'center',
          marginBottom: '14px',
          transition: 'all 0.25s ease',
        }}
      >
        <div style={{
          fontFamily: "'Rajdhani', 'Courier New', monospace",
          fontSize: '38px',
          fontWeight: 700,
          letterSpacing: '10px',
          color: urgency ? '#ff6b6b' : '#d8d8d8',
          textShadow: urgency
            ? '0 0 12px rgba(255,100,100,0.5)'
            : '0 0 8px rgba(192,192,192,0.3)',
        }}>
          {code}
        </div>

        {/* Copy hint */}
        {!copied && (
          <div style={{
            marginTop: '8px',
            fontSize: '11px',
            color: 'var(--text-muted)',
            letterSpacing: '1px',
            textTransform: 'uppercase',
          }}>
            Tap to copy
          </div>
        )}

        {/* Copied state */}
        {copied && (
          <div style={{
            marginTop: '8px',
            fontSize: '11px',
            color: 'var(--accent-cyan)',
            letterSpacing: '1px',
            textTransform: 'uppercase',
            fontWeight: 600,
          }}>
            Copied to clipboard
          </div>
        )}
      </div>

      {/* Progress bar */}
      <div className="countdown" style={{ marginBottom: '14px' }}>
        <div
          className="countdown-bar"
          style={{
            width: `${progress}%`,
            background: urgency
              ? 'linear-gradient(90deg, rgba(255,60,60,0.5) 0%, #ff6b6b 100%)'
              : 'linear-gradient(90deg, rgba(0,212,255,0.3) 0%, var(--accent-cyan) 100%)',
            boxShadow: urgency ? '0 0 8px rgba(255,100,100,0.5)' : '0 0 8px var(--accent-cyan)',
          }}
        />
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '6px' }}>
          {[account.type, account.algorithm, `${account.digits}d`].map((tag) => (
            <span key={tag} style={{
              fontSize: '10px',
              padding: '3px 8px',
              borderRadius: '4px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.07)',
              color: 'var(--text-muted)',
              letterSpacing: '0.5px',
            }}>
              {tag}
            </span>
          ))}
        </div>

        {account.type === 'HOTP' && (
          <button
            onClick={handleRefresh}
            style={{
              background: 'transparent',
              border: '1px solid rgba(0,212,255,0.2)',
              color: 'var(--accent-cyan)',
              padding: '5px 12px',
              borderRadius: '6px',
              fontSize: '11px',
              cursor: 'pointer',
              letterSpacing: '0.5px',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
            }}
          >
            <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <path d="M1 5.5A4.5 4.5 0 109.5 3M9.5 1v2H7.5"/>
            </svg>
            Refresh
          </button>
        )}

        {account.type === 'TOTP' && (
          <span style={{
            fontSize: '12px',
            color: urgency ? '#ff6b6b' : 'var(--text-muted)',
            fontVariantNumeric: 'tabular-nums',
            fontWeight: 500,
            transition: 'color 0.3s',
          }}>
            {remaining}s
          </span>
        )}
      </div>
    </div>
  );
}

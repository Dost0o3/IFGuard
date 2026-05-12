import { useState } from 'react';
import { parseOTPAuthURL } from '../lib/totp';

interface AddAccountProps {
  onAdd: (account: any) => Promise<void>;
  onClose: () => void;
}

export function AddAccount({ onAdd, onClose }: AddAccountProps) {
  const [method, setMethod] = useState<'manual' | 'qr'>('manual');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    secret: '',
    algorithm: 'SHA1' as 'SHA1' | 'SHA256' | 'SHA512',
    digits: 6,
    period: 30,
    type: 'TOTP' as 'TOTP' | 'HOTP',
    label: '',
    icon: 'shield',
    color: '#00D4FF',
  });

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (!formData.secret) throw new Error('Secret key is required');
      await onAdd(formData);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to add account');
    } finally {
      setLoading(false);
    }
  };

  const handleQRPaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text.startsWith('otpauth://')) {
        const parsed = parseOTPAuthURL(text);
        if (parsed) {
          await onAdd({ ...formData, ...parsed });
          onClose();
        } else {
          setError('Invalid OTP URL format');
        }
      } else {
        setError('Clipboard does not contain a valid OTP URL');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to read clipboard');
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.85)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '20px',
        animation: 'fadeIn 0.2s ease',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="card"
        style={{
          width: '100%',
          maxWidth: '560px',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '32px',
          animation: 'fadeIn 0.25s ease',
        }}
      >
        <div className="shield-bg-pattern" />

        {/* Modal header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <div className="diamond-accent" />
              <span style={{ color: 'var(--accent-cyan)', fontSize: '10px', letterSpacing: '2px', fontWeight: 600 }}>
                VAULT MANAGEMENT
              </span>
            </div>
            <h2 style={{ fontFamily: 'Rajdhani', fontSize: '24px', letterSpacing: '2px', color: '#fff', margin: 0 }}>
              ADD ACCOUNT
            </h2>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--border-default)',
              color: 'var(--text-secondary)',
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
              transition: 'all 0.2s',
            }}
          >
            ×
          </button>
        </div>

        {/* Method toggle */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '8px',
          marginBottom: '24px',
          padding: '4px',
          background: 'rgba(255,255,255,0.03)',
          borderRadius: '10px',
          border: '1px solid var(--border-default)',
        }}>
          {(['manual', 'qr'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMethod(m)}
              style={{
                padding: '10px',
                borderRadius: '8px',
                border: method === m ? '1px solid rgba(0,212,255,0.4)' : '1px solid transparent',
                background: method === m ? 'rgba(0,212,255,0.1)' : 'transparent',
                color: method === m ? 'var(--accent-cyan)' : 'var(--text-muted)',
                fontSize: '12px',
                fontWeight: 600,
                letterSpacing: '1.5px',
                textTransform: 'uppercase',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
            >
              {m === 'manual' ? 'Manual Entry' : 'OTP URL'}
            </button>
          ))}
        </div>

        {error && (
          <div className="error-message shake" style={{ marginBottom: '20px' }}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
              <path d="M7 0C3.13 0 0 3.13 0 7s3.13 7 7 7 7-3.13 7-7-3.13-7-7-7zm.75 10.5h-1.5v-1.5h1.5v1.5zm0-3h-1.5V3.5h1.5V7.5z"/>
            </svg>
            {error}
          </div>
        )}

        {method === 'manual' ? (
          <form onSubmit={handleManualSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div className="form-group">
              <label>Service Name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Google, GitHub, Apple..."
                required
              />
            </div>

            <div className="form-group">
              <label>Secret Key *</label>
              <input
                type="text"
                value={formData.secret}
                onChange={(e) => setFormData({ ...formData, secret: e.target.value.replace(/\s/g, '').toUpperCase() })}
                placeholder="JBSWY3DPEHPK3PXP"
                required
                style={{ fontFamily: 'monospace', letterSpacing: '2px' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div className="form-group">
                <label>Type</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                >
                  <option value="TOTP">TOTP (Time-based)</option>
                  <option value="HOTP">HOTP (Counter)</option>
                </select>
              </div>
              <div className="form-group">
                <label>Algorithm</label>
                <select
                  value={formData.algorithm}
                  onChange={(e) => setFormData({ ...formData, algorithm: e.target.value as any })}
                >
                  <option value="SHA1">SHA-1</option>
                  <option value="SHA256">SHA-256</option>
                  <option value="SHA512">SHA-512</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div className="form-group">
                <label>Digits</label>
                <select
                  value={formData.digits}
                  onChange={(e) => setFormData({ ...formData, digits: parseInt(e.target.value) })}
                >
                  <option value="6">6 digits</option>
                  <option value="8">8 digits</option>
                </select>
              </div>
              {formData.type === 'TOTP' && (
                <div className="form-group">
                  <label>Period (seconds)</label>
                  <input
                    type="number"
                    value={formData.period}
                    onChange={(e) => setFormData({ ...formData, period: parseInt(e.target.value) })}
                    min="15"
                    max="60"
                  />
                </div>
              )}
            </div>

            <div className="form-group">
              <label>Label / Group (Optional)</label>
              <input
                type="text"
                value={formData.label}
                onChange={(e) => setFormData({ ...formData, label: e.target.value })}
                placeholder="Work, Personal, Finance..."
              />
            </div>

            <button
              type="submit"
              className="btn-primary"
              disabled={loading}
              style={{ width: '100%', padding: '14px', marginTop: '8px' }}
            >
              {loading ? (
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                  <svg style={{ animation: 'spin 1s linear infinite' }} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 12a9 9 0 11-6.219-8.56"/>
                  </svg>
                  Adding...
                </span>
              ) : 'Add to Vault'}
            </button>
          </form>
        ) : (
          <div style={{ textAlign: 'center', padding: '32px 0' }}>
            <div style={{ marginBottom: '16px', opacity: 0.3 }}>
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none" style={{ margin: '0 auto' }}>
                <rect x="4" y="4" width="40" height="40" rx="4" stroke="rgba(0,212,255,0.6)" strokeWidth="2"/>
                <rect x="12" y="12" width="10" height="10" fill="rgba(0,212,255,0.4)"/>
                <rect x="26" y="12" width="10" height="10" fill="rgba(0,212,255,0.4)"/>
                <rect x="12" y="26" width="10" height="10" fill="rgba(0,212,255,0.4)"/>
                <rect x="28" y="28" width="6" height="6" fill="rgba(0,212,255,0.6)"/>
              </svg>
            </div>
            <h3 style={{ fontFamily: 'Rajdhani', fontSize: '18px', letterSpacing: '1.5px', color: '#fff', marginBottom: '10px' }}>
              PASTE OTP URL
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '13px', lineHeight: 1.6, marginBottom: '28px', maxWidth: '320px', margin: '0 auto 28px' }}>
              Copy the <code style={{ color: 'var(--accent-cyan)', background: 'rgba(0,212,255,0.1)', padding: '2px 6px', borderRadius: '4px' }}>otpauth://</code> URL from your authenticator setup and paste it below
            </p>
            <button onClick={handleQRPaste} className="btn-primary">
              Paste from Clipboard
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

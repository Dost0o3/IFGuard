import { useState, useEffect, useRef } from 'react';
import { useAuthStore } from '../store/authStore';
import { useAccountStore } from '../store/accountStore';
import { usePinStore } from '../store/pinStore';
import { generateBackupCodes, getBackupCodeCount, hasBackupCodes } from '../lib/backupCodes';
import { exportAccounts, parseImportFile } from '../lib/exportImport';

interface SettingsProps {
  onClose: () => void;
  initialTab?: Section;
}

type Section = 'security' | 'backup' | 'data' | 'install';

export function Settings({ onClose, initialTab = 'security' }: SettingsProps) {
  const { user, signOut } = useAuthStore();
  const { accounts, addAccount } = useAccountStore();
  const { hasPin, setPin, removePin, biometricAvailable } = usePinStore();

  const [section, setSection] = useState<Section>(initialTab);

  // PIN state
  const [pinStep, setPinStep] = useState<'idle' | 'enter' | 'confirm'>('idle');
  const [pinInput, setPinInput] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinSuccess, setPinSuccess] = useState('');

  // Backup codes state
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [backupCount, setBackupCount] = useState<number>(0);
  const [backupHas, setBackupHas] = useState(false);
  const [generatingBackup, setGeneratingBackup] = useState(false);
  const [backupRevealed, setBackupRevealed] = useState(false);
  const [backupCopied, setBackupCopied] = useState(false);

  // Import state
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  // Install state
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    setIsInstalled(window.matchMedia('(display-mode: standalone)').matches);
    setIsIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const handler = (e: Event) => { e.preventDefault(); setDeferredInstallPrompt(e); };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    if (outcome === 'accepted') { setIsInstalled(true); setDeferredInstallPrompt(null); }
  };

  useEffect(() => {
    if (user) {
      getBackupCodeCount(user.id).then(setBackupCount);
      hasBackupCodes(user.id).then(setBackupHas);
    }
  }, [user]);

  // PIN setup
  const handlePinSetup = async () => {
    if (pinStep === 'idle') {
      setPinStep('enter');
      setPinInput('');
      setPinConfirm('');
      setPinError('');
      return;
    }
    if (pinStep === 'enter') {
      if (pinInput.length < 4) { setPinError('PIN must be at least 4 digits'); return; }
      setPinStep('confirm');
      setPinError('');
      return;
    }
    if (pinStep === 'confirm') {
      if (pinInput !== pinConfirm) {
        setPinError('PINs do not match. Try again.');
        setPinConfirm('');
        return;
      }
      await setPin(pinInput);
      setPinStep('idle');
      setPinInput('');
      setPinConfirm('');
      setPinError('');
      setPinSuccess('PIN set successfully.');
      setTimeout(() => setPinSuccess(''), 3000);
    }
  };

  const handleRemovePin = () => {
    removePin();
    setPinSuccess('PIN removed.');
    setTimeout(() => setPinSuccess(''), 3000);
  };

  // Backup codes
  const handleGenerateBackup = async () => {
    if (!user) return;
    setGeneratingBackup(true);
    try {
      const codes = await generateBackupCodes(user.id);
      setBackupCodes(codes);
      setBackupRevealed(true);
      setBackupHas(true);
      setBackupCount(codes.length);
    } finally {
      setGeneratingBackup(false);
    }
  };

  const handleCopyBackup = () => {
    navigator.clipboard.writeText(backupCodes.join('\n'));
    setBackupCopied(true);
    setTimeout(() => setBackupCopied(false), 3000);
  };

  const handleDownloadBackup = () => {
    const text = `IFGuard Backup Codes\nGenerated: ${new Date().toLocaleString()}\n\n${backupCodes.join('\n')}\n\nKeep these codes safe. Each can only be used once.`;
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ifguard-backup-codes-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Export
  const handleExport = () => exportAccounts(accounts);

  // Import
  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setImportResult('');
    try {
      const text = await file.text();
      const parsed = parseImportFile(text);
      let added = 0;
      for (const acc of parsed) {
        await addAccount(acc);
        added++;
      }
      setImportResult(`Successfully imported ${added} account${added !== 1 ? 's' : ''}.`);
    } catch (err: any) {
      setImportResult(`Import failed: ${err.message}`);
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const navItems: { key: Section; label: string; icon: string }[] = [
    { key: 'security', label: 'Security', icon: '🔐' },
    { key: 'backup', label: 'Backup Codes', icon: '🛡️' },
    { key: 'data', label: 'Data', icon: '💾' },
    { key: 'install', label: 'Install App', icon: '📲' },
  ];

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.92)',
      backdropFilter: 'blur(12px)',
      zIndex: 900,
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'flex-start',
      padding: '20px',
      overflowY: 'auto',
    }}>
      <div style={{
        width: '100%',
        maxWidth: '680px',
        marginTop: '40px',
        marginBottom: '40px',
      }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
              <div className="diamond-accent" />
              <span style={{ color: 'var(--accent-cyan)', fontSize: '11px', letterSpacing: '2.5px', fontWeight: 600 }}>
                VAULT SETTINGS
              </span>
            </div>
            <h2 style={{ fontFamily: 'Rajdhani', fontSize: '28px', letterSpacing: '2px', color: '#fff', margin: 0 }}>
              SETTINGS
            </h2>
          </div>
          <button
            onClick={onClose}
            className="btn-secondary"
            style={{ padding: '10px 20px', fontSize: '13px' }}
          >
            ← Back to Vault
          </button>
        </div>

        {/* Account info */}
        <div className="card" style={{ marginBottom: '20px', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '40px', height: '40px', borderRadius: '50%',
            background: 'rgba(0,212,255,0.1)',
            border: '1px solid rgba(0,212,255,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'Rajdhani', fontWeight: 700, color: 'var(--accent-cyan)', fontSize: '18px',
          }}>
            {user?.email?.charAt(0).toUpperCase()}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '14px', color: '#fff', fontWeight: 500 }}>{user?.email}</div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{accounts.length} accounts · IFGuard Member</div>
          </div>
          <button onClick={signOut} className="btn-secondary" style={{ padding: '8px 16px', fontSize: '12px', color: '#ff6b6b', borderColor: 'rgba(255,60,60,0.3)' }}>
            Sign Out
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr', gap: '16px' }}>
          {/* Sidebar nav */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {navItems.map((n) => (
              <button
                key={n.key}
                onClick={() => setSection(n.key)}
                style={{
                  background: section === n.key ? 'rgba(0,212,255,0.1)' : 'transparent',
                  border: section === n.key ? '1px solid rgba(0,212,255,0.3)' : '1px solid transparent',
                  color: section === n.key ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                  padding: '11px 14px',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: 500,
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  transition: 'all 0.2s',
                  letterSpacing: '0.3px',
                }}
              >
                <span>{n.icon}</span>
                {n.label}
              </button>
            ))}
          </div>

          {/* Content panel */}
          <div className="card" style={{ minHeight: '320px' }}>
            {section === 'security' && (
              <div>
                <h3 style={{ fontFamily: 'Rajdhani', fontSize: '18px', letterSpacing: '1.5px', marginBottom: '20px', color: '#fff' }}>
                  APP PIN
                </h3>

                <div style={{
                  padding: '16px',
                  background: 'rgba(255,255,255,0.03)',
                  borderRadius: '10px',
                  border: '1px solid var(--border-default)',
                  marginBottom: '20px',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: '14px', color: '#fff', fontWeight: 500, marginBottom: '4px' }}>
                        {hasPin ? 'PIN Protection Active' : 'PIN Protection Disabled'}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        {hasPin ? 'Auto-locks after 5 min inactivity' : 'Enable to lock app with a PIN'}
                      </div>
                    </div>
                    <div style={{
                      width: '10px', height: '10px', borderRadius: '50%',
                      background: hasPin ? '#00ff88' : 'rgba(255,255,255,0.2)',
                      boxShadow: hasPin ? '0 0 8px #00ff88' : undefined,
                    }} />
                  </div>
                </div>

                {biometricAvailable && (
                  <div style={{
                    padding: '12px 16px',
                    background: 'rgba(0,212,255,0.05)',
                    borderRadius: '10px',
                    border: '1px solid rgba(0,212,255,0.15)',
                    marginBottom: '16px',
                    fontSize: '13px',
                    color: 'var(--accent-cyan)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/>
                    </svg>
                    Biometric authentication available on this device
                  </div>
                )}

                {pinStep === 'idle' && (
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button onClick={handlePinSetup} className="btn-primary" style={{ flex: 1 }}>
                      {hasPin ? 'Change PIN' : 'Set PIN'}
                    </button>
                    {hasPin && (
                      <button onClick={handleRemovePin} className="btn-secondary" style={{ flex: 1, color: '#ff6b6b', borderColor: 'rgba(255,60,60,0.3)' }}>
                        Remove PIN
                      </button>
                    )}
                  </div>
                )}

                {pinStep === 'enter' && (
                  <div className="form-group">
                    <label>Enter New PIN (4–6 digits)</label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                      placeholder="••••••"
                      autoFocus
                    />
                    <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                      <button onClick={handlePinSetup} className="btn-primary" style={{ flex: 1 }}>Next</button>
                      <button onClick={() => { setPinStep('idle'); setPinError(''); }} className="btn-secondary">Cancel</button>
                    </div>
                  </div>
                )}

                {pinStep === 'confirm' && (
                  <div className="form-group">
                    <label>Confirm New PIN</label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={pinConfirm}
                      onChange={(e) => setPinConfirm(e.target.value.replace(/\D/g, ''))}
                      placeholder="••••••"
                      autoFocus
                    />
                    <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                      <button onClick={handlePinSetup} className="btn-primary" style={{ flex: 1 }}>Confirm PIN</button>
                      <button onClick={() => { setPinStep('idle'); setPinError(''); }} className="btn-secondary">Cancel</button>
                    </div>
                  </div>
                )}

                {pinError && <p style={{ color: '#ff6b6b', fontSize: '13px', marginTop: '10px' }}>{pinError}</p>}
                {pinSuccess && <p style={{ color: '#00ff88', fontSize: '13px', marginTop: '10px' }}>{pinSuccess}</p>}
              </div>
            )}

            {section === 'backup' && (
              <div>
                <h3 style={{ fontFamily: 'Rajdhani', fontSize: '18px', letterSpacing: '1.5px', marginBottom: '8px', color: '#fff' }}>
                  BACKUP CODES
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '20px', lineHeight: 1.6 }}>
                  Backup codes let you access your vault if you lose access to your device. Each code can only be used once.
                </p>

                {backupHas && !backupRevealed && (
                  <div style={{
                    padding: '16px',
                    background: 'rgba(255,255,255,0.03)',
                    borderRadius: '10px',
                    border: '1px solid var(--border-default)',
                    marginBottom: '16px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}>
                    <div>
                      <div style={{ fontSize: '14px', color: '#fff', fontWeight: 500 }}>{backupCount} unused codes remaining</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>Generate new codes to replace existing ones</div>
                    </div>
                    <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#00ff88', boxShadow: '0 0 8px #00ff88' }} />
                  </div>
                )}

                {!backupRevealed && (
                  <button
                    onClick={handleGenerateBackup}
                    className="btn-primary"
                    disabled={generatingBackup}
                    style={{ width: '100%', marginBottom: '12px' }}
                  >
                    {generatingBackup ? 'Generating...' : backupHas ? 'Regenerate Backup Codes' : 'Generate Backup Codes'}
                  </button>
                )}

                {backupRevealed && backupCodes.length > 0 && (
                  <div>
                    <div style={{
                      padding: '8px 6px 16px',
                      background: 'rgba(0,212,255,0.04)',
                      border: '1px solid rgba(0,212,255,0.15)',
                      borderRadius: '10px',
                      marginBottom: '12px',
                    }}>
                      <p style={{ fontSize: '12px', color: 'var(--accent-cyan)', marginBottom: '12px', padding: '0 10px', letterSpacing: '0.5px' }}>
                        Save these codes now — they won't be shown again.
                      </p>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', padding: '0 10px' }}>
                        {backupCodes.map((code, i) => (
                          <div key={i} style={{
                            fontFamily: 'monospace',
                            fontSize: '14px',
                            color: '#fff',
                            padding: '8px 10px',
                            background: 'rgba(255,255,255,0.04)',
                            borderRadius: '6px',
                            letterSpacing: '2px',
                          }}>
                            {code}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <button onClick={handleCopyBackup} className="btn-primary" style={{ flex: 1 }}>
                        {backupCopied ? 'Copied!' : 'Copy All'}
                      </button>
                      <button onClick={handleDownloadBackup} className="btn-secondary" style={{ flex: 1 }}>
                        Download
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {section === 'install' && (
              <div>
                <h3 style={{ fontFamily: 'Rajdhani', fontSize: '18px', letterSpacing: '1.5px', marginBottom: '8px', color: '#fff' }}>
                  INSTALL APP
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '24px', lineHeight: 1.6 }}>
                  Install IFGuard on your device for a full native app experience — works offline, launches instantly, no browser chrome.
                </p>

                {isInstalled && (
                  <div style={{
                    padding: '16px',
                    background: 'rgba(0,255,136,0.06)',
                    border: '1px solid rgba(0,255,136,0.2)',
                    borderRadius: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    marginBottom: '24px',
                  }}>
                    <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#00ff88', boxShadow: '0 0 8px #00ff88', flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: '14px', color: '#fff', fontWeight: 600 }}>App Installed</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>IFGuard is running as an installed app on this device.</div>
                    </div>
                  </div>
                )}

                {/* Android / Chrome — native install prompt */}
                {!isInstalled && !isIos && (
                  <div style={{ marginBottom: '20px' }}>
                    <div style={{
                      padding: '20px',
                      background: 'rgba(255,255,255,0.03)',
                      border: '1px solid var(--border-default)',
                      borderRadius: '12px',
                      marginBottom: '12px',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                        <div style={{
                          width: '48px', height: '48px', borderRadius: '12px',
                          background: 'rgba(0,212,255,0.08)', border: '1px solid rgba(0,212,255,0.2)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                        }}>
                          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" strokeWidth="1.5">
                            <rect x="5" y="2" width="14" height="20" rx="2" ry="2"/>
                            <line x1="12" y1="18" x2="12" y2="18.01"/>
                          </svg>
                        </div>
                        <div>
                          <div style={{ fontSize: '15px', fontWeight: 700, color: '#fff', fontFamily: 'Rajdhani', letterSpacing: '1px' }}>Android / Chrome</div>
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>Add to Home Screen as a native app</div>
                        </div>
                      </div>
                      {deferredInstallPrompt ? (
                        <button onClick={handleInstall} className="btn-primary" style={{ width: '100%' }}>
                          Install IFGuard
                        </button>
                      ) : (
                        <div>
                          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: '12px' }}>
                            In Chrome, tap the <span style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>three-dot menu</span> (⋮) in the top-right corner, then tap <span style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>Add to Home screen</span>.
                          </p>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.03)', padding: '10px 12px', borderRadius: '8px', lineHeight: 1.6 }}>
                            You can also look for the install icon in Chrome's address bar.
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Android APK note */}
                    <div style={{
                      padding: '14px 16px',
                      background: 'rgba(255,200,0,0.04)',
                      border: '1px solid rgba(255,200,0,0.15)',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: 'rgba(255,200,0,0.8)',
                      lineHeight: 1.6,
                    }}>
                      <strong style={{ display: 'block', marginBottom: '4px', letterSpacing: '0.5px' }}>No separate APK needed</strong>
                      IFGuard is a Progressive Web App (PWA). Installing from Chrome gives you the full native Android app experience — home screen icon, offline access, and no browser chrome.
                    </div>
                  </div>
                )}

                {/* iOS — Safari share sheet */}
                {!isInstalled && isIos && (
                  <div style={{
                    padding: '20px',
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid var(--border-default)',
                    borderRadius: '12px',
                    marginBottom: '20px',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                      <div style={{
                        width: '48px', height: '48px', borderRadius: '12px',
                        background: 'rgba(0,212,255,0.08)', border: '1px solid rgba(0,212,255,0.2)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                      }}>
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" strokeWidth="1.5">
                          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/>
                          <path d="M12 8v8M8 12h8"/>
                        </svg>
                      </div>
                      <div>
                        <div style={{ fontSize: '15px', fontWeight: 700, color: '#fff', fontFamily: 'Rajdhani', letterSpacing: '1px' }}>iPhone / iPad (iOS)</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>Install via Safari</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {[
                        { step: '1', text: 'Open this page in Safari (not Chrome)' },
                        { step: '2', text: 'Tap the Share button at the bottom of the screen' },
                        { step: '3', text: 'Scroll down and tap "Add to Home Screen"' },
                        { step: '4', text: 'Tap "Add" — IFGuard will appear on your home screen' },
                      ].map(({ step, text }) => (
                        <div key={step} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                          <div style={{
                            width: '24px', height: '24px', borderRadius: '50%', flexShrink: 0,
                            background: 'rgba(0,212,255,0.1)', border: '1px solid rgba(0,212,255,0.25)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: '11px', fontWeight: 700, color: 'var(--accent-cyan)',
                          }}>
                            {step}
                          </div>
                          <span style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5, paddingTop: '2px' }}>{text}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* iOS section shown on non-iOS too */}
                {!isInstalled && !isIos && (
                  <div style={{
                    padding: '20px',
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid rgba(255,255,255,0.06)',
                    borderRadius: '12px',
                  }}>
                    <div style={{ fontSize: '14px', fontWeight: 600, color: '#fff', marginBottom: '12px', fontFamily: 'Rajdhani', letterSpacing: '1px' }}>
                      iOS (iPhone / iPad)
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {[
                        { step: '1', text: 'Open this page in Safari' },
                        { step: '2', text: 'Tap the Share button (rectangle with arrow)' },
                        { step: '3', text: 'Tap "Add to Home Screen"' },
                        { step: '4', text: 'Tap "Add" to confirm' },
                      ].map(({ step, text }) => (
                        <div key={step} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                          <div style={{
                            width: '20px', height: '20px', borderRadius: '50%', flexShrink: 0,
                            background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: '10px', fontWeight: 700, color: 'var(--text-secondary)',
                          }}>
                            {step}
                          </div>
                          <span style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.5, paddingTop: '2px' }}>{text}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {section === 'data' && (
              <div>
                <h3 style={{ fontFamily: 'Rajdhani', fontSize: '18px', letterSpacing: '1.5px', marginBottom: '20px', color: '#fff' }}>
                  IMPORT / EXPORT
                </h3>

                {/* Export */}
                <div style={{ marginBottom: '28px' }}>
                  <div style={{ fontSize: '14px', color: '#fff', fontWeight: 500, marginBottom: '6px' }}>Export Accounts</div>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '12px', lineHeight: 1.6 }}>
                    Download all {accounts.length} accounts as an encrypted JSON backup file.
                  </p>
                  <button onClick={handleExport} className="btn-primary" disabled={accounts.length === 0}>
                    Export {accounts.length} Accounts
                  </button>
                </div>

                <div style={{ height: '1px', background: 'var(--border-default)', marginBottom: '24px' }} />

                {/* Import */}
                <div>
                  <div style={{ fontSize: '14px', color: '#fff', fontWeight: 500, marginBottom: '6px' }}>Import Accounts</div>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '12px', lineHeight: 1.6 }}>
                    Import accounts from an IFGuard JSON export file.
                  </p>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".json"
                    onChange={handleImport}
                    style={{ display: 'none' }}
                    id="import-file"
                  />
                  <button
                    onClick={() => fileRef.current?.click()}
                    className="btn-secondary"
                    disabled={importing}
                  >
                    {importing ? 'Importing...' : 'Choose File to Import'}
                  </button>
                  {importResult && (
                    <p style={{
                      marginTop: '12px',
                      fontSize: '13px',
                      color: importResult.startsWith('Successfully') ? '#00ff88' : '#ff6b6b',
                    }}>
                      {importResult}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

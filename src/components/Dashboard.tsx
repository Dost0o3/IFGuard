import { useEffect, useState, useRef, useCallback } from 'react';
import { useAccountStore } from '../store/accountStore';
import { useAuthStore } from '../store/authStore';
import { usePinStore } from '../store/pinStore';
import { AccountCard } from './AccountCard';
import { AddAccount } from './AddAccount';
import { Settings } from './Settings';
import type { Account } from '../types';

export function Dashboard() {
  const { accounts, loading, fetchAccounts, addAccount, updateAccount, deleteAccount, reorderAccounts } = useAccountStore();
  const { user } = useAuthStore();
  const { lock, recordActivity } = usePinStore();

  const [showAddModal, setShowAddModal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'security' | 'backup' | 'data' | 'install'>('security');
  const [searchTerm, setSearchTerm] = useState('');
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    setIsInstalled(window.matchMedia('(display-mode: standalone)').matches);
    const handler = (e: Event) => { e.preventDefault(); setInstallPrompt(e); };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = async () => {
    if (installPrompt) {
      installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      if (outcome === 'accepted') { setIsInstalled(true); setInstallPrompt(null); }
    } else {
      setSettingsTab('install');
      setShowSettings(true);
    }
  };

  // Drag state
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const dragOrder = useRef<string[]>([]);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  // Record activity on interaction
  const handleActivity = useCallback(() => recordActivity(), [recordActivity]);

  const filteredAccounts = accounts.filter(account =>
    account.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    account.label?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Drag handlers
  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDragId(id);
    dragOrder.current = accounts.map((a) => a.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, id: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (id !== dragOverId) setDragOverId(id);
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!dragId || dragId === targetId) return;

    const current = [...dragOrder.current];
    const fromIdx = current.indexOf(dragId);
    const toIdx = current.indexOf(targetId);
    current.splice(fromIdx, 1);
    current.splice(toIdx, 0, dragId);

    reorderAccounts(current);
    setDragId(null);
    setDragOverId(null);
  };

  const handleDragEnd = () => {
    setDragId(null);
    setDragOverId(null);
  };

  return (
    <div style={{ minHeight: '100vh', position: 'relative', display: 'flex', flexDirection: 'column' }} onClick={handleActivity} onKeyDown={handleActivity}>
      <div className="app-bg" />
      <div className="grid-overlay" />

      {/* Header */}
      <header style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        background: 'rgba(0,0,0,0.88)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        borderBottom: '1px solid rgba(255,255,255,0.05)',
      }}>
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto',
          padding: '0 20px',
          height: '60px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img
              src="/6f5b4660-e854-40fe-90de-84e94a7bff53.jpg"
              alt="IFGuard"
              style={{ width: '32px', height: '32px', borderRadius: '7px', objectFit: 'cover', border: '1px solid rgba(0,212,255,0.18)' }}
            />
            <div>
              <span style={{
                fontFamily: 'Rajdhani, sans-serif',
                fontSize: '18px',
                fontWeight: 700,
                letterSpacing: '4px',
                background: 'linear-gradient(180deg, #fff 0%, #c0c0c0 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}>IFGUARD</span>
            </div>
            <span style={{
              fontSize: '10px',
              color: 'rgba(0,212,255,0.5)',
              letterSpacing: '2px',
              fontWeight: 500,
              marginLeft: '2px',
              display: 'none',
            }} className="tagline">
              Protect the Tribe
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {!isInstalled && (
              <button
                onClick={handleInstallClick}
                className="btn-secondary"
                style={{ padding: '8px 14px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px', borderColor: 'rgba(0,212,255,0.3)', color: 'var(--accent-cyan)' }}
                title="Install app"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2v13M8 11l4 4 4-4"/>
                  <rect x="3" y="17" width="18" height="4" rx="1"/>
                </svg>
                <span style={{ display: 'none' }} className="install-label">Install</span>
              </button>
            )}
            <button
              onClick={() => { setSettingsTab('security'); setShowSettings(true); }}
              className="btn-secondary"
              style={{ padding: '8px 16px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="3"/>
                <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/>
              </svg>
              Settings
            </button>
            <button
              onClick={lock}
              className="btn-secondary"
              style={{ padding: '8px 14px', fontSize: '12px' }}
              title="Lock vault"
            >
              🔒
            </button>
          </div>
        </div>
      </header>

      <div className="container" style={{ position: 'relative', zIndex: 1, flex: 1 }}>
        {/* Page heading */}
        <div style={{ marginBottom: '32px', paddingTop: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', marginBottom: '20px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                <div className="diamond-accent" />
                <span style={{ color: 'var(--accent-cyan)', fontSize: '10px', letterSpacing: '2.5px', fontWeight: 600, textTransform: 'uppercase' }}>
                  Authenticator Vault
                </span>
              </div>
              <h2 style={{ fontFamily: 'Rajdhani', fontSize: '32px', fontWeight: 700, letterSpacing: '2px', color: '#fff', lineHeight: 1 }}>
                SECURE ACCOUNTS
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '5px' }}>
                {accounts.length} account{accounts.length !== 1 ? 's' : ''} · {user?.email}
              </p>
            </div>

            <button
              onClick={() => setShowAddModal(true)}
              className="btn-primary"
              style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              <svg width="13" height="13" viewBox="0 0 13 13" fill="currentColor">
                <path d="M7 6V2.5H6V6H2.5V7H6v3.5H7V7h3.5V6z"/>
              </svg>
              Add Account
            </button>
          </div>

          {/* Search */}
          <div style={{ position: 'relative', maxWidth: '400px' }}>
            <svg style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }}
              width="14" height="14" viewBox="0 0 15 15" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="6.5" cy="6.5" r="5" /><path d="M10.5 10.5l3 3" strokeLinecap="round" />
            </svg>
            <input
              type="text"
              placeholder="Search accounts..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 16px 10px 38px',
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid var(--border-default)',
                borderRadius: '10px',
                color: '#fff',
                fontSize: '14px',
              }}
            />
          </div>

          {accounts.length > 1 && !searchTerm && (
            <p style={{ color: 'var(--text-muted)', fontSize: '11px', marginTop: '8px', letterSpacing: '0.5px' }}>
              Drag cards to reorder
            </p>
          )}
        </div>

        {/* Loading */}
        {loading && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '80px 20px', gap: '14px' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '50%', border: '2px solid rgba(0,212,255,0.2)', borderTopColor: 'var(--accent-cyan)', animation: 'spin 0.8s linear infinite' }} />
            <p style={{ color: 'var(--text-muted)', fontSize: '13px', letterSpacing: '1px' }}>Loading vault...</p>
          </div>
        )}

        {/* Empty state */}
        {!loading && accounts.length === 0 && (
          <div className="card fade-in" style={{ textAlign: 'center', padding: '64px 40px' }}>
            <div className="shield-bg-pattern" />
            <div style={{ marginBottom: '20px', opacity: 0.3 }}>
              <svg width="56" height="56" viewBox="0 0 56 56" fill="none" style={{ margin: '0 auto' }}>
                <path d="M28 4L52 16V36Q52 52 28 60Q4 52 4 36V16Z" stroke="rgba(0,212,255,0.8)" strokeWidth="1.5" fill="none"/>
                <path d="M28 12L44 20V36Q44 48 28 55Q12 48 12 36V20Z" stroke="rgba(0,212,255,0.4)" strokeWidth="1" fill="none"/>
              </svg>
            </div>
            <h3 style={{ fontFamily: 'Rajdhani', fontSize: '22px', letterSpacing: '2px', marginBottom: '8px', color: '#fff' }}>VAULT IS EMPTY</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: '28px', fontSize: '14px' }}>Add your first 2FA account to protect the tribe</p>
            <button onClick={() => setShowAddModal(true)} className="btn-primary">Add First Account</button>
          </div>
        )}

        {/* No results */}
        {!loading && filteredAccounts.length === 0 && accounts.length > 0 && (
          <div className="card" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)', fontSize: '14px' }}>
            No accounts match your search
          </div>
        )}

        {/* Account grid with drag-and-drop */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '14px', marginBottom: '40px' }}>
          {filteredAccounts.map((account: Account) => (
            <div
              key={account.id}
              draggable={!searchTerm}
              onDragStart={(e) => handleDragStart(e, account.id)}
              onDragOver={(e) => handleDragOver(e, account.id)}
              onDrop={(e) => handleDrop(e, account.id)}
              onDragEnd={handleDragEnd}
              style={{
                opacity: dragId === account.id ? 0.4 : 1,
                transition: 'opacity 0.2s, transform 0.2s',
                transform: dragOverId === account.id && dragId !== account.id ? 'scale(1.02)' : undefined,
                outline: dragOverId === account.id && dragId !== account.id ? '2px solid rgba(0,212,255,0.4)' : undefined,
                borderRadius: '16px',
                cursor: searchTerm ? undefined : 'grab',
              }}
            >
              <AccountCard
                account={account}
                onDelete={deleteAccount}
                onUpdate={updateAccount}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <footer style={{
        position: 'relative',
        zIndex: 1,
        borderTop: '1px solid rgba(255,255,255,0.04)',
        padding: '16px 20px',
        textAlign: 'center',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="rgba(0,212,255,0.4)" strokeWidth="1.5">
            <path d="M12 2L22 7V13Q22 19 12 22Q2 19 2 13V7Z"/>
          </svg>
          <span style={{ color: 'var(--text-muted)', fontSize: '11px', letterSpacing: '1.5px' }}>
            SECURED BY IFGUARD · IFTRIBE ECOSYSTEM
          </span>
        </div>
      </footer>

      {showAddModal && <AddAccount onAdd={addAccount} onClose={() => setShowAddModal(false)} />}
      {showSettings && <Settings onClose={() => setShowSettings(false)} initialTab={settingsTab} />}

      <style>{`
        @media (min-width: 640px) { .tagline { display: inline !important; } .install-label { display: inline !important; } }
      `}</style>
    </div>
  );
}

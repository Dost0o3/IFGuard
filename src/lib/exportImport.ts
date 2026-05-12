import type { Account } from '../types';

interface ExportPayload {
  version: 1;
  app: 'ifguard';
  exported_at: string;
  accounts: Omit<Account, 'id' | 'user_id' | 'created_at' | 'updated_at'>[];
}

export function exportAccounts(accounts: Account[]): void {
  const payload: ExportPayload = {
    version: 1,
    app: 'ifguard',
    exported_at: new Date().toISOString(),
    accounts: accounts.map(({ id: _id, user_id: _uid, created_at: _ca, updated_at: _ua, ...rest }) => rest),
  };

  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ifguard-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseImportFile(json: string): Omit<Account, 'id' | 'user_id' | 'created_at' | 'updated_at'>[] {
  const parsed = JSON.parse(json) as ExportPayload;

  if (parsed.app !== 'ifguard' || parsed.version !== 1) {
    throw new Error('Unrecognized file format. Only IFGuard export files are supported.');
  }

  return parsed.accounts.map((a, i) => ({
    name: a.name || 'Unknown',
    label: a.label || '',
    secret: a.secret,
    algorithm: (['SHA1', 'SHA256', 'SHA512'].includes(a.algorithm) ? a.algorithm : 'SHA1') as Account['algorithm'],
    digits: [6, 8].includes(a.digits) ? a.digits : 6,
    period: a.period || 30,
    type: (['TOTP', 'HOTP'].includes(a.type) ? a.type : 'TOTP') as Account['type'],
    counter: a.counter || 0,
    icon: a.icon || 'shield',
    color: a.color || '#00D4FF',
    sort_order: a.sort_order ?? i,
  }));
}

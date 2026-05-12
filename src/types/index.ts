export interface Account {
  id: string;
  user_id: string;
  name: string;
  label: string;
  secret: string;
  algorithm: 'SHA1' | 'SHA256' | 'SHA512';
  digits: number;
  period: number;
  type: 'TOTP' | 'HOTP';
  counter: number;
  icon: string;
  color: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface TOTPCode {
  code: string;
  remaining: number;
  total: number;
}

export interface BackupCode {
  id: string;
  user_id: string;
  code_hash: string;
  used: boolean;
  created_at: string;
}

export type AppScreen = 'vault' | 'settings';

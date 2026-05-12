import { supabase } from './supabase';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRawCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  let code = '';
  for (const b of bytes) {
    code += CODE_CHARS[b % CODE_CHARS.length];
  }
  // Format as XXXXX-XXXXX
  return `${code.slice(0, 5)}-${code.slice(5)}`;
}

async function hashCode(code: string): Promise<string> {
  const clean = code.replace(/-/g, '').toUpperCase();
  const data = new TextEncoder().encode(clean + 'ifguard_backup_v1');
  const buf = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Generate 12 new backup codes, store hashed versions in DB, return plaintext codes (shown once). */
export async function generateBackupCodes(userId: string): Promise<string[]> {
  const rawCodes: string[] = Array.from({ length: 12 }, generateRawCode);

  // Delete any existing codes first
  await supabase.from('backup_codes').delete().eq('user_id', userId);

  const rows = await Promise.all(
    rawCodes.map(async (code) => ({
      user_id: userId,
      code_hash: await hashCode(code),
      used: false,
    }))
  );

  const { error } = await supabase.from('backup_codes').insert(rows);
  if (error) throw error;

  return rawCodes;
}

/** Returns count of unused backup codes. */
export async function getBackupCodeCount(userId: string): Promise<number> {
  const { count, error } = await supabase
    .from('backup_codes')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('used', false);

  if (error) return 0;
  return count ?? 0;
}

/** Check if user has any backup codes stored. */
export async function hasBackupCodes(userId: string): Promise<boolean> {
  const { count } = await supabase
    .from('backup_codes')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId);
  return (count ?? 0) > 0;
}

/** Attempt to consume a backup code. Returns true if valid and unused. */
export async function consumeBackupCode(userId: string, code: string): Promise<boolean> {
  const hash = await hashCode(code);
  const { data } = await supabase
    .from('backup_codes')
    .select('id')
    .eq('user_id', userId)
    .eq('code_hash', hash)
    .eq('used', false)
    .maybeSingle();

  if (!data) return false;

  await supabase.from('backup_codes').update({ used: true }).eq('id', data.id);
  return true;
}

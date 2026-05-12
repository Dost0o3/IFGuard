import * as OTPAuth from 'otpauth';
import type { Account, TOTPCode } from '../types';

export function generateTOTP(account: Account): TOTPCode {
  const totp = new OTPAuth.TOTP({
    issuer: account.name,
    label: account.label || account.name,
    algorithm: account.algorithm,
    digits: account.digits,
    period: account.period,
    secret: OTPAuth.Secret.fromBase32(account.secret),
  });

  const code = totp.generate();
  const now = Math.floor(Date.now() / 1000);
  const remaining = account.period - (now % account.period);

  return {
    code,
    remaining,
    total: account.period,
  };
}

export function generateHOTP(account: Account): string {
  const hotp = new OTPAuth.HOTP({
    issuer: account.name,
    label: account.label || account.name,
    algorithm: account.algorithm,
    digits: account.digits,
    counter: account.counter || 0,
    secret: OTPAuth.Secret.fromBase32(account.secret),
  });

  return hotp.generate();
}

export function parseOTPAuthURL(url: string): Partial<Account> | null {
  try {
    const uri = OTPAuth.URI.parse(url);

    return {
      name: uri.issuer || 'Unknown',
      secret: uri.secret.base32,
      algorithm: uri.algorithm as 'SHA1' | 'SHA256' | 'SHA512',
      digits: uri.digits,
      period: 'period' in uri ? (uri.period as number) : 30,
      type: uri instanceof OTPAuth.TOTP ? 'TOTP' : 'HOTP',
      counter: 'counter' in uri ? (uri.counter as number) : 0,
      label: uri.label,
    };
  } catch (error) {
    console.error('Failed to parse OTP URL:', error);
    return null;
  }
}
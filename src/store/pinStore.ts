import { create } from 'zustand';

const PIN_KEY = 'ifguard_pin_hash';
const LAST_ACTIVE_KEY = 'ifguard_last_active';
const INACTIVITY_MS = 5 * 60 * 1000; // 5 minutes

async function hashPin(pin: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(pin + 'ifguard_salt_v1');
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

interface PinState {
  isLocked: boolean;
  hasPin: boolean;
  pinError: string;
  biometricAvailable: boolean;
  checkInactivity: () => void;
  setPin: (pin: string) => Promise<void>;
  removePin: () => void;
  unlock: (pin: string) => Promise<boolean>;
  unlockBiometric: () => Promise<boolean>;
  lock: () => void;
  recordActivity: () => void;
  initialize: () => Promise<void>;
}

export const usePinStore = create<PinState>((set, get) => ({
  isLocked: false,
  hasPin: false,
  pinError: '',
  biometricAvailable: false,

  initialize: async () => {
    const storedHash = localStorage.getItem(PIN_KEY);
    const hasPin = !!storedHash;

    // Check if WebAuthn is available for biometric
    const biometricAvailable =
      typeof window !== 'undefined' &&
      !!window.PublicKeyCredential &&
      !!(await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(() => false));

    set({ hasPin, biometricAvailable });

    if (hasPin) {
      const lastActive = parseInt(localStorage.getItem(LAST_ACTIVE_KEY) || '0', 10);
      const elapsed = Date.now() - lastActive;
      if (elapsed > INACTIVITY_MS || lastActive === 0) {
        set({ isLocked: true });
      }
    }
  },

  checkInactivity: () => {
    const { hasPin, isLocked } = get();
    if (!hasPin || isLocked) return;
    const lastActive = parseInt(localStorage.getItem(LAST_ACTIVE_KEY) || '0', 10);
    if (Date.now() - lastActive > INACTIVITY_MS) {
      set({ isLocked: true });
    }
  },

  setPin: async (pin: string) => {
    const hash = await hashPin(pin);
    localStorage.setItem(PIN_KEY, hash);
    localStorage.setItem(LAST_ACTIVE_KEY, Date.now().toString());
    set({ hasPin: true, isLocked: false });
  },

  removePin: () => {
    localStorage.removeItem(PIN_KEY);
    localStorage.removeItem(LAST_ACTIVE_KEY);
    set({ hasPin: false, isLocked: false });
  },

  unlock: async (pin: string) => {
    const storedHash = localStorage.getItem(PIN_KEY);
    if (!storedHash) {
      set({ isLocked: false });
      return true;
    }
    const hash = await hashPin(pin);
    if (hash === storedHash) {
      localStorage.setItem(LAST_ACTIVE_KEY, Date.now().toString());
      set({ isLocked: false, pinError: '' });
      return true;
    }
    set({ pinError: 'Incorrect PIN. Try again.' });
    return false;
  },

  unlockBiometric: async () => {
    try {
      const credential = await navigator.credentials.get({
        publicKey: {
          challenge: crypto.getRandomValues(new Uint8Array(32)),
          timeout: 60000,
          userVerification: 'required',
          rpId: window.location.hostname,
        },
      } as CredentialRequestOptions);

      if (credential) {
        localStorage.setItem(LAST_ACTIVE_KEY, Date.now().toString());
        set({ isLocked: false, pinError: '' });
        return true;
      }
      return false;
    } catch {
      set({ pinError: 'Biometric authentication failed.' });
      return false;
    }
  },

  lock: () => set({ isLocked: true }),

  recordActivity: () => {
    localStorage.setItem(LAST_ACTIVE_KEY, Date.now().toString());
  },
}));

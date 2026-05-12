import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { Account } from '../types';

interface AccountState {
  accounts: Account[];
  loading: boolean;
  fetchAccounts: () => Promise<void>;
  addAccount: (account: Omit<Account, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => Promise<void>;
  updateAccount: (id: string, updates: Partial<Account>) => Promise<void>;
  deleteAccount: (id: string) => Promise<void>;
  reorderAccounts: (orderedIds: string[]) => Promise<void>;
}

export const useAccountStore = create<AccountState>((set, get) => ({
  accounts: [],
  loading: false,

  fetchAccounts: async () => {
    set({ loading: true });
    try {
      const { data, error } = await supabase
        .from('accounts')
        .select('*')
        .order('sort_order', { ascending: true });

      if (error) throw error;
      set({ accounts: data || [], loading: false });
    } catch (error) {
      console.error('Failed to fetch accounts:', error);
      set({ loading: false });
    }
  },

  addAccount: async (account) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const maxOrder = get().accounts.reduce((m, a) => Math.max(m, a.sort_order), -1);

      const { data, error } = await supabase
        .from('accounts')
        .insert([{ ...account, user_id: user.id, sort_order: maxOrder + 1 }])
        .select()
        .single();

      if (error) throw error;
      set({ accounts: [...get().accounts, data] });
    } catch (error) {
      console.error('Failed to add account:', error);
      throw error;
    }
  },

  updateAccount: async (id, updates) => {
    try {
      const { error } = await supabase
        .from('accounts')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id);

      if (error) throw error;
      set({ accounts: get().accounts.map((acc) => acc.id === id ? { ...acc, ...updates } : acc) });
    } catch (error) {
      console.error('Failed to update account:', error);
      throw error;
    }
  },

  deleteAccount: async (id) => {
    try {
      const { error } = await supabase.from('accounts').delete().eq('id', id);
      if (error) throw error;
      set({ accounts: get().accounts.filter((acc) => acc.id !== id) });
    } catch (error) {
      console.error('Failed to delete account:', error);
      throw error;
    }
  },

  reorderAccounts: async (orderedIds) => {
    const current = get().accounts;
    const reordered = orderedIds
      .map((id, index) => {
        const acc = current.find((a) => a.id === id);
        return acc ? { ...acc, sort_order: index } : null;
      })
      .filter(Boolean) as Account[];

    set({ accounts: reordered });

    try {
      await Promise.all(
        reordered.map((acc) =>
          supabase.from('accounts').update({ sort_order: acc.sort_order }).eq('id', acc.id)
        )
      );
    } catch (error) {
      console.error('Failed to reorder accounts:', error);
      set({ accounts: current });
    }
  },
}));

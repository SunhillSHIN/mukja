import { create } from 'zustand';

interface UserStore {
  couponRemaining: number;
  setCouponRemaining: (n: number) => void;
}

export const useUserStore = create<UserStore>((set) => ({
  couponRemaining: 0,
  setCouponRemaining: (n) => set({ couponRemaining: n }),
}));

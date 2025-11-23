import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AuthState, User, ChildProfile } from '../types';

export const useAppStore = create<AuthState>()(
    persist(
        (set) => ({
            user: null,
            activeChild: null,
            isAuthenticated: false,
            isFocusMode: false,
            logoutRequested: false,
            isTimeoutActive: false,

            login: (user: User) => set({ user, isAuthenticated: true }),
            logout: () => set({ user: null, activeChild: null, isAuthenticated: false, isFocusMode: false, logoutRequested: false, isTimeoutActive: false }),
            requestLogout: () => set({ logoutRequested: true }),
            approveLogout: () => set({ user: null, activeChild: null, isAuthenticated: false, isFocusMode: false, logoutRequested: false, isTimeoutActive: false }),
            setTimeoutState: (active: boolean) => set({ isTimeoutActive: active }),
            setActiveChild: (child: ChildProfile | null) => set({ activeChild: child }),
            setFocusMode: (enabled: boolean) => set({ isFocusMode: enabled }),
            addXP: (amount: number) => set((state) => ({
                user: state.user ? { ...state.user, xp: (state.user.xp || 0) + amount } : null
            })),
            completeLesson: (lessonId: string) => set((state) => {
                if (!state.user) return {};
                const completed = state.user.completedLessons || [];
                if (completed.includes(lessonId)) return {};
                return {
                    user: {
                        ...state.user,
                        completedLessons: [...completed, lessonId],
                        xp: (state.user.xp || 0) + 10, // Bonus for completion
                        streak: (state.user.streak || 0) + 1 // Simple streak increment
                    }
                };
            })
        }),
        {
            name: 'antigravity-storage',
            partialize: (state) => ({
                user: state.user,
                activeChild: state.activeChild,
                isAuthenticated: state.isAuthenticated
            }),
        }
    )
);

export type UserRole = 'parent' | 'child';

export interface ChildProfile {
    id: string;
    name: string;
    age: number;
    avatar?: string;
    currentLevel: Record<string, number>; // subjectId -> level
    xp: number;
    streak: number;
}

export interface User {
    id: string;
    name: string;
    email?: string;
    role: UserRole;
    children?: ChildProfile[]; // For parent
    xp?: number;
    streak?: number;
    completedLessons?: string[]; // IDs of completed lessons
}

export interface AuthState {
    user: User | null;
    activeChild: ChildProfile | null;
    isAuthenticated: boolean;
    isFocusMode: boolean;
    logoutRequested: boolean;
    isTimeoutActive: boolean;
    login: (user: User) => void;
    logout: () => void;
    requestLogout: () => void;
    approveLogout: () => void;
    setTimeoutState: (active: boolean) => void;
    setActiveChild: (child: ChildProfile | null) => void;
    setFocusMode: (enabled: boolean) => void;
    addXP: (amount: number) => void;
    completeLesson: (lessonId: string) => void;
}

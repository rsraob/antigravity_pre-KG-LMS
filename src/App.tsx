import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Login } from './pages/Login';
import { ParentDashboard } from './pages/ParentDashboard';
import { ChildDashboard } from './pages/ChildDashboard';
import { LessonPlayer } from './pages/LessonPlayer';
import { useAppStore } from './store/useAppStore';

const ProtectedRoute = ({ children, role }: { children: React.ReactNode; role: 'parent' | 'child' }) => {
    const { user, isAuthenticated } = useAppStore();

    if (!isAuthenticated || !user) {
        return <Navigate to="/" replace />;
    }

    if (user.role !== role) {
        return <Navigate to={user.role === 'parent' ? '/parent' : '/child'} replace />;
    }

    return <>{children}</>;
};

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Login />} />
                <Route
                    path="/parent/*"
                    element={
                        <ProtectedRoute role="parent">
                            <ParentDashboard />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/child/*"
                    element={
                        <ProtectedRoute role="child">
                            <ChildDashboard />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/lesson/:lessonId"
                    element={
                        <ProtectedRoute role="child">
                            <LessonPlayer />
                        </ProtectedRoute>
                    }
                />
            </Routes>
        </BrowserRouter>
    );
}

export default App;

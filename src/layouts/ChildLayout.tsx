import React from 'react';
import { Outlet } from 'react-router-dom';
import { WakeWord } from '../components/WakeWord';

export const ChildLayout = () => {
    return (
        <div className="min-h-screen bg-slate-50 relative overflow-hidden">
            {/* Background decoration or global styles for Child App can go here */}
            <main className="container mx-auto px-4 py-8 h-screen flex flex-col">
                <Outlet />
            </main>

            {/* Always active Wake Word Listener */}
            <WakeWord />
        </div>
    );
};

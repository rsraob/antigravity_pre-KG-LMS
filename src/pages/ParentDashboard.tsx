import React, { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { Users, Clock, Star, Activity, Lock, LogOut } from 'lucide-react';

export const ParentDashboard = () => {
    const { user, logout, approveLogout, logoutRequested, setTimeoutState } = useAppStore();
    const [selectedChildId, setSelectedChildId] = useState<string | null>(user?.children?.[0]?.id || null);

    const selectedChild = user?.children?.find(c => c.id === selectedChildId) || user?.children?.[0];

    return (
        <div className="min-h-screen bg-gray-50 font-sans text-gray-800">
            {/* Sidebar / Navigation */}
            <aside className="fixed left-0 top-0 h-full w-64 bg-white border-r border-gray-200 p-6 flex flex-col">
                <div className="mb-8">
                    <h1 className="text-2xl font-bold text-indigo-600">Antigravity</h1>
                    <p className="text-xs text-gray-400 uppercase tracking-wider font-bold mt-1">Parent Portal</p>
                </div>

                <nav className="flex-1 space-y-2">
                    <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">Children</div>
                    {user?.children?.map(child => (
                        <button
                            key={child.id}
                            onClick={() => setSelectedChildId(child.id)}
                            className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${selectedChildId === child.id
                                    ? 'bg-indigo-50 text-indigo-700 font-bold shadow-sm'
                                    : 'text-gray-500 hover:bg-gray-100'
                                }`}
                        >
                            <div className="w-8 h-8 rounded-full bg-indigo-200 flex items-center justify-center text-indigo-700 text-sm font-bold">
                                {child.name.charAt(0)}
                            </div>
                            {child.name}
                        </button>
                    ))}
                </nav>

                <button
                    onClick={logout}
                    className="flex items-center gap-3 p-3 text-red-500 hover:bg-red-50 rounded-xl transition font-bold mt-auto"
                >
                    <LogOut size={20} /> Logout
                </button>
            </aside>

            {/* Main Content */}
            <main className="ml-64 p-8">
                <header className="flex justify-between items-center mb-8">
                    <div>
                        <h2 className="text-3xl font-bold text-gray-900">Dashboard</h2>
                        <p className="text-gray-500">Overview for {selectedChild?.name}</p>
                    </div>
                    <div className="flex gap-4">
                        <button className="bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-lg font-bold shadow-sm hover:bg-gray-50 transition">
                            Settings
                        </button>
                    </div>
                </header>

                {/* Metrics Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <div className="flex items-center gap-4 mb-4">
                            <div className="p-3 bg-yellow-100 text-yellow-600 rounded-xl">
                                <Star size={24} />
                            </div>
                            <div>
                                <p className="text-sm text-gray-500 font-bold">Total XP</p>
                                <h3 className="text-2xl font-bold text-gray-900">{selectedChild?.xp || 0}</h3>
                            </div>
                        </div>
                        <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                            <div className="bg-yellow-400 h-full" style={{ width: '60%' }}></div>
                        </div>
                        <p className="text-xs text-gray-400 mt-2">Top 10% of students</p>
                    </div>

                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <div className="flex items-center gap-4 mb-4">
                            <div className="p-3 bg-orange-100 text-orange-600 rounded-xl">
                                <Activity size={24} />
                            </div>
                            <div>
                                <p className="text-sm text-gray-500 font-bold">Current Streak</p>
                                <h3 className="text-2xl font-bold text-gray-900">{selectedChild?.streak || 0} Days</h3>
                            </div>
                        </div>
                        <div className="flex gap-1 mt-2">
                            {[...Array(7)].map((_, i) => (
                                <div key={i} className={`h-2 flex-1 rounded-full ${i < (selectedChild?.streak || 0) % 7 ? 'bg-orange-400' : 'bg-gray-200'}`}></div>
                            ))}
                        </div>
                        <p className="text-xs text-gray-400 mt-2">Keep it up!</p>
                    </div>

                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <div className="flex items-center gap-4 mb-4">
                            <div className="p-3 bg-blue-100 text-blue-600 rounded-xl">
                                <Clock size={24} />
                            </div>
                            <div>
                                <p className="text-sm text-gray-500 font-bold">Learning Time</p>
                                <h3 className="text-2xl font-bold text-gray-900">4.5 Hrs</h3>
                            </div>
                        </div>
                        <p className="text-xs text-green-500 font-bold mt-2">+1.2 hrs this week</p>
                    </div>
                </div>

                {/* Remote Controls */}
                <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 mb-8">
                    <h3 className="text-xl font-bold text-gray-900 mb-6">Remote Controls</h3>
                    <div className="flex gap-4">
                        {logoutRequested && (
                            <button
                                onClick={approveLogout}
                                className="flex items-center gap-2 bg-green-50 text-green-600 px-6 py-3 rounded-xl font-bold hover:bg-green-100 transition animate-bounce"
                            >
                                <LogOut size={20} /> Approve Logout Request
                            </button>
                        )}
                        <button className="flex items-center gap-2 bg-red-50 text-red-600 px-6 py-3 rounded-xl font-bold hover:bg-red-100 transition">
                            <Lock size={20} /> Force Logout
                        </button>
                        <button
                            onClick={() => setTimeoutState(true)}
                            className="flex items-center gap-2 bg-indigo-50 text-indigo-600 px-6 py-3 rounded-xl font-bold hover:bg-indigo-100 transition"
                        >
                            <Clock size={20} /> Set Timeout (30m)
                        </button>
                    </div>
                </div>
            </main>
        </div>
    );
};

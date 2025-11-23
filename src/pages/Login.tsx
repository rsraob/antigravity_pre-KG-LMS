import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { User } from '../types';
import { Lock, User as UserIcon, Baby } from 'lucide-react';

export const Login = () => {
    const [mode, setMode] = useState<'parent' | 'child'>('parent');
    const [id, setId] = useState('');
    const [password, setPassword] = useState('');
    const login = useAppStore((state) => state.login);
    const navigate = useNavigate();

    const handleLogin = (e: React.FormEvent) => {
        e.preventDefault();
        // Mock Login Logic
        if (mode === 'parent') {
            const parentUser: User = { id: 'p1', name: 'Parent', role: 'parent', email: id };
            login(parentUser);
            navigate('/parent');
        } else {
            const childUser: User = { id: 'c1', name: 'Child', role: 'child' }; // Mock child
            login(childUser);
            navigate('/child');
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
                <div className="flex">
                    <button
                        onClick={() => setMode('parent')}
                        className={`flex-1 py-4 text-center font-semibold flex items-center justify-center gap-2 ${mode === 'parent' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'
                            }`}
                    >
                        <UserIcon size={20} /> Parent
                    </button>
                    <button
                        onClick={() => setMode('child')}
                        className={`flex-1 py-4 text-center font-semibold flex items-center justify-center gap-2 ${mode === 'child' ? 'bg-purple-500 text-white' : 'bg-gray-100 text-gray-600'
                            }`}
                    >
                        <Baby size={20} /> Child
                    </button>
                </div>

                <div className="p-8">
                    <h2 className="text-2xl font-bold text-center mb-6 text-gray-800">
                        {mode === 'parent' ? 'Parent Login' : 'Student Login'}
                    </h2>

                    <form onSubmit={handleLogin} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                {mode === 'parent' ? 'Email Address' : 'Student UID'}
                            </label>
                            <input
                                type={mode === 'parent' ? 'email' : 'text'}
                                value={id}
                                onChange={(e) => setId(e.target.value)}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                                placeholder={mode === 'parent' ? 'parent@example.com' : 'Enter UID'}
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                                placeholder="••••••••"
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            className={`w-full py-3 rounded-lg text-white font-bold shadow-md hover:opacity-90 transition ${mode === 'parent' ? 'bg-blue-600' : 'bg-purple-500'
                                }`}
                        >
                            Login
                        </button>
                    </form>

                    {mode === 'parent' && (
                        <div className="mt-6 text-center">
                            <p className="text-sm text-gray-500">Or login with</p>
                            <div className="flex justify-center gap-4 mt-3">
                                <button className="p-2 bg-gray-100 rounded-full hover:bg-gray-200">🔵 G</button>
                                <button className="p-2 bg-gray-100 rounded-full hover:bg-gray-200">🟦 M</button>
                                <button className="p-2 bg-gray-100 rounded-full hover:bg-gray-200">🔷 F</button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

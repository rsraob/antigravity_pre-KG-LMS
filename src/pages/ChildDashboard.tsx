```javascript
import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';
import { FocusGuard } from '../components/FocusGuard';
import { ProgressPath } from '../components/ProgressPath';
import { BadgeNotification } from '../components/BadgeNotification';
import { TimeoutScreen } from '../components/TimeoutScreen';
import { Maximize, LogOut } from 'lucide-react';

export const ChildDashboard = () => {
  const { logout, requestLogout, logoutRequested, isFocusMode, setFocusMode, user, isTimeoutActive } = useAppStore();
  const [showBadge, setShowBadge] = useState<string | null>(null);

  useEffect(() => {
    // Mock badge earning logic
    if (user?.xp && user.xp >= 50 && !user.streak) {
        // Just a demo condition
        setShowBadge("Junior Scholar");
    }
  }, [user?.xp]);

  if (isTimeoutActive) {
    return <TimeoutScreen />;
  }

  return (
    <FocusGuard>
      <div className="min-h-screen bg-yellow-50 p-6 font-sans">
        {/* Header */}
        <header className="flex justify-between items-center mb-8 bg-white p-4 rounded-2xl shadow-lg">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-purple-500 rounded-full flex items-center justify-center text-white font-bold text-xl">
              {user?.name.charAt(0)}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Hi, {user?.name}!</h1>
              <div className="flex gap-4 text-sm font-bold text-gray-500">
                <span className="flex items-center gap-1 text-yellow-600">⭐ {user?.xp || 0} XP</span>
                <span className="flex items-center gap-1 text-orange-600">🔥 {user?.streak || 0} Day Streak</span>
              </div>
            </div>
          </div>
          
          <div className="flex gap-3">
            {!isFocusMode && (
              <button
                onClick={() => setFocusMode(true)}
                className="flex items-center gap-2 bg-blue-500 text-white px-4 py-2 rounded-xl font-bold hover:bg-blue-600 transition"
              >
                <Maximize size={20} /> Focus Mode
              </button>
            )}
            
            {logoutRequested ? (
                <div className="flex items-center gap-2 bg-gray-100 text-gray-500 px-4 py-2 rounded-xl font-bold animate-pulse">
                    <LogOut size={20} /> Waiting for Parent...
                </div>
            ) : (
                <button
                onClick={requestLogout}
                className="flex items-center gap-2 bg-red-100 text-red-600 px-4 py-2 rounded-xl font-bold hover:bg-red-200 transition"
                >
                <LogOut size={20} /> Exit
                </button>
            )}
          </div>
        </header>

                {/* Progress Path */}
                <div className="max-w-4xl mx-auto">
                    <h2 className="text-2xl font-bold text-center mb-6 text-gray-700">Your Learning Path</h2>
                    <ProgressPath />
                </div>

                {showBadge && <BadgeNotification badge={showBadge} onClose={() => setShowBadge(null)} />}
            </div>
        </FocusGuard>
    );
};
```

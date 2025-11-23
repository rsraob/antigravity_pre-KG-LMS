import React from 'react';
import { Clock } from 'lucide-react';

export const TimeoutScreen = () => {
    return (
        <div className="fixed inset-0 bg-indigo-900 z-50 flex flex-col items-center justify-center text-white p-8">
            <div className="animate-pulse mb-8">
                <Clock size={120} className="text-yellow-400" />
            </div>
            <h1 className="text-4xl font-bold mb-4 text-center">Time for a Break!</h1>
            <p className="text-xl text-indigo-200 text-center max-w-md">
                You've done a great job today. Let's rest your eyes and come back later.
            </p>
            <div className="mt-12 p-6 bg-indigo-800 rounded-2xl border border-indigo-700">
                <p className="text-sm text-indigo-300 uppercase tracking-wider font-bold mb-2">Parent Note</p>
                <p className="text-lg">"Great work! Take a 30 minute break."</p>
            </div>
        </div>
    );
};

import React, { useEffect } from 'react';
import { useTutorStore } from '../store/tutorStore';
import { Mic, MicOff } from 'lucide-react';

export const WakeWord = () => {
    const { wakeWordDetected, setWakeWordDetected, setListening, currentEmotion } = useTutorStore();

    // Mock checking for Wake Word - in real app this would be a constant audio stream processor
    useEffect(() => {
        // For POC, we might toggle this via a button or keyboard shortcut
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === ' ' && e.ctrlKey) { // Ctrl+Space to toggle wake word for testing
                setWakeWordDetected(true);
                setListening(true);
                setTimeout(() => setWakeWordDetected(false), 3000); // Reset after 3s
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [setWakeWordDetected, setListening]);

    return (
        <div className="fixed bottom-4 right-4 p-4 bg-white rounded-full shadow-lg border border-slate-200 flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${wakeWordDetected ? 'bg-green-500 animate-pulse' : 'bg-slate-300'}`} />
            <span className="text-sm font-medium text-slate-600">
                Status: {wakeWordDetected ? 'Listening...' : 'Idle'}
            </span>
            <span className="text-xs text-slate-400 ml-2">
                (Ctrl+Space to Trigger)
            </span>
        </div>
    );
};

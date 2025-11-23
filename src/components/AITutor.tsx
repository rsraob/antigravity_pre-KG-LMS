import React, { useEffect, useState, useRef } from 'react';
import { Mic, Eye, Volume2, AlertTriangle } from 'lucide-react';

export const AITutor = () => {
    const [isListening, setIsListening] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [focusStatus, setFocusStatus] = useState<'focused' | 'distracted'>('focused');
    const [message, setMessage] = useState("Namaste! I am Aachaarya.");

    // Mock Focus Monitoring (Visibility API)
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.hidden) {
                setFocusStatus('distracted');
                speak("Please come back! Learning is fun.");
            } else {
                setFocusStatus('focused');
                speak("Welcome back! Let's continue.");
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    }, []);

    // Mock Wake Word / Voice Interaction
    const startListening = () => {
        setIsListening(true);
        setMessage("Listening...");

        // Simulate processing delay
        setTimeout(() => {
            setIsListening(false);
            const responses = [
                "That's a great question! The letter A is for Apple.",
                "You are doing wonderful! Keep going.",
                "Remember to sit up straight for better focus.",
            ];
            const randomResponse = responses[Math.floor(Math.random() * responses.length)];
            speak(randomResponse);
        }, 2000);
    };

    const speak = (text: string) => {
        setIsSpeaking(true);
        setMessage(text);

        if ('speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.onend = () => setIsSpeaking(false);
            window.speechSynthesis.speak(utterance);
        } else {
            setTimeout(() => setIsSpeaking(false), 3000);
        }
    };

    return (
        <div className="fixed bottom-4 right-4 flex flex-col items-end gap-2 z-50">
            {/* Tutor Bubble */}
            <div className={`bg-white p-4 rounded-2xl shadow-2xl border-2 max-w-xs transition-all ${focusStatus === 'distracted' ? 'border-red-500 animate-pulse' : 'border-blue-500'
                }`}>
                <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-2xl">🧘</span>
                    </div>
                    <div>
                        <h3 className="font-bold text-gray-800">Aachaarya</h3>
                        <div className="flex items-center gap-1 text-xs text-gray-500">
                            {isSpeaking ? <Volume2 size={12} className="animate-pulse text-green-500" /> : null}
                            {focusStatus === 'distracted' ? (
                                <span className="text-red-500 flex items-center gap-1"><AlertTriangle size={10} /> Distracted</span>
                            ) : (
                                <span className="text-green-500 flex items-center gap-1"><Eye size={10} /> Focused</span>
                            )}
                        </div>
                    </div>
                </div>

                <p className="text-sm text-gray-600 italic">"{message}"</p>
            </div>

            {/* Interaction Button */}
            <button
                onClick={startListening}
                disabled={isListening || isSpeaking}
                className={`p-4 rounded-full shadow-lg transition-all transform hover:scale-110 ${isListening ? 'bg-red-500 text-white animate-pulse' : 'bg-indigo-600 text-white'
                    }`}
            >
                <Mic size={24} />
            </button>
        </div>
    );
};

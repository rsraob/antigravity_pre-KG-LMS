import React, { useState, useEffect } from 'react';
import { Volume2, Check, X, HelpCircle } from 'lucide-react';

interface SpellingBeeProps {
    level: number; // 1 = 3 letters, 2 = 4 letters, etc.
    onComplete: (success: boolean) => void;
}

export const SpellingBee: React.FC<SpellingBeeProps> = ({ level, onComplete }) => {
    const [word, setWord] = useState('');
    const [userInput, setUserInput] = useState('');
    const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);

    // Mock Dictionary
    const dictionary: Record<number, string[]> = {
        1: ['cat', 'dog', 'sun', 'hat', 'run'],
        2: ['bird', 'frog', 'jump', 'play', 'blue'],
        3: ['apple', 'happy', 'funny', 'grape', 'house'],
    };

    useEffect(() => {
        generateWord();
    }, [level]);

    const generateWord = () => {
        const words = dictionary[level] || dictionary[1];
        const newWord = words[Math.floor(Math.random() * words.length)];
        setWord(newWord);
        setUserInput('');
        setFeedback(null);
        // Auto-play word after a short delay
        setTimeout(() => speakWord(newWord), 500);
    };

    const speakWord = (text: string) => {
        if ('speechSynthesis' in window) {
            setIsPlaying(true);
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.onend = () => setIsPlaying(false);
            window.speechSynthesis.speak(utterance);
        }
    };

    const checkAnswer = (e: React.FormEvent) => {
        e.preventDefault();
        if (userInput.toLowerCase().trim() === word.toLowerCase()) {
            setFeedback('correct');
            speakWord("Correct! Great job.");
            setTimeout(() => onComplete(true), 1500);
        } else {
            setFeedback('incorrect');
            speakWord("Try again.");
        }
    };

    return (
        <div className="flex flex-col items-center gap-8 max-w-md w-full">
            <div className="bg-white p-8 rounded-3xl shadow-xl w-full text-center border-b-8 border-purple-200">
                <button
                    onClick={() => speakWord(word)}
                    disabled={isPlaying}
                    className={`w-32 h-32 rounded-full flex items-center justify-center mx-auto mb-6 transition-all transform hover:scale-110 ${isPlaying ? 'bg-purple-400 animate-pulse' : 'bg-purple-600'
                        }`}
                >
                    <Volume2 size={48} className="text-white" />
                </button>
                <p className="text-gray-500 font-medium">Tap to hear the word</p>
            </div>

            <form onSubmit={checkAnswer} className="w-full">
                <div className="relative">
                    <input
                        type="text"
                        value={userInput}
                        onChange={(e) => setUserInput(e.target.value)}
                        className={`w-full p-6 text-center text-4xl font-bold rounded-2xl border-4 outline-none transition-all ${feedback === 'correct'
                                ? 'border-green-500 bg-green-50 text-green-700'
                                : feedback === 'incorrect'
                                    ? 'border-red-500 bg-red-50 text-red-700'
                                    : 'border-gray-300 focus:border-purple-500'
                            }`}
                        placeholder="Type here..."
                        autoFocus
                    />
                    {feedback === 'correct' && (
                        <Check className="absolute right-4 top-1/2 transform -translate-y-1/2 text-green-500" size={32} />
                    )}
                    {feedback === 'incorrect' && (
                        <X className="absolute right-4 top-1/2 transform -translate-y-1/2 text-red-500" size={32} />
                    )}
                </div>

                <button
                    type="submit"
                    className="w-full mt-6 py-4 bg-purple-600 text-white text-xl font-bold rounded-xl shadow-lg hover:bg-purple-700 transition transform active:scale-95"
                >
                    Check Answer
                </button>
            </form>

            <div className="flex gap-2">
                {/* Hint System (Placeholder) */}
                <button
                    onClick={() => speakWord(`It starts with ${word.charAt(0)}`)}
                    className="flex items-center gap-2 text-gray-500 hover:text-purple-600 transition"
                >
                    <HelpCircle size={18} /> Need a hint?
                </button>
            </div>
        </div>
    );
};

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, Volume2 } from 'lucide-react';
import { useTutorStore } from '../../store/tutorStore';

const ALPHABET = [
    { letter: 'A', word: 'Apple', color: 'text-red-500', bg: 'bg-red-50', border: 'border-red-200' },
    { letter: 'B', word: 'Ball', color: 'text-blue-500', bg: 'bg-blue-50', border: 'border-blue-200' },
    { letter: 'C', word: 'Cat', color: 'text-orange-500', bg: 'bg-orange-50', border: 'border-orange-200' },
    { letter: 'D', word: 'Dog', color: 'text-yellow-600', bg: 'bg-yellow-50', border: 'border-yellow-200' },
];

export const ReadingPage = () => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const currentItem = ALPHABET[currentIndex];
    // Access store to trigger emotion, even if not fully used for logic yet
    const { setEmotion } = useTutorStore();

    const playSound = (text: string) => {
        // Basic browser TTS for POC
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.9;
        window.speechSynthesis.speak(utterance);

        // Simulate Tutor reaction
        setEmotion('HAPPY');
        setTimeout(() => setEmotion('NEUTRAL'), 2000); // Reset emotion
    };

    const handleNext = () => {
        if (currentIndex < ALPHABET.length - 1) {
            setCurrentIndex(currentIndex + 1);
            const nextItem = ALPHABET[currentIndex + 1];
            playSound(`${nextItem.letter} is for ${nextItem.word}`);
        }
    };

    const handlePrev = () => {
        if (currentIndex > 0) {
            setCurrentIndex(currentIndex - 1);
            const prevItem = ALPHABET[currentIndex - 1];
            playSound(prevItem.letter);
        }
    };

    return (
        <div className="h-full flex flex-col">
            <div className="mb-6 flex justify-between items-center">
                <Link to="/" className="inline-flex items-center text-slate-500 hover:text-slate-800 font-medium">
                    <ArrowLeft className="mr-2" /> Back
                </Link>
                <h2 className="text-2xl font-bold text-slate-700">Reading Time</h2>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center gap-8">

                {/* Flashcard Area */}
                <div className={`relative px-20 py-16 rounded-3xl border-4 ${currentItem.border} ${currentItem.bg} shadow-lg transition-all duration-500 transform hover:scale-105`}>
                    <div className="flex flex-col items-center">
                        <span className={`text-[12rem] leading-none font-black ${currentItem.color} drop-shadow-sm`}>
                            {currentItem.letter}
                        </span>
                        <span className="text-4xl font-medium text-slate-600 mt-4">{currentItem.word}</span>
                    </div>

                    <button
                        onClick={() => playSound(`${currentItem.letter} is for ${currentItem.word}`)}
                        className="absolute top-4 right-4 p-3 bg-white rounded-full shadow-md text-slate-600 hover:text-blue-500 transition-colors"
                        title="Listen"
                    >
                        <Volume2 size={32} />
                    </button>
                </div>

                {/* Navigation Controls */}
                <div className="flex items-center gap-8">
                    <button
                        onClick={handlePrev}
                        disabled={currentIndex === 0}
                        className={`p-4 rounded-full border-2 ${currentIndex === 0 ? 'border-slate-200 text-slate-300' : 'border-slate-300 text-slate-600 hover:bg-slate-100 hover:scale-110 transition-transform'}`}
                    >
                        <ChevronLeft size={40} />
                    </button>

                    <div className="text-xl font-medium text-slate-400 font-mono">
                        {currentIndex + 1} / {ALPHABET.length}
                    </div>

                    <button
                        onClick={handleNext}
                        disabled={currentIndex === ALPHABET.length - 1}
                        className={`p-4 rounded-full border-2 ${currentIndex === ALPHABET.length - 1 ? 'border-slate-200 text-slate-300' : 'border-slate-300 text-slate-600 hover:bg-slate-100 hover:scale-110 transition-transform'}`}
                    >
                        <ChevronRight size={40} />
                    </button>
                </div>

            </div>
        </div>
    );
};

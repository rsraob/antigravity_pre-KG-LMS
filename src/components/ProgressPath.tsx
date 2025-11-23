import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Lock, Star } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

interface LevelNode {
    id: string;
    title: string;
    type: 'letter' | 'math' | 'spelling';
    x: number; // Position for visual path
    y: number;
}

const levels: LevelNode[] = [
    { id: 'letter-a', title: 'Letter A', type: 'letter', x: 50, y: 0 },
    { id: 'letter-b', title: 'Letter B', type: 'letter', x: 30, y: 20 },
    { id: 'math-addition', title: 'Addition', type: 'math', x: 70, y: 40 },
    { id: 'letter-c', title: 'Letter C', type: 'letter', x: 50, y: 60 },
    { id: 'spelling-1', title: 'Spelling 1', type: 'spelling', x: 20, y: 80 },
];

export const ProgressPath = () => {
    const navigate = useNavigate();
    const { user } = useAppStore();
    const completed = user?.completedLessons || [];

    const isUnlocked = (index: number) => {
        if (index === 0) return true;
        return completed.includes(levels[index - 1].id);
    };

    return (
        <div className="relative w-full max-w-md mx-auto h-[600px] bg-blue-50 rounded-3xl overflow-hidden shadow-inner border-4 border-blue-200">
            {/* Path Line (SVG) */}
            <svg className="absolute top-0 left-0 w-full h-full pointer-events-none">
                <path
                    d="M 200 50 Q 100 150 280 250 T 200 450" // Simplified path
                    fill="none"
                    stroke="#CBD5E1"
                    strokeWidth="8"
                    strokeDasharray="16 8"
                />
            </svg>

            <div className="absolute inset-0 p-8">
                {levels.map((level, index) => {
                    const unlocked = isUnlocked(index);
                    const isCompleted = completed.includes(level.id);

                    return (
                        <button
                            key={level.id}
                            onClick={() => unlocked && navigate(`/lesson/${level.id}`)}
                            disabled={!unlocked}
                            className={`absolute transform -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full flex items-center justify-center shadow-lg transition-all duration-300 ${isCompleted
                                    ? 'bg-green-500 text-white scale-100'
                                    : unlocked
                                        ? 'bg-yellow-400 text-yellow-900 scale-110 animate-pulse'
                                        : 'bg-gray-300 text-gray-500 scale-90'
                                }`}
                            style={{ left: `${level.x}%`, top: `${level.y}%` }}
                        >
                            {isCompleted ? (
                                <Check size={32} />
                            ) : unlocked ? (
                                <Star size={32} fill="currentColor" />
                            ) : (
                                <Lock size={24} />
                            )}

                            {/* Label */}
                            <span className="absolute -bottom-8 whitespace-nowrap text-sm font-bold text-gray-600 bg-white px-2 py-1 rounded-md shadow-sm">
                                {level.title}
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

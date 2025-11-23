import React, { useState, useEffect } from 'react';
import { Check, X } from 'lucide-react';

interface MathProblem {
    question: string;
    answer: number;
    options?: number[]; // For multiple choice
}

interface MathExerciseProps {
    const generateProblem = () => {
    let newProblem: MathProblem = { question: '1 + 1', answer: 2 };

    if (level.includes('addition')) {
        const a = Math.floor(Math.random() * 5) + 1;
        const b = Math.floor(Math.random() * 5) + 1;
        newProblem = {
            question: `${a} + ${b} = ?`,
            answer: a + b,
            options: generateOptions(a + b),
        };
    } else if (level.includes('counting')) {
        const count = Math.floor(Math.random() * 5) + 1;
        const emoji = ['🍎', '🍌', '🐶', '🐱'][Math.floor(Math.random() * 4)];
        newProblem = {
            question: `Count the ${emoji}: ${Array(count).fill(emoji).join(' ')}`,
            answer: count,
            options: generateOptions(count),
        };
    }

    setProblem(newProblem);
    setFeedback(null);
};

const generateOptions = (correct: number) => {
    const options = new Set<number>([correct]);
    while (options.size < 4) {
        options.add(Math.floor(Math.random() * 10) + 1);
    }
    return Array.from(options).sort(() => Math.random() - 0.5);
};

const checkAnswer = (val: number) => {
    if (!problem) return;
    if (val === problem.answer) {
        setFeedback('correct');
        setTimeout(() => onComplete(true), 1500);
    } else {
        setFeedback('incorrect');
    }
};

if (!problem) return <div>Loading...</div>;

return (
    <div className="flex flex-col items-center gap-8 max-w-2xl w-full">
        <div className="bg-white p-12 rounded-3xl shadow-xl w-full text-center border-b-8 border-blue-200">
            <h2 className="text-5xl font-bold text-gray-800 mb-4">{problem.question}</h2>
        </div>

        <div className="grid grid-cols-2 gap-6 w-full">
            {problem.options?.map((opt) => (
                <button
                    key={opt}
                    onClick={() => checkAnswer(opt)}
                    disabled={feedback === 'correct'}
                    className={`p-8 rounded-2xl text-4xl font-bold shadow-md transition transform hover:scale-105 active:scale-95 ${feedback === 'correct' && opt === problem.answer
                        ? 'bg-green-500 text-white'
                        : feedback === 'incorrect' && opt !== problem.answer // Don't highlight incorrect ones specifically unless clicked? Simplified for now.
                            ? 'bg-white text-gray-800 hover:bg-gray-50'
                            : 'bg-white text-gray-800 hover:bg-blue-50'
                        }`}
                >
                    {opt}
                </button>
            ))}
        </div>

        {feedback === 'correct' && (
            <div className="flex items-center gap-2 text-green-600 text-2xl font-bold animate-bounce">
                <Check size={32} /> Correct! Great job!
            </div>
        )}

        {feedback === 'incorrect' && (
            <div className="flex items-center gap-2 text-red-500 text-2xl font-bold animate-shake">
                <X size={32} /> Oops! Try again.
            </div>
        )}
    </div>
);
};

import React, { useState } from 'react';
import { Check, X, AlertTriangle } from 'lucide-react';

interface PlacementTestProps {
    targetLevel: string;
    onPass: () => void;
    onFail: () => void;
}

export const PlacementTest: React.FC<PlacementTestProps> = ({ targetLevel, onPass, onFail }) => {
    const [currentQuestion, setCurrentQuestion] = useState(0);
    const [score, setScore] = useState(0);
    const [showResult, setShowResult] = useState(false);

    // Mock Questions
    const questions = [
        { q: "What comes after 2?", options: [1, 3, 4, 5], a: 3 },
        { q: "Which letter starts 'Apple'?", options: ['B', 'C', 'A', 'D'], a: 'A' },
        { q: "2 + 2 = ?", options: [3, 4, 5, 6], a: 4 },
    ];

    const handleAnswer = (answer: any) => {
        if (answer === questions[currentQuestion].a) {
            setScore(score + 1);
        }

        if (currentQuestion < questions.length - 1) {
            setCurrentQuestion(currentQuestion + 1);
        } else {
            setShowResult(true);
        }
    };

    const finishTest = () => {
        const passed = score === questions.length; // 100% required
        if (passed) {
            onPass();
        } else {
            onFail();
        }
    };

    if (showResult) {
        const passed = score === questions.length;
        return (
            <div className="text-center p-8 bg-white rounded-3xl shadow-xl max-w-md mx-auto">
                {passed ? (
                    <div className="text-green-500 mb-4">
                        <Check size={64} className="mx-auto" />
                        <h2 className="text-3xl font-bold">You Passed!</h2>
                        <p className="text-gray-600">You got {score}/{questions.length} correct.</p>
                    </div>
                ) : (
                    <div className="text-red-500 mb-4">
                        <X size={64} className="mx-auto" />
                        <h2 className="text-3xl font-bold">Keep Practicing</h2>
                        <p className="text-gray-600">You need 100% to skip. You got {score}/{questions.length}.</p>
                    </div>
                )}
                <button
                    onClick={finishTest}
                    className="bg-blue-500 text-white px-8 py-3 rounded-full font-bold hover:bg-blue-600"
                >
                    {passed ? "Unlock Level" : "Try Previous Level"}
                </button>
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto p-6">
            <div className="bg-yellow-100 border-l-4 border-yellow-500 p-4 mb-6 rounded-r">
                <div className="flex items-center gap-2">
                    <AlertTriangle className="text-yellow-600" />
                    <p className="text-yellow-700 font-bold">Placement Test: {targetLevel}</p>
                </div>
                <p className="text-sm text-yellow-800">Get 100% to skip to this level!</p>
            </div>

            <div className="bg-white p-8 rounded-3xl shadow-lg">
                <div className="mb-8">
                    <span className="text-gray-400 text-sm font-bold uppercase tracking-wider">Question {currentQuestion + 1} of {questions.length}</span>
                    <h2 className="text-2xl font-bold text-gray-800 mt-2">{questions[currentQuestion].q}</h2>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    {questions[currentQuestion].options.map((opt, idx) => (
                        <button
                            key={idx}
                            onClick={() => handleAnswer(opt)}
                            className="p-6 border-2 border-gray-200 rounded-xl text-xl font-bold hover:border-blue-500 hover:bg-blue-50 transition"
                        >
                            {opt}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
};

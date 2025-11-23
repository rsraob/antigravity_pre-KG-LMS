import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { WritingCanvas } from '../components/WritingCanvas';
import { MathExercise } from '../components/MathExercise';
import { SpellingBee } from '../components/SpellingBee';
import { FocusGuard } from '../components/FocusGuard';
import { AITutor } from '../components/AITutor';
import { ArrowLeft, Star } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

export const LessonPlayer = () => {
    const { lessonId } = useParams();
    const navigate = useNavigate();
    const [isComplete, setIsComplete] = useState(false);
    const { user, completeLesson } = useAppStore();

    const isMath = lessonId?.startsWith('math-');
    const isSpelling = lessonId?.startsWith('spelling-');

    let lessonTitle = `Letter: ${lessonId?.replace('letter-', '').toUpperCase()}`;
    if (isMath) {
        lessonTitle = `Math: ${lessonId?.replace('math-', '').replace('-', ' ').toUpperCase()}`;
    } else if (isSpelling) {
        lessonTitle = "Spelling Bee";
    }

    const handleComplete = (success: boolean) => {
        if (success) {
            setIsComplete(true);
            // Play success sound?
        }
    };

    const handleFinish = () => {
        if (lessonId) {
            completeLesson(lessonId);
        }
        navigate('/child');
    };

    return (
        <FocusGuard>
            <div className="min-h-screen bg-indigo-50 flex flex-col">
                {/* Header */}
                <header className="bg-white p-4 shadow-md flex justify-between items-center">
                    <button
                        onClick={() => navigate('/child')}
                        className="p-2 hover:bg-gray-100 rounded-full transition"
                    >
                        <ArrowLeft size={32} className="text-gray-600" />
                    </button>
                    <h1 className="text-2xl font-bold text-indigo-600">{lessonTitle}</h1>
                    <div className="flex items-center gap-2 bg-yellow-100 px-4 py-2 rounded-full">
                        <Star className="text-yellow-500 fill-yellow-500" size={24} />
                        <span className="font-bold text-yellow-700">{user?.xp || 0} XP</span>
                    </div>
                </header>

                {/* Content Area */}
                <main className="flex-1 flex flex-col items-center justify-center p-8 gap-8">
                    <div className="text-center mb-4">
                        <h2 className="text-3xl font-bold text-gray-800 mb-2">
                            {isMath ? 'Solve the Problem' : isSpelling ? 'Spelling Time!' : 'Trace the Letter'}
                        </h2>
                        <p className="text-gray-500 text-lg">
                            {isMath ? 'Select the correct answer.' : isSpelling ? 'Listen and type the word.' : `Follow the lines to write the letter ${lessonId?.replace('letter-', '').toUpperCase()}`}
                        </p>
                    </div>

                    {isMath ? (
                        <MathExercise level={lessonId || 'math-addition'} onComplete={handleComplete} />
                    ) : isSpelling ? (
                        <SpellingBee level={1} onComplete={handleComplete} />
                    ) : (
                        <WritingCanvas
                            letter={lessonId?.replace('letter-', '').toUpperCase() || 'A'}
                            onComplete={handleComplete}
                        />
                    )}

                    {isComplete && (
                        <div className="animate-bounce mt-8">
                            <button
                                onClick={handleFinish}
                                className="bg-green-500 text-white text-xl font-bold px-12 py-4 rounded-full shadow-xl hover:bg-green-600 transition transform hover:scale-110"
                            >
                                Continue
                            </button>
                        </div>
                    )}
                </main>
                <AITutor />
            </div>
        </FocusGuard>
    );
};

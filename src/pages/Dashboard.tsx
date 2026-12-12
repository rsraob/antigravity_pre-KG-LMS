import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Mic, HeartPulse } from 'lucide-react';

export const Dashboard = () => {
    return (
        <div className="flex flex-col items-center justify-center h-full gap-8">
            <h1 className="text-4xl font-bold text-slate-800 mb-8 text-center">
                Welcome! What do you want to learn?
            </h1>

            <div className="flex flex-wrap justify-center gap-8">
                <Link to="/reading" className="group">
                    <div className="w-64 h-64 bg-blue-100 rounded-3xl flex flex-col items-center justify-center border-4 border-blue-200 hover:border-blue-400 transition-all cursor-pointer shadow-sm hover:shadow-md transform hover:-translate-y-2">
                        <BookOpen size={64} className="text-blue-500 mb-4" />
                        <span className="text-2xl font-bold text-blue-700">Reading</span>
                    </div>
                </Link>

                <Link to="/speaking" className="group">
                    <div className="w-64 h-64 bg-green-100 rounded-3xl flex flex-col items-center justify-center border-4 border-green-200 hover:border-green-400 transition-all cursor-pointer shadow-sm hover:shadow-md transform hover:-translate-y-2">
                        <Mic size={64} className="text-green-500 mb-4" />
                        <span className="text-2xl font-bold text-green-700">Speaking</span>
                    </div>
                </Link>

                <Link to="/human-body" className="group">
                    <div className="w-64 h-64 bg-rose-100 rounded-3xl flex flex-col items-center justify-center border-4 border-rose-200 hover:border-rose-400 transition-all cursor-pointer shadow-sm hover:shadow-md transform hover:-translate-y-2 px-4 text-center">
                        <HeartPulse size={64} className="text-rose-500 mb-4" />
                        <span className="text-2xl font-bold text-rose-700">Human Body</span>
                        <span className="text-xs font-semibold text-rose-600 mt-1">
                            3 Levels · 6 Anatomy Layers
                        </span>
                    </div>
                </Link>
            </div>
        </div>
    );
};

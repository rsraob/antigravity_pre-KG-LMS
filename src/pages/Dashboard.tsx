import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Mic } from 'lucide-react';

export const Dashboard = () => {
    return (
        <div className="flex flex-col items-center justify-center h-full gap-8">
            <h1 className="text-4xl font-bold text-slate-800 mb-8">
                Welcome! What do you want to learn?
            </h1>

            <div className="flex gap-8">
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
            </div>
        </div>
    );
};

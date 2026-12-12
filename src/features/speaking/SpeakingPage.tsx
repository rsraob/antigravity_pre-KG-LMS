import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mic } from 'lucide-react';

export const SpeakingPage = () => {
    return (
        <div className="h-full flex flex-col">
            <div className="mb-6">
                <Link to="/" className="inline-flex items-center text-slate-500 hover:text-slate-800 font-medium">
                    <ArrowLeft className="mr-2" /> Back
                </Link>
            </div>

            <div className="flex-1 bg-white rounded-3xl shadow-sm border border-slate-100 p-8 flex items-center justify-center">
                <div className="text-center">
                    <h2 className="text-3xl font-bold text-green-600 mb-4">Let's Talk!</h2>
                    <p className="text-slate-500 mb-8">Say the word you see on screen.</p>

                    <div className="flex flex-col items-center gap-6">
                        <div className="p-8 bg-green-50 rounded-full border-4 border-green-200">
                            <Mic size={48} className="text-green-600" />
                        </div>
                        <p className="text-xl font-medium text-slate-700">"Hello, Aachaarya"</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

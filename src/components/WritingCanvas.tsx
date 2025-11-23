import React, { useRef, useEffect, useState } from 'react';
import { RefreshCw, Check } from 'lucide-react';

interface Point {
    x: number;
    y: number;
}

interface WritingCanvasProps {
    letter: string;
    onComplete: (success: boolean) => void;
}

export const WritingCanvas: React.FC<WritingCanvasProps> = ({ letter, onComplete }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [strokes, setStrokes] = useState<Point[][]>([]);
    const [currentStroke, setCurrentStroke] = useState<Point[]>([]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Setup Canvas
        canvas.width = canvas.offsetWidth;
        canvas.height = canvas.offsetHeight;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 12;
        ctx.strokeStyle = '#4F46E5'; // Indigo-600

        // Draw Guide Letter
        ctx.font = '300px sans-serif';
        ctx.fillStyle = '#E5E7EB'; // Gray-200
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(letter, canvas.width / 2, canvas.height / 2);
    }, [letter]);

    const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
        setIsDrawing(true);
        const point = getPoint(e);
        setCurrentStroke([point]);
    };

    const draw = (e: React.MouseEvent | React.TouchEvent) => {
        if (!isDrawing) return;
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;

        const point = getPoint(e);
        setCurrentStroke((prev) => [...prev, point]);

        const lastPoint = currentStroke[currentStroke.length - 1] || point;

        ctx.beginPath();
        ctx.moveTo(lastPoint.x, lastPoint.y);
        ctx.lineTo(point.x, point.y);
        ctx.stroke();
    };

    const stopDrawing = () => {
        setIsDrawing(false);
        if (currentStroke.length > 0) {
            setStrokes((prev) => [...prev, currentStroke]);
        }
    };

    const getPoint = (e: React.MouseEvent | React.TouchEvent): Point => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };
        const rect = canvas.getBoundingClientRect();
        const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
        const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
        return {
            x: clientX - rect.left,
            y: clientY - rect.top,
        };
    };

    const clearCanvas = () => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        setStrokes([]);

        // Redraw Guide
        ctx.font = '300px sans-serif';
        ctx.fillStyle = '#E5E7EB';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(letter, canvas.width / 2, canvas.height / 2);
    };

    const validate = () => {
        // Mock Validation Logic
        // In a real app, we'd compare 'strokes' against a template path.
        // For now, we just check if they drew *something*.
        const hasDrawn = strokes.length > 0 || currentStroke.length > 0;
        onComplete(hasDrawn);
    };

    return (
        <div className="flex flex-col items-center gap-4">
            <div className="relative border-4 border-dashed border-gray-300 rounded-3xl overflow-hidden bg-white shadow-inner">
                <canvas
                    ref={canvasRef}
                    className="w-[400px] h-[400px] touch-none cursor-crosshair"
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                />
            </div>

            <div className="flex gap-4">
                <button
                    onClick={clearCanvas}
                    className="flex items-center gap-2 px-6 py-3 bg-gray-100 text-gray-600 rounded-full font-bold hover:bg-gray-200 transition"
                >
                    <RefreshCw size={20} /> Clear
                </button>
                <button
                    onClick={validate}
                    className="flex items-center gap-2 px-8 py-3 bg-green-500 text-white rounded-full font-bold hover:bg-green-600 shadow-lg transform hover:scale-105 transition"
                >
                    <Check size={24} /> Done
                </button>
            </div>
        </div>
    );
};

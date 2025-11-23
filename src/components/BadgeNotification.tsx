import React, { useEffect, useState } from 'react';
import { Award } from 'lucide-react';

interface BadgeNotificationProps {
    badge: string;
    onClose: () => void;
}

export const BadgeNotification: React.FC<BadgeNotificationProps> = ({ badge, onClose }) => {
    const [visible, setVisible] = useState(true);

    useEffect(() => {
        const timer = setTimeout(() => {
            setVisible(false);
            setTimeout(onClose, 500); // Wait for exit animation
        }, 3000);
        return () => clearTimeout(timer);
    }, [onClose]);

    return (
        <div className={`fixed top-20 right-4 bg-white p-4 rounded-2xl shadow-2xl border-4 border-yellow-400 flex items-center gap-4 transition-all duration-500 transform ${visible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'}`}>
            <div className="bg-yellow-100 p-3 rounded-full">
                <Award size={32} className="text-yellow-600" />
            </div>
            <div>
                <h3 className="font-bold text-lg text-gray-800">New Badge Unlocked!</h3>
                <p className="text-yellow-600 font-bold">{badge}</p>
            </div>
        </div>
    );
};

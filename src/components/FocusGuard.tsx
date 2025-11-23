import React, { useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';

export const FocusGuard = ({ children }: { children: React.ReactNode }) => {
    const { isFocusMode, setFocusMode } = useAppStore();

    useEffect(() => {
        if (!isFocusMode) return;

        const enterFullscreen = async () => {
            try {
                if (!document.fullscreenElement) {
                    await document.documentElement.requestFullscreen();
                }
            } catch (err) {
                console.error('Error attempting to enable fullscreen:', err);
            }
        };

        const handleFullscreenChange = () => {
            if (!document.fullscreenElement && isFocusMode) {
                // User exited fullscreen manually, warn them or re-trigger?
                // For now, we just update state to reflect reality, or we could show a modal.
                // setFocusMode(false); // Optional: auto-disable or nag
                alert("Hey! You should stay in Focus Mode.");
            }
        };

        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            if (isFocusMode) {
                e.preventDefault();
                e.returnValue = ''; // Chrome requires returnValue to be set
            }
        };

        enterFullscreen();
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        window.addEventListener('beforeunload', handleBeforeUnload);

        return () => {
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
            window.removeEventListener('beforeunload', handleBeforeUnload);
            if (document.fullscreenElement) {
                document.exitFullscreen().catch(console.error);
            }
        };
    }, [isFocusMode, setFocusMode]);

    return <>{children}</>;
};

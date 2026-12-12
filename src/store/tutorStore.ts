import { create } from 'zustand';

type Emotion = 'HAPPY' | 'SAD' | 'NEUTRAL' | 'CONFUSED' | 'EXCITED';

interface TutorState {
  isListening: boolean;
  currentEmotion: Emotion;
  wakeWordDetected: boolean;
  setListening: (listening: boolean) => void;
  setWakeWordDetected: (detected: boolean) => void;
  setEmotion: (emotion: Emotion) => void;
}

export const useTutorStore = create<TutorState>((set) => ({
  isListening: false,
  currentEmotion: 'NEUTRAL',
  wakeWordDetected: false,
  setListening: (listening) => set({ isListening: listening }),
  setWakeWordDetected: (detected) => set({ wakeWordDetected: detected }),
  setEmotion: (emotion) => set({ currentEmotion: emotion }),
}));

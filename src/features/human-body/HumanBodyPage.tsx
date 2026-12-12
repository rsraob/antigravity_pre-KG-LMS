import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    ArrowLeft,
    Award,
    CheckCircle2,
    ChevronRight,
    Eye,
    HelpCircle,
    Layers,
    RotateCcw,
    Scan,
    Sparkles,
    Volume2,
    VolumeX,
    XCircle,
} from 'lucide-react';
import {
    ANATOMY_LAYERS,
    BODY_PARTS,
    COURSE_LEVELS,
    LAYER_BY_ID,
    LayerId,
    Lesson,
    LevelId,
} from './humanBodyData';
import { HumanBodySvg } from './HumanBodySvg';
import { useTutorStore } from '../../store/tutorStore';

const STORAGE_KEY = 'human-body-course-progress-v1';

interface SavedProgress {
    passedLessons: Record<string, { score: number; total: number }>;
    exploredParts: string[];
}

export const HumanBodyPage: React.FC = () => {
    const { setEmotion } = useTutorStore();

    const [progress, setProgress] = useState<SavedProgress>(() => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) return JSON.parse(raw) as SavedProgress;
        } catch {
            // ignore storage errors
        }
        return { passedLessons: {}, exploredParts: [] };
    });

    const [activeLevelId, setActiveLevelId] = useState<LevelId>('level-1');
    const activeLevel = useMemo(
        () => COURSE_LEVELS.find((l) => l.id === activeLevelId) ?? COURSE_LEVELS[0],
        [activeLevelId]
    );

    const [activeLessonId, setActiveLessonId] = useState<string>(COURSE_LEVELS[0].lessons[0].id);
    const activeLesson: Lesson = useMemo(
        () => activeLevel.lessons.find((ls) => ls.id === activeLessonId) ?? activeLevel.lessons[0],
        [activeLevel, activeLessonId]
    );

    // Layer viewing state: single-layer isolation by default, multi-layer stack, or smooth depth peel slider
    const [layerMode, setLayerMode] = useState<'single' | 'stack' | 'peel'>('single');
    const [visibleLayers, setVisibleLayers] = useState<LayerId[]>(['skin']);
    const [peelDepth, setPeelDepth] = useState<number>(0); // 0=skin .. 5=bones
    const [xrayTargetLayer, setXrayTargetLayer] = useState<LayerId | null>(null);
    const [showGhostOutline, setShowGhostOutline] = useState<boolean>(false);
    const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);

    // Learn vs Test state
    const [mode, setMode] = useState<'learn' | 'test'>('learn');
    const [selectedPartId, setSelectedPartId] = useState<string>(activeLesson.partIds[0]);

    // Quiz state
    const [questionIdx, setQuestionIdx] = useState<number>(0);
    const [quizScore, setQuizScore] = useState<number>(0);
    const [quizAnswered, setQuizAnswered] = useState<boolean>(false);
    const [quizFeedback, setQuizFeedback] = useState<{ ok: boolean; text: string } | null>(null);
    const [selectedChoiceIdx, setSelectedChoiceIdx] = useState<number | null>(null);
    const [showHint, setShowHint] = useState<boolean>(false);
    const [correctFlashPartId, setCorrectFlashPartId] = useState<string | null>(null);
    const [wrongFlashPartId, setWrongFlashPartId] = useState<string | null>(null);
    const [quizFinished, setQuizFinished] = useState<boolean>(false);

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
        } catch {
            // ignore storage errors
        }
    }, [progress]);

    const speak = (text: string) => {
        if (!voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
        try {
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(text);
            utter.rate = 0.95;
            window.speechSynthesis.speak(utter);
        } catch {
            // ignore TTS errors
        }
    };

    const selectLevel = (levelId: LevelId) => {
        const lvl = COURSE_LEVELS.find((l) => l.id === levelId);
        if (!lvl) return;
        const firstLesson = lvl.lessons[0];
        setActiveLevelId(levelId);
        setActiveLessonId(firstLesson.id);
        setMode('learn');
        setLayerMode('single');
        setVisibleLayers([firstLesson.defaultLayer]);
        setSelectedPartId(firstLesson.partIds[0]);
        resetQuizState();
    };

    const selectLesson = (lesson: Lesson) => {
        setActiveLessonId(lesson.id);
        setMode('learn');
        setLayerMode('single');
        setVisibleLayers([lesson.defaultLayer]);
        setSelectedPartId(lesson.partIds[0]);
        resetQuizState();
    };

    const resetQuizState = () => {
        setQuestionIdx(0);
        setQuizScore(0);
        setQuizAnswered(false);
        setQuizFeedback(null);
        setSelectedChoiceIdx(null);
        setShowHint(false);
        setCorrectFlashPartId(null);
        setWrongFlashPartId(null);
        setQuizFinished(false);
    };

    const startTest = () => {
        resetQuizState();
        setMode('test');
        setXrayTargetLayer(null);
        const firstQ = activeLesson.quiz[0];
        if (firstQ.type !== 'layer-select') {
            setLayerMode('single');
            setVisibleLayers([firstQ.requiredLayer]);
        } else {
            // Start layer-select questions on a different layer so student actively selects the target
            setLayerMode('single');
            setVisibleLayers([firstQ.targetLayer === 'skin' ? 'bones' : 'skin']);
        }
        speak(firstQ.prompt);
    };

    const handleLayerClick = (layerId: LayerId) => {
        if (layerMode === 'peel') {
            const idx = ANATOMY_LAYERS.findIndex((l) => l.id === layerId);
            if (idx >= 0) setPeelDepth(idx);
            return;
        }
        if (layerMode === 'single') {
            setVisibleLayers([layerId]);
            // When switching to a layer in Level 2, select its overview or first interactive part
            if (activeLevelId === 'level-2') {
                const defaultPartForLayer: Record<LayerId, string> = {
                    skin: 'layer-skin',
                    muscle: 'muscle-pectorals',
                    nerves: 'nerve-brain',
                    lymph: 'lymph-thymus',
                    blood: 'blood-heart',
                    bones: 'layer-bones',
                };
                const nextPart = defaultPartForLayer[layerId];
                if (BODY_PARTS[nextPart]) {
                    setSelectedPartId(nextPart);
                }
            }
            if (mode === 'learn') {
                const meta = LAYER_BY_ID[layerId];
                speak(`${meta.name}. ${meta.shortTag}`);
            }
        } else {
            setVisibleLayers((prev) => {
                if (prev.includes(layerId)) {
                    return prev.length > 1 ? prev.filter((id) => id !== layerId) : prev;
                }
                return [...prev, layerId];
            });
        }
    };

    const toggleLayerMode = (nextMode: 'single' | 'stack' | 'peel') => {
        setLayerMode(nextMode);
        if (nextMode === 'single') {
            const ordered = ANATOMY_LAYERS.map((l) => l.id).find((id) => visibleLayers.includes(id));
            setVisibleLayers([ordered ?? activeLesson.defaultLayer]);
        } else if (nextMode === 'stack') {
            setVisibleLayers((prev) => (prev.length > 1 ? prev : [prev[0] ?? 'skin', 'bones']));
        } else {
            const currentTop = ANATOMY_LAYERS.findIndex((l) => visibleLayers.includes(l.id));
            setPeelDepth(currentTop >= 0 ? currentTop : 0);
        }
    };

    // Compute visible layers & smooth opacities when in 'peel' depth slider mode
    const { computedVisibleLayers, computedOpacities } = useMemo(() => {
        if (layerMode !== 'peel') {
            return {
                computedVisibleLayers: visibleLayers,
                computedOpacities: undefined as Partial<Record<LayerId, number>> | undefined,
            };
        }
        const lowerIdx = Math.floor(peelDepth);
        const upperIdx = Math.min(ANATOMY_LAYERS.length - 1, Math.ceil(peelDepth));
        const frac = peelDepth - lowerIdx;
        const lowerLayer = ANATOMY_LAYERS[lowerIdx].id;
        const upperLayer = ANATOMY_LAYERS[upperIdx].id;

        if (lowerIdx === upperIdx) {
            return {
                computedVisibleLayers: [lowerLayer],
                computedOpacities: { [lowerLayer]: 1 } as Partial<Record<LayerId, number>>,
            };
        }

        return {
            computedVisibleLayers: [lowerLayer, upperLayer],
            computedOpacities: {
                [lowerLayer]: Number((1 - frac).toFixed(2)),
                [upperLayer]: Number(Math.max(0.15, frac).toFixed(2)),
            } as Partial<Record<LayerId, number>>,
        };
    }, [layerMode, peelDepth, visibleLayers]);

    const markPartExplored = (partId: string) => {
        setProgress((prev) => {
            if (prev.exploredParts.includes(partId)) return prev;
            return { ...prev, exploredParts: [...prev.exploredParts, partId] };
        });
    };

    const currentQuestion = mode === 'test' ? activeLesson.quiz[questionIdx] : null;

    const handleSelectPartOnDiagram = (partId: string) => {
        if (mode === 'learn') {
            setSelectedPartId(partId);
            markPartExplored(partId);
            const item = BODY_PARTS[partId];
            if (item) {
                speak(item.simpleName ? `${item.name}, also called ${item.simpleName}` : item.name);
            }
            return;
        }

        // Quiz mode: check hotspot questions
        if (!currentQuestion || currentQuestion.type !== 'hotspot' || quizAnswered) return;

        if (partId === currentQuestion.targetPartId) {
            setCorrectFlashPartId(partId);
            setWrongFlashPartId(null);
            setQuizAnswered(true);
            setQuizScore((s) => s + 1);
            const targetItem = BODY_PARTS[partId];
            setQuizFeedback({
                ok: true,
                text: `Spot on! That is the ${targetItem?.name ?? partId}. ${targetItem?.role ?? ''}`,
            });
            setEmotion('HAPPY');
            setTimeout(() => setEmotion('NEUTRAL'), 1600);
            speak(`Correct! ${targetItem?.name ?? partId}`);
        } else {
            setWrongFlashPartId(partId);
            const clickedItem = BODY_PARTS[partId];
            setQuizFeedback({
                ok: false,
                text: `You tapped ${clickedItem?.name ?? partId}. Try again—look for ${BODY_PARTS[currentQuestion.targetPartId]?.name}!`,
            });
            setTimeout(() => setWrongFlashPartId(null), 900);
        }
    };

    const handleSelectChoice = (idx: number) => {
        if (!currentQuestion || currentQuestion.type !== 'choice' || quizAnswered) return;
        setSelectedChoiceIdx(idx);
        setQuizAnswered(true);
        const isCorrect = idx === currentQuestion.correctIndex;
        if (isCorrect) {
            setQuizScore((s) => s + 1);
            setEmotion('HAPPY');
            setTimeout(() => setEmotion('NEUTRAL'), 1600);
            if (currentQuestion.highlightPartId) {
                setCorrectFlashPartId(currentQuestion.highlightPartId);
            }
            speak('Correct!');
        } else {
            speak('Good try! Check the explanation.');
        }
        setQuizFeedback({
            ok: isCorrect,
            text: isCorrect
                ? `Correct! ${currentQuestion.explanation}`
                : `Not quite. ${currentQuestion.explanation}`,
        });
    };

    const handleCheckLayerSelect = () => {
        if (!currentQuestion || currentQuestion.type !== 'layer-select' || quizAnswered) return;
        const isExactSingleLayer =
            visibleLayers.length === 1 && visibleLayers[0] === currentQuestion.targetLayer;

        if (isExactSingleLayer) {
            setQuizAnswered(true);
            setQuizScore((s) => s + 1);
            setQuizFeedback({
                ok: true,
                text: `Awesome! ${currentQuestion.explanation}`,
            });
            setEmotion('HAPPY');
            setTimeout(() => setEmotion('NEUTRAL'), 1600);
            speak(`Awesome! ${LAYER_BY_ID[currentQuestion.targetLayer].name} layer selected.`);
        } else {
            const targetName = LAYER_BY_ID[currentQuestion.targetLayer].name;
            setQuizFeedback({
                ok: false,
                text: `Make sure "Only 1 Layer" mode is active and ONLY ${targetName} is selected on the Layer Bar.`,
            });
        }
    };

    const handleNextQuestion = () => {
        const nextIdx = questionIdx + 1;
        if (nextIdx >= activeLesson.quiz.length) {
            setQuizFinished(true);
            const total = activeLesson.quiz.length;
            const passed = quizScore / total >= 0.7;
            if (passed) {
                setProgress((prev) => ({
                    ...prev,
                    passedLessons: {
                        ...prev.passedLessons,
                        [activeLesson.id]: {
                            score: Math.max(quizScore, prev.passedLessons[activeLesson.id]?.score ?? 0),
                            total,
                        },
                    },
                }));
                speak(`Lesson test complete! You scored ${quizScore} out of ${total}.`);
            }
            return;
        }

        const nextQ = activeLesson.quiz[nextIdx];
        setQuestionIdx(nextIdx);
        setQuizAnswered(false);
        setQuizFeedback(null);
        setSelectedChoiceIdx(null);
        setShowHint(false);
        setCorrectFlashPartId(null);
        setWrongFlashPartId(null);

        if (nextQ.type !== 'layer-select') {
            setLayerMode('single');
            setVisibleLayers([nextQ.requiredLayer]);
        } else {
            setLayerMode('single');
            setVisibleLayers([nextQ.targetLayer === 'skin' ? 'bones' : 'skin']);
        }
        speak(nextQ.prompt);
    };

    const goToNextLesson = () => {
        const lessonIndex = activeLevel.lessons.findIndex((l) => l.id === activeLesson.id);
        if (lessonIndex < activeLevel.lessons.length - 1) {
            selectLesson(activeLevel.lessons[lessonIndex + 1]);
            return;
        }
        const levelIndex = COURSE_LEVELS.findIndex((l) => l.id === activeLevel.id);
        if (levelIndex < COURSE_LEVELS.length - 1) {
            selectLevel(COURSE_LEVELS[levelIndex + 1].id);
        }
    };

    const totalLessonsCount = COURSE_LEVELS.reduce((sum, lvl) => sum + lvl.lessons.length, 0);
    const passedLessonsCount = Object.keys(progress.passedLessons).length;
    const activePart = BODY_PARTS[selectedPartId] ?? BODY_PARTS[activeLesson.partIds[0]];

    // Show which layers are quick-highlighted vs available
    const activeSingleLayerMeta =
        visibleLayers.length === 1 ? LAYER_BY_ID[visibleLayers[0]] : null;

    return (
        <div className="h-full flex flex-col gap-3 overflow-y-auto pr-1 pb-4">
            {/* Top Bar */}
            <header className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl px-4 py-3 border border-slate-200 shadow-sm shrink-0">
                <div className="flex items-center gap-3">
                    <Link
                        to="/"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm transition-colors"
                    >
                        <ArrowLeft size={16} /> Back
                    </Link>
                    <div>
                        <h1 className="text-lg sm:text-xl font-extrabold text-slate-800 tracking-tight">
                            Human Body Explorer
                        </h1>
                        <p className="text-xs text-slate-500">
                            Multi-Layer Anatomy Course · {passedLessonsCount}/{totalLessonsCount} Lesson Tests Passed
                        </p>
                    </div>
                </div>

                {/* Level Switcher */}
                <div className="flex flex-wrap items-center gap-2">
                    {COURSE_LEVELS.map((lvl) => {
                        const isActive = lvl.id === activeLevelId;
                        const levelPassedCount = lvl.lessons.filter(
                            (ls) => progress.passedLessons[ls.id]
                        ).length;
                        return (
                            <button
                                key={lvl.id}
                                onClick={() => selectLevel(lvl.id)}
                                className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-bold border transition-all flex items-center gap-1.5 ${
                                    isActive
                                        ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                }`}
                            >
                                <span>{lvl.badge}:</span>
                                <span className="hidden sm:inline">{lvl.title}</span>
                                <span className="sm:hidden">{lvl.difficulty}</span>
                                <span
                                    className={`ml-1 px-1.5 py-0.5 rounded-md text-[10px] ${
                                        isActive
                                            ? 'bg-white/20 text-white'
                                            : 'bg-slate-200 text-slate-600'
                                    }`}
                                >
                                    {levelPassedCount}/{lvl.lessons.length}
                                </span>
                            </button>
                        );
                    })}

                    <button
                        onClick={() => setVoiceEnabled((v) => !v)}
                        className={`p-2 rounded-xl border transition-colors ${
                            voiceEnabled
                                ? 'bg-sky-50 border-sky-200 text-sky-700 hover:bg-sky-100'
                                : 'bg-slate-100 border-slate-200 text-slate-400'
                        }`}
                        title={voiceEnabled ? 'Voice On' : 'Voice Muted'}
                    >
                        {voiceEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
                    </button>
                </div>
            </header>

            {/* Level Banner & Lesson Tabs */}
            <div className="bg-white rounded-2xl px-4 py-3 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold uppercase tracking-wide bg-indigo-50 text-indigo-700 border border-indigo-200">
                        {activeLevel.difficulty}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                        {activeLevel.lessons.map((lesson) => {
                            const isCurrent = lesson.id === activeLesson.id;
                            const passed = Boolean(progress.passedLessons[lesson.id]);
                            return (
                                <button
                                    key={lesson.id}
                                    onClick={() => selectLesson(lesson)}
                                    className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold border transition-all flex items-center gap-1.5 ${
                                        isCurrent
                                            ? 'bg-indigo-600 text-white border-indigo-700 shadow-sm'
                                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                    }`}
                                >
                                    <span>
                                        {lesson.number} {lesson.title}
                                    </span>
                                    {passed && (
                                        <CheckCircle2
                                            size={15}
                                            className={isCurrent ? 'text-emerald-300' : 'text-emerald-600'}
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Mode Switcher: Lesson vs Test */}
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => {
                            setMode('learn');
                            setLayerMode('single');
                            setVisibleLayers([activeLesson.defaultLayer]);
                            resetQuizState();
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                            mode === 'learn'
                                ? 'bg-slate-800 text-white border-slate-900'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                    >
                        Lesson Explorer
                    </button>
                    <button
                        onClick={startTest}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                            mode === 'test'
                                ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100'
                        }`}
                    >
                        <Award size={15} />
                        End-of-Lesson Test ({activeLesson.quiz.length} Qs)
                    </button>
                </div>
            </div>

            {/* Main Two-Column Stage */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-0">
                {/* LEFT COLUMN: Unified Multi-Layer Human Body Viewer */}
                <section className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 shadow-sm p-4 flex flex-col min-h-[520px]">
                    {/* Layer Switcher Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                            <Layers size={15} className="text-indigo-500" />
                            <span>Interactive Body Layers:</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                            <button
                                onClick={() => toggleLayerMode('single')}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                                    layerMode === 'single'
                                        ? 'bg-slate-800 text-white border-slate-900'
                                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                }`}
                                title="Show ONLY the selected layer"
                            >
                                Only 1 Layer
                            </button>
                            <button
                                onClick={() => toggleLayerMode('peel')}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                                    layerMode === 'peel'
                                        ? 'bg-amber-600 text-white border-amber-700'
                                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                }`}
                                title="Drag slider to peel layers outside-in"
                            >
                                Peel Slider
                            </button>
                            <button
                                onClick={() => toggleLayerMode('stack')}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                                    layerMode === 'stack'
                                        ? 'bg-indigo-600 text-white border-indigo-700'
                                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                }`}
                                title="Combine multiple layers"
                            >
                                Combine
                            </button>
                            {mode === 'learn' && (
                                <button
                                    onClick={() =>
                                        setXrayTargetLayer((prev) =>
                                            prev ? null : visibleLayers[0] === 'bones' ? 'blood' : 'bones'
                                        )
                                    }
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors flex items-center gap-1 ${
                                        xrayTargetLayer
                                            ? 'bg-sky-600 text-white border-sky-700 shadow-sm'
                                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                    }`}
                                    title="Move pointer over body to peek inside with X-Ray lens"
                                >
                                    <Scan size={12} /> X-Ray Lens
                                </button>
                            )}
                            <button
                                onClick={() => setShowGhostOutline((g) => !g)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors flex items-center gap-1 ${
                                    showGhostOutline
                                        ? 'bg-sky-50 text-sky-700 border-sky-300'
                                        : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                                }`}
                                title="Toggle faint body outline reference"
                            >
                                <Eye size={12} /> Guide
                            </button>
                        </div>
                    </div>

                    {/* All 6 Anatomical Layer Pills */}
                    <div className="flex flex-wrap gap-1.5 py-2.5">
                        {ANATOMY_LAYERS.map((layer) => {
                            const isVisible = computedVisibleLayers.includes(layer.id);
                            return (
                                <button
                                    key={layer.id}
                                    onClick={() => handleLayerClick(layer.id)}
                                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                                        isVisible
                                            ? `${layer.pillActiveClass} shadow-sm scale-[1.02]`
                                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                    }`}
                                >
                                    <span
                                        className="w-2.5 h-2.5 rounded-full border border-white/60 shrink-0"
                                        style={{ backgroundColor: layer.color }}
                                    />
                                    <span>{layer.name}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Interactive Depth Peel Slider */}
                    {layerMode === 'peel' && (
                        <div className="mb-2 px-3 py-2.5 rounded-xl bg-amber-50/80 border border-amber-200 space-y-1.5">
                            <div className="flex items-center justify-between text-xs font-bold text-amber-900">
                                <span>Depth Peel Slider (Outside → Inside)</span>
                                <span>
                                    {ANATOMY_LAYERS[Math.round(peelDepth)]?.name} (Layer {Math.round(peelDepth) + 1}/6)
                                </span>
                            </div>
                            <input
                                type="range"
                                min={0}
                                max={5}
                                step={0.05}
                                value={peelDepth}
                                onChange={(e) => setPeelDepth(parseFloat(e.target.value))}
                                className="w-full accent-amber-600 cursor-pointer"
                            />
                            <div className="flex justify-between text-[10px] font-semibold text-amber-800/80">
                                {ANATOMY_LAYERS.map((l) => (
                                    <span key={l.id}>{l.name.split(' ')[0]}</span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* X-Ray Lens Target Picker */}
                    {xrayTargetLayer && mode === 'learn' && (
                        <div className="mb-2 px-3 py-2 rounded-xl bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-sky-300 flex items-center gap-1.5">
                                <Scan size={14} /> Move over body to X-Ray:
                            </span>
                            <div className="flex flex-wrap gap-1">
                                {ANATOMY_LAYERS.filter((l) => l.id !== 'skin').map((l) => (
                                    <button
                                        key={`xray-${l.id}`}
                                        onClick={() => setXrayTargetLayer(l.id)}
                                        className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition-colors ${
                                            xrayTargetLayer === l.id
                                                ? 'bg-sky-500 text-white'
                                                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                                        }`}
                                    >
                                        {l.name.split(' ')[0]}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Active Layer Status Strip */}
                    <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 mb-2">
                        <span>
                            {layerMode === 'single' && activeSingleLayerMeta ? (
                                <>
                                    Showing <strong className="text-slate-900">ONLY {activeSingleLayerMeta.name}</strong> ({activeSingleLayerMeta.systemName})
                                </>
                            ) : layerMode === 'peel' ? (
                                <>
                                    Peeling depth:{' '}
                                    <strong className="text-slate-900">
                                        {computedVisibleLayers.map((id) => LAYER_BY_ID[id].name).join(' → ')}
                                    </strong>
                                </>
                            ) : (
                                <>
                                    Combined layers:{' '}
                                    <strong className="text-slate-900">
                                        {computedVisibleLayers.map((id) => LAYER_BY_ID[id].name).join(' + ')}
                                    </strong>
                                </>
                            )}
                        </span>
                        {mode === 'test' && currentQuestion?.type === 'hotspot' && (
                            <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 font-bold animate-pulse">
                                Tap directly on diagram!
                            </span>
                        )}
                    </div>

                    {/* SVG Anatomical Canvas */}
                    <div className="relative flex-1 flex items-center justify-center bg-gradient-to-b from-slate-50 to-slate-100/70 rounded-2xl border border-slate-200/70 overflow-hidden p-2 min-h-[380px]">
                        <HumanBodySvg
                            visibleLayers={computedVisibleLayers}
                            layerOpacities={computedOpacities}
                            selectedPartId={mode === 'learn' ? selectedPartId : null}
                            highlightedPartIds={
                                mode === 'learn'
                                    ? activeLesson.partIds
                                    : currentQuestion?.type === 'hotspot'
                                      ? activeLesson.partIds
                                      : []
                            }
                            correctFlashPartId={correctFlashPartId}
                            wrongFlashPartId={wrongFlashPartId}
                            onSelectPart={handleSelectPartOnDiagram}
                            showGhostOutline={showGhostOutline}
                            xrayTargetLayer={mode === 'learn' ? xrayTargetLayer : null}
                            className="h-full max-h-[540px] w-auto"
                        />

                        {/* Legend for Blood Layer when visible */}
                        {computedVisibleLayers.includes('blood') && (
                            <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur-sm border border-slate-200 rounded-xl px-2.5 py-1.5 text-[11px] flex items-center gap-3 shadow-sm">
                                <span className="flex items-center gap-1 font-semibold text-red-700">
                                    <span className="w-2.5 h-2.5 rounded-full bg-red-600" /> Arteries (O₂ Out)
                                </span>
                                <span className="flex items-center gap-1 font-semibold text-blue-700">
                                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> Veins (Return)
                                </span>
                            </div>
                        )}
                    </div>
                </section>

                {/* RIGHT COLUMN: Lesson Explorer OR End-of-Lesson Test */}
                <section className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between gap-4 overflow-y-auto">
                    {mode === 'learn' ? (
                        <>
                            <div className="space-y-4">
                                {/* Lesson Header */}
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                                            {activeLevel.badge} · Lesson {activeLesson.number}
                                        </p>
                                        <h2 className="text-2xl font-extrabold text-slate-900">
                                            {activeLesson.title}
                                        </h2>
                                        <p className="text-sm text-slate-500">{activeLesson.subtitle}</p>
                                    </div>
                                    {progress.passedLessons[activeLesson.id] && (
                                        <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-1.5 shrink-0">
                                            <Award size={16} />
                                            Passed ({progress.passedLessons[activeLesson.id].score}/
                                            {progress.passedLessons[activeLesson.id].total})
                                        </div>
                                    )}
                                </div>

                                {/* Part / Bone / Layer Selector Pills for This Lesson */}
                                <div>
                                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">
                                        Tap a topic below or directly on the body image:
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {activeLesson.partIds.map((pid) => {
                                            const part = BODY_PARTS[pid];
                                            if (!part) return null;
                                            const isSelected = selectedPartId === pid;
                                            const isExplored = progress.exploredParts.includes(pid);
                                            return (
                                                <button
                                                    key={pid}
                                                    onClick={() => {
                                                        setSelectedPartId(pid);
                                                        markPartExplored(pid);
                                                        if (layerMode === 'single') {
                                                            setVisibleLayers([part.layer]);
                                                        }
                                                        speak(
                                                            part.simpleName
                                                                ? `${part.name}, ${part.simpleName}`
                                                                : part.name
                                                        );
                                                    }}
                                                    className={`px-3 py-2 rounded-xl text-sm font-bold border transition-all flex items-center gap-1.5 ${
                                                        isSelected
                                                            ? 'bg-amber-100 border-amber-400 text-amber-950 shadow-sm'
                                                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                                                    }`}
                                                >
                                                    <span>{part.name}</span>
                                                    {isExplored && (
                                                        <CheckCircle2
                                                            size={14}
                                                            className="text-emerald-600 shrink-0"
                                                        />
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Selected Part / Bone Detail Card */}
                                {activePart && (
                                    <div className="rounded-2xl border-2 border-slate-200 bg-slate-50/70 p-4 space-y-3">
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <h3 className="text-xl font-extrabold text-slate-900">
                                                        {activePart.name}
                                                    </h3>
                                                    {activePart.simpleName && (
                                                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-200 text-slate-700">
                                                            {activePart.simpleName}
                                                        </span>
                                                    )}
                                                    <span
                                                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                                                            LAYER_BY_ID[activePart.layer].bgClass
                                                        } ${LAYER_BY_ID[activePart.layer].borderClass} ${
                                                            LAYER_BY_ID[activePart.layer].textClass
                                                        }`}
                                                    >
                                                        {LAYER_BY_ID[activePart.layer].name}
                                                    </span>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() =>
                                                    speak(
                                                        `${activePart.name}. ${
                                                            activePart.shape ? `Shape: ${activePart.shape}. ` : ''
                                                        }${activePart.role}`
                                                    )
                                                }
                                                className="p-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:text-indigo-600 hover:border-indigo-300 shadow-sm transition-colors shrink-0"
                                                title="Read aloud"
                                            >
                                                <Volume2 size={18} />
                                            </button>
                                        </div>

                                        {/* Level 3 Skeleton Shape Spotlight */}
                                        {activePart.shape && activePart.spotlightBox && (
                                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 bg-white rounded-xl p-3 border border-amber-200">
                                                <div className="sm:col-span-4 bg-slate-900 rounded-lg p-2 flex items-center justify-center h-32">
                                                    <HumanBodySvg
                                                        visibleLayers={['bones']}
                                                        selectedPartId={activePart.id}
                                                        interactive={false}
                                                        customViewBox={`${activePart.spotlightBox.x} ${activePart.spotlightBox.y} ${activePart.spotlightBox.w} ${activePart.spotlightBox.h}`}
                                                        className="h-full w-full"
                                                    />
                                                </div>
                                                <div className="sm:col-span-8 flex flex-col justify-center gap-1">
                                                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700">
                                                        Bone Shape Spotlight
                                                    </span>
                                                    <p className="text-base font-extrabold text-slate-900">
                                                        {activePart.shape}
                                                    </p>
                                                    <p className="text-xs text-slate-600 leading-relaxed">
                                                        {activePart.shapeDetail}
                                                    </p>
                                                </div>
                                            </div>
                                        )}

                                        {/* Role & Fun Fact */}
                                        <div className="space-y-2">
                                            <p className="text-sm text-slate-700 leading-relaxed">
                                                <strong className="text-slate-900">What it does: </strong>
                                                {activePart.role}
                                            </p>
                                            <div className="flex items-start gap-2 bg-amber-50 border border-amber-200/80 rounded-xl p-2.5 text-xs text-amber-950">
                                                <Sparkles size={15} className="text-amber-600 shrink-0 mt-0.5" />
                                                <span>
                                                    <strong>Fun Fact:</strong> {activePart.funFact}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Outside-to-Inside Reference Card in Level 2 */}
                                {activeLevelId === 'level-2' && (
                                    <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-3.5">
                                        <p className="text-xs font-bold uppercase tracking-wide text-indigo-700 mb-2">
                                            Layer Order: Outside → Inside
                                        </p>
                                        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                                            {ANATOMY_LAYERS.map((l) => (
                                                <button
                                                    key={l.id}
                                                    onClick={() => {
                                                        setLayerMode('single');
                                                        handleLayerClick(l.id);
                                                    }}
                                                    className={`p-2 rounded-xl border text-center transition-all ${
                                                        visibleLayers.includes(l.id)
                                                            ? 'bg-white border-indigo-400 shadow-sm'
                                                            : 'bg-white/60 border-slate-200 hover:bg-white'
                                                    }`}
                                                >
                                                    <div className="text-[10px] font-bold text-slate-400">
                                                        #{l.orderOutsideIn}
                                                    </div>
                                                    <div className="text-xs font-extrabold text-slate-800 truncate">
                                                        {l.name.split(' ')[0]}
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Bottom Lesson CTA: Take End-of-Lesson Test */}
                            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                                <div className="text-xs text-slate-500">
                                    Ready to prove you mastered <strong>{activeLesson.title}</strong>?
                                </div>
                                <button
                                    onClick={startTest}
                                    className="px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-sm hover:shadow transition-all flex items-center gap-2"
                                >
                                    <Award size={18} />
                                    Start End-of-Lesson Test
                                    <ChevronRight size={18} />
                                </button>
                            </div>
                        </>
                    ) : quizFinished ? (
                        /* QUIZ RESULTS SCREEN */
                        <div className="flex-1 flex flex-col items-center justify-center text-center gap-5 py-6">
                            <div
                                className={`w-20 h-20 rounded-3xl flex items-center justify-center ${
                                    quizScore / activeLesson.quiz.length >= 0.7
                                        ? 'bg-emerald-100 text-emerald-600'
                                        : 'bg-amber-100 text-amber-600'
                                }`}
                            >
                                <Award size={44} />
                            </div>

                            <div className="space-y-1">
                                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                    Lesson {activeLesson.number} Test Complete
                                </p>
                                <h2 className="text-3xl font-extrabold text-slate-900">
                                    {quizScore} / {activeLesson.quiz.length} Correct!
                                </h2>
                                <p className="text-sm text-slate-600 max-w-md">
                                    {quizScore / activeLesson.quiz.length >= 0.7
                                        ? `Great job! You passed "${activeLesson.title}" and unlocked your mastery badge.`
                                        : `Nice try! Review the parts on the body image and retry to score at least 70%.`}
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                                <button
                                    onClick={startTest}
                                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm flex items-center gap-2 transition-colors"
                                >
                                    <RotateCcw size={16} /> Retry Test
                                </button>
                                <button
                                    onClick={() => {
                                        setMode('learn');
                                        setLayerMode('single');
                                        setVisibleLayers([activeLesson.defaultLayer]);
                                    }}
                                    className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-sm transition-colors"
                                >
                                    Review Lesson
                                </button>
                                {!(
                                    activeLevelId === 'level-3' &&
                                    activeLesson.id ===
                                        activeLevel.lessons[activeLevel.lessons.length - 1].id
                                ) && (
                                    <button
                                        onClick={goToNextLesson}
                                        className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm flex items-center gap-1.5 shadow-sm transition-colors"
                                    >
                                        Next Lesson <ChevronRight size={17} />
                                    </button>
                                )}
                            </div>
                        </div>
                    ) : (
                        /* ACTIVE QUIZ QUESTION SCREEN */
                        currentQuestion && (
                            <div className="flex-1 flex flex-col justify-between gap-4">
                                <div className="space-y-4">
                                    {/* Quiz Progress Header */}
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold">
                                            Lesson {activeLesson.number} Test · Question {questionIdx + 1} of{' '}
                                            {activeLesson.quiz.length}
                                        </span>
                                        <span className="text-xs font-bold text-slate-500">
                                            Score: {quizScore}
                                        </span>
                                    </div>

                                    {/* Progress Bar */}
                                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-emerald-500 transition-all duration-300"
                                            style={{
                                                width: `${((questionIdx + (quizAnswered ? 1 : 0)) / activeLesson.quiz.length) * 100}%`,
                                            }}
                                        />
                                    </div>

                                    {/* Question Prompt */}
                                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
                                        <div className="flex items-start justify-between gap-3">
                                            <h3 className="text-xl font-extrabold text-slate-900 leading-snug">
                                                {currentQuestion.prompt}
                                            </h3>
                                            <button
                                                onClick={() => speak(currentQuestion.prompt)}
                                                className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-indigo-600 shrink-0"
                                                title="Read question aloud"
                                            >
                                                <Volume2 size={18} />
                                            </button>
                                        </div>

                                        {currentQuestion.type === 'hotspot' && (
                                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                                <p className="text-xs font-semibold text-indigo-700">
                                                    Click directly on the matching part in the body diagram on the left.
                                                </p>
                                                <button
                                                    onClick={() => setShowHint((h) => !h)}
                                                    className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 hover:text-amber-800"
                                                >
                                                    <HelpCircle size={14} /> {showHint ? 'Hide Hint' : 'Need a Hint?'}
                                                </button>
                                            </div>
                                        )}

                                        {currentQuestion.type === 'hotspot' && showHint && (
                                            <div className="mt-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                                                <strong>Hint:</strong> {currentQuestion.hint}
                                            </div>
                                        )}
                                    </div>

                                    {/* Multiple-Choice Options */}
                                    {currentQuestion.type === 'choice' && (
                                        <div className="grid grid-cols-1 gap-2.5">
                                            {currentQuestion.options.map((opt, idx) => {
                                                const isPicked = selectedChoiceIdx === idx;
                                                const isRight = idx === currentQuestion.correctIndex;
                                                let btnStyle =
                                                    'bg-white border-slate-200 text-slate-800 hover:border-indigo-400 hover:bg-indigo-50/40';
                                                if (quizAnswered) {
                                                    if (isRight) {
                                                        btnStyle =
                                                            'bg-emerald-50 border-emerald-500 text-emerald-900';
                                                    } else if (isPicked && !isRight) {
                                                        btnStyle = 'bg-rose-50 border-rose-400 text-rose-900';
                                                    } else {
                                                        btnStyle = 'bg-slate-50 border-slate-200 text-slate-400';
                                                    }
                                                }
                                                return (
                                                    <button
                                                        key={opt}
                                                        disabled={quizAnswered}
                                                        onClick={() => handleSelectChoice(idx)}
                                                        className={`w-full text-left px-4 py-3.5 rounded-2xl border-2 font-bold text-sm transition-all flex items-center justify-between gap-3 ${btnStyle}`}
                                                    >
                                                        <span>{opt}</span>
                                                        {quizAnswered && isRight && (
                                                            <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                                                        )}
                                                        {quizAnswered && isPicked && !isRight && (
                                                            <XCircle size={18} className="text-rose-600 shrink-0" />
                                                        )}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}

                                    {/* Layer-Select Interactive Challenge */}
                                    {currentQuestion.type === 'layer-select' && !quizAnswered && (
                                        <div className="space-y-3">
                                            <p className="text-xs text-slate-600">
                                                Use the <strong>Body Layers</strong> bar above the figure to isolate the requested layer, then verify below:
                                            </p>
                                            <button
                                                onClick={handleCheckLayerSelect}
                                                className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm shadow-sm transition-colors"
                                            >
                                                Check Selected Layer
                                            </button>
                                        </div>
                                    )}

                                    {/* Feedback Banner */}
                                    {quizFeedback && (
                                        <div
                                            className={`rounded-2xl p-3.5 border text-sm font-semibold flex items-start gap-2.5 ${
                                                quizFeedback.ok
                                                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                                                    : 'bg-rose-50 border-rose-300 text-rose-900'
                                            }`}
                                        >
                                            {quizFeedback.ok ? (
                                                <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                                            ) : (
                                                <XCircle size={18} className="text-rose-600 shrink-0 mt-0.5" />
                                            )}
                                            <span>{quizFeedback.text}</span>
                                        </div>
                                    )}
                                </div>

                                {/* Bottom Next Question / Cancel */}
                                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                                    <button
                                        onClick={() => {
                                            setMode('learn');
                                            setLayerMode('single');
                                            setVisibleLayers([activeLesson.defaultLayer]);
                                            resetQuizState();
                                        }}
                                        className="text-xs font-bold text-slate-500 hover:text-slate-800"
                                    >
                                        Exit Test
                                    </button>

                                    {quizAnswered && (
                                        <button
                                            onClick={handleNextQuestion}
                                            className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm flex items-center gap-1.5 transition-colors"
                                        >
                                            {questionIdx === activeLesson.quiz.length - 1
                                                ? 'Finish & See Score'
                                                : 'Next Question'}
                                            <ChevronRight size={17} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        )
                    )}
                </section>
            </div>
        </div>
    );
};

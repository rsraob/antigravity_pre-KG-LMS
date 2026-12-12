import React, { useRef, useState } from 'react';
import { LayerId } from './humanBodyData';

interface HumanBodySvgProps {
    visibleLayers: LayerId[];
    layerOpacities?: Partial<Record<LayerId, number>>;
    selectedPartId?: string | null;
    highlightedPartIds?: string[];
    correctFlashPartId?: string | null;
    wrongFlashPartId?: string | null;
    onSelectPart?: (partId: string) => void;
    showGhostOutline?: boolean;
    /** Optional interactive circular X-Ray peek layer under pointer */
    xrayTargetLayer?: LayerId | null;
    /** Optional zoomed viewBox string for Shape Spotlight */
    customViewBox?: string;
    interactive?: boolean;
    className?: string;
}

const BODY_OUTLINE_PATH = `
  M 210 30
  C 235 30, 250 48, 250 76
  C 250 96, 242 118, 228 128
  L 227 156
  C 246 160, 276 164, 294 176
  C 305 184, 312 204, 316 232
  L 334 334
  L 348 394
  C 356 410, 355 432, 344 438
  C 334 442, 326 426, 322 406
  L 296 296
  L 278 228
  C 276 266, 272 316, 266 346
  C 274 374, 278 408, 272 456
  L 268 548
  L 266 672
  C 274 688, 286 702, 278 712
  C 268 720, 242 718, 238 706
  L 236 552
  L 224 416
  C 218 406, 202 406, 196 416
  L 184 552
  L 182 706
  C 178 718, 152 720, 142 712
  C 134 702, 146 688, 154 672
  L 152 548
  L 148 456
  C 142 408, 146 374, 154 346
  C 148 316, 144 266, 142 228
  L 124 296
  L 98 406
  C 94 426, 86 442, 76 438
  C 65 432, 64 410, 72 394
  L 86 334
  L 104 232
  C 108 204, 115 184, 126 176
  C 144 164, 174 160, 193 156
  L 192 128
  C 178 118, 170 96, 170 76
  C 170 48, 185 30, 210 30 Z
`;

export const HumanBodySvg: React.FC<HumanBodySvgProps> = ({
    visibleLayers,
    layerOpacities,
    selectedPartId = null,
    highlightedPartIds = [],
    correctFlashPartId = null,
    wrongFlashPartId = null,
    onSelectPart,
    showGhostOutline = false,
    xrayTargetLayer = null,
    customViewBox = '0 0 420 740',
    interactive = true,
    className = '',
}) => {
    const svgRef = useRef<SVGSVGElement | null>(null);
    const [lensPos, setLensPos] = useState<{ x: number; y: number } | null>({ x: 210, y: 245 });

    const isSelected = (partId: string) => selectedPartId === partId;
    const isHighlighted = (partId: string) => highlightedPartIds.includes(partId);

    const getLayerOpacity = (layerId: LayerId, fallback: number) =>
        layerOpacities?.[layerId] !== undefined ? layerOpacities[layerId]! : fallback;

    const getPartFilter = (partId: string, defaultFilter?: string) => {
        if (correctFlashPartId === partId) return 'url(#hb-correct-glow)';
        if (wrongFlashPartId === partId) return 'url(#hb-wrong-glow)';
        if (isSelected(partId)) return 'url(#hb-glow)';
        return defaultFilter;
    };

    const getBoneStyle = (partId: string) => {
        if (correctFlashPartId === partId) {
            return { fill: '#bbf7d0', stroke: '#16a34a', strokeWidth: 2.6 };
        }
        if (wrongFlashPartId === partId) {
            return { fill: '#fecaca', stroke: '#dc2626', strokeWidth: 2.4 };
        }
        if (isSelected(partId)) {
            return { fill: '#fef08a', stroke: '#d97706', strokeWidth: 2.6 };
        }
        if (isHighlighted(partId)) {
            return { fill: '#faf5dc', stroke: '#3b82f6', strokeWidth: 2.1 };
        }
        return { fill: '#f5f0e1', stroke: '#8c7f68', strokeWidth: 1.5 };
    };

    const getSkinZoneClass = (partId: string) => {
        if (!interactive) return '';
        const base = 'cursor-pointer transition-all duration-200 ';
        if (correctFlashPartId === partId) return base + 'fill-emerald-400/55 stroke-emerald-600 stroke-[2.5]';
        if (wrongFlashPartId === partId) return base + 'fill-rose-400/50 stroke-rose-600 stroke-[2.5]';
        if (isSelected(partId)) return base + 'fill-amber-300/40 stroke-amber-600 stroke-[2.5]';
        if (isHighlighted(partId)) return base + 'fill-sky-300/20 stroke-sky-500/70 stroke-[1.5] hover:fill-sky-300/40';
        return base + 'fill-transparent hover:fill-amber-300/25 stroke-transparent hover:stroke-amber-500/60 stroke-[1.5]';
    };

    const partProps = (partId: string, enableInteraction: boolean) =>
        enableInteraction && interactive && onSelectPart
            ? {
                  onClick: (e: React.MouseEvent) => {
                      e.stopPropagation();
                      onSelectPart(partId);
                  },
                  role: 'button',
                  tabIndex: 0,
                  onKeyDown: (e: React.KeyboardEvent) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectPart(partId);
                      }
                  },
                  className: 'cursor-pointer outline-none transition-opacity hover:opacity-95',
              }
            : {};

    const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
        if (!xrayTargetLayer || !svgRef.current) return;
        const rect = svgRef.current.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        const x = ((e.clientX - rect.left) / rect.width) * 420;
        const y = ((e.clientY - rect.top) / rect.height) * 740;
        setLensPos({ x: Math.max(0, Math.min(420, x)), y: Math.max(0, Math.min(740, y)) });
    };

    const renderLayerStack = (layersToRender: LayerId[], allowClick: boolean, useLayerOpacities: boolean) => {
        const hasLayer = (id: LayerId) => layersToRender.includes(id);

        return (
            <>
                {/* =================================================================
                    LAYER 6 (DEEPEST): BONES (SKELETAL SYSTEM)
                   ================================================================= */}
                {hasLayer('bones') && (
                    <g
                        id={allowClick ? 'layer-bones' : undefined}
                        opacity={useLayerOpacities ? getLayerOpacity('bones', hasLayer('skin') || hasLayer('muscle') ? 0.92 : 1) : 1}
                    >
                        {/* SPINE */}
                        <g {...partProps('spine', allowClick)} filter={getPartFilter('spine')}>
                            {Array.from({ length: 18 }).map((_, idx) => {
                                const y = 132 + idx * 12.8;
                                const w = idx < 5 ? 16 : idx < 13 ? 20 : 24;
                                const h = 9.5;
                                const style = getBoneStyle('spine');
                                return (
                                    <g key={`vert-${idx}`}>
                                        <rect
                                            x={210 - w / 2}
                                            y={y}
                                            width={w}
                                            height={h}
                                            rx={3.5}
                                            fill={style.fill}
                                            stroke={style.stroke}
                                            strokeWidth={style.strokeWidth}
                                        />
                                        <line
                                            x1={210 - w / 2 - 3}
                                            y1={y + h / 2}
                                            x2={210 + w / 2 + 3}
                                            y2={y + h / 2}
                                            stroke={style.stroke}
                                            strokeWidth={1.2}
                                            strokeLinecap="round"
                                        />
                                    </g>
                                );
                            })}
                            <rect x={194} y={130} width={32} height={235} fill="transparent" />
                        </g>

                        {/* PELVIS */}
                        <g {...partProps('pelvis', allowClick)} filter={getPartFilter('pelvis')}>
                            <path
                                d="M 210 356
                                   C 224 344, 248 334, 263 344
                                   C 274 352, 272 376, 260 390
                                   C 254 398, 248 408, 236 406
                                   C 226 404, 222 392, 210 392
                                   C 198 392, 194 404, 184 406
                                   C 172 408, 166 398, 160 390
                                   C 148 376, 146 352, 157 344
                                   C 172 334, 196 344, 210 356 Z"
                                {...getBoneStyle('pelvis')}
                            />
                            <path
                                d="M 197 348 L 223 348 L 210 384 Z"
                                fill={getBoneStyle('pelvis').fill}
                                stroke={getBoneStyle('pelvis').stroke}
                                strokeWidth={1.3}
                            />
                            <ellipse cx={185} cy={386} rx={9} ry={10} fill="#ffffff" fillOpacity={0.75} stroke={getBoneStyle('pelvis').stroke} strokeWidth={1.2} />
                            <ellipse cx={235} cy={386} rx={9} ry={10} fill="#ffffff" fillOpacity={0.75} stroke={getBoneStyle('pelvis').stroke} strokeWidth={1.2} />
                        </g>

                        {/* RIBCAGE */}
                        <g {...partProps('ribcage', allowClick)} filter={getPartFilter('ribcage')}>
                            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
                                const y = 176 + i * 14.5;
                                const spread = 34 + Math.sin((i / 7) * Math.PI * 0.85) * 26;
                                const drop = 11 + i * 1.4;
                                const style = getBoneStyle('ribcage');
                                const openFront = i >= 6 ? 18 : 6;
                                return (
                                    <g key={`rib-${i}`}>
                                        <path
                                            d={`M 204 ${y - 4} C ${204 - spread * 0.6} ${y - 8}, ${210 - spread} ${y + 2}, ${210 - spread + 4} ${y + drop} C ${210 - spread + 14} ${y + drop + 5}, ${205 - openFront} ${y + drop}, ${205 - openFront} ${y + drop - 3}`}
                                            fill="none"
                                            stroke={style.stroke}
                                            strokeWidth={6.5}
                                            strokeLinecap="round"
                                        />
                                        <path
                                            d={`M 204 ${y - 4} C ${204 - spread * 0.6} ${y - 8}, ${210 - spread} ${y + 2}, ${210 - spread + 4} ${y + drop} C ${210 - spread + 14} ${y + drop + 5}, ${205 - openFront} ${y + drop}, ${205 - openFront} ${y + drop - 3}`}
                                            fill="none"
                                            stroke={style.fill}
                                            strokeWidth={3.8}
                                            strokeLinecap="round"
                                        />
                                        <path
                                            d={`M 216 ${y - 4} C ${216 + spread * 0.6} ${y - 8}, ${210 + spread} ${y + 2}, ${210 + spread - 4} ${y + drop} C ${210 + spread - 14} ${y + drop + 5}, ${215 + openFront} ${y + drop}, ${215 + openFront} ${y + drop - 3}`}
                                            fill="none"
                                            stroke={style.stroke}
                                            strokeWidth={6.5}
                                            strokeLinecap="round"
                                        />
                                        <path
                                            d={`M 216 ${y - 4} C ${216 + spread * 0.6} ${y - 8}, ${210 + spread} ${y + 2}, ${210 + spread - 4} ${y + drop} C ${210 + spread - 14} ${y + drop + 5}, ${215 + openFront} ${y + drop}, ${215 + openFront} ${y + drop - 3}`}
                                            fill="none"
                                            stroke={style.fill}
                                            strokeWidth={3.8}
                                            strokeLinecap="round"
                                        />
                                    </g>
                                );
                            })}
                            <rect x={150} y={172} width={120} height={116} rx={24} fill="transparent" />
                        </g>

                        {/* STERNUM */}
                        <g {...partProps('sternum', allowClick)} filter={getPartFilter('sternum')}>
                            <path
                                d="M 201 174 L 219 174 L 216 192 L 217 244 L 210 258 L 203 244 L 204 192 Z"
                                {...getBoneStyle('sternum')}
                            />
                            <line x1={203} y1={192} x2={217} y2={192} stroke={getBoneStyle('sternum').stroke} strokeWidth={1.2} />
                        </g>

                        {/* CLAVICLES */}
                        <g {...partProps('clavicle', allowClick)} filter={getPartFilter('clavicle')}>
                            <path d="M 202 173 C 184 166, 162 178, 140 172" fill="none" stroke={getBoneStyle('clavicle').stroke} strokeWidth={8.5} strokeLinecap="round" />
                            <path d="M 202 173 C 184 166, 162 178, 140 172" fill="none" stroke={getBoneStyle('clavicle').fill} strokeWidth={5.5} strokeLinecap="round" />
                            <path d="M 218 173 C 236 166, 258 178, 280 172" fill="none" stroke={getBoneStyle('clavicle').stroke} strokeWidth={8.5} strokeLinecap="round" />
                            <path d="M 218 173 C 236 166, 258 178, 280 172" fill="none" stroke={getBoneStyle('clavicle').fill} strokeWidth={5.5} strokeLinecap="round" />
                            <rect x={135} y={162} width={150} height={22} fill="transparent" />
                        </g>

                        {/* SKULL */}
                        <g {...partProps('skull', allowClick)} filter={getPartFilter('skull')}>
                            <path
                                d="M 210 34
                                   C 236 34, 248 52, 246 76
                                   C 245 88, 240 96, 236 102
                                   L 232 122
                                   C 226 130, 218 132, 210 132
                                   C 202 132, 194 130, 188 122
                                   L 184 102
                                   C 180 96, 175 88, 174 76
                                   C 172 52, 184 34, 210 34 Z"
                                {...getBoneStyle('skull')}
                            />
                            <path d="M 186 58 Q 210 52 234 58" fill="none" stroke={getBoneStyle('skull').stroke} strokeWidth={0.9} strokeDasharray="3 2" opacity={0.6} />
                            <ellipse cx={194} cy={78} rx={10} ry={9} fill="#334155" stroke={getBoneStyle('skull').stroke} strokeWidth={1.3} />
                            <ellipse cx={226} cy={78} rx={10} ry={9} fill="#334155" stroke={getBoneStyle('skull').stroke} strokeWidth={1.3} />
                            <path d="M 210 86 L 215 99 L 205 99 Z" fill="#334155" />
                            <path d="M 192 110 Q 210 116 228 110" fill="none" stroke={getBoneStyle('skull').stroke} strokeWidth={1.5} />
                            {[196, 202, 208, 214, 220].map((tx) => (
                                <line key={tx} x1={tx} y1={108} x2={tx} y2={116} stroke={getBoneStyle('skull').stroke} strokeWidth={1} />
                            ))}
                        </g>

                        {/* HUMERUS */}
                        <g {...partProps('humerus', allowClick)} filter={getPartFilter('humerus')}>
                            {[
                                { x1: 136, y1: 179, x2: 112, y2: 279 },
                                { x1: 284, y1: 179, x2: 308, y2: 279 },
                            ].map((arm, idx) => {
                                const style = getBoneStyle('humerus');
                                return (
                                    <g key={`humerus-${idx}`}>
                                        <circle cx={arm.x1} cy={arm.y1} r={9} fill={style.fill} stroke={style.stroke} strokeWidth={style.strokeWidth} />
                                        <line x1={arm.x1} y1={arm.y1 + 4} x2={arm.x2} y2={arm.y2 - 2} stroke={style.stroke} strokeWidth={10.5} strokeLinecap="round" />
                                        <line x1={arm.x1} y1={arm.y1 + 4} x2={arm.x2} y2={arm.y2 - 2} stroke={style.fill} strokeWidth={7.2} strokeLinecap="round" />
                                        <ellipse cx={arm.x2} cy={arm.y2} rx={8} ry={5} fill={style.fill} stroke={style.stroke} strokeWidth={style.strokeWidth} />
                                    </g>
                                );
                            })}
                        </g>

                        {/* RADIUS & ULNA */}
                        <g {...partProps('radius-ulna', allowClick)} filter={getPartFilter('radius-ulna')}>
                            {[
                                { r1: [108, 286], r2: [87, 378], u1: [116, 286], u2: [97, 378] },
                                { r1: [312, 286], r2: [333, 378], u1: [304, 286], u2: [323, 378] },
                            ].map((fa, idx) => {
                                const style = getBoneStyle('radius-ulna');
                                return (
                                    <g key={`forearm-${idx}`}>
                                        <line x1={fa.r1[0]} y1={fa.r1[1]} x2={fa.r2[0]} y2={fa.r2[1]} stroke={style.stroke} strokeWidth={6.5} strokeLinecap="round" />
                                        <line x1={fa.r1[0]} y1={fa.r1[1]} x2={fa.r2[0]} y2={fa.r2[1]} stroke={style.fill} strokeWidth={3.8} strokeLinecap="round" />
                                        <line x1={fa.u1[0]} y1={fa.u1[1]} x2={fa.u2[0]} y2={fa.u2[1]} stroke={style.stroke} strokeWidth={6} strokeLinecap="round" />
                                        <line x1={fa.u1[0]} y1={fa.u1[1]} x2={fa.u2[0]} y2={fa.u2[1]} stroke={style.fill} strokeWidth={3.4} strokeLinecap="round" />
                                    </g>
                                );
                            })}
                            <rect x={78} y={280} width={45} height={105} fill="transparent" />
                            <rect x={297} y={280} width={45} height={105} fill="transparent" />
                        </g>

                        {/* HAND BONES */}
                        <g {...partProps('hand-bones', allowClick)} filter={getPartFilter('hand-bones')}>
                            {[
                                { cx: 88, cy: 386, dir: -1 },
                                { cx: 332, cy: 386, dir: 1 },
                            ].map((hand, idx) => {
                                const style = getBoneStyle('hand-bones');
                                return (
                                    <g key={`hand-${idx}`}>
                                        <ellipse cx={hand.cx} cy={hand.cy} rx={9} ry={5} fill={style.fill} stroke={style.stroke} strokeWidth={1.3} />
                                        {[-11, -5, 1, 7, 13].map((offset, fIdx) => {
                                            const tipLen = fIdx === 0 ? 18 : fIdx === 2 ? 38 : fIdx === 4 ? 26 : 33;
                                            const startX = hand.cx + offset * 0.5 * -hand.dir;
                                            const endX = hand.cx + offset * 1.15 * -hand.dir + hand.dir * -4;
                                            const endY = hand.cy + tipLen;
                                            return (
                                                <g key={`finger-${fIdx}`}>
                                                    <line x1={startX} y1={hand.cy + 4} x2={endX} y2={endY} stroke={style.stroke} strokeWidth={4.2} strokeLinecap="round" />
                                                    <line x1={startX} y1={hand.cy + 4} x2={endX} y2={endY} stroke={style.fill} strokeWidth={2.2} strokeLinecap="round" />
                                                </g>
                                            );
                                        })}
                                        <circle cx={hand.cx - hand.dir * 3} cy={hand.cy + 22} r={24} fill="transparent" />
                                    </g>
                                );
                            })}
                        </g>

                        {/* FEMUR */}
                        <g {...partProps('femur', allowClick)} filter={getPartFilter('femur')}>
                            {[
                                { hipX: 180, hipY: 388, topX: 164, topY: 396, botX: 170, botY: 528 },
                                { hipX: 240, hipY: 388, topX: 256, topY: 396, botX: 250, botY: 528 },
                            ].map((leg, idx) => {
                                const style = getBoneStyle('femur');
                                return (
                                    <g key={`femur-${idx}`}>
                                        <line x1={leg.hipX} y1={leg.hipY} x2={leg.topX} y2={leg.topY} stroke={style.stroke} strokeWidth={11} strokeLinecap="round" />
                                        <line x1={leg.hipX} y1={leg.hipY} x2={leg.topX} y2={leg.topY} stroke={style.fill} strokeWidth={7.5} strokeLinecap="round" />
                                        <circle cx={leg.hipX} cy={leg.hipY} r={8.5} fill={style.fill} stroke={style.stroke} strokeWidth={style.strokeWidth} />
                                        <line x1={leg.topX} y1={leg.topY} x2={leg.botX} y2={leg.botY} stroke={style.stroke} strokeWidth={13} strokeLinecap="round" />
                                        <line x1={leg.topX} y1={leg.topY} x2={leg.botX} y2={leg.botY} stroke={style.fill} strokeWidth={9.5} strokeLinecap="round" />
                                        <ellipse cx={leg.botX} cy={leg.botY} rx={11} ry={6.5} fill={style.fill} stroke={style.stroke} strokeWidth={style.strokeWidth} />
                                    </g>
                                );
                            })}
                        </g>

                        {/* PATELLA */}
                        <g {...partProps('patella', allowClick)} filter={getPartFilter('patella')}>
                            {[170, 250].map((px, idx) => {
                                const style = getBoneStyle('patella');
                                return (
                                    <g key={`patella-${idx}`}>
                                        <path
                                            d={`M ${px - 8} 532 Q ${px} 526 ${px + 8} 532 Q ${px + 7} 543 ${px} 546 Q ${px - 7} 543 ${px - 8} 532 Z`}
                                            fill={style.fill}
                                            stroke={style.stroke}
                                            strokeWidth={style.strokeWidth}
                                        />
                                        <circle cx={px} cy={537} r={16} fill="transparent" />
                                    </g>
                                );
                            })}
                        </g>

                        {/* TIBIA & FIBULA */}
                        <g {...partProps('tibia-fibula', allowClick)} filter={getPartFilter('tibia-fibula')}>
                            {[
                                { tTop: [173, 548], tBot: [171, 672], fTop: [160, 554], fBot: [161, 672] },
                                { tTop: [247, 548], tBot: [249, 672], fTop: [260, 554], fBot: [259, 672] },
                            ].map((ll, idx) => {
                                const style = getBoneStyle('tibia-fibula');
                                return (
                                    <g key={`tibia-${idx}`}>
                                        <line x1={ll.fTop[0]} y1={ll.fTop[1]} x2={ll.fBot[0]} y2={ll.fBot[1]} stroke={style.stroke} strokeWidth={5.2} strokeLinecap="round" />
                                        <line x1={ll.fTop[0]} y1={ll.fTop[1]} x2={ll.fBot[0]} y2={ll.fBot[1]} stroke={style.fill} strokeWidth={2.8} strokeLinecap="round" />
                                        <line x1={ll.tTop[0]} y1={ll.tTop[1]} x2={ll.tBot[0]} y2={ll.tBot[1]} stroke={style.stroke} strokeWidth={11} strokeLinecap="round" />
                                        <line x1={ll.tTop[0]} y1={ll.tTop[1]} x2={ll.tBot[0]} y2={ll.tBot[1]} stroke={style.fill} strokeWidth={7.8} strokeLinecap="round" />
                                    </g>
                                );
                            })}
                            <rect x={152} y={548} width={30} height={126} fill="transparent" />
                            <rect x={238} y={548} width={30} height={126} fill="transparent" />
                        </g>

                        {/* FOOT BONES */}
                        <g {...partProps('foot-bones', allowClick)} filter={getPartFilter('foot-bones')}>
                            {[
                                { ax: 168, ay: 678, dir: -1 },
                                { ax: 252, ay: 678, dir: 1 },
                            ].map((ft, idx) => {
                                const style = getBoneStyle('foot-bones');
                                return (
                                    <g key={`foot-${idx}`}>
                                        <path
                                            d={`M ${ft.ax - 8} ${ft.ay} Q ${ft.ax + ft.dir * 8} ${ft.ay + 12} ${ft.ax + ft.dir * 14} ${ft.ay + 24} L ${ft.ax - ft.dir * 6} ${ft.ay + 24} Z`}
                                            fill={style.fill}
                                            stroke={style.stroke}
                                            strokeWidth={style.strokeWidth}
                                        />
                                        {[-6, 0, 6, 12].map((ox, tIdx) => (
                                            <line
                                                key={`toe-${tIdx}`}
                                                x1={ft.ax + ft.dir * 2}
                                                y1={ft.ay + 16}
                                                x2={ft.ax + ft.dir * (10 + tIdx * 3) + ox * 0.4}
                                                y2={ft.ay + 30}
                                                stroke={style.stroke}
                                                strokeWidth={4}
                                                strokeLinecap="round"
                                            />
                                        ))}
                                        <circle cx={ft.ax + ft.dir * 6} cy={ft.ay + 18} r={22} fill="transparent" />
                                    </g>
                                );
                            })}
                        </g>
                    </g>
                )}

                {/* =================================================================
                    LAYER 5: BLOOD (INTERACTIVE HEART, ARTERIES & VEINS)
                   ================================================================= */}
                {hasLayer('blood') && (
                    <g
                        id={allowClick ? 'layer-blood' : undefined}
                        opacity={useLayerOpacities ? getLayerOpacity('blood', hasLayer('skin') || hasLayer('muscle') ? 0.85 : 1) : 1}
                    >
                        {/* Veins (Blue — returning blood) */}
                        <g
                            stroke={isSelected('blood-veins') ? '#1d4ed8' : '#2563eb'}
                            fill="none"
                            strokeLinecap="round"
                            opacity={isSelected('blood-veins') ? 1 : 0.85}
                            filter={getPartFilter('blood-veins')}
                            {...partProps('blood-veins', allowClick)}
                        >
                            <path d="M 204 148 L 204 222 M 204 242 L 204 366" strokeWidth={isSelected('blood-veins') ? 7.5 : 5.5} />
                            <path d="M 196 76 Q 198 118 204 150" strokeWidth={3} />
                            <path d="M 222 76 Q 218 118 206 150" strokeWidth={3} />
                            <path d="M 202 172 Q 158 176 138 190 L 114 282 L 92 384" strokeWidth={3.2} />
                            <path d="M 206 172 Q 260 176 282 190 L 306 282 L 328 384" strokeWidth={3.2} />
                            <path d="M 204 366 Q 186 382 174 416 L 172 536 L 170 676" strokeWidth={3.8} />
                            <path d="M 204 366 Q 230 382 246 416 L 248 536 L 250 676" strokeWidth={3.8} />
                            <path d="M 204 148 L 204 366 M 202 172 L 114 282 L 92 384 M 206 172 L 306 282 L 328 384" stroke="transparent" strokeWidth={14} />
                        </g>

                        {/* Arteries (Red — oxygen-rich blood out) */}
                        <g
                            stroke={isSelected('blood-arteries') ? '#b91c1c' : '#dc2626'}
                            fill="none"
                            strokeLinecap="round"
                            filter={getPartFilter('blood-arteries')}
                            {...partProps('blood-arteries', allowClick)}
                        >
                            <path d="M 214 218 C 214 196, 208 192, 211 210 L 211 368" strokeWidth={isSelected('blood-arteries') ? 7.8 : 6} />
                            <path d="M 210 198 L 199 136 Q 192 84 202 58" strokeWidth={3.2} />
                            <path d="M 212 198 L 221 136 Q 228 84 218 58" strokeWidth={3.2} />
                            <path d="M 195 66 Q 210 50 225 66" strokeWidth={2} />
                            <path d="M 210 182 Q 160 178 134 194 L 110 284 L 88 386" strokeWidth={3.4} />
                            <path d="M 212 182 Q 262 178 286 194 L 310 284 L 332 386" strokeWidth={3.4} />
                            <path d="M 88 386 L 80 416 M 88 386 L 91 418" strokeWidth={1.8} />
                            <path d="M 332 386 L 340 416 M 332 386 L 329 418" strokeWidth={1.8} />
                            <path d="M 211 368 Q 184 384 170 418 L 166 538 L 164 676" strokeWidth={4} />
                            <path d="M 211 368 Q 238 384 252 418 L 254 538 L 256 676" strokeWidth={4} />
                            <path d="M 164 676 L 154 702 M 256 676 L 266 702" strokeWidth={2} />
                            <path d="M 211 368 L 166 538 L 164 676 M 211 368 L 254 538 L 256 676 M 210 182 L 110 284 L 88 386 M 212 182 L 310 284 L 332 386" stroke="transparent" strokeWidth={14} />
                        </g>

                        {/* HEART */}
                        <g
                            transform="translate(215, 224)"
                            filter={getPartFilter('blood-heart')}
                            {...partProps('blood-heart', allowClick)}
                        >
                            <path
                                d="M 0 -16 C 10 -26, 24 -18, 22 -2 C 20 12, 4 22, -2 26 C -10 20, -20 10, -18 -4 C -16 -18, -6 -22, 0 -16 Z"
                                fill={correctFlashPartId === 'blood-heart' ? '#22c55e' : isSelected('blood-heart') ? '#ef4444' : '#b91c1c'}
                                stroke={isSelected('blood-heart') ? '#fef08a' : '#7f1d1d'}
                                strokeWidth={isSelected('blood-heart') ? 2.8 : 2}
                            />
                            <path d="M -2 -8 Q 4 4 0 18 M 3 0 L 12 6" stroke="#fca5a5" strokeWidth={1.4} fill="none" />
                            <circle cx={2} cy={4} r={24} fill="transparent" />
                        </g>
                    </g>
                )}

                {/* =================================================================
                    LAYER 4: LYMPH (INTERACTIVE THYMUS, SPLEEN & LYMPH NODES)
                   ================================================================= */}
                {hasLayer('lymph') && (
                    <g
                        id={allowClick ? 'layer-lymph' : undefined}
                        opacity={useLayerOpacities ? getLayerOpacity('lymph', hasLayer('skin') || hasLayer('muscle') ? 0.85 : 1) : 1}
                    >
                        {/* Lymphatic drainage vessels + Lymph Node clusters */}
                        <g filter={getPartFilter('lymph-nodes')} {...partProps('lymph-nodes', allowClick)}>
                            <g stroke="#10b981" fill="none" strokeWidth={2.4} strokeLinecap="round" opacity={0.9}>
                                <path d="M 214 166 L 214 342" strokeWidth={3} />
                                <path d="M 190 104 Q 194 140 208 172" />
                                <path d="M 230 104 Q 226 140 214 172" />
                                <path d="M 206 184 Q 160 186 138 202 L 116 286 L 94 380" />
                                <path d="M 216 184 Q 262 186 284 202 L 304 286 L 326 380" />
                                <path d="M 214 342 Q 188 370 176 410 L 170 532 L 166 664" />
                                <path d="M 214 342 Q 234 370 244 410 L 250 532 L 254 664" />
                            </g>
                            {[
                                [193, 126], [196, 140], [227, 126], [224, 140],
                                [150, 198], [156, 208], [144, 210],
                                [270, 198], [264, 208], [276, 210],
                                [206, 274], [218, 286], [208, 304], [218, 322],
                                [184, 384], [192, 394], [179, 398],
                                [236, 384], [228, 394], [241, 398],
                                [170, 536], [250, 536],
                            ].map(([nx, ny], idx) => (
                                <g key={`node-${idx}`}>
                                    <circle
                                        cx={nx}
                                        cy={ny}
                                        r={isSelected('lymph-nodes') ? 5.6 : 4.4}
                                        fill={isSelected('lymph-nodes') ? '#a7f3d0' : '#6ee7b7'}
                                        stroke="#047857"
                                        strokeWidth={1.5}
                                    />
                                    <circle cx={nx} cy={ny} r={11} fill="transparent" />
                                </g>
                            ))}
                        </g>

                        {/* Thymus */}
                        <g filter={getPartFilter('lymph-thymus')} {...partProps('lymph-thymus', allowClick)}>
                            <path
                                d="M 210 186 C 219 186, 223 200, 217 209 C 213 213, 207 213, 203 209 C 197 200, 201 186, 210 186 Z"
                                fill={isSelected('lymph-thymus') ? '#a7f3d0' : '#34d399'}
                                stroke={isSelected('lymph-thymus') ? '#fef08a' : '#047857'}
                                strokeWidth={isSelected('lymph-thymus') ? 2.4 : 1.6}
                            />
                            <circle cx={210} cy={198} r={18} fill="transparent" />
                        </g>

                        {/* Spleen */}
                        <g filter={getPartFilter('lymph-spleen')} {...partProps('lymph-spleen', allowClick)}>
                            <ellipse
                                cx={248}
                                cy={282}
                                rx={12}
                                ry={18}
                                transform="rotate(-14 248 282)"
                                fill={correctFlashPartId === 'lymph-spleen' ? '#4ade80' : isSelected('lymph-spleen') ? '#34d399' : '#059669'}
                                stroke={isSelected('lymph-spleen') ? '#fef08a' : '#065f46'}
                                strokeWidth={isSelected('lymph-spleen') ? 2.5 : 1.6}
                            />
                            <circle cx={248} cy={282} r={24} fill="transparent" />
                        </g>
                    </g>
                )}

                {/* =================================================================
                    LAYER 3: NERVES (INTERACTIVE BRAIN, SPINAL CORD, ARM & LEG NERVES)
                   ================================================================= */}
                {hasLayer('nerves') && (
                    <g
                        id={allowClick ? 'layer-nerves' : undefined}
                        filter="url(#hb-nerve-glow)"
                        opacity={useLayerOpacities ? getLayerOpacity('nerves', hasLayer('skin') ? 0.88 : 1) : 1}
                    >
                        {/* Brain */}
                        <g filter={getPartFilter('nerve-brain')} {...partProps('nerve-brain', allowClick)}>
                            <path
                                d="M 210 38
                                   C 231 38, 241 52, 239 70
                                   C 238 80, 230 87, 218 87
                                   L 202 87
                                   C 190 87, 182 80, 181 70
                                   C 179 52, 189 38, 210 38 Z"
                                fill={isSelected('nerve-brain') ? '#fef08a' : '#fde047'}
                                stroke={isSelected('nerve-brain') ? '#d97706' : '#ca8a04'}
                                strokeWidth={isSelected('nerve-brain') ? 2.6 : 1.8}
                            />
                            <path
                                d="M 210 40 L 210 85 M 192 52 Q 202 58 194 68 M 228 52 Q 218 58 226 68 M 188 72 Q 198 76 204 72 M 232 72 Q 222 76 216 72"
                                fill="none"
                                stroke="#a16207"
                                strokeWidth={1.3}
                                strokeLinecap="round"
                            />
                            <path d="M 205 88 Q 186 90 182 104 M 215 88 Q 234 90 238 104" stroke="#facc15" strokeWidth={1.5} fill="none" />
                            <circle cx={210} cy={64} r={32} fill="transparent" />
                        </g>

                        {/* Spinal Cord & Intercostal Nerves */}
                        <g filter={getPartFilter('nerve-spinal-cord')} {...partProps('nerve-spinal-cord', allowClick)}>
                            <line
                                x1={210}
                                y1={87}
                                x2={210}
                                y2={364}
                                stroke={correctFlashPartId === 'nerve-spinal-cord' ? '#22c55e' : isSelected('nerve-spinal-cord') ? '#f59e0b' : '#eab308'}
                                strokeWidth={isSelected('nerve-spinal-cord') ? 7.5 : 5.5}
                                strokeLinecap="round"
                            />
                            <line x1={210} y1={87} x2={210} y2={364} stroke="#fef08a" strokeWidth={2.4} strokeLinecap="round" />
                            {[186, 206, 226, 246, 266].map((ny) => (
                                <g key={`inter-${ny}`} stroke="#facc15" fill="none" strokeWidth={1.6} strokeLinecap="round">
                                    <path d={`M 210 ${ny} Q 180 ${ny + 4} 162 ${ny + 12}`} />
                                    <path d={`M 210 ${ny} Q 240 ${ny + 4} 258 ${ny + 12}`} />
                                </g>
                            ))}
                            <rect x={192} y={92} width={36} height={270} fill="transparent" />
                        </g>

                        {/* Arm & Hand Nerves */}
                        <g
                            stroke={isSelected('nerve-arms') ? '#f59e0b' : '#facc15'}
                            fill="none"
                            strokeWidth={isSelected('nerve-arms') ? 3.2 : 2.2}
                            strokeLinecap="round"
                            filter={getPartFilter('nerve-arms')}
                            {...partProps('nerve-arms', allowClick)}
                        >
                            <path d="M 210 156 Q 168 168 134 188 L 110 282 L 86 386 L 78 424" />
                            <path d="M 134 188 Q 124 238 118 282 L 96 384 L 94 422" strokeWidth={1.6} />
                            <path d="M 210 156 Q 252 168 286 188 L 310 282 L 334 386 L 342 424" />
                            <path d="M 286 188 Q 296 238 302 282 L 324 384 L 326 422" strokeWidth={1.6} />
                            <path d="M 134 188 L 110 282 L 86 410 M 286 188 L 310 282 L 334 410" stroke="transparent" strokeWidth={24} />
                        </g>

                        {/* Leg Nerves */}
                        <g
                            stroke={isSelected('nerve-legs') ? '#f59e0b' : '#facc15'}
                            fill="none"
                            strokeLinecap="round"
                            filter={getPartFilter('nerve-legs')}
                            {...partProps('nerve-legs', allowClick)}
                        >
                            <path d="M 210 342 Q 184 368 172 414 L 168 536 L 166 676 L 154 704" strokeWidth={isSelected('nerve-legs') ? 3.6 : 2.6} />
                            <path d="M 210 356 Q 192 396 182 464 L 176 544" strokeWidth={1.7} />
                            <path d="M 210 342 Q 236 368 248 414 L 252 536 L 254 676 L 266 704" strokeWidth={isSelected('nerve-legs') ? 3.6 : 2.6} />
                            <path d="M 210 356 Q 228 396 238 464 L 244 544" strokeWidth={1.7} />
                            <path d="M 172 414 L 168 536 L 164 690 M 248 414 L 252 536 L 256 690" stroke="transparent" strokeWidth={26} />
                        </g>
                    </g>
                )}

                {/* =================================================================
                    LAYER 2: MUSCLE / FLESH (INTERACTIVE MUSCLE GROUPS)
                   ================================================================= */}
                {hasLayer('muscle') && (
                    <g
                        id={allowClick ? 'layer-muscle' : undefined}
                        opacity={useLayerOpacities ? getLayerOpacity('muscle', hasLayer('skin') ? 0.72 : 1) : 1}
                    >
                        {/* Neck & Facial Muscles */}
                        <path d="M 192 126 L 208 164 L 194 166 L 186 132 Z" fill="#e11d48" stroke="#881337" strokeWidth={1.2} />
                        <path d="M 228 126 L 212 164 L 226 166 L 234 132 Z" fill="#e11d48" stroke="#881337" strokeWidth={1.2} />
                        <path d="M 180 78 Q 176 108 194 122 L 190 100 Z" fill="#f43f5e" stroke="#9f1239" strokeWidth={1} />
                        <path d="M 240 78 Q 244 108 226 122 L 230 100 Z" fill="#f43f5e" stroke="#9f1239" strokeWidth={1} />
                        <path d="M 188 46 Q 210 38 232 46 Q 234 64 210 62 Q 186 64 188 46 Z" fill="#fb7185" opacity={0.85} />

                        {/* Pectorals & Deltoids */}
                        <g filter={getPartFilter('muscle-pectorals')} {...partProps('muscle-pectorals', allowClick)}>
                            <path d="M 209 172 C 186 172, 152 178, 148 202 C 146 226, 174 236, 208 228 Z" fill="url(#hb-muscle-grad)" stroke={isSelected('muscle-pectorals') ? '#fef08a' : '#881337'} strokeWidth={isSelected('muscle-pectorals') ? 2.4 : 1.4} />
                            <path d="M 211 172 C 234 172, 268 178, 272 202 C 274 226, 246 236, 212 228 Z" fill="url(#hb-muscle-grad)" stroke={isSelected('muscle-pectorals') ? '#fef08a' : '#881337'} strokeWidth={isSelected('muscle-pectorals') ? 2.4 : 1.4} />
                            <path d="M 152 172 C 130 174, 118 192, 122 216 C 132 218, 146 206, 150 190 Z" fill="#be123c" stroke={isSelected('muscle-pectorals') ? '#fef08a' : '#881337'} strokeWidth={isSelected('muscle-pectorals') ? 2.2 : 1.3} />
                            <path d="M 268 172 C 290 174, 302 192, 298 216 C 288 218, 274 206, 270 190 Z" fill="#be123c" stroke={isSelected('muscle-pectorals') ? '#fef08a' : '#881337'} strokeWidth={isSelected('muscle-pectorals') ? 2.2 : 1.3} />
                        </g>

                        {/* Arm Muscles (Biceps & Forearms) */}
                        <g filter={getPartFilter('muscle-arms')} {...partProps('muscle-arms', allowClick)}>
                            <path d="M 122 214 C 110 236, 104 264, 110 282 C 122 282, 134 256, 138 220 Z" fill="#e11d48" stroke={isSelected('muscle-arms') ? '#fef08a' : '#881337'} strokeWidth={isSelected('muscle-arms') ? 2.2 : 1.2} />
                            <path d="M 298 214 C 310 236, 316 264, 310 282 C 298 282, 286 256, 282 220 Z" fill="#e11d48" stroke={isSelected('muscle-arms') ? '#fef08a' : '#881337'} strokeWidth={isSelected('muscle-arms') ? 2.2 : 1.2} />
                            <path d="M 106 286 C 94 316, 86 352, 86 378 L 100 378 C 108 352, 116 320, 120 288 Z" fill="#f43f5e" stroke={isSelected('muscle-arms') ? '#fef08a' : '#881337'} strokeWidth={isSelected('muscle-arms') ? 2.2 : 1.2} />
                            <path d="M 314 286 C 326 316, 334 352, 334 378 L 320 378 C 312 352, 304 320, 300 288 Z" fill="#f43f5e" stroke={isSelected('muscle-arms') ? '#fef08a' : '#881337'} strokeWidth={isSelected('muscle-arms') ? 2.2 : 1.2} />
                        </g>

                        {/* Core / Abdominal Muscles */}
                        <g filter={getPartFilter('muscle-abs')} {...partProps('muscle-abs', allowClick)}>
                            {[0, 1, 2, 3].map((row) => (
                                <g key={`ab-${row}`}>
                                    <rect
                                        x={188}
                                        y={234 + row * 28}
                                        width={20}
                                        height={24}
                                        rx={7}
                                        fill={correctFlashPartId === 'muscle-abs' ? '#22c55e' : '#e11d48'}
                                        stroke={isSelected('muscle-abs') ? '#fef08a' : '#881337'}
                                        strokeWidth={isSelected('muscle-abs') ? 2.2 : 1.2}
                                    />
                                    <rect
                                        x={212}
                                        y={234 + row * 28}
                                        width={20}
                                        height={24}
                                        rx={7}
                                        fill={correctFlashPartId === 'muscle-abs' ? '#22c55e' : '#e11d48'}
                                        stroke={isSelected('muscle-abs') ? '#fef08a' : '#881337'}
                                        strokeWidth={isSelected('muscle-abs') ? 2.2 : 1.2}
                                    />
                                </g>
                            ))}
                            <path d="M 152 232 Q 162 290 160 348 L 184 344 Q 184 286 184 234 Z" fill="#be123c" stroke={isSelected('muscle-abs') ? '#fef08a' : '#881337'} strokeWidth={1.2} />
                            <path d="M 268 232 Q 258 290 260 348 L 236 344 Q 236 286 236 234 Z" fill="#be123c" stroke={isSelected('muscle-abs') ? '#fef08a' : '#881337'} strokeWidth={1.2} />
                        </g>

                        {/* Leg Muscles (Quadriceps & Calves) */}
                        <g filter={getPartFilter('muscle-legs')} {...partProps('muscle-legs', allowClick)}>
                            <path d="M 156 364 C 146 420, 148 486, 162 524 L 186 522 C 194 476, 198 424, 196 382 Z" fill="url(#hb-muscle-grad)" stroke={isSelected('muscle-legs') ? '#fef08a' : '#881337'} strokeWidth={isSelected('muscle-legs') ? 2.4 : 1.4} />
                            <path d="M 264 364 C 274 420, 272 486, 258 524 L 234 522 C 226 476, 222 424, 224 382 Z" fill="url(#hb-muscle-grad)" stroke={isSelected('muscle-legs') ? '#fef08a' : '#881337'} strokeWidth={isSelected('muscle-legs') ? 2.4 : 1.4} />
                            <path d="M 158 552 C 148 584, 152 630, 162 666 L 178 666 C 184 624, 184 584, 180 552 Z" fill="#e11d48" stroke={isSelected('muscle-legs') ? '#fef08a' : '#881337'} strokeWidth={isSelected('muscle-legs') ? 2.2 : 1.3} />
                            <path d="M 262 552 C 272 584, 268 630, 258 666 L 242 666 C 236 624, 236 584, 240 552 Z" fill="#e11d48" stroke={isSelected('muscle-legs') ? '#fef08a' : '#881337'} strokeWidth={isSelected('muscle-legs') ? 2.2 : 1.3} />
                        </g>

                        {/* Muscle fiber striation lines */}
                        <g stroke="#fda4af" strokeWidth={1} opacity={0.45} pointerEvents="none">
                            <line x1={160} y1={194} x2={200} y2={204} />
                            <line x1={160} y1={206} x2={200} y2={212} />
                            <line x1={260} y1={194} x2={220} y2={204} />
                            <line x1={260} y1={206} x2={220} y2={212} />
                            <line x1={170} y1={404} x2={170} y2={498} />
                            <line x1={250} y1={404} x2={250} y2={498} />
                        </g>
                    </g>
                )}

                {/* =================================================================
                    LAYER 1 (OUTERMOST): SKIN & OUTER BODY PARTS
                   ================================================================= */}
                {hasLayer('skin') && (
                    <g
                        id={allowClick ? 'layer-skin' : undefined}
                        opacity={useLayerOpacities ? getLayerOpacity('skin', 1) : 1}
                    >
                        <path
                            d={BODY_OUTLINE_PATH}
                            fill="url(#hb-skin-grad)"
                            stroke="#c9845a"
                            strokeWidth={2}
                            strokeLinejoin="round"
                        />
                        <ellipse cx={167} cy={83} rx={7} ry={13} fill="#f2b890" stroke="#c9845a" strokeWidth={1.6} />
                        <ellipse cx={253} cy={83} rx={7} ry={13} fill="#f2b890" stroke="#c9845a" strokeWidth={1.6} />
                        <path
                            d="M 171 68 C 171 36, 192 26, 210 26 C 228 26, 249 36, 249 68 C 242 52, 228 45, 210 46 C 192 45, 178 52, 171 68 Z"
                            fill="#475569"
                        />
                        <path d="M 183 66 Q 193 62 201 66" fill="none" stroke="#334155" strokeWidth={2.2} strokeLinecap="round" />
                        <path d="M 219 66 Q 227 62 237 66" fill="none" stroke="#334155" strokeWidth={2.2} strokeLinecap="round" />

                        <ellipse cx={193} cy={77} rx={6.5} ry={5} fill="#ffffff" stroke="#64748b" strokeWidth={1} />
                        <circle cx={193} cy={77} r={3.2} fill="#1e293b" />
                        <circle cx={194.2} cy={75.8} r={1.1} fill="#ffffff" />

                        <ellipse cx={227} cy={77} rx={6.5} ry={5} fill="#ffffff" stroke="#64748b" strokeWidth={1} />
                        <circle cx={227} cy={77} r={3.2} fill="#1e293b" />
                        <circle cx={228.2} cy={75.8} r={1.1} fill="#ffffff" />

                        <path d="M 210 78 L 213 94 Q 210 97 206 94" fill="none" stroke="#b97750" strokeWidth={2} strokeLinecap="round" />
                        <path d="M 197 109 Q 210 118 223 109" fill="none" stroke="#be123c" strokeWidth={2.5} strokeLinecap="round" />

                        <path d="M 186 174 Q 210 182 234 174" fill="none" stroke="#c9845a" strokeWidth={1.3} opacity={0.7} />
                        <circle cx={210} cy={322} r={2.2} fill="#b97750" opacity={0.75} />
                        <path d="M 162 536 Q 170 532 178 536" fill="none" stroke="#c9845a" strokeWidth={1.3} opacity={0.65} />
                        <path d="M 242 536 Q 250 532 258 536" fill="none" stroke="#c9845a" strokeWidth={1.3} opacity={0.65} />

                        {allowClick && interactive && (
                            <g id="skin-hotspots">
                                <ellipse cx={210} cy={46} rx={36} ry={18} className={getSkinZoneClass('head')} {...partProps('head', true)} />
                                <rect x={180} y={66} width={60} height={22} rx={10} className={getSkinZoneClass('eyes')} {...partProps('eyes', true)} />
                                <ellipse cx={166} cy={83} rx={12} ry={17} className={getSkinZoneClass('ears')} {...partProps('ears', true)} />
                                <ellipse cx={254} cy={83} rx={12} ry={17} className={getSkinZoneClass('ears')} {...partProps('ears', true)} />
                                <circle cx={210} cy={92} r={11} className={getSkinZoneClass('nose')} {...partProps('nose', true)} />
                                <ellipse cx={210} cy={113} rx={20} ry={11} className={getSkinZoneClass('mouth')} {...partProps('mouth', true)} />
                                <rect x={191} y={130} width={38} height={30} rx={8} className={getSkinZoneClass('neck')} {...partProps('neck', true)} />
                                <circle cx={136} cy={184} r={22} className={getSkinZoneClass('shoulders')} {...partProps('shoulders', true)} />
                                <circle cx={284} cy={184} r={22} className={getSkinZoneClass('shoulders')} {...partProps('shoulders', true)} />
                                <rect x={156} y={178} width={108} height={82} rx={22} className={getSkinZoneClass('chest')} {...partProps('chest', true)} />
                                <rect x={160} y={266} width={100} height={86} rx={22} className={getSkinZoneClass('tummy')} {...partProps('tummy', true)} />
                                <path d="M 124 206 L 138 214 L 106 376 L 84 370 Z" className={getSkinZoneClass('arms')} {...partProps('arms', true)} />
                                <path d="M 296 206 L 282 214 L 314 376 L 336 370 Z" className={getSkinZoneClass('arms')} {...partProps('arms', true)} />
                                <circle cx={82} cy={410} r={24} className={getSkinZoneClass('hands')} {...partProps('hands', true)} />
                                <circle cx={338} cy={410} r={24} className={getSkinZoneClass('hands')} {...partProps('hands', true)} />
                                <rect x={148} y={404} width={44} height={114} rx={18} className={getSkinZoneClass('legs')} {...partProps('legs', true)} />
                                <rect x={228} y={404} width={44} height={114} rx={18} className={getSkinZoneClass('legs')} {...partProps('legs', true)} />
                                <rect x={150} y={556} width={34} height={110} rx={14} className={getSkinZoneClass('legs')} {...partProps('legs', true)} />
                                <rect x={236} y={556} width={34} height={110} rx={14} className={getSkinZoneClass('legs')} {...partProps('legs', true)} />
                                <circle cx={170} cy={536} r={19} className={getSkinZoneClass('knees')} {...partProps('knees', true)} />
                                <circle cx={250} cy={536} r={19} className={getSkinZoneClass('knees')} {...partProps('knees', true)} />
                                <ellipse cx={162} cy={696} rx={24} ry={18} className={getSkinZoneClass('feet')} {...partProps('feet', true)} />
                                <ellipse cx={258} cy={696} rx={24} ry={18} className={getSkinZoneClass('feet')} {...partProps('feet', true)} />
                            </g>
                        )}
                    </g>
                )}
            </>
        );
    };

    return (
        <svg
            ref={svgRef}
            viewBox={customViewBox}
            onPointerMove={handlePointerMove}
            className={`select-none ${xrayTargetLayer ? 'cursor-crosshair' : ''} ${className}`}
            xmlns="http://www.w3.org/2000/svg"
            aria-label="Interactive Human Body Multi-Layer Diagram"
        >
            <defs>
                <linearGradient id="hb-skin-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#fbd3b6" />
                    <stop offset="55%" stopColor="#f3bc94" />
                    <stop offset="100%" stopColor="#e5a377" />
                </linearGradient>

                <linearGradient id="hb-muscle-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#be123c" />
                    <stop offset="50%" stopColor="#e11d48" />
                    <stop offset="100%" stopColor="#9f1239" />
                </linearGradient>

                <filter id="hb-glow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor="#f59e0b" floodOpacity="0.7" />
                </filter>

                <filter id="hb-correct-glow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#22c55e" floodOpacity="0.85" />
                </filter>

                <filter id="hb-wrong-glow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#ef4444" floodOpacity="0.85" />
                </filter>

                <filter id="hb-nerve-glow" x="-15%" y="-15%" width="130%" height="130%">
                    <feDropShadow dx="0" dy="0" stdDeviation="1.8" floodColor="#facc15" floodOpacity="0.6" />
                </filter>

                {xrayTargetLayer && lensPos && (
                    <clipPath id="hb-xray-clip">
                        <circle cx={lensPos.x} cy={lensPos.y} r={66} />
                    </clipPath>
                )}
            </defs>

            {showGhostOutline && !visibleLayers.includes('skin') && (
                <path
                    d={BODY_OUTLINE_PATH}
                    fill="rgba(148, 163, 184, 0.08)"
                    stroke="rgba(148, 163, 184, 0.32)"
                    strokeWidth="1.5"
                    strokeDasharray="5 5"
                />
            )}

            {/* Primary Visible Layer(s) */}
            {renderLayerStack(visibleLayers, true, true)}

            {/* Interactive X-Ray Peek Lens Overlay */}
            {xrayTargetLayer && lensPos && (
                <g pointerEvents="none">
                    <g clipPath="url(#hb-xray-clip)">
                        <rect x={0} y={0} width={420} height={740} fill="#0f172a" />
                        <path
                            d={BODY_OUTLINE_PATH}
                            fill="rgba(255,255,255,0.05)"
                            stroke="rgba(148,163,184,0.35)"
                            strokeWidth="1.2"
                            strokeDasharray="4 4"
                        />
                        {renderLayerStack([xrayTargetLayer], false, false)}
                    </g>
                    <circle
                        cx={lensPos.x}
                        cy={lensPos.y}
                        r={66}
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth={3.5}
                    />
                    <circle
                        cx={lensPos.x}
                        cy={lensPos.y}
                        r={69}
                        fill="none"
                        stroke="rgba(56, 189, 248, 0.35)"
                        strokeWidth={4}
                    />
                </g>
            )}
        </svg>
    );
};

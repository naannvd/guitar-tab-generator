'use client';

import { TabNote } from '@/lib/tabGenerator';
import { useMemo } from 'react';

interface FretboardProps {
    notes: TabNote[];
    activeNoteIndex: number | null;
}

const FRET_COUNT = 22;
const STRING_COUNT = 6;
const STRING_NAMES = ['e', 'B', 'G', 'D', 'A', 'E'];
const FRET_DOTS = [3, 5, 7, 9, 15, 17, 19, 21];
const DOUBLE_DOTS = [12];

// Layout constants
const NUT_X = 40;
const FRET_WIDTH = 38;
const STRING_GAP = 22;
const TOP_PAD = 30;
const BOARD_WIDTH = NUT_X + FRET_WIDTH * FRET_COUNT + 20;
const BOARD_HEIGHT = TOP_PAD + STRING_GAP * (STRING_COUNT + 1) + 10;

export default function Fretboard({ notes, activeNoteIndex }: FretboardProps) {
    // Collect unique (string, fret) pairs for markers
    const uniquePositions = useMemo(() => {
        const map = new Map<string, { string: number; fret: number }>();
        for (const note of notes) {
            const key = `${note.string}-${note.fret}`;
            if (!map.has(key)) {
                map.set(key, { string: note.string, fret: note.fret });
            }
        }
        return Array.from(map.values());
    }, [notes]);

    // Active note position
    const activePos = useMemo(() => {
        if (activeNoteIndex === null || activeNoteIndex < 0 || activeNoteIndex >= notes.length) return null;
        const n = notes[activeNoteIndex];
        return { string: n.string, fret: n.fret };
    }, [notes, activeNoteIndex]);

    const stringY = (s: number) => TOP_PAD + s * STRING_GAP;
    const fretX = (f: number) => NUT_X + f * FRET_WIDTH;
    const fretCenterX = (f: number) => f === 0 ? NUT_X - 8 : NUT_X + (f - 0.5) * FRET_WIDTH;

    return (
        <div className="w-full overflow-x-auto custom-scrollbar">
            <svg
                viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}
                className="w-full min-w-[700px]"
                style={{ height: 'auto' }}
            >
                {/* Background */}
                <rect x="0" y="0" width={BOARD_WIDTH} height={BOARD_HEIGHT} fill="#FDFCFB" rx="8" />

                {/* Fretboard wood */}
                <rect
                    x={NUT_X}
                    y={stringY(1) - 6}
                    width={FRET_WIDTH * FRET_COUNT}
                    height={STRING_GAP * (STRING_COUNT - 1) + 12}
                    fill="#F4F1EE"
                    rx="3"
                />

                {/* Nut */}
                <rect x={NUT_X - 3} y={stringY(1) - 8} width={5} height={STRING_GAP * (STRING_COUNT - 1) + 16} fill="#1A1A1A" rx="1" />

                {/* Fret wires */}
                {Array.from({ length: FRET_COUNT }, (_, i) => (
                    <line
                        key={`fret-${i}`}
                        x1={fretX(i + 1)}
                        y1={stringY(1) - 6}
                        x2={fretX(i + 1)}
                        y2={stringY(STRING_COUNT) + 6}
                        stroke="#D4CFC9"
                        strokeWidth="1.5"
                    />
                ))}

                {/* Fret number labels */}
                {[1, 3, 5, 7, 9, 12, 15, 17, 19, 21].map(f => (
                    <text
                        key={`label-${f}`}
                        x={fretCenterX(f)}
                        y={TOP_PAD - 8}
                        textAnchor="middle"
                        fontSize="8"
                        fill="#B08D57"
                        fontWeight="700"
                        fontFamily="monospace"
                    >
                        {f}
                    </text>
                ))}

                {/* Fret dots */}
                {FRET_DOTS.map(f => (
                    <circle
                        key={`dot-${f}`}
                        cx={fretCenterX(f)}
                        cy={stringY(3) + STRING_GAP / 2}
                        r="3"
                        fill="#D4CFC9"
                    />
                ))}
                {DOUBLE_DOTS.map(f => (
                    <g key={`ddot-${f}`}>
                        <circle cx={fretCenterX(f)} cy={stringY(2) + STRING_GAP / 2} r="3" fill="#D4CFC9" />
                        <circle cx={fretCenterX(f)} cy={stringY(4) + STRING_GAP / 2} r="3" fill="#D4CFC9" />
                    </g>
                ))}

                {/* Strings */}
                {Array.from({ length: STRING_COUNT }, (_, i) => {
                    const thickness = 0.8 + i * 0.25;
                    return (
                        <line
                            key={`string-${i}`}
                            x1={NUT_X}
                            y1={stringY(i + 1)}
                            x2={NUT_X + FRET_WIDTH * FRET_COUNT}
                            y2={stringY(i + 1)}
                            stroke="#8A8078"
                            strokeWidth={thickness}
                        />
                    );
                })}

                {/* String labels */}
                {STRING_NAMES.map((name, i) => (
                    <text
                        key={`sname-${i}`}
                        x={NUT_X - 16}
                        y={stringY(i + 1) + 3.5}
                        textAnchor="middle"
                        fontSize="9"
                        fill="#1A1A1A"
                        fontWeight="700"
                        fontFamily="monospace"
                    >
                        {name}
                    </text>
                ))}

                {/* Note markers (unique positions) */}
                {uniquePositions.map(({ string: s, fret: f }) => {
                    const cx = fretCenterX(f);
                    const cy = stringY(s);
                    const isActive = activePos && activePos.string === s && activePos.fret === f;
                    return (
                        <g key={`note-${s}-${f}`}>
                            <circle
                                cx={cx}
                                cy={cy}
                                r="8"
                                fill="#B08D57"
                                opacity={isActive ? 1 : 0.35}
                            />
                            {isActive && (
                                <circle
                                    cx={cx}
                                    cy={cy}
                                    r="11"
                                    fill="none"
                                    stroke="#B08D57"
                                    strokeWidth="2"
                                    className="note-pulse"
                                />
                            )}
                            <text
                                x={cx}
                                y={cy + 3}
                                textAnchor="middle"
                                fontSize="8"
                                fill="white"
                                fontWeight="800"
                                fontFamily="monospace"
                            >
                                {f}
                            </text>
                        </g>
                    );
                })}
            </svg>
        </div>
    );
}

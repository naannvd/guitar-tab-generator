'use client';

import { TabData } from '@/lib/tabGenerator';
import { useEffect, useState, useRef, useCallback } from 'react';
import Fretboard from './Fretboard';

interface TabCell {
    char: string;
    noteIndex: number | null;
}

interface TabDisplayProps {
    tabData: TabData;
    activeNoteIndex?: number | null;
}

export default function TabDisplay({ tabData, activeNoteIndex = null }: TabDisplayProps) {
    const [tabRows, setTabRows] = useState<TabCell[][][]>([]);
    const sectionRefs = useRef<(HTMLDivElement | null)[]>([]);

    const stepSize = 0.06;
    const stepsPerRow = 80; // ~4.8s per line, closer to 2-bar phrase
    const beatSteps = Math.round(0.5 / stepSize); // measure bar every ~0.5s (beat at 120BPM)
    const measureSteps = beatSteps * 4; // bar line every 4 beats (~2s)

    useEffect(() => {
        const maxTime = tabData.duration;
        const numSteps = Math.ceil(maxTime / stepSize);

        // Build grid with cell metadata
        const fullGrid: TabCell[][] = Array.from({ length: 6 }, () =>
            Array.from({ length: numSteps }, () => ({ char: '-', noteIndex: null }))
        );

        // Map sorted notes back to original indices for correct active highlighting
        const sortedWithOrigIdx = tabData.notes
            .map((note, origIdx) => ({ note, origIdx }))
            .sort((a, b) => a.note.time - b.note.time);

        // Track the last occupied column per string to prevent overlap
        const lastOccupied = new Array(6).fill(-1);

        sortedWithOrigIdx.forEach(({ note, origIdx }) => {
            let stepIdx = Math.floor(note.time / stepSize);
            if (stepIdx >= numSteps) return;

            const sIdx = note.string - 1;
            const fretStr = note.fret.toString();

            // Ensure at least 1 dash gap after previous note on this string
            const minStart = lastOccupied[sIdx] + 2;
            if (stepIdx < minStart) stepIdx = minStart;
            if (stepIdx >= numSteps) return;

            for (let j = 0; j < fretStr.length; j++) {
                if (stepIdx + j < numSteps) {
                    fullGrid[sIdx][stepIdx + j] = { char: fretStr[j], noteIndex: origIdx };
                }
            }
            lastOccupied[sIdx] = stepIdx + fretStr.length - 1;
        });

        // Insert measure bars into the grid
        for (let step = measureSteps; step < numSteps; step += measureSteps) {
            for (let s = 0; s < 6; s++) {
                if (fullGrid[s][step].char === '-') {
                    fullGrid[s][step] = { char: '|', noteIndex: null };
                }
            }
        }

        // Partition into rows
        const rows: TabCell[][][] = [];
        for (let i = 0; i < numSteps; i += stepsPerRow) {
            const row: TabCell[][] = [];
            for (let s = 0; s < 6; s++) {
                const cells: TabCell[] = [];
                for (let j = 0; j < stepsPerRow; j++) {
                    if (i + j < numSteps) {
                        cells.push(fullGrid[s][i + j]);
                    } else {
                        cells.push({ char: '-', noteIndex: null });
                    }
                }
                row.push(cells);
            }
            rows.push(row);
        }

        setTabRows(rows);
    }, [tabData, stepSize, stepsPerRow, measureSteps]);

    // Auto-scroll to active note's section
    const setSectionRef = useCallback((idx: number) => (el: HTMLDivElement | null) => {
        sectionRefs.current[idx] = el;
    }, []);

    useEffect(() => {
        if (activeNoteIndex === null) return;

        // Find which row contains the active note
        for (let rIdx = 0; rIdx < tabRows.length; rIdx++) {
            const row = tabRows[rIdx];
            for (const stringCells of row) {
                for (const cell of stringCells) {
                    if (cell.noteIndex === activeNoteIndex) {
                        sectionRefs.current[rIdx]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                        return;
                    }
                }
            }
        }
    }, [activeNoteIndex, tabRows]);

    if (!tabData.notes.length) return null;

    const stringNames = ['e', 'B', 'G', 'D', 'A', 'E'];

    // Count notes per section
    const notesPerSection = tabRows.map(row => {
        const indices = new Set<number>();
        for (const stringCells of row) {
            for (const cell of stringCells) {
                if (cell.noteIndex !== null) indices.add(cell.noteIndex);
            }
        }
        return indices.size;
    });

    const formatTime = (seconds: number) => {
        const m = Math.floor(seconds / 60);
        const s = Math.floor(seconds % 60);
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    return (
        <div className="w-full flex flex-col gap-12 animate-reveal">
            {/* Tab Header */}
            <div className="flex flex-col md:flex-row justify-between items-baseline border-b border-[#E8E4E1] pb-8">
                <div>
                    <h2 className="text-4xl font-serif italic text-[#1A1A1A]">Sheet Output</h2>
                    <p className="text-[9px] font-black tracking-[0.4em] text-[#B08D57] uppercase mt-2">
                        {tabData.notes.length} notes detected &middot; {tabData.duration.toFixed(1)}s
                    </p>
                </div>
                <div className="text-[10px] font-mono text-gray-400 mt-4 md:mt-0">
                    Standard Tuning &middot; E A D G B e
                </div>
            </div>

            {/* Fretboard */}
            <div className="premium-card bg-white paper-shadow p-6 sm:p-8 overflow-hidden">
                <div className="flex items-center gap-4 mb-4">
                    <span className="text-[10px] font-black text-[#B08D57] uppercase tracking-[0.2em]">Fretboard</span>
                    <div className="flex-1 h-px bg-[#E8E4E1]" />
                </div>
                <Fretboard notes={tabData.notes} activeNoteIndex={activeNoteIndex} />
            </div>

            {/* The Tab Rows */}
            <div className="space-y-16">
                {tabRows.map((row, rowIdx) => {
                    const startSec = rowIdx * stepsPerRow * stepSize;
                    const endSec = Math.min(startSec + stepsPerRow * stepSize, tabData.duration);

                    return (
                        <div key={rowIdx} className="group/tab" ref={setSectionRef(rowIdx)}>
                            <div className="flex items-center gap-4 mb-3 text-[10px] font-black text-[#B08D57] uppercase tracking-[0.2em] opacity-60">
                                <span>Section {rowIdx + 1} &mdash; {formatTime(startSec)} to {formatTime(endSec)}</span>
                                <div className="flex-1 h-px bg-[#E8E4E1]" />
                                <span className="font-mono text-[9px]">{notesPerSection[rowIdx]} notes</span>
                            </div>

                            <div className="bg-[#FDFCFB] border border-[#E8E4E1] rounded-2xl p-10 shadow-sm overflow-x-auto whitespace-pre font-mono text-[14px] leading-relaxed text-[#1A1A1A]">
                                {row.map((stringCells, sIdx) => (
                                    <div key={sIdx} className="hover:bg-[#F4F1EE] transition-colors px-2">
                                        <span className="text-gray-400">{stringNames[sIdx]}|</span>
                                        {stringCells.map((cell, cIdx) => (
                                            <span
                                                key={cIdx}
                                                className={
                                                    cell.noteIndex !== null && cell.noteIndex === activeNoteIndex
                                                        ? 'note-active'
                                                        : cell.char === '|'
                                                            ? 'text-[#D4CFC9]'
                                                            : ''
                                                }
                                            >
                                                {cell.char}
                                            </span>
                                        ))}
                                        <span className="text-gray-400">|</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Actions */}
            <div className="flex justify-center pt-8">
                <button
                    onClick={() => window.print()}
                    className="accent-button px-12 h-14 text-[11px] shadow-xl"
                >
                    Export Official Sheet (PDF)
                </button>
            </div>
        </div>
    );
}

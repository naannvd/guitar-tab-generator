# Roadmap: Guitar Tab Generator

**Created:** 2026-01-30
**Depth:** Quick
**Phases:** 4
**Coverage:** 22/22 v1 requirements mapped

## Overview

This roadmap delivers an offline web application that converts audio to guitar tablature. Phases build incrementally from project foundation through audio input, core processing/generation, and finally output/UX polish. Each phase delivers verifiable user-facing capabilities.

---

## Phase 1: Project Setup

**Goal:** Web application foundation is running and accessible

**Dependencies:** None (starting phase)

**Requirements Covered:**
- (Infrastructure work - no direct requirement IDs, enables all downstream phases)

**Success Criteria:**
1. User can open web application in browser at localhost
2. Basic web interface renders with input form structure
3. Project has audio processing libraries installed and functional
4. Development environment runs without errors

**Plans:** 1 plan

Plans:
- [x] 01-01-PLAN.md — Initialize Next.js project with Tailwind, install audio processing library, create input form UI shell

**Completed:** 2026-01-30

**Status:** Complete

---

## Phase 2: Audio Input

**Goal:** Users can provide audio to the system via YouTube or file upload

**Dependencies:** Phase 1 (needs web interface)

**Requirements Covered:**
- INPUT-01: User can paste YouTube URL into input field
- INPUT-02: User can specify time range with start/end timestamps (MM:SS format)
- INPUT-03: User can upload audio file from local device
- INPUT-04: System accepts MP3 and WAV audio formats
- INPUT-05: System validates audio file format before processing
- PROC-01: System extracts audio from YouTube link within specified time range

**Success Criteria:**
1. User can paste YouTube URL and specify start/end time range
2. User can upload MP3 or WAV file from local device
3. System validates file format and shows error if invalid
4. System extracts audio segment from YouTube within specified time range
5. User receives confirmation when audio is ready for processing

**Plans:** 3 plans

Plans:
- [ ] 02-01-PLAN.md — File upload processing with format validation (INPUT-03, INPUT-04, INPUT-05)
- [ ] 02-02-PLAN.md — YouTube audio extraction with time range support (INPUT-01, INPUT-02, PROC-01)
- [ ] 02-03-PLAN.md — Integration of both input paths with submit workflow

**Status:** Pending

---

## Phase 3: Processing & Generation

**Goal:** Audio is analyzed and converted to playable guitar tablature

**Dependencies:** Phase 2 (needs audio input)

**Requirements Covered:**
- PROC-02: System analyzes audio locally to detect guitar notes
- PROC-03: System identifies fret positions and strings for detected notes
- PROC-04: System handles standard 6-string guitar in standard tuning (EADGBE)
- PROC-05: Processing completes within 2-5 minutes for typical input
- GEN-01: System converts detected notes to ASCII tablature format
- GEN-02: System displays timing/rhythm information in tabs
- GEN-03: Tablature shows all 6 strings with fret numbers
- GEN-04: Generated tabs are readable and properly formatted

**Success Criteria:**
1. User can trigger processing on uploaded/extracted audio
2. System detects guitar notes from audio within 2-5 minutes
3. System generates ASCII tablature showing 6 strings with fret numbers
4. Generated tabs include timing/rhythm information
5. Tablature is readable and properly formatted for standard tuning (EADGBE)

**Status:** Pending

---

## Phase 4: Output & UX

**Goal:** Users can view, copy, and download generated tabs with clear feedback

**Dependencies:** Phase 3 (needs generated tabs)

**Requirements Covered:**
- OUT-01: User can view generated tabs in web interface
- OUT-02: User can copy tabs to clipboard
- OUT-03: User can download tabs as text file (.txt)
- UX-01: System shows processing progress indicator
- UX-02: System displays estimated time remaining during processing
- UX-03: System shows error message if no guitar detected in audio
- UX-04: System shows warning if audio quality may affect accuracy

**Success Criteria:**
1. User can view generated tabs in web interface with proper formatting
2. User can copy tabs to clipboard with one click
3. User can download tabs as .txt file
4. User sees progress indicator with estimated time during processing
5. User receives clear error messages if processing fails or no guitar detected

**Status:** Pending

---

## Progress

| Phase | Status | Requirements | Success Criteria Met |
|-------|--------|--------------|----------------------|
| 1 - Setup | Complete | Infrastructure | 4/4 |
| 2 - Audio Input | Pending | 6 requirements | 0/5 |
| 3 - Processing & Generation | Pending | 8 requirements | 0/5 |
| 4 - Output & UX | Pending | 7 requirements | 0/5 |

**Overall:** 0/22 requirements complete

---

## Notes

**Phase coupling rationale:**
- Phase 3 combines audio processing and tab generation because they are tightly coupled: note detection immediately feeds into tab conversion, and splitting them would create an artificial boundary with no verifiable intermediate state.

**Depth = Quick:**
- 4 phases for 22 requirements
- Each phase delivers a complete, testable capability
- Natural dependency flow: Setup -> Input -> Processing -> Output

---

*Roadmap created: 2026-01-30*
*Last updated: 2026-01-31*

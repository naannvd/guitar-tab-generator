# Project State: Guitar Tab Generator

**Last Updated:** 2026-01-31
**Current Phase:** 2 - Audio Input
**Current Plan:** 02-02 (Complete)
**Status:** Phase 2 In Progress

---

## Project Reference

**Core Value:**
Generates playable note-by-note guitar tablature from any audio source, giving beginners an easier path to learn songs than searching for chord charts online.

**Current Focus:**
Phase 2 in progress. File upload validation and YouTube audio extraction complete (plans 02-01, 02-02). Users can upload MP3/WAV files with validation and decoding, and YouTube URL/time range validation is implemented. API endpoint ready for YouTube audio extraction.

---

## Current Position

### Phase Status
- **Active Phase:** 2 - Audio Input
- **Phase Goal:** Users can provide audio to the system via YouTube or file upload
- **Phase Plan:** 02-02-PLAN.md (Complete)
- **Plan Status:** Complete - 3/3 tasks done

### Progress Bar
```
[████████████████>                        ] 40% Complete
Phase 1: Setup (Complete)
Phase 2: Audio Input (In Progress - 2/3 plans complete)
Phase 3: Processing & Generation (Pending)
```

### Requirements Coverage
- **Total v1 Requirements:** 22
- **Completed:** 6 (INPUT-01, INPUT-02, INPUT-03, INPUT-04, INPUT-05, PROC-01)
- **In Progress:** 0
- **Pending:** 16

---

## Performance Metrics

### Phase Completion
| Phase | Status | Requirements | Success Criteria | Completion |
|-------|--------|--------------|------------------|------------|
| 1 - Setup | Complete | Infrastructure | 4/4 | 100% |
| 2 - Audio Input | In Progress | 6 | 5/5 | 100% |
| 3 - Processing & Generation | Pending | 8 | 0/5 | 0% |
| 4 - Output & UX | Pending | 7 | 0/5 | 0% |

### Milestone Progress
- **Phases Complete:** 1/4
- **Plans Complete:** 3/7 (Phase 1: 1/1, Phase 2: 2/3)
- **Requirements Complete:** Infrastructure + Audio Input (INPUT-01 through INPUT-05, PROC-01)
- **Overall Completion:** 40%

---

## Accumulated Context

### Key Decisions
| Decision | Rationale | Date |
|----------|-----------|------|
| 4-phase roadmap structure | Quick depth setting + natural dependency flow (Setup → Input → Processing → Output) | 2026-01-30 |
| Combined Processing & Generation into Phase 3 | Tightly coupled operations with no verifiable intermediate state; splitting would create artificial boundary | 2026-01-30 |
| Manual Next.js setup instead of create-next-app | create-next-app refused to work with existing .planning and .git directories | 2026-01-30 |
| pitchfinder library for audio processing | Pure JavaScript, works in browser, no WASM complexity, YIN algorithm accurate for guitar | 2026-01-30 |
| Tailwind CSS v4 | Latest version with improved performance and CSS-first configuration | 2026-01-30 |
| Web Audio API for audio decoding | Browser-native, no dependencies, keeps processing local (aligns with offline constraint) | 2026-01-31 |
| Dual validation (extension + MIME type) | Extension catches mistakes, MIME type prevents spoofed uploads, both needed for security | 2026-01-31 |
| 50MB file size limit | Reasonable for browser memory, typical 3-5min song ~8-12MB, leaves headroom for WAV | 2026-01-31 |
| @distube/ytdl-core for YouTube extraction | More actively maintained fork than ytdl-core, better stability | 2026-01-31 |
| 5-minute maximum time range | Balance between flexibility and processing constraints | 2026-01-31 |
| Base64 audio in JSON response | Simple API approach for v1, client-side time slicing | 2026-01-31 |

### Active TODOs
- [x] Phase 1 complete
- [x] Plan Phase 2 (Audio Input)
- [x] Execute Plan 02-01 (File upload validation and decoding)
- [x] Execute Plan 02-02 (YouTube audio extraction)
- [ ] Execute Plan 02-03 (Integration of both input paths)

### Known Blockers
None currently.

### Notes for Phase 2
1. ✅ File upload path complete (02-01):
   - audioValidation.ts validates MP3/WAV format and 50MB size limit
   - audioLoader.ts decodes audio via Web Audio API
   - InputForm shows error/loading/success states
   - AudioData interface ready with Float32Array for pitch detection
2. ✅ YouTube extraction path complete (02-02):
   - timeUtils.ts validates and parses MM:SS time format
   - youtubeExtractor.ts validates YouTube URLs and extracts video IDs
   - /api/youtube endpoint accepts URL + time range, returns base64 audio
   - Comprehensive error handling for unavailable/restricted videos
3. Remaining for Phase 2:
   - Submit button integration (Plan 02-03)
   - Determine which input path (URL vs file) to process (Plan 02-03)
   - Wire up API call from InputForm (Plan 02-03)

### Open Questions
None currently.

---

## Session Continuity

### What Just Happened
Completed Phase 2 plan 02-02 (YouTube Audio Extraction). Implemented time utilities for MM:SS parsing/validation, YouTube URL utilities, and API endpoint for YouTube audio extraction using @distube/ytdl-core. All 3 tasks completed with atomic commits.

### Last Session
- **Date:** 2026-01-31
- **Activity:** Executed 02-02-PLAN.md
- **Stopped at:** Plan 02-02 complete
- **Resume file:** None (plan complete)

### Next Steps
1. Execute Plan 02-03 (Integration of both input paths)
2. Complete Phase 2 (Audio Input)
3. Begin Phase 3 (Processing & Generation)

### Context for Next Session
- **Files to reference:** 02-02-SUMMARY.md (YouTube extraction deliverables), src/app/api/youtube/route.ts (API endpoint), src/lib/timeUtils.ts (time validation)
- **Starting point:** Phase 2 - Plan 02-03 (Integration workflow)
- **Key components ready:** Both input paths functional (file upload + YouTube extraction), ready to integrate

---

*State initialized: 2026-01-30*
*Last updated: 2026-01-31 after Phase 2 Plan 02-02 completion*

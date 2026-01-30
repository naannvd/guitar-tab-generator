# Requirements: Guitar Tab Generator

**Defined:** 2026-01-30
**Core Value:** Generates playable note-by-note guitar tablature from any audio source, giving beginners an easier path to learn songs than searching for chord charts online.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Audio Input

- [ ] **INPUT-01**: User can paste YouTube URL into input field
- [ ] **INPUT-02**: User can specify time range with start/end timestamps (MM:SS format)
- [ ] **INPUT-03**: User can upload audio file from local device
- [ ] **INPUT-04**: System accepts MP3 and WAV audio formats
- [ ] **INPUT-05**: System validates audio file format before processing

### Audio Processing

- [ ] **PROC-01**: System extracts audio from YouTube link within specified time range
- [ ] **PROC-02**: System analyzes audio locally to detect guitar notes
- [ ] **PROC-03**: System identifies fret positions and strings for detected notes
- [ ] **PROC-04**: System handles standard 6-string guitar in standard tuning (EADGBE)
- [ ] **PROC-05**: Processing completes within 2-5 minutes for typical input

### Tab Generation

- [ ] **GEN-01**: System converts detected notes to ASCII tablature format
- [ ] **GEN-02**: System displays timing/rhythm information in tabs
- [ ] **GEN-03**: Tablature shows all 6 strings with fret numbers
- [ ] **GEN-04**: Generated tabs are readable and properly formatted

### Tab Display & Export

- [ ] **OUT-01**: User can view generated tabs in web interface
- [ ] **OUT-02**: User can copy tabs to clipboard
- [ ] **OUT-03**: User can download tabs as text file (.txt)

### User Experience

- [ ] **UX-01**: System shows processing progress indicator
- [ ] **UX-02**: System displays estimated time remaining during processing
- [ ] **UX-03**: System shows error message if no guitar detected in audio
- [ ] **UX-04**: System shows warning if audio quality may affect accuracy

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Multi-Instrument Support

- **INST-01**: System can detect and transcribe bass guitar
- **INST-02**: System can detect and transcribe drums
- **INST-03**: System can detect and transcribe piano/keyboard
- **INST-04**: User can select which instrument to transcribe from multi-track audio

### Advanced Input

- **INPUT-06**: User can record audio via microphone
- **INPUT-07**: System can process real-time audio input

### Library Features

- **LIB-01**: User can save generated tabs to personal library
- **LIB-02**: User can organize tabs by song, artist, or custom tags
- **LIB-03**: User can search saved tabs
- **LIB-04**: User can edit saved tabs manually

### Mobile

- **MOB-01**: Responsive design works on mobile browsers
- **MOB-02**: Native mobile app for iOS
- **MOB-03**: Native mobile app for Android

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Cloud/API processing | Must remain offline and free; no recurring costs |
| Auto-detect song sections | Manual time range keeps v1 simple; AI section detection adds complexity |
| Sheet music notation | ASCII tabs are the target format; standard notation is different use case |
| Alternate tunings | Standard tuning only for v1; expand after validation |
| 7-string or 12-string guitars | Focus on standard 6-string for v1 |
| User accounts/authentication | Not needed for v1; local-only tool doesn't require accounts |
| Social/sharing features | Solo learning tool; collaboration not in scope |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| INPUT-01 | Phase 2 | Pending |
| INPUT-02 | Phase 2 | Pending |
| INPUT-03 | Phase 2 | Pending |
| INPUT-04 | Phase 2 | Pending |
| INPUT-05 | Phase 2 | Pending |
| PROC-01 | Phase 2 | Pending |
| PROC-02 | Phase 3 | Pending |
| PROC-03 | Phase 3 | Pending |
| PROC-04 | Phase 3 | Pending |
| PROC-05 | Phase 3 | Pending |
| GEN-01 | Phase 3 | Pending |
| GEN-02 | Phase 3 | Pending |
| GEN-03 | Phase 3 | Pending |
| GEN-04 | Phase 3 | Pending |
| OUT-01 | Phase 4 | Pending |
| OUT-02 | Phase 4 | Pending |
| OUT-03 | Phase 4 | Pending |
| UX-01 | Phase 4 | Pending |
| UX-02 | Phase 4 | Pending |
| UX-03 | Phase 4 | Pending |
| UX-04 | Phase 4 | Pending |

**Coverage:**
- v1 requirements: 22 total
- Mapped to phases: 22
- Unmapped: 0

**Phase Distribution:**
- Phase 1 (Setup): Infrastructure (no direct requirement IDs)
- Phase 2 (Audio Input): 6 requirements
- Phase 3 (Processing & Generation): 8 requirements
- Phase 4 (Output & UX): 7 requirements

---
*Requirements defined: 2026-01-30*
*Last updated: 2026-01-30 with phase traceability*

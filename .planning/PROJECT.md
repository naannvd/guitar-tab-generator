# Guitar Tab Generator

## What This Is

An AI-powered web application that converts audio into guitar tablature. Users provide audio input (YouTube links or uploaded files), specify a time range, and the tool generates ASCII tablature showing exactly which frets and strings to play. Designed for beginner guitarists who want to learn specific sections of songs through note-by-note tabs rather than chord charts.

## Core Value

Generates playable note-by-note guitar tablature from any audio source, giving beginners an easier path to learn songs than searching for chord charts online.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] User can input YouTube URL and specify time range (start/end)
- [ ] User can upload audio file (MP3, WAV)
- [ ] System processes audio locally to detect guitar notes
- [ ] System generates ASCII tablature showing frets and strings
- [ ] User can view generated tabs in web interface
- [ ] User can download generated tabs as text file
- [ ] System handles standard 6-string guitar in standard tuning
- [ ] Processing completes within reasonable time (2-5 minutes acceptable)

### Out of Scope

- Other instruments beyond guitar — future expansion after v1 works
- Microphone recording input — simpler to start with files and links
- Advanced library/organization features — simple download sufficient for v1
- Mobile app — web-first, mobile later if needed
- Automatic song section detection — manual time range keeps it simple
- Cloud processing or AI APIs — must remain offline and free

## Context

**User background:**
- Beginner guitarist learning to play
- Prefers learning short sections (riffs, intros, specific phrases) from songs
- Finds note-by-note tablature easier to follow than chord charts with strumming patterns

**Current problem:**
- Searching for tabs online primarily yields chord charts
- Chord charts show rhythm guitar (chords + strumming) not melody/lead parts
- Existing tabs often don't exist for the specific song or section wanted
- As a beginner, reading standard notation is challenging

**How this helps:**
- Converts any audio to tablature, not limited to what's published online
- Generates the exact notation format (tabs) that's easiest for beginners
- Allows learning specific short sections without needing full song tabs

## Constraints

- **Technology**: Must be offline/local processing — no cloud APIs, no recurring costs
- **Platform**: Web-based interface — accessible via browser, no installation required
- **Performance**: Processing time 2-5 minutes is acceptable — accuracy over speed
- **Scope**: Standard 6-string guitar in standard tuning only for v1 — expand later if validated
- **Cost**: Must be free to use — no API fees, no subscription model
- **Privacy**: Audio processing stays local — no data leaves user's device

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Local processing over cloud | Keeps it free, private, offline-capable; acceptable to trade speed for zero cost | — Pending |
| Web interface for v1 | Most accessible, works cross-platform, no installation friction | — Pending |
| ASCII tab output format | Classic text format, portable, can copy/paste/save easily | — Pending |
| Manual time range input | Simpler than auto-detection, user knows exactly what section they want | — Pending |

---
*Last updated: 2026-01-30 after initialization*

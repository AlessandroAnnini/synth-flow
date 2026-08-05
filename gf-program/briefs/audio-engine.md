# Feature Brief: audio-engine

**Status:** signed  
**Feature id:** audio-engine  
**Depends on:** graph-store

---

## Problem

The patch graph is silent. A Tone.js engine must create/dispose nodes, wire edges, and start only after a user gesture.

## User flow

1. User clicks Play (or Start audio); `Tone.start()` runs.
2. Store nodes/edges sync into Tone nodes and connections.
3. Removing a module disposes its Tone node.

## Acceptance criteria

1. Given no user gesture, when the app loads, then the audio context is not forced running (idle/suspended OK).
2. Given `init()`/`start()` from a user gesture, when called, then `Tone.start()` completes and engine reports ready.
3. Given VCO/VCF/VCA/ENV nodes in the store, when the engine syncs, then matching Tone nodes exist and are disposed on remove.
4. Given an edge between modules, when synced, then Tone `connect` is applied (or modulation routed by handle).
5. Given unit tests for factory/connect helpers, when `pnpm test` runs, then they pass without requiring audible output.

## Data / API notes

- Engine API: init, dispose, updateNodes, updateConnections, togglePlay, isReady
- Mute pause via destination volume when possible
- No MIDI

## UI notes

- Hook `useAudioEngine` syncs store → engine; transport button may remain stub until transport-ui

## Brief sources

- `harness/NOTEBOOK.md` audio layer

---

## Sign-off

- [x] I approve this brief. Build may begin. Scope matches the charter.

Signed: _______________  Date: _______________

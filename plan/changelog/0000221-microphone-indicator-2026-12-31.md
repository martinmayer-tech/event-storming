# Changelog (0000221-microphone-indicator, 31 Dec 2026)

**Feature:** A microphone indicator beside Share
**Version:** 0.61.0, in the pull request of 0000220
**PR:** pending. The north-star skill sets the link in its post-merge commit.

## What changed

- While you're in voice, a round microphone button sits beside **Share**, in the colour of your own icon.
- A soft ring around it follows your voice. With less motion, it holds steady while you talk.
- Select it to mute or unmute. Muted, it shows a crossed-out microphone in grey.
- If your browser or phone stops the microphone, it turns amber. Select it to try again.
- The voice step of the tutorial names it.
- ADR-0222 records the design.

## Why

The human found it hard to tell when the microphone was on in voice.

## Deviations

- `voice-mic.spec.ts` needs Chromium's fake microphone, so Firefox and WebKit skip it.

## Validation results

- `mic-state.test.ts` and `mic-indicator.test.tsx` pass 7 of 7.
- `voice-mic.spec.ts` passes in Chromium against the service at the pin, and saves `goal20-0221-mic-*.png` for live, speaking, muted, and lost, at narrow and desktop widths.

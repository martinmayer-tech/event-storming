import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * Writes two seconds of a voice-like signal as a 48 kHz mono WAV file, and returns its path (0000220).
 * Chromium loops it as the fake microphone. Its default beep never counts as speech, so LiveKit names
 * no active speaker. A 140 Hz sawtooth that swells four times a second does, as in the proximity
 * repository's own voice test.
 */
export function fakeVoiceFile(): string {
  const rate = 48_000;
  const samples = rate * 2;
  const file = Buffer.alloc(44 + samples * 2);
  file.write("RIFF", 0);
  file.writeUInt32LE(36 + samples * 2, 4);
  file.write("WAVEfmt ", 8);
  file.writeUInt32LE(16, 16);
  file.writeUInt16LE(1, 20);
  file.writeUInt16LE(1, 22);
  file.writeUInt32LE(rate, 24);
  file.writeUInt32LE(rate * 2, 28);
  file.writeUInt16LE(2, 32);
  file.writeUInt16LE(16, 34);
  file.write("data", 36);
  file.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i++) {
    const time = i / rate;
    const saw = 2 * ((140 * time) % 1) - 1;
    const swell = 0.5 - 0.5 * Math.cos(2 * Math.PI * 4 * time);
    file.writeInt16LE(Math.round(0.4 * saw * swell * 32767), 44 + i * 2);
  }
  const path = join(tmpdir(), `event-storming-fake-voice-${process.pid}.wav`);
  writeFileSync(path, file);
  return path;
}

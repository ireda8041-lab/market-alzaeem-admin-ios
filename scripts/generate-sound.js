const fs = require("fs");
const path = require("path");

function generateWav(durationSec, frequency, amplitude, sampleRate = 44100) {
  const numSamples = Math.floor(sampleRate * durationSec);
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  const writeStr = (offset, str) => buffer.write(str, offset);
  const write16 = (offset, val) => buffer.writeUInt16LE(val, offset);
  const write32 = (offset, val) => buffer.writeUInt32LE(val, offset);

  writeStr(0, "RIFF");
  write32(4, 36 + dataSize);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  write32(16, 16);
  write16(20, 1);
  write16(22, 1);
  write32(24, sampleRate);
  write32(28, sampleRate * 2);
  write16(32, 2);
  write16(34, 16);
  writeStr(36, "data");
  write32(40, dataSize);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const envelope = Math.max(0, 1 - t / durationSec);
    const sample = Math.sin(2 * Math.PI * frequency * t) * amplitude * envelope;
    const val = Math.max(-32768, Math.min(32767, Math.floor(sample * 32767)));
    buffer.writeInt16LE(val, 44 + i * 2);
  }

  return buffer;
}

const soundsDir = path.join(__dirname, "..", "apps", "mobile_workspace", "admin_app", "assets", "sounds");
if (!fs.existsSync(soundsDir)) {
  fs.mkdirSync(soundsDir, { recursive: true });
}

const sounds = [
  { filename: "cash_register.wav", duration: 2.0, freq: 880, amp: 0.6 },
  { filename: "notification_alert.wav", duration: 1.5, freq: 660, amp: 0.5 },
];

sounds.forEach(({ filename, duration, freq, amp }) => {
  const wav = generateWav(duration, freq, amp);
  const filePath = path.join(soundsDir, filename);
  fs.writeFileSync(filePath, wav);
  console.log(`Generated: ${filename} (${wav.length} bytes)`);
});

const webSoundsDir = path.join(__dirname, "..", "apps", "web", "public", "sounds");
if (!fs.existsSync(webSoundsDir)) {
  fs.mkdirSync(webSoundsDir, { recursive: true });
}

const webSound = generateWav(1.0, 1000, 0.4);
fs.writeFileSync(path.join(webSoundsDir, "notification.wav"), webSound);
console.log(`Generated: web notification.wav (${webSound.length} bytes)`);

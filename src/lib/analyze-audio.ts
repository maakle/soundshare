const BARS = 800;

/** Read a file's length and waveform in the browser, before uploading it. */
export async function analyzeAudio(file: File) {
  // Decoding at 8 kHz keeps long WAVs from using gigabytes of memory, and is
  // plenty for drawing bars.
  const context = new OfflineAudioContext(1, 1, 8000);
  const audio = await context.decodeAudioData(await file.arrayBuffer());

  const channels = Array.from({ length: audio.numberOfChannels }, (_, index) =>
    audio.getChannelData(index),
  );
  const samplesPerBar = audio.length / BARS;
  const levels = Array.from({ length: BARS }, (_, bar) => {
    // Loudness rather than peaks: mastered tracks peak at the ceiling
    // throughout, which would draw as one solid block.
    let sum = 0;
    const start = Math.floor(bar * samplesPerBar);
    const end = Math.floor((bar + 1) * samplesPerBar);
    for (let i = start; i < end; i++) {
      for (const channel of channels) sum += channel[i] ** 2;
    }
    return Math.sqrt(sum / (Math.max(1, end - start) * channels.length));
  });

  const loudest = Math.max(...levels) || 1;
  return {
    durationMs: Math.round(audio.duration * 1000),
    peaks: levels.map((level) => Math.round((level / loudest) * 100)),
  };
}

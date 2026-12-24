/** All sound is synthesised here, and nothing exists until the visitor turns it on. */
let ctx: AudioContext | null = null;
let master: GainNode;
let noise: AudioBuffer;
let bed: { hum: GainNode; pitch: AudioParam[]; rain: GainNode; wind: GainNode; hiss: GainNode } | null = null;
let on = false;
let last = 0;
const listeners = new Set<() => void>();

function build() {
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  const gain = () => {
    const g = ctx!.createGain();
    g.gain.value = 0;
    g.connect(master);
    return g;
  };
  const layer = (type: BiquadFilterType, frequency: number, q: number) => {
    const g = gain();
    const f = ctx!.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = q;
    const s = ctx!.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    s.connect(f).connect(g);
    s.start(0, Math.random() * 2);
    return g;
  };

  // Four motors, never quite in tune
  const hum = gain();
  const soft = ctx.createBiquadFilter();
  soft.type = "lowpass";
  soft.frequency.value = 900;
  soft.connect(hum);
  const pitch = [1, 1.013, 1.5, 2.02].map((k) => {
    const o = ctx!.createOscillator();
    o.type = "sawtooth";
    o.frequency.value = 95 * k;
    const g = ctx!.createGain();
    g.gain.value = 0.25;
    o.connect(g).connect(soft);
    o.start();
    return o.frequency;
  });
  bed = { hum, pitch, rain: layer("highpass", 2600, 0.4), wind: layer("bandpass", 420, 0.6), hiss: layer("bandpass", 3200, 0.3) };
  document.addEventListener("visibilitychange", () => (document.hidden || !on ? ctx!.suspend() : ctx!.resume()));
}

/** A short burst of filtered noise. */
function burst(from: number, to: number, seconds: number, volume: number) {
  if (!ctx || !on) return;
  const t = ctx.currentTime;
  const s = ctx.createBufferSource();
  s.buffer = noise;
  const f = ctx.createBiquadFilter();
  f.type = "bandpass";
  f.Q.value = 0.9;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + seconds);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + seconds * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  s.connect(f).connect(g).connect(master);
  s.start(t, Math.random());
  s.stop(t + seconds);
}
function tone(from: number, to: number, seconds: number, volume: number, type: OscillatorType = "sine", delay = 0) {
  if (!ctx || !on) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + seconds);
  const g = ctx.createGain();
  g.gain.setValueAtTime(volume, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + seconds);
}

export const sound = {
  subscribe(f: () => void) {
    listeners.add(f);
    return () => void listeners.delete(f);
  },
  isOn: () => on,
  toggle() {
    on = !on;
    if (on && !ctx) build();
    if (ctx) {
      if (on) void ctx.resume();
      master.gain.setTargetAtTime(on ? 0.55 : 0, ctx.currentTime, 0.12);
      if (!on) setTimeout(() => !on && ctx!.suspend(), 700);
    }
    listeners.forEach((f) => f());
  },
  /** Called every frame with what the camera is doing. */
  scene(speed: number, hover: number, signal: number, high: number) {
    if (!ctx || !bed || !on) return;
    const t = ctx.currentTime;
    if (t - last < 0.05) return;
    last = t;
    const fly = Math.min(speed / 40, 1.4);
    bed.hum.gain.setTargetAtTime(hover * 0.05 + fly * 0.13, t, 0.2);
    [1, 1.013, 1.5, 2.02].forEach((k, i) => bed!.pitch[i].setTargetAtTime((92 + fly * 70) * k, t, 0.25));
    bed.rain.gain.setTargetAtTime(0.035 * (1 - high), t, 0.4);
    bed.wind.gain.setTargetAtTime(fly * 0.2 + high * 0.09, t, 0.3);
    bed.hiss.gain.setTargetAtTime(signal * 0.28, t, 0.04);
  },
  /** Inside a story the street falls quiet. */
  hush() {
    if (!ctx || !bed || !on) return;
    for (const g of [bed.hum, bed.wind, bed.hiss]) g.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
    bed.rain.gain.setTargetAtTime(0.012, ctx.currentTime, 0.4);
  },
  whoosh: () => burst(300, 2400, 0.8, 0.5),
  stamp() {
    tone(150, 42, 0.22, 0.9);
    burst(900, 200, 0.09, 0.8);
  },
  gate(hit: boolean) {
    if (hit) {
      tone(660, 660, 0.18, 0.22, "triangle");
      tone(990, 990, 0.3, 0.22, "triangle", 0.07);
    } else tone(190, 110, 0.25, 0.2, "triangle");
  },
};

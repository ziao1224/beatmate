/* 拍档 · 节拍器与吉他调音 — single-page app (vanilla JS, no deps) */
(function () {
  'use strict';

  /* ================= helpers ================= */
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const clampInt = (v, lo, hi, def) => { v = Math.round(+v); if (!isFinite(v)) return def; return Math.max(lo, Math.min(hi, v)); };
  const bridge = (typeof window.AndroidBridge !== 'undefined' && window.AndroidBridge) ? window.AndroidBridge : null;
  const store = {
    KEY: 'bm_v1',
    load() { try { return JSON.parse(localStorage.getItem(this.KEY) || '{}') || {}; } catch (e) { return {}; } },
    save(o) { try { localStorage.setItem(this.KEY, JSON.stringify(o)); } catch (e) { } }
  };

  /* ================= constants ================= */
  const TEMPOS = [
    [40, '广板', 'Largo'],
    [60, '小广板', 'Larghetto'],
    [66, '慢板', 'Adagio'],
    [76, '行板', 'Andante'],
    [108, '中板', 'Moderato'],
    [120, '快板', 'Allegro'],
    [168, '活泼', 'Vivace'],
    [200, '急板', 'Presto']
  ];
  const BEATS_OPTS = [
    { v: 4, label: '4/4' }, { v: 3, label: '3/4' }, { v: 2, label: '2/4' },
    { v: 6, label: '6/8' }, { v: 5, label: '5/4' }, { v: 7, label: '7/8' }
  ];
  const SUBDIV_OPTS = [
    { v: 1, label: '四分' }, { v: 2, label: '八分' }, { v: 3, label: '三连音' }, { v: 4, label: '十六分' }
  ];
  const SOUND_OPTS = [
    { v: 'beep', label: '电子' }, { v: 'wood', label: '木鱼' }, { v: 'drum', label: '鼓点' },
    { v: 'bell', label: '铃铛' }, { v: 'mech', label: '机械' },
    { v: 'cowbell', label: '牛铃' }, { v: 'clap', label: '拍手' }, { v: 'shaker', label: '沙锤' },
    { v: 'sticks', label: '鼓棒' }, { v: 'marimba', label: '木琴' }, { v: 'triangle', label: '三角铁' }
  ];
  const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const NOTE_IDX = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  const QUAL = {
    '': { int: [0, 7, 12, 16, 19], oct: 3 },
    'm': { int: [0, 7, 12, 15, 19], oct: 3 },
    '5': { int: [0, 7, 12, 19], oct: 2 },
    '7': { int: [0, 7, 10, 12, 16], oct: 3 },
    'm7': { int: [0, 7, 10, 12, 15], oct: 3 },
    'maj7': { int: [0, 7, 11, 12, 16], oct: 3 }
  };

  /* 吉他调弦表：strings 为 A4=440 下的空弦频率（从 6 弦到 1 弦） */
  const TUNINGS = {
    acoustic: [
      { id: 'standard', name: '标准调弦', sub: 'E A D G B E', labels: ['E', 'A', 'D', 'G', 'B', 'E'], octs: [2, 2, 3, 3, 3, 4], strings: [82.41, 110.00, 146.83, 196.00, 246.94, 329.63] },
      { id: 'dropd', name: 'Drop D', sub: 'D A D G B E', labels: ['D', 'A', 'D', 'G', 'B', 'E'], octs: [2, 2, 3, 3, 3, 4], strings: [73.42, 110.00, 146.83, 196.00, 246.94, 329.63] },
      { id: 'dadgad', name: 'DADGAD', sub: 'D A D G A D', labels: ['D', 'A', 'D', 'G', 'A', 'D'], octs: [2, 2, 3, 3, 3, 4], strings: [73.42, 110.00, 146.83, 196.00, 220.00, 293.66] },
      { id: 'openg', name: 'Open G', sub: 'D G D G B D', labels: ['D', 'G', 'D', 'G', 'B', 'D'], octs: [2, 2, 3, 3, 3, 4], strings: [73.42, 98.00, 146.83, 196.00, 246.94, 293.66] },
      { id: 'half', name: '降半音', sub: 'E♭ A♭ D♭ G♭ B♭ E♭', labels: ['E♭', 'A♭', 'D♭', 'G♭', 'B♭', 'E♭'], octs: [2, 2, 3, 3, 3, 4], strings: [77.78, 103.83, 138.59, 185.00, 233.08, 311.13] }
    ],
    electric: [
      { id: 'standard', name: '标准调弦', sub: 'E A D G B E', labels: ['E', 'A', 'D', 'G', 'B', 'E'], octs: [2, 2, 3, 3, 3, 4], strings: [82.41, 110.00, 146.83, 196.00, 246.94, 329.63] },
      { id: 'dropd', name: 'Drop D', sub: 'D A D G B E', labels: ['D', 'A', 'D', 'G', 'B', 'E'], octs: [2, 2, 3, 3, 3, 4], strings: [73.42, 110.00, 146.83, 196.00, 246.94, 329.63] },
      { id: 'half', name: '降半音', sub: 'E♭ A♭ D♭ G♭ B♭ E♭', labels: ['E♭', 'A♭', 'D♭', 'G♭', 'B♭', 'E♭'], octs: [2, 2, 3, 3, 3, 4], strings: [77.78, 103.83, 138.59, 185.00, 233.08, 311.13] },
      { id: 'dropc', name: 'Drop C', sub: 'C G C F A D', labels: ['C', 'G', 'C', 'F', 'A', 'D'], octs: [2, 2, 3, 3, 3, 4], strings: [65.41, 98.00, 130.81, 174.61, 220.00, 293.66] },
      { id: 'fullstep', name: '全降 D', sub: 'D G C F A D', labels: ['D', 'G', 'C', 'F', 'A', 'D'], octs: [2, 2, 3, 3, 3, 4], strings: [73.42, 98.00, 130.81, 174.61, 220.00, 293.66] },
      { id: 'openg', name: 'Open G', sub: 'D G D G B D', labels: ['D', 'G', 'D', 'G', 'B', 'D'], octs: [2, 2, 3, 3, 3, 4], strings: [73.42, 98.00, 146.83, 196.00, 246.94, 293.66] }
    ]
  };

  const TRACKS = {
    kick: { label: '底鼓', color: '#58CC02' },
    snare: { label: '军鼓', color: '#1CB0F6' },
    hat: { label: '踩镲', color: '#FFC800' },
    openhat: { label: '开镲', color: '#FF9600' },
    clap: { label: '拍手', color: '#CE82FF' },
    shaker: { label: '沙锤', color: '#00CD9C' },
    rim: { label: '边击', color: '#FF86D0' },
    tom: { label: '通鼓', color: '#FF4B4B' }
  };

  /* 13 种风格律动。每轨为 16 步（4/4）或 12 步（3/4）字符串：
     x = 重音/正常，X = 强重音，o = 轻音，D/U = 重扫（下/上），d/u = 轻扫，. = 休止 */
  const STYLES = [
    {
      id: 'pop', name: '流行', en: 'Pop', emoji: '🎤', bpm: 96, beats: 4,
      desc: 'C–G–Am–F 四和弦，稳稳的八分扫弦',
      drums: { kick: 'x.......x.x.....', snare: '....x.......x...', hat: 'x.o.x.o.x.o.x.o.' },
      chords: ['C', 'G', 'Am', 'F'], strum: 'D...D.u.D...D.u.'
    },
    {
      id: 'rock', name: '摇滚', en: 'Rock', emoji: '🎸', bpm: 120, beats: 4,
      desc: 'E5–G5–A5 强力和弦，八分下扫',
      drums: { kick: 'x.......x.x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', openhat: '..............x.' },
      chords: ['E5', 'G5', 'A5', 'E5'], strum: 'D.D.D.D.D.D.D.D.'
    },
    {
      id: 'folk', name: '民谣', en: 'Folk', emoji: '🪕', bpm: 100, beats: 4,
      desc: 'G–D–Em–C，经典「下 下上」扫弦',
      drums: { kick: 'x.......x.......', snare: '....x.......x...', hat: 'x.o.x.o.x.o.x.o.', shaker: 'o.o.o.o.o.o.o.o.' },
      chords: ['G', 'D', 'Em', 'C'], strum: 'D...D.u.D...D.u.'
    },
    {
      id: 'punk', name: '朋克', en: 'Punk', emoji: '⚡', bpm: 170, beats: 4,
      desc: 'A5–D5–E5，170 BPM 的冲劲',
      drums: { kick: 'x.......x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
      chords: ['A5', 'D5', 'E5', 'A5'], strum: 'D.D.D.D.D.D.D.D.'
    },
    {
      id: 'blues', name: '蓝调', en: 'Blues', emoji: '🎷', bpm: 90, beats: 4, swing: 0.66,
      desc: 'E7–A7–E7–B7，摇摆 shuffle',
      drums: { kick: 'x.......x.......', snare: '....x.......x...', hat: 'x.o.x.o.x.o.x.o.' },
      chords: ['E7', 'A7', 'E7', 'B7'], strum: 'D.U.D.U.D.U.D.U.'
    },
    {
      id: 'jazz', name: '爵士', en: 'Jazz', emoji: '🎺', bpm: 112, beats: 4, swing: 0.66,
      desc: 'Cmaj7–Am7–Dm7–G7，swing 七和弦',
      drums: { hat: 'x.....x.x.....x.', rim: '....x.......x...', kick: 'o.......o.......', snare: '..........o.....' },
      chords: ['Cmaj7', 'Am7', 'Dm7', 'G7'], strum: '....d.......d...'
    },
    {
      id: 'waltz', name: '华尔兹', en: 'Waltz', emoji: '💃', bpm: 96, beats: 3,
      desc: 'C–Am–F–G，蓬-嚓-嚓三步',
      drums: { kick: 'x...........', snare: '....x...x...', hat: 'x.x.x.x.x.x.' },
      chords: ['C', 'Am', 'F', 'G'], strum: 'D...d...d...'
    },
    {
      id: 'latin', name: '拉丁', en: 'Latin', emoji: '🌴', bpm: 108, beats: 4,
      desc: 'Am7–D7 波萨诺瓦，十六分沙锤',
      drums: { kick: 'x.....x.x.....x.', rim: 'x..x..x...x.x...', shaker: 'xoxoxoxoxoxoxoxo' },
      chords: ['Am7', 'D7', 'Am7', 'D7'], strum: 'D...D.u.D...D.u.'
    },
    {
      id: 'funk', name: '放克', en: 'Funk', emoji: '🕺', bpm: 104, beats: 4,
      desc: 'Em7–A7，十六分踩镲与切分',
      drums: { kick: 'x..x....x.x.....', snare: '....x..o....x..o', hat: 'xoxoxoxoxoxoxoxo', clap: '............x...' },
      chords: ['Em7', 'A7', 'Em7', 'A7'], strum: '..d...d...d...d.'
    },
    {
      id: 'metal', name: '金属', en: 'Metal', emoji: '🤘', bpm: 140, beats: 4,
      desc: 'E5–C5–G5–D5，金属八分律动',
      drums: { kick: 'x.x.x.x.x.x.x.x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
      chords: ['E5', 'C5', 'G5', 'D5'], strum: 'D.D.D.D.D.D.D.D.'
    },
    {
      id: 'reggae', name: '雷鬼', en: 'Reggae', emoji: '🇯🇲', bpm: 80, beats: 4,
      desc: 'Dm–G 反拍切音，one-drop',
      drums: { kick: '........x.......', snare: '........x.......', hat: 'o.x.o.x.o.x.o.x.', rim: '..x...x...x...x.' },
      chords: ['Dm', 'G', 'Dm', 'G'], strum: '..U...U...U...U.'
    },
    {
      id: 'country', name: '乡村', en: 'Country', emoji: '🤠', bpm: 110, beats: 4,
      desc: 'G–C–G–D，乡村八分扫弦',
      drums: { kick: 'x.......x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', shaker: 'o.o.o.o.o.o.o.o.' },
      chords: ['G', 'C', 'G', 'D'], strum: 'D.Du.uDuD.Du.uDu'
    },
    {
      id: 'edm', name: '电子', en: 'EDM', emoji: '🎛️', bpm: 128, beats: 4,
      desc: '四踩底鼓 + 反拍开镲，舞曲律动',
      drums: { kick: 'x...x...x...x...', clap: '....x.......x...', openhat: '..x...x...x...x.', hat: 'o.o.o.o.o.o.o.o.' },
      chords: null, strum: null
    }
  ];

  /* ================= audio core ================= */
  let actx = null, master = null, noiseBuf = null;

  function volGain(v) { return Math.pow(Math.max(0, Math.min(100, v)) / 100, 1.5); }

  function ensureAudio() {
    if (actx) {
      if (actx.state === 'suspended') { try { actx.resume(); } catch (e) { } }
      return actx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    actx = new AC();
    master = actx.createGain();
    master.gain.value = volGain(S.volume);
    let out = master;
    if (actx.createDynamicsCompressor) {
      const comp = actx.createDynamicsCompressor();
      comp.threshold.value = -12; comp.knee.value = 24; comp.ratio.value = 4;
      comp.attack.value = 0.003; comp.release.value = 0.14;
      master.connect(comp);
      out = comp;
    }
    out.connect(actx.destination);
    const len = Math.floor(actx.sampleRate * 0.5);
    noiseBuf = actx.createBuffer(1, len, actx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return actx;
  }

  function env(param, t, a, peak, dec) {
    param.setValueAtTime(0.0001, t);
    param.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    param.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }

  function tone(t, wave, f0, f1, peak, dec, attack) {
    const o = actx.createOscillator();
    o.type = wave;
    o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dec);
    const g = actx.createGain();
    env(g.gain, t, attack || 0.002, peak, dec);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dec + (attack || 0.002) + 0.06);
    return o;
  }

  function noiseBurst(t, type, freq, q, peak, dec, attack) {
    const src = actx.createBufferSource(); src.buffer = noiseBuf;
    const f = actx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = actx.createGain();
    env(g.gain, t, attack || 0.001, peak, dec);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t); src.stop(t + dec + (attack || 0.001) + 0.06);
  }

  /* 节拍器音色：accent（首拍）/ normal（普通拍）/ sub（细分拍） */
  const CLICKS = {
    beep(t, type) {
      const f = type === 'accent' ? 1568 : type === 'normal' ? 988 : 740;
      tone(t, 'sine', f, f, type === 'sub' ? 0.15 : 0.4, type === 'sub' ? 0.035 : 0.06);
    },
    wood(t, type) {
      const f = type === 'accent' ? 1480 : type === 'normal' ? 1180 : 900;
      tone(t, 'triangle', f, f * 0.72, type === 'sub' ? 0.15 : 0.46, type === 'sub' ? 0.025 : 0.045);
      noiseBurst(t, 'bandpass', 2600, 2.5, type === 'sub' ? 0.05 : 0.14, 0.02);
    },
    drum(t, type) {
      if (type === 'accent') { tone(t, 'sine', 165, 46, 0.78, 0.13); noiseBurst(t, 'highpass', 3000, 0.7, 0.08, 0.02); }
      else if (type === 'normal') { tone(t, 'sine', 190, 150, 0.28, 0.06); noiseBurst(t, 'highpass', 1400, 0.7, 0.3, 0.09); }
      else { tone(t, 'triangle', 1800, 1800, 0.14, 0.02); }
    },
    bell(t, type) {
      const f = type === 'accent' ? 1568 : type === 'normal' ? 1319 : 1047;
      tone(t, 'sine', f, f, type === 'sub' ? 0.13 : 0.32, type === 'sub' ? 0.08 : 0.42);
      if (type !== 'sub') tone(t, 'sine', f * 2, f * 2, 0.09, 0.18);
    },
    mech(t, type) {
      if (type === 'accent') { tone(t, 'sine', 210, 150, 0.28, 0.03); noiseBurst(t, 'bandpass', 2600, 1.4, 0.4, 0.018); }
      else if (type === 'normal') noiseBurst(t, 'bandpass', 3200, 1.4, 0.44, 0.016);
      else noiseBurst(t, 'bandpass', 3800, 1.6, 0.15, 0.012);
    },
    cowbell(t, type) {
      const f1 = type === 'accent' ? 560 : type === 'normal' ? 540 : 470;
      const f2 = f1 * 1.48;
      const peak = type === 'sub' ? 0.12 : type === 'accent' ? 0.3 : 0.24;
      const dec = type === 'sub' ? 0.035 : type === 'accent' ? 0.11 : 0.075;
      [f1, f2].forEach(f => {
        const o = actx.createOscillator(); o.type = 'square'; o.frequency.value = f;
        const bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 1.1;
        const g = actx.createGain(); env(g.gain, t, 0.002, peak * 0.55, dec);
        o.connect(bp); bp.connect(g); g.connect(master);
        o.start(t); o.stop(t + dec + 0.08);
      });
    },
    clap(t, type) {
      const n = type === 'sub' ? 1 : (type === 'accent' ? 4 : 3);
      const peak = type === 'sub' ? 0.12 : type === 'accent' ? 0.34 : 0.27;
      for (let i = 0; i < n; i++) {
        const last = i === n - 1;
        noiseBurst(t + i * 0.012, 'bandpass', 1250, 1.1, peak, last ? (type === 'accent' ? 0.12 : 0.08) : 0.014);
      }
      if (type === 'accent') tone(t, 'sine', 200, 170, 0.12, 0.05);
    },
    shaker(t, type) {
      const peak = type === 'sub' ? 0.07 : type === 'accent' ? 0.22 : 0.16;
      const dec = type === 'sub' ? 0.03 : type === 'accent' ? 0.07 : 0.05;
      noiseBurst(t, 'highpass', 6200, 1.0, peak, dec, 0.008);
    },
    triangle(t, type) {
      const f = type === 'accent' ? 2960 : type === 'normal' ? 2637 : 1976;
      const peak = type === 'sub' ? 0.1 : type === 'accent' ? 0.26 : 0.22;
      const dec = type === 'sub' ? 0.12 : type === 'accent' ? 0.55 : 0.4;
      tone(t, 'sine', f, f, peak, dec);
      tone(t, 'sine', f * 1.47, f * 1.47, peak * 0.3, dec * 0.6);
      noiseBurst(t, 'highpass', 7000, 1, type === 'sub' ? 0.02 : 0.05, 0.02);
    },
    sticks(t, type) {
      const f = type === 'accent' ? 1900 : type === 'normal' ? 1650 : 1250;
      const peak = type === 'sub' ? 0.12 : type === 'accent' ? 0.3 : 0.24;
      tone(t, 'triangle', f, f * 0.92, peak, type === 'sub' ? 0.012 : 0.02);
      noiseBurst(t, 'bandpass', f * 1.4, 2.2, peak * 0.65, type === 'sub' ? 0.01 : 0.015);
      if (type === 'accent') tone(t, 'sine', 420, 360, 0.14, 0.04);
    },
    marimba(t, type) {
      const f = type === 'accent' ? 1047 : type === 'normal' ? 880 : 660;
      const peak = type === 'sub' ? 0.13 : type === 'accent' ? 0.36 : 0.3;
      const dec = type === 'sub' ? 0.05 : type === 'accent' ? 0.12 : 0.09;
      tone(t, 'sine', f, f, peak, dec);
      tone(t, 'sine', f * 4, f * 4, peak * 0.22, dec * 0.25);
      if (type === 'accent') tone(t, 'sine', f * 2, f * 2, peak * 0.3, dec * 0.5);
    }
  };

  /* 伴奏鼓组（v 为力度 0..1） */
  const KIT = {
    kick(t, v) { tone(t, 'sine', 150, 46, 0.74 * v, 0.14); },
    snare(t, v) { noiseBurst(t, 'highpass', 1500, 0.7, 0.34 * v, 0.1); tone(t, 'triangle', 195, 160, 0.2 * v, 0.06); },
    hat(t, v) { noiseBurst(t, 'highpass', 7800, 0.8, 0.2 * v, 0.028); },
    openhat(t, v) { noiseBurst(t, 'highpass', 7200, 0.8, 0.18 * v, 0.16); },
    clap(t, v) {
      for (let i = 0; i < 3; i++) noiseBurst(t + i * 0.011, 'bandpass', 1300, 0.9, 0.24 * v, i === 2 ? 0.09 : 0.018);
    },
    shaker(t, v) { noiseBurst(t, 'highpass', 5200, 1.2, 0.11 * v, 0.045); },
    rim(t, v) { tone(t, 'triangle', 1750, 1650, 0.24 * v, 0.022); noiseBurst(t, 'bandpass', 2200, 2, 0.11 * v, 0.015); },
    tom(t, v) { tone(t, 'sine', 220, 110, 0.56 * v, 0.13); }
  };

  /* ---- Karplus-Strong 拨弦合成（扫弦用） ---- */
  function ksPluck(freq, dur) {
    const sr = actx.sampleRate;
    const N = Math.max(2, Math.round(sr / freq));
    const ring = new Float32Array(N);
    let lp = 0;
    for (let i = 0; i < N; i++) { const w = Math.random() * 2 - 1; lp += 0.5 * (w - lp); ring[i] = lp; }
    let mx = 1e-6;
    for (let i = 0; i < N; i++) mx = Math.max(mx, Math.abs(ring[i]));
    for (let i = 0; i < N; i++) ring[i] /= mx;
    const n = Math.max(1, Math.floor(sr * dur));
    const buf = actx.createBuffer(1, n, sr);
    const out = buf.getChannelData(0);
    const decay = Math.exp(-4.6 / (sr * dur));
    let idx = 0;
    for (let i = 0; i < n; i++) {
      const cur = ring[idx];
      const nxt = ring[(idx + 1) % N];
      out[i] = cur;
      ring[idx] = (cur + nxt) * 0.5 * decay;
      idx++; if (idx >= N) idx = 0;
    }
    const fade = Math.min(n, Math.floor(sr * 0.04));
    for (let i = 0; i < fade; i++) out[n - 1 - i] *= i / fade;
    return buf;
  }

  function chordFreqs(name) {
    const m = /^([A-G][#b]?)(.*)$/.exec(name || '');
    if (!m) return [];
    const root = NOTE_IDX[m[1]];
    const q = QUAL[m[2]] || QUAL[''];
    if (root == null) return [];
    const base = 12 * (q.oct + 1) + root;
    return q.int.map(iv => 440 * Math.pow(2, (base + iv - 69) / 12) * (S.a4 / 440));
  }

  const PLUCK_DUR = 1.15;
  let pluckCache = {};
  function chordBuffers(styleId, chord) {
    const key = styleId + '|' + chord;
    let arr = pluckCache[key];
    if (!arr) {
      arr = chordFreqs(chord).map(f => ksPluck(f, PLUCK_DUR));
      pluckCache[key] = arr;
    }
    return arr;
  }
  function warmStyle(st) {
    if (!actx || !st.chords || !st.strum) return;
    for (const ch of st.chords) chordBuffers(st.id, ch);
  }
  function strum(styleId, chord, ch, t) {
    const bufs = chordBuffers(styleId, chord);
    if (!bufs.length) return;
    const down = ch === 'D' || ch === 'd';
    const soft = ch === 'd' || ch === 'u';
    const base = down ? (soft ? 0.13 : 0.2) : (soft ? 0.09 : 0.14);
    const step = down ? 0.017 : 0.012;
    const order = down ? bufs : bufs.slice().reverse();
    for (let i = 0; i < order.length; i++) {
      const src = actx.createBufferSource();
      src.buffer = order[i];
      const g = actx.createGain();
      g.gain.value = base * (0.8 + Math.random() * 0.35);
      src.connect(g); g.connect(master);
      src.start(t + i * step);
    }
  }

  /* ================= state ================= */
  const DEFAULTS = {
    bpm: 120, beats: 4, subdiv: 1, sound: 'beep', accent: true,
    volume: 80, vibrate: false, speedUp: false,
    inst: 'acoustic', tuning: { acoustic: 'standard', electric: 'standard' }, a4: 440,
    gStyle: 'pop', gBpm: 96, gDrums: true, gChords: true, gClick: false,
    tab: 'metro'
  };

  function loadState() {
    const raw = store.load();
    const s = Object.assign({}, DEFAULTS, raw);
    s.tuning = Object.assign({}, DEFAULTS.tuning, raw.tuning || {});
    s.bpm = clampInt(s.bpm, 40, 240, 120);
    s.beats = [2, 3, 4, 5, 6, 7].indexOf(+s.beats) >= 0 ? +s.beats : 4;
    s.subdiv = [1, 2, 3, 4].indexOf(+s.subdiv) >= 0 ? +s.subdiv : 1;
    if (!CLICKS[s.sound]) s.sound = 'beep';
    s.volume = clampInt(s.volume, 0, 100, 80);
    s.a4 = [432, 440, 442].indexOf(+s.a4) >= 0 ? +s.a4 : 440;
    s.gBpm = clampInt(s.gBpm, 50, 200, 96);
    if (!STYLES.some(x => x.id === s.gStyle)) s.gStyle = 'pop';
    if (!TUNINGS[s.inst]) s.inst = 'acoustic';
    if (!TUNINGS[s.inst].some(t => t.id === s.tuning[s.inst])) s.tuning[s.inst] = 'standard';
    if (['metro', 'tuner', 'groove'].indexOf(s.tab) < 0) s.tab = 'metro';
    s.accent = !!s.accent; s.vibrate = !!s.vibrate; s.speedUp = !!s.speedUp;
    s.gDrums = !!s.gDrums; s.gChords = !!s.gChords; s.gClick = !!s.gClick;
    return s;
  }
  const S = loadState();
  function persist() { store.save(S); }

  /* ================= bridge / ui helpers ================= */
  function keepAwake(on) {
    if (bridge && typeof bridge.keepScreenOn === 'function') { try { bridge.keepScreenOn(!!on); } catch (e) { } }
  }
  function syncAwake() { keepAwake(M.on || G.on || T.on); }
  function vibrate(ms) {
    try {
      if (bridge && typeof bridge.vibrate === 'function') bridge.vibrate(ms);
      else if (navigator.vibrate) navigator.vibrate(ms);
    } catch (e) { }
  }
  let toastT = 0;
  function toast(msg) {
    const el = $('#toast'); if (!el) return;
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 1900);
  }
  function uiAt(t, fn) {
    const ms = Math.max(0, (t - actx.currentTime) * 1000);
    setTimeout(fn, ms);
  }
  function paintSlider(el, min, max) {
    const p = (el.value - min) / (max - min) * 100;
    el.style.setProperty('--p', p.toFixed(1) + '%');
  }
  function tempoName(b) {
    let t = TEMPOS[0];
    for (const x of TEMPOS) if (b >= x[0]) t = x;
    return t[1] + ' · ' + t[2];
  }
  function bindStepBtn(el, fn) {
    let holdT = 0, repT = 0, repeated = false;
    el.addEventListener('pointerdown', () => {
      repeated = false;
      holdT = setTimeout(() => { repeated = true; fn(); repT = setInterval(fn, 55); }, 420);
    });
    const stop = () => { clearTimeout(holdT); clearInterval(repT); };
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => el.addEventListener(ev, stop));
    el.addEventListener('click', () => { if (!repeated) fn(); });
  }

  /* ================= metronome ================= */
  const M = { on: false, timer: 0, step: 0, bar: 0, next: 0 };
  let beatDotEls = [], subDotEls = [];

  function setBpm(v) {
    v = clampInt(v, 40, 240, 120);
    S.bpm = v; persist();
    $('#bpmNum').textContent = String(v);
    $('#bpmName').textContent = tempoName(v);
    const sl = $('#bpmSlider'); sl.value = String(v); paintSlider(sl, 40, 240);
  }

  function renderBeatDots() {
    const el = $('#beatDots'); el.innerHTML = ''; beatDotEls = [];
    el.classList.toggle('dense', S.beats >= 5);
    for (let i = 0; i < S.beats; i++) {
      const d = document.createElement('div');
      d.className = 'beat' + (i === 0 && S.accent ? ' acc' : '');
      d.textContent = String(i + 1);
      el.appendChild(d); beatDotEls.push(d);
    }
    const sd = $('#subDots'); sd.innerHTML = ''; subDotEls = [];
    const n = S.beats * S.subdiv;
    for (let i = 0; i < n; i++) {
      const d = document.createElement('i');
      d.className = 'sd' + (i % S.subdiv === 0 ? ' bd' : '');
      sd.appendChild(d); subDotEls.push(d);
    }
  }

  function renderChipRow(sel, items, cur, onPick) {
    const box = $(sel); box.innerHTML = '';
    items.forEach(it => {
      const b = document.createElement('button');
      b.className = 'chip' + (it.v === cur ? ' on' : '');
      b.textContent = it.label;
      b.dataset.v = String(it.v);
      b.addEventListener('click', () => onPick(it.v));
      box.appendChild(b);
    });
  }
  function renderMetroChips() {
    renderChipRow('#beatsChips', BEATS_OPTS, S.beats, v => {
      S.beats = v; if (M.on) { M.step = 0; M.bar = 0; } persist(); renderBeatDots(); renderMetroChips();
    });
    renderChipRow('#subdivChips', SUBDIV_OPTS, S.subdiv, v => {
      S.subdiv = v; if (M.on) { M.step = 0; M.bar = 0; } persist(); renderBeatDots(); renderMetroChips();
    });
    renderChipRow('#soundChips', SOUND_OPTS, S.sound, v => {
      S.sound = v; persist(); renderMetroChips();
      if (ensureAudio()) { try { CLICKS[S.sound](actx.currentTime + 0.02, 'normal'); } catch (e) { } }
    });
  }

  function setMetroBtn(on) {
    const b = $('#metroToggle');
    b.classList.toggle('stop', on);
    $('#metroToggleTxt').textContent = on ? '停止' : '开始';
    $('#metroIcon').setAttribute('href', on ? '#i-stop' : '#i-play');
    $('#view-metro').classList.toggle('running', on);
    $('#speedHint').hidden = !(on && S.speedUp);
  }

  function metroFlash(beatIdx, subIdx) {
    if (subIdx === 0) {
      beatDotEls.forEach((d, i) => {
        if (i === beatIdx) {
          if (!d.classList.contains('on')) { d.classList.remove('on'); void d.offsetWidth; d.classList.add('on'); }
        } else d.classList.remove('on');
      });
    }
    const active = beatIdx * S.subdiv + subIdx;
    subDotEls.forEach((d, i) => d.classList.toggle('on', i === active));
  }

  function metroTick() {
    const spb = S.beats * S.subdiv;
    while (M.next < actx.currentTime + 0.12) {
      const step = M.step;
      const subIdx = step % S.subdiv;
      const beatIdx = Math.floor(step / S.subdiv) % S.beats;
      const type = subIdx === 0 ? ((beatIdx === 0 && S.accent) ? 'accent' : 'normal') : 'sub';
      const t = M.next;
      const fn = CLICKS[S.sound] || CLICKS.beep;
      fn(t, type);
      uiAt(t, () => { if (M.on) metroFlash(beatIdx, subIdx); });
      if (subIdx === 0 && S.vibrate) uiAt(t, () => { if (M.on) vibrate(type === 'accent' ? 26 : 12); });
      M.next += 60 / S.bpm / S.subdiv;
      M.step++;
      if (M.step % spb === 0) {
        M.bar++;
        if (S.speedUp && M.bar % 4 === 0 && S.bpm < 240) setBpm(Math.min(240, S.bpm + 5));
      }
    }
  }

  function startMetro() {
    if (!ensureAudio()) { toast('此设备不支持音频'); return; }
    if (G.on) stopGroove();
    if (T.on) tunerStop();
    if (actx.state === 'suspended') { try { actx.resume(); } catch (e) { } }
    M.on = true; M.step = 0; M.bar = 0; M.next = actx.currentTime + 0.08;
    clearInterval(M.timer);
    M.timer = setInterval(metroTick, 25);
    metroTick();
    setMetroBtn(true);
    syncAwake();
  }

  function stopMetro() {
    M.on = false; clearInterval(M.timer);
    beatDotEls.forEach(d => d.classList.remove('on'));
    subDotEls.forEach(d => d.classList.remove('on'));
    setMetroBtn(false);
    syncAwake();
  }

  /* tap tempo */
  let taps = [], tapHintT = 0;
  function tapTempo() {
    const now = performance.now();
    if (taps.length && now - taps[taps.length - 1] > 2000) taps = [];
    taps.push(now);
    if (taps.length > 6) taps.shift();
    const hint = $('#tapHint');
    if (taps.length >= 2) {
      let sum = 0;
      for (let i = 1; i < taps.length; i++) sum += taps[i] - taps[i - 1];
      const avg = sum / (taps.length - 1);
      const bpm = clampInt(60000 / avg, 40, 240, 120);
      setBpm(bpm);
      hint.hidden = false;
      hint.textContent = '已测速 ' + bpm + ' BPM · 继续轻点保持节奏';
    } else {
      hint.hidden = false;
      hint.textContent = '跟着节奏继续轻点…';
    }
    clearTimeout(tapHintT);
    tapHintT = setTimeout(() => { hint.hidden = true; taps = []; }, 3000);
  }

  /* ================= tuner ================= */
  const T = { on: false, stream: null, src: null, an: null, buf: null, raf: 0, hist: [], last: 0, wasIn: false, lastGood: 0 };
  const YIN_W = 1024;
  const yinDiff = new Float32Array(YIN_W + 1);
  const yinCmnd = new Float32Array(YIN_W + 1);

  function yinDetect(x, sr) {
    const W = YIN_W;
    const tauMax = Math.min(W - 1, Math.floor(sr / 55));
    const diff = yinDiff, cmnd = yinCmnd;
    for (let tau = 1; tau <= tauMax; tau++) {
      let sum = 0;
      for (let j = 0; j < W; j++) { const d = x[j] - x[j + tau]; sum += d * d; }
      diff[tau] = sum;
    }
    let running = 0; cmnd[0] = 1;
    for (let tau = 1; tau <= tauMax; tau++) {
      running += diff[tau];
      cmnd[tau] = diff[tau] * tau / (running || 1e-9);
    }
    let tau = -1;
    for (let t = 2; t < tauMax; t++) {
      if (cmnd[t] < 0.15) {
        while (t + 1 <= tauMax && cmnd[t + 1] < cmnd[t]) t++;
        tau = t; break;
      }
    }
    if (tau < 0) {
      let best = 2;
      for (let t = 2; t <= tauMax; t++) if (cmnd[t] < cmnd[best]) best = t;
      if (cmnd[best] > 0.32) return null;
      tau = best;
    }
    let bt = tau;
    if (tau > 1 && tau < tauMax) {
      const s0 = cmnd[tau - 1], s1 = cmnd[tau], s2 = cmnd[tau + 1];
      const den = s0 - 2 * s1 + s2;
      if (Math.abs(den) > 1e-12) bt = tau + 0.5 * (s0 - s2) / den;
    }
    const freq = sr / bt;
    const conf = 1 - cmnd[tau];
    if (freq < 55 || freq > 1400 || conf < 0.45) return null;
    return { freq: freq, conf: conf };
  }

  function freqToNote(freq, ref) {
    const a4 = ref || S.a4;
    const midi = 69 + 12 * Math.log2(freq / a4);
    const nearest = Math.round(midi);
    return {
      midi: midi, nearest: nearest, cents: (midi - nearest) * 100,
      name: NOTE_NAMES[((nearest % 12) + 12) % 12],
      oct: Math.floor(nearest / 12) - 1
    };
  }

  function curTuning() {
    const list = TUNINGS[S.inst] || TUNINGS.acoustic;
    return list.find(t => t.id === S.tuning[S.inst]) || list[0];
  }

  let strEls = [];
  function renderTuner() {
    $$('#instSeg .segbtn').forEach(b => b.classList.toggle('on', b.dataset.inst === S.inst));
    const list = TUNINGS[S.inst];
    const cur = curTuning();
    const box = $('#tuneChips'); box.innerHTML = '';
    list.forEach(t => {
      const b = document.createElement('button');
      b.className = 'tchip' + (t.id === cur.id ? ' on' : '');
      const s1 = document.createElement('span'); s1.textContent = t.name;
      const s2 = document.createElement('small'); s2.textContent = t.sub;
      b.appendChild(s1); b.appendChild(s2);
      b.addEventListener('click', () => {
        S.tuning[S.inst] = t.id; persist(); renderTuner(); clearTunerDisplay();
      });
      box.appendChild(b);
    });
    const sb = $('#stringChips'); sb.innerHTML = ''; strEls = [];
    cur.strings.forEach((f, i) => {
      const b = document.createElement('button');
      b.className = 'str';
      const s1 = document.createElement('small'); s1.textContent = (6 - i) + ' 弦';
      const s2 = document.createElement('b'); s2.innerHTML = cur.labels[i] + '<sup>' + cur.octs[i] + '</sup>';
      b.appendChild(s1); b.appendChild(s2);
      b.addEventListener('click', () => playRef(f * S.a4 / 440, cur.labels[i] + cur.octs[i]));
      sb.appendChild(b); strEls.push(b);
    });
    revealInScroll(box, box.querySelector('.tchip.on'));
  }

  let refOscs = [];
  function stopRef() {
    refOscs.forEach(o => { try { o.stop(); } catch (e) { } });
    refOscs = [];
  }
  function playRef(freq, label) {
    if (!ensureAudio()) return;
    if (actx.state === 'suspended') { try { actx.resume(); } catch (e) { } }
    stopRef();
    const t = actx.currentTime + 0.03;
    const g = actx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.28, t + 0.03);
    g.gain.setValueAtTime(0.28, t + 1.9);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.5);
    g.connect(master);
    const o1 = actx.createOscillator(); o1.type = 'sine'; o1.frequency.value = freq;
    const o2 = actx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = freq * 2;
    const g2 = actx.createGain(); g2.gain.value = 0.16;
    o1.connect(g); o2.connect(g2); g2.connect(g);
    o1.start(t); o2.start(t); o1.stop(t + 2.6); o2.stop(t + 2.6);
    refOscs = [o1, o2];
    toast('参考音 ' + label + ' · ' + freq.toFixed(2) + ' Hz');
  }

  function setTStatus(txt, cls) {
    const st = $('#tStatus');
    st.textContent = txt;
    st.className = 'tstatus' + (cls ? ' ' + cls : '');
  }

  function clearTunerDisplay() {
    T.wasIn = false; T.hist.length = 0;
    const tn0 = $('.tnote'); if (tn0) tn0.classList.remove('dim');
    const nl = $('#tNote'); nl.textContent = '—'; nl.className = 'tnote-letter';
    $('#tOct').textContent = '';
    $('#tBadge').hidden = true;
    $('#tString').textContent = T.on ? '听音中… 拨响一根弦' : '点「开始调音」，拨响一根弦';
    $('#needle').setAttribute('transform', 'rotate(0 160 144)');
    $('#needleLine').setAttribute('stroke', '#4B4B4B');
    $('#needleHub').setAttribute('fill', '#4B4B4B');
    $('#tFreq').textContent = '— Hz';
    $('#tTarget').textContent = '—';
    strEls.forEach(el => el.classList.remove('cur', 'ok'));
    if (!T.on) setTStatus('未开始', '');
  }

  function tunerShow(freq) {
    const n = freqToNote(freq);
    const tu = curTuning();
    let si = 0, bestD = 1e9;
    for (let i = 0; i < tu.strings.length; i++) {
      const tf = tu.strings[i] * S.a4 / 440;
      const d = 12 * Math.log2(freq / tf);
      if (Math.abs(d) < Math.abs(bestD)) { bestD = d; si = i; }
    }
    const near = Math.abs(bestD) <= 2.0;
    const abs = Math.abs(n.cents);
    const inTune = abs <= 4;
    const cls = inTune ? 'in' : abs <= 18 ? 'warn' : 'far';
    const nl = $('#tNote');
    nl.textContent = n.name; nl.className = 'tnote-letter ' + cls;
    $('#tOct').textContent = String(n.oct);
    $('#tBadge').hidden = !inTune;
    const c = Math.max(-50, Math.min(50, n.cents));
    $('#needle').setAttribute('transform', 'rotate(' + (c / 50 * 90).toFixed(2) + ' 160 144)');
    const col = inTune ? '#58CC02' : abs <= 18 ? '#E0A800' : '#FF4B4B';
    $('#needleLine').setAttribute('stroke', col);
    $('#needleHub').setAttribute('fill', col);
    $('#tFreq').textContent = freq.toFixed(2) + ' Hz';
    if (near) {
      const tf = tu.strings[si] * S.a4 / 440;
      const lab = tu.labels[si] + tu.octs[si];
      $('#tString').textContent = '第 ' + (6 - si) + ' 弦 · 目标 ' + lab + ' · ' + tf.toFixed(2) + ' Hz';
      $('#tTarget').textContent = '目标 ' + tf.toFixed(2) + ' Hz';
    } else {
      $('#tString').textContent = '最接近第 ' + (6 - si) + ' 弦（' + tu.labels[si] + tu.octs[si] + '）';
      $('#tTarget').textContent = '—';
    }
    if (inTune) setTStatus('音准很棒 · 保持住 ✓', 'ok');
    else setTStatus((n.cents < 0 ? '偏低 ' : '偏高 ') + Math.round(abs) + ' 音分' + (n.cents < 0 ? ' · 拧紧一点' : ' · 放松一点'), 'on');
    strEls.forEach((el, i) => {
      el.classList.toggle('cur', near && i === si);
      el.classList.toggle('ok', near && i === si && inTune);
    });
    if (inTune && !T.wasIn) vibrate(18);
    T.wasIn = inTune;
    T.lastGood = performance.now();
    const tn = $('.tnote'); if (tn) tn.classList.remove('dim');
  }

  function tunerNoSignal() {
    T.wasIn = false;
    if (T.on) setTStatus('听音中… 拨响一根弦', 'on');
    strEls.forEach(el => el.classList.remove('ok'));
    if (T.on && T.lastGood && performance.now() - T.lastGood > 1400) {
      const tn = $('.tnote'); if (tn) tn.classList.add('dim');
    }
  }

  function tunerLoop() {
    if (!T.on) return;
    T.raf = requestAnimationFrame(tunerLoop);
    const now = performance.now();
    if (now - T.last < 70) return;
    T.last = now;
    if (!T.an || !T.buf) return;
    T.an.getFloatTimeDomainData(T.buf);
    let sum = 0;
    for (let i = 0; i < T.buf.length; i++) sum += T.buf[i] * T.buf[i];
    const rms = Math.sqrt(sum / T.buf.length);
    if (rms < 0.0035) { T.hist.length = 0; tunerNoSignal(); return; }
    const r = yinDetect(T.buf, actx.sampleRate);
    if (!r) { tunerNoSignal(); return; }
    T.hist.push(r.freq);
    if (T.hist.length > 5) T.hist.shift();
    const sorted = T.hist.slice().sort((a, b) => a - b);
    tunerShow(sorted[Math.floor(sorted.length / 2)]);
  }

  function setTunerBtn(on) {
    const b = $('#tunerToggle');
    b.classList.toggle('stop', on);
    $('#tunerToggleTxt').textContent = on ? '停止调音' : '开始调音';
    $('#tunerIcon').setAttribute('href', on ? '#i-stop' : '#i-mic');
  }

  function stopStream() {
    if (T.stream) { try { T.stream.getTracks().forEach(t => t.stop()); } catch (e) { } T.stream = null; }
  }

  function askMicPermission() {
    return new Promise(resolve => {
      if (!bridge || typeof bridge.requestMic !== 'function') { resolve(true); return; }
      let done = false;
      window.onMicPermission = ok => {
        if (done) return;
        done = true; window.onMicPermission = null; resolve(!!ok);
      };
      try { bridge.requestMic(); } catch (e) { if (!done) { done = true; resolve(true); } }
    });
  }

  function getUserMediaCompat(constraints) {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) return navigator.mediaDevices.getUserMedia(constraints);
    const legacy = navigator.webkitGetUserMedia || navigator.getUserMedia;
    if (!legacy) return Promise.reject(new Error('此设备不支持麦克风'));
    return new Promise((res, rej) => legacy.call(navigator, constraints, res, rej));
  }
  /* 先试「关掉回声消除/降噪/AGC」的原始音频（利于测音高）；个别机型对这些约束敏感，
     失败（非权限类错误）时退回 { audio: true } 再试一次。 */
  async function getMicStream() {
    const tries = [
      { audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } },
      { audio: true }
    ];
    let lastErr = null;
    for (const c of tries) {
      try { return await getUserMediaCompat(c); }
      catch (e) {
        lastErr = e;
        const n = e && e.name ? e.name : '';
        if (n === 'NotAllowedError' || n === 'PermissionDeniedError' || n === 'SecurityError') throw e;
      }
    }
    throw lastErr;
  }

  async function tunerStart() {
    if (M.on) stopMetro();
    if (G.on) stopGroove();
    if (!ensureAudio()) { setTStatus('此设备不支持音频', ''); return; }
    if (actx.state === 'suspended') { try { await actx.resume(); } catch (e) { } }
    if (!navigator.mediaDevices && !navigator.webkitGetUserMedia && !navigator.getUserMedia) {
      setTStatus('当前环境不支持麦克风，可用下方参考音调弦', ''); return;
    }
    if (bridge && typeof bridge.hasMic === 'function') {
      let has = true;
      try { has = bridge.hasMic(); } catch (e) { }
      if (!has) { setTStatus('此设备没有麦克风，可用下方参考音调弦', ''); return; }
    }
    setTStatus('正在请求麦克风权限…', 'on');
    try {
      const ok = await askMicPermission();
      if (!ok) { setTStatus('没有麦克风权限，无法调音', ''); return; }
      const stream = await getMicStream();
      T.stream = stream;
      T.src = actx.createMediaStreamSource(stream);
      T.an = actx.createAnalyser();
      T.an.fftSize = 2048;
      T.an.smoothingTimeConstant = 0;
      T.src.connect(T.an);
      T.buf = new Float32Array(T.an.fftSize);
      T.hist.length = 0; T.wasIn = false; T.last = 0;
      T.on = true;
      setTunerBtn(true);
      syncAwake();
      setTStatus('听音中… 拨响一根弦', 'on');
      tunerLoop();
    } catch (e) {
      T.on = false;
      stopStream();
      setTunerBtn(false);
      syncAwake();
      const name = e && e.name ? e.name : '';
      let msg = '无法打开麦克风：' + (e && e.message ? e.message : e);
      if (name === 'NotAllowedError') msg = '麦克风权限被拒绝，请在系统设置里允许「拍档」使用麦克风';
      else if (name === 'NotFoundError') msg = '没有找到麦克风设备';
      else if (name === 'NotReadableError' || /Could not start audio source/i.test(msg)) msg = '麦克风无法启动（可能被其他应用占用），请关闭其他录音应用后重试';
      setTStatus(msg, '');
    }
  }

  function tunerStop() {
    T.on = false;
    cancelAnimationFrame(T.raf);
    if (T.src) { try { T.src.disconnect(); } catch (e) { } T.src = null; }
    stopStream();
    setTunerBtn(false);
    syncAwake();
    setTStatus('已停止', '');
    clearTunerDisplay();
  }

  /* ================= groove ================= */
  const G = { on: false, timer: 0, step: 0, next: 0 };
  let gridCols = [];

  function currentStyle() { return STYLES.find(s => s.id === S.gStyle) || STYLES[0]; }

  function renderStyleChips() {
    const box = $('#styleChips'); box.innerHTML = '';
    STYLES.forEach(st => {
      const b = document.createElement('button');
      b.className = 'stylechip'; b.dataset.id = st.id;
      const e = document.createElement('span'); e.className = 'se'; e.textContent = st.emoji;
      const n = document.createElement('b'); n.textContent = st.name;
      const m = document.createElement('small'); m.textContent = st.bpm + ' · ' + st.beats + '/4';
      b.appendChild(e); b.appendChild(n); b.appendChild(m);
      b.addEventListener('click', () => selectStyle(st.id));
      box.appendChild(b);
    });
  }

  function selectStyle(id) {
    const st = STYLES.find(s => s.id === id);
    if (!st) return;
    S.gStyle = id;
    S.gBpm = clampInt(st.bpm, 50, 200, 96);
    persist();
    if (G.on) G.step = 0;
    pluckCache = {};
    renderGroove();
    if (ensureAudio()) warmStyle(st);
  }

  function renderGroove() {
    const st = currentStyle();
    const spb = st.beats * 4;
    const grid = $('#gGrid'); grid.innerHTML = '';
    const head = document.createElement('div'); head.className = 'prow phead';
    const hl = document.createElement('span'); hl.className = 'plabel'; hl.textContent = '';
    head.appendChild(hl);
    const hc = document.createElement('div'); hc.className = 'pcells';
    for (let b = 0; b < st.beats; b++) {
      const n = document.createElement('i');
      n.className = 'pcnum';
      n.textContent = String(b + 1);
      hc.appendChild(n);
    }
    head.appendChild(hc); grid.appendChild(head);
    const rows = [];
    if (st.drums) for (const k of Object.keys(st.drums)) rows.push({ label: TRACKS[k].label, color: TRACKS[k].color, pat: st.drums[k] });
    if (st.strum) rows.push({ label: '扫弦', color: '#8B5CF6', pat: st.strum });
    for (const r of rows) {
      const row = document.createElement('div'); row.className = 'prow';
      row.style.setProperty('--c', r.color);
      const lab = document.createElement('span'); lab.className = 'plabel'; lab.textContent = r.label;
      row.appendChild(lab);
      const cells = document.createElement('div'); cells.className = 'pcells';
      for (let i = 0; i < spb; i++) {
        const c = document.createElement('i');
        c.className = 'pc' + (i % 4 === 0 && i > 0 ? ' sep' : '');
        const ch = r.pat[i] || '.';
        if (ch !== '.') {
          c.classList.add('hit');
          if (ch === 'X' || ch === 'D' || ch === 'U') c.classList.add('acc');
          if (ch === 'o' || ch === 'd' || ch === 'u') c.classList.add('soft');
        }
        c.dataset.s = String(i);
        cells.appendChild(c);
      }
      row.appendChild(cells); grid.appendChild(row);
    }
    gridCols = [];
    for (let i = 0; i < spb; i++) gridCols.push([]);
    Array.from(grid.querySelectorAll('.pc[data-s]')).forEach(c => gridCols[+c.dataset.s].push(c));

    $('#gName').textContent = st.name + ' ' + st.en;
    $('#gMeta').textContent = st.beats + '/4 · ' + S.gBpm + ' BPM';
    $('#gDesc').textContent = st.desc;
    $('#gBpm').textContent = String(S.gBpm);
    const sl = $('#gSlider'); sl.value = String(S.gBpm); paintSlider(sl, 50, 200);
    $('#tgDrums').classList.toggle('on', S.gDrums);
    $('#tgChords').classList.toggle('on', S.gChords);
    $('#tgChords').disabled = !st.strum;
    $('#tgClick').classList.toggle('on', S.gClick);
    $$('#styleChips .stylechip').forEach(b => b.classList.toggle('on', b.dataset.id === st.id));
    revealInScroll($('#styleChips'), $('#styleChips .stylechip.on'));
  }

  function setGBpm(v) {
    v = clampInt(v, 50, 200, 96);
    S.gBpm = v; persist();
    $('#gBpm').textContent = String(v);
    $('#gMeta').textContent = currentStyle().beats + '/4 · ' + v + ' BPM';
    const sl = $('#gSlider'); sl.value = String(v); paintSlider(sl, 50, 200);
  }

  function clearPlayhead() {
    gridCols.forEach(col => col.forEach(c => c.classList.remove('cur')));
  }
  function grooveShowStep(s) {
    if (!G.on) return;
    gridCols.forEach((col, i) => col.forEach(c => c.classList.toggle('cur', i === s)));
  }

  function grooveTick() {
    const st = currentStyle();
    const spb = st.beats * 4;
    while (G.next < actx.currentTime + 0.12) {
      const s = G.step % spb;
      const t = G.next;
      if (S.gDrums && st.drums) {
        for (const k in st.drums) {
          const ch = st.drums[k][s];
          if (ch && ch !== '.') KIT[k](t, ch === 'X' ? 1 : ch === 'x' ? 0.8 : 0.5);
        }
      }
      if (S.gChords && st.strum && st.chords) {
        const ch = st.strum[s];
        if (ch && ch !== '.') {
          const chord = st.chords[Math.floor(G.step / spb) % st.chords.length];
          strum(st.id, chord, ch, t);
        }
      }
      if (S.gClick && s % 4 === 0) (CLICKS[S.sound] || CLICKS.beep)(t, s === 0 ? 'accent' : 'normal');
      uiAt(t, () => grooveShowStep(s));
      let dur = 60 / S.gBpm / 4;
      const ns = (s + 1) % spb;
      if (st.swing) {
        const sw = (st.swing - 0.5) * 2 * dur;
        if (ns % 4 === 2) dur += sw; else if (ns % 4 === 0) dur -= sw;
      }
      G.next += dur;
      G.step++;
    }
  }

  function setGrooveBtn(on) {
    const b = $('#grooveToggle');
    b.classList.toggle('stop', on);
    $('#grooveToggleTxt').textContent = on ? '停止' : '开始律动';
    $('#grooveIcon').setAttribute('href', on ? '#i-stop' : '#i-play');
  }

  function startGroove() {
    if (!ensureAudio()) { toast('此设备不支持音频'); return; }
    if (M.on) stopMetro();
    if (T.on) tunerStop();
    if (actx.state === 'suspended') { try { actx.resume(); } catch (e) { } }
    warmStyle(currentStyle());
    G.on = true; G.step = 0; G.next = actx.currentTime + 0.08;
    clearInterval(G.timer);
    G.timer = setInterval(grooveTick, 25);
    grooveTick();
    setGrooveBtn(true);
    syncAwake();
  }

  function stopGroove() {
    G.on = false; clearInterval(G.timer);
    clearPlayhead();
    setGrooveBtn(false);
    syncAwake();
  }

  /* ================= settings sheet ================= */
  function openSheet() { $('#settingsSheet').classList.add('on'); }
  function closeSheet() { $('#settingsSheet').classList.remove('on'); }

  function setSwitch(el, on) { el.classList.toggle('on', !!on); }
  function bindSwitch(el, get, set) {
    el.addEventListener('click', () => {
      const v = !get(); set(v); setSwitch(el, v); persist();
    });
    setSwitch(el, get());
  }

  function renderA4() {
    const box = $('#a4Chips'); box.innerHTML = '';
    [432, 440, 442].forEach(v => {
      const b = document.createElement('button');
      b.className = 'chip' + (S.a4 === v ? ' on' : '');
      b.textContent = v + ' Hz';
      b.addEventListener('click', () => { S.a4 = v; persist(); renderA4(); clearTunerDisplay(); });
      box.appendChild(b);
    });
  }

  /* ================= tabs / back / init ================= */
  function showView(v) {
    if (['metro', 'tuner', 'groove'].indexOf(v) < 0) v = 'metro';
    if (v === 'tuner') { if (M.on) stopMetro(); if (G.on) stopGroove(); }
    else if (T.on) tunerStop();
    S.tab = v; persist();
    $$('.view').forEach(el => el.classList.toggle('on', el.id === 'view-' + v));
    $$('#tabbar button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
    $('#tabbar').style.setProperty('--i', String(['metro', 'tuner', 'groove'].indexOf(v)));
    if (v === 'tuner') revealInScroll($('#tuneChips'), $('#tuneChips .tchip.on'));
    if (v === 'groove') revealInScroll($('#styleChips'), $('#styleChips .stylechip.on'));
  }

  window.__androidBack = function () {
    if ($('#settingsSheet').classList.contains('on')) { closeSheet(); return true; }
    if (T.on) { tunerStop(); return true; }
    if (M.on) { stopMetro(); return true; }
    if (G.on) { stopGroove(); return true; }
    return false;
  };
  window.__onAppPause = function () {
    if (M.on) stopMetro();
    if (G.on) stopGroove();
    if (T.on) tunerStop();
  };

  /* ---- gauge drawing ---- */
  function buildGauge() {
    const g = $('#ticks'); g.innerHTML = '';
    const NS = 'http://www.w3.org/2000/svg';
    const cx = 160, cy = 144, R = 120;
    [-50, -25, 0, 25, 50].forEach(c => {
      const th = (180 - (c + 50) * 1.8) * Math.PI / 180;
      const r1 = c === 0 ? 96 : 102, r2 = 110;
      const ln = document.createElementNS(NS, 'line');
      ln.setAttribute('x1', (cx + r1 * Math.cos(th)).toFixed(1));
      ln.setAttribute('y1', (cy - r1 * Math.sin(th)).toFixed(1));
      ln.setAttribute('x2', (cx + r2 * Math.cos(th)).toFixed(1));
      ln.setAttribute('y2', (cy - r2 * Math.sin(th)).toFixed(1));
      ln.setAttribute('stroke', c === 0 ? '#58CC02' : '#D0D0D0');
      ln.setAttribute('stroke-width', c === 0 ? '4' : '3');
      ln.setAttribute('stroke-linecap', 'round');
      g.appendChild(ln);
    });
    const a1 = (180 - (-5 + 50) * 1.8) * Math.PI / 180;
    const a2 = (180 - (5 + 50) * 1.8) * Math.PI / 180;
    const p1x = cx + R * Math.cos(a1), p1y = cy - R * Math.sin(a1);
    const p2x = cx + R * Math.cos(a2), p2y = cy - R * Math.sin(a2);
    $('#zoneArc').setAttribute('d', 'M ' + p1x.toFixed(1) + ' ' + p1y.toFixed(1) + ' A ' + R + ' ' + R + ' 0 0 1 ' + p2x.toFixed(1) + ' ' + p2y.toFixed(1));
  }

  function revealInScroll(box, el) {
    if (!box || !el) return;
    const br = box.getBoundingClientRect(), er = el.getBoundingClientRect();
    if (!br.width) return;
    if (er.left < br.left + 2 || er.right > br.right - 2) {
      box.scrollLeft += (er.left - br.left) - 16;
    }
  }

  function bindEvents() {
    /* metronome */
    bindStepBtn($('#bpmDown'), () => setBpm(S.bpm - 1));
    bindStepBtn($('#bpmUp'), () => setBpm(S.bpm + 1));
    $('#bpmSlider').addEventListener('input', e => setBpm(+e.target.value));
    $('#metroToggle').addEventListener('click', () => { if (M.on) stopMetro(); else startMetro(); });
    $('#tapBtn').addEventListener('click', tapTempo);

    /* tuner */
    $$('#instSeg .segbtn').forEach(b => b.addEventListener('click', () => {
      if (S.inst === b.dataset.inst) return;
      S.inst = b.dataset.inst; persist(); renderTuner(); clearTunerDisplay();
    }));
    $('#tunerToggle').addEventListener('click', () => { if (T.on) tunerStop(); else tunerStart(); });

    /* groove */
    bindStepBtn($('#gDown'), () => setGBpm(S.gBpm - 1));
    bindStepBtn($('#gUp'), () => setGBpm(S.gBpm + 1));
    $('#gSlider').addEventListener('input', e => setGBpm(+e.target.value));
    $('#grooveToggle').addEventListener('click', () => { if (G.on) stopGroove(); else startGroove(); });
    $('#tgDrums').addEventListener('click', () => { S.gDrums = !S.gDrums; persist(); renderGroove(); });
    $('#tgChords').addEventListener('click', () => {
      if (!currentStyle().strum) return;
      S.gChords = !S.gChords; persist(); renderGroove();
    });
    $('#tgClick').addEventListener('click', () => { S.gClick = !S.gClick; persist(); renderGroove(); });

    /* settings */
    $('#btnSettings').addEventListener('click', openSheet);
    $('#settingsSheet').addEventListener('click', e => { if (e.target === $('#settingsSheet')) closeSheet(); });
    bindSwitch($('#swAccent'), () => S.accent, v => { S.accent = v; renderBeatDots(); });
    bindSwitch($('#swVibrate'), () => S.vibrate, v => { S.vibrate = v; });
    bindSwitch($('#swSpeedUp'), () => S.speedUp, v => {
      S.speedUp = v; M.bar = 0;
      $('#speedHint').hidden = !(v && M.on);
    });
    const vs = $('#volSlider');
    vs.value = String(S.volume); paintSlider(vs, 0, 100);
    vs.addEventListener('input', () => {
      S.volume = clampInt(vs.value, 0, 100, 80);
      paintSlider(vs, 0, 100); persist();
      if (master && actx) master.gain.setTargetAtTime(volGain(S.volume), actx.currentTime, 0.02);
    });
    $('#btnReset').addEventListener('click', () => {
      try { localStorage.removeItem(store.KEY); } catch (e) { }
      location.reload();
    });

    /* tabs */
    $$('#tabbar button').forEach(b => b.addEventListener('click', () => showView(b.dataset.v)));
  }

  /* ---- test hooks (used by headless CDP checks; harmless in production) ---- */
  window.__bm = {
    S: S, M: M, G: G, T: T, STYLES: STYLES, TUNINGS: TUNINGS, TRACKS: TRACKS, CLICKS: CLICKS, SOUND_OPTS: SOUND_OPTS,
    yinDetect: yinDetect, freqToNote: freqToNote, chordFreqs: chordFreqs, ksPluck: ksPluck,
    setBpm: setBpm, setGBpm: setGBpm, showView: showView, selectStyle: selectStyle,
    startMetro: startMetro, stopMetro: stopMetro, startGroove: startGroove, stopGroove: stopGroove,
    tunerShow: tunerShow, tunerStop: tunerStop, clearTunerDisplay: clearTunerDisplay,
    renderTuner: renderTuner, curTuning: curTuning, tapTempo: tapTempo, tapCount: () => taps.length,
    getAudio: () => actx, getMaster: () => master, playRef: playRef
  };

  function synthBuf(f, sr) {
    const n = 2048, x = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      x[i] = 0.5 * Math.sin(2 * Math.PI * f * t) + 0.22 * Math.sin(2 * Math.PI * 2 * f * t + 0.4) + 0.12 * Math.sin(2 * Math.PI * 3 * f * t + 1.1) + 0.04 * (Math.random() - 0.5);
    }
    return x;
  }
  window.__selfTest = function () {
    const errs = [];
    for (const st of STYLES) {
      const spb = st.beats * 4;
      if (st.drums) for (const k in st.drums) {
        if (!TRACKS[k]) errs.push(st.id + ': unknown track ' + k);
        if (st.drums[k].length !== spb) errs.push(st.id + '.' + k + ' len ' + st.drums[k].length + ' != ' + spb);
      }
      if (st.strum && st.strum.length !== spb) errs.push(st.id + '.strum len ' + st.strum.length + ' != ' + spb);
      if (st.strum && !st.chords) errs.push(st.id + ': strum without chords');
      if (st.chords) for (const c of st.chords) {
        const f = chordFreqs(c);
        if (!f.length || f.some(x => !(x > 30 && x < 2000))) errs.push(st.id + ': bad chord ' + c);
      }
      if (!st.drums && !st.strum) errs.push(st.id + ': empty style');
    }
    for (const inst in TUNINGS) for (const t of TUNINGS[inst]) {
      if (t.strings.length !== 6 || t.labels.length !== 6 || t.octs.length !== 6) errs.push('tuning ' + inst + '/' + t.id + ' bad lengths');
      for (let i = 0; i < 5; i++) if (!(t.strings[i] < t.strings[i + 1])) errs.push('tuning ' + inst + '/' + t.id + ' not ascending at ' + i);
    }
    const yin = [];
    const sr = 48000;
    [82.41, 110, 146.83, 196, 246.94, 329.63, 440, 73.42, 65.41].forEach(f => {
      const r = yinDetect(synthBuf(f, sr), sr);
      const cents = r ? 1200 * Math.log2(r.freq / f) : null;
      yin.push({ f: f, got: r ? +r.freq.toFixed(2) : null, cents: cents == null ? null : +cents.toFixed(2) });
      if (!r || Math.abs(cents) > 3) errs.push('yin ' + f + 'Hz → ' + (r ? r.freq.toFixed(2) : 'null'));
    });
    [82.41, 196, 329.63].forEach(f => {
      const det = f * Math.pow(2, 25 / 1200);
      const r = yinDetect(synthBuf(det, sr), sr);
      const cents = r ? 1200 * Math.log2(r.freq / f) : null;
      yin.push({ detuned: f, want: 25, cents: cents == null ? null : +cents.toFixed(2) });
      if (cents == null || Math.abs(cents - 25) > 3) errs.push('yin detuned ' + f + ' → ' + cents);
    });
    const nn = freqToNote(82.41, 440);
    if (nn.name !== 'E' || nn.oct !== 2) errs.push('freqToNote E2 got ' + nn.name + nn.oct);
    const nn2 = freqToNote(329.63, 440);
    if (nn2.name !== 'E' || nn2.oct !== 4) errs.push('freqToNote E4 got ' + nn2.name + nn2.oct);
    return { ok: errs.length === 0, errs: errs, yin: yin };
  };

  function init() {
    buildGauge();
    setBpm(S.bpm);
    renderBeatDots();
    renderMetroChips();
    renderTuner();
    clearTunerDisplay();
    renderA4();
    renderStyleChips();
    renderGroove();
    bindEvents();
    showView(S.tab || 'metro');
  }
  init();
})();

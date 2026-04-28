import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Wind,
  CloudRain,
  Play,
  Pause,
  Volume2,
  VolumeX,
  ExternalLink,
  ChevronRight,
  AlertCircle,
} from "lucide-react";

// ─── Real open-source audio (Wikimedia Commons, CC-licensed) ─────────────────
// Duduk    : CC BY-SA 4.0 – I. Mazia, Wikimedia Commons
// Dhol     : CC BY-SA 4.0 – Aphijoiya, Wikimedia Commons (Punjab folk recording)
// Kanun    : CC BY-SA 2.5 – Ariel Qassis, Wikimedia Commons
// Kamancha : CC0 – Arya Tabibzadeh, Wikimedia Commons (Dokhtaran-e Quchan)
// Tar/Zurna: Web Audio API synthesis
const instruments = [
  {
    id: "duduk",
    name: "Duduk",
    description: "The apricot tree's velvet song",
    icon: "🎷",
    color: "#7851A9",
    audioUrl:
      "https://upload.wikimedia.org/wikipedia/commons/transcoded/7/7c/Sound_of_Armenian_Duduk.ogg/Sound_of_Armenian_Duduk.ogg.mp3",
    audioFallback:
      "https://upload.wikimedia.org/wikipedia/commons/7/7c/Sound_of_Armenian_Duduk.ogg",
    synth: null,
  },
  {
    id: "dhol",
    name: "Dhol",
    description: "The heartbeat of the mountains",
    icon: "🥁",
    color: "#C0392B",
    audioUrl:
      "https://upload.wikimedia.org/wikipedia/commons/transcoded/6/66/Dhol_Thap_Punjab_Folk.ogg/Dhol_Thap_Punjab_Folk.ogg.mp3",
    audioFallback:
      "https://upload.wikimedia.org/wikipedia/commons/6/66/Dhol_Thap_Punjab_Folk.ogg",
    synth: null,
  },
  {
    id: "kanun",
    name: "Kanun",
    description: "A thousand strings of crystalline light",
    icon: "🪕",
    color: "#D4AF37",
    audioUrl:
      "https://upload.wikimedia.org/wikipedia/commons/transcoded/4/49/ArabicQanunSample.ogg/ArabicQanunSample.ogg.mp3",
    audioFallback:
      "https://upload.wikimedia.org/wikipedia/commons/4/49/ArabicQanunSample.ogg",
    synth: null,
  },
  {
    id: "kamancha",
    name: "Kamancha",
    description: "The bowed poet of the silk road",
    icon: "🎻",
    color: "#27AE60",
    audioUrl:
      "https://upload.wikimedia.org/wikipedia/commons/transcoded/e/ea/Dokhtaran-e_Quchan-_%D8%AF%D8%AE%D8%AA%D8%B1%D8%A7%D9%86_%D9%82%D9%88%DA%86%D8%A7%D9%86.ogg/Dokhtaran-e_Quchan-_%D8%AF%D8%AE%D8%AA%D8%B1%D8%A7%D9%86_%D9%82%D9%88%DA%86%D8%A7%D9%86.ogg.mp3",
    audioFallback:
      "https://upload.wikimedia.org/wikipedia/commons/e/ea/Dokhtaran-e_Quchan-_%D8%AF%D8%AE%D8%AA%D8%B1%D8%A7%D9%86_%D9%82%D9%88%DA%86%D8%A7%D9%86.ogg",
    synth: null,
  },
  {
    id: "tar",
    name: "Tar",
    description: "The resonance of ancient souls",
    icon: "🎸",
    color: "#E67E22",
    audioUrl: null,
    audioFallback: null,
    synth: { type: "tar" },
  },
  {
    id: "zurna",
    name: "Zurna",
    description: "The triumphant call of the highlands",
    icon: "🎺",
    color: "#2980B9",
    audioUrl: null,
    audioFallback: null,
    synth: { type: "zurna" },
  },
];

const masters = [
  {
    name: "Jivan Gasparyan",
    role: "Duduk Legend",
    link: "https://en.wikipedia.org/wiki/Djivan_Gasparyan",
  },
  {
    name: "Ara Malikian",
    role: "Violin Virtuoso",
    link: "https://aramalikian.com/",
  },
  {
    name: "Arto Tunçboyacıyan",
    role: "Avant-garde Folk",
    link: "https://en.wikipedia.org/wiki/Arto_Tun%C3%A7boyac%C4%B1yan",
  },
  {
    name: "Tigran Hamasyan",
    role: "Jazz-Folk Pianist",
    link: "https://www.tigranhamasyan.com/",
  },
];

// ─── Web Audio API synthesis helpers ─────────────────────────────────────────
function createSynthNode(ctx, type) {
  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.4, ctx.currentTime);
  masterGain.connect(ctx.destination);

  if (type === "dhol") {
    // Repeating drum kick pattern
    let stopped = false;
    const beat = () => {
      if (stopped) return;
      const kick = ctx.createOscillator();
      const env = ctx.createGain();
      kick.connect(env);
      env.connect(masterGain);
      kick.frequency.setValueAtTime(120, ctx.currentTime);
      kick.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.15);
      env.gain.setValueAtTime(1, ctx.currentTime);
      env.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      kick.start(ctx.currentTime);
      kick.stop(ctx.currentTime + 0.3);

      const snare = ctx.createOscillator();
      const senv = ctx.createGain();
      const buf = ctx.createBuffer(1, ctx.sampleRate * 0.1, ctx.sampleRate);
      const bufData = buf.getChannelData(0);
      for (let i = 0; i < bufData.length; i++)
        bufData[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = false;
      const nenv = ctx.createGain();
      noise.connect(nenv);
      nenv.connect(masterGain);
      nenv.gain.setValueAtTime(0.5, ctx.currentTime + 0.5);
      nenv.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);
      noise.start(ctx.currentTime + 0.5);

      if (!stopped) setTimeout(beat, 700);
    };
    beat();
    return {
      stop: () => {
        stopped = true;
        masterGain.gain.setValueAtTime(0, ctx.currentTime);
      },
    };
  }

  if (type === "kamancha") {
    // Bowed string drone with vibrato
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1200;
    lfo.frequency.value = 4.5;
    lfoGain.gain.value = 6;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    osc.type = "sawtooth";
    osc.frequency.value = 220;
    osc.connect(filter);
    filter.connect(masterGain);
    lfo.start();
    osc.start();
    masterGain.gain.setValueAtTime(0, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(0.35, ctx.currentTime + 0.8);
    return {
      stop: () => {
        masterGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.5);
        setTimeout(() => {
          osc.stop();
          lfo.stop();
        }, 600);
      },
    };
  }

  if (type === "tar") {
    // Plucked string melody pattern
    let stopped = false;
    const notes = [196, 220, 247, 261, 220, 196, 247, 220];
    let ni = 0;
    const pluck = () => {
      if (stopped) return;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = notes[ni % notes.length];
      ni++;
      osc.connect(env);
      env.connect(masterGain);
      env.gain.setValueAtTime(0.6, ctx.currentTime);
      env.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.65);
      if (!stopped) setTimeout(pluck, 400);
    };
    pluck();
    return {
      stop: () => {
        stopped = true;
        masterGain.gain.setValueAtTime(0, ctx.currentTime);
      },
    };
  }

  if (type === "zurna") {
    // Bright reed drone with harmonics
    const oscs = [
      ctx.createOscillator(),
      ctx.createOscillator(),
      ctx.createOscillator(),
    ];
    const freqs = [440, 880, 1320];
    const gains = [0.4, 0.15, 0.08];
    oscs.forEach((osc, i) => {
      const g = ctx.createGain();
      g.gain.value = gains[i];
      osc.type = i === 0 ? "square" : "sawtooth";
      osc.frequency.value = freqs[i];
      osc.connect(g);
      g.connect(masterGain);
      osc.start();
    });
    masterGain.gain.setValueAtTime(0, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.3);
    return {
      stop: () => {
        masterGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.3);
        setTimeout(() => oscs.forEach((o) => o.stop()), 400);
      },
    };
  }

  return { stop: () => {} };
}

// ─── Visualizer ───────────────────────────────────────────────────────────────
const Visualizer = ({ isPlaying, color }) => (
  <div className="flex items-end justify-center gap-[3px] h-12">
    {[...Array(14)].map((_, i) => (
      <motion.div
        key={i}
        style={{ backgroundColor: color || "#D4AF37" }}
        className="w-[3px] rounded-full"
        animate={{ height: isPlaying ? [6, 38, 12, 42, 18, 36, 10] : 4 }}
        transition={{
          duration: 0.45 + (i % 3) * 0.15,
          repeat: Infinity,
          ease: "easeInOut",
          delay: i * 0.04,
        }}
      />
    ))}
  </div>
);

// ─── Instrument Card ──────────────────────────────────────────────────────────
const InstrumentCard = ({ instrument, isPlaying, onPlay, audioError }) => (
  <motion.div
    whileHover={{ y: -8, transition: { duration: 0.3 } }}
    className={`relative p-8 rounded-3xl bg-[#1A1A1A] border-2 transition-all duration-700 cursor-pointer overflow-hidden group
      ${
        isPlaying
          ? "border-[#D4AF37] shadow-[0_0_30px_rgba(212,175,55,0.15)]"
          : "border-white/5 hover:border-[#7851A9]/40"
      }`}
    onClick={onPlay}
  >
    <div className="flex flex-col items-center text-center space-y-8">
      <div className="text-7xl mb-2 drop-shadow-[0_10px_20px_rgba(0,0,0,0.5)] group-hover:scale-110 transition-transform duration-500">
        {instrument.icon}
      </div>
      <div className="space-y-3">
        <h3 className="text-2xl font-serif text-white tracking-widest uppercase">
          {instrument.name}
        </h3>
        <p className="text-sm italic text-gray-400 font-light px-4 leading-relaxed">
          {instrument.description}
        </p>
        {/* Source badge */}
        <p className="text-[10px] uppercase tracking-widest text-gray-600">
          {instrument.audioUrl
            ? "🎵 Live recording · CC Licensed"
            : "🎵 Synthesized tone"}
        </p>
      </div>

      <div className="pt-6 flex flex-col items-center w-full min-h-[100px]">
        {isPlaying ? (
          <div className="w-full flex flex-col items-center space-y-6">
            <Visualizer isPlaying={true} color={instrument.color} />
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="flex items-center justify-center w-14 h-14 rounded-full bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.3)]"
            >
              <Pause size={28} fill="currentColor" />
            </motion.div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <motion.div
              whileHover={{
                scale: 1.1,
                boxShadow: "0 0 25px rgba(212,175,55,0.6)",
                backgroundColor: "#D4AF37",
                color: "#000",
              }}
              style={{ backgroundColor: instrument.color }}
              className="flex items-center justify-center w-14 h-14 rounded-full text-white transition-colors duration-300"
            >
              <Play size={28} fill="currentColor" className="ml-1" />
            </motion.div>
            {audioError && (
              <div className="flex items-center gap-1 text-[10px] text-amber-500/70">
                <AlertCircle size={10} />
                <span>Audio unavailable</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
    <div className="absolute -bottom-6 -right-6 text-white/5 font-serif text-8xl select-none italic pointer-events-none group-hover:text-white/10 transition-colors duration-700">
      {instrument.name}
    </div>
  </motion.div>
);

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function ArmenianMusicBox() {
  const [activeInstrument, setActiveInstrument] = useState(null);
  const [ambientSound, setAmbientSound] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [audioErrors, setAudioErrors] = useState({});

  const audioEls = useRef({}); // HTMLAudioElement per instrument
  const synthNodes = useRef({}); // Web Audio synth handles
  const audioCtxRef = useRef(null);
  const ambientRef = useRef(null);
  const ambientGainRef = useRef(null);

  // ── Get or create AudioContext ──────────────────────────────────────────────
  const getCtx = useCallback(() => {
    if (typeof window === "undefined") return null;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (
        window.AudioContext || window.webkitAudioContext
      )();
    }
    if (audioCtxRef.current.state === "suspended") audioCtxRef.current.resume();
    return audioCtxRef.current;
  }, []);

  // ── Stop all sounds ─────────────────────────────────────────────────────────
  const stopAll = useCallback(() => {
    Object.values(audioEls.current).forEach((a) => {
      a.pause();
      a.currentTime = 0;
    });
    Object.values(synthNodes.current).forEach((n) => {
      try {
        n.stop();
      } catch {}
    });
    synthNodes.current = {};
  }, []);

  // ── Play instrument ─────────────────────────────────────────────────────────
  const handlePlayInstrument = useCallback(
    (id) => {
      if (activeInstrument === id) {
        stopAll();
        setActiveInstrument(null);
        return;
      }
      stopAll();
      setActiveInstrument(id);

      const inst = instruments.find((i) => i.id === id);
      if (!inst) return;

      if (inst.audioUrl && !isMuted) {
        // Use <audio> element
        if (!audioEls.current[id]) {
          const el = new Audio();
          el.crossOrigin = "anonymous";
          el.loop = true;
          el.onerror = () => {
            // Try fallback OGG
            if (inst.audioFallback && el.src !== inst.audioFallback) {
              el.src = inst.audioFallback;
              el.play().catch(() => {
                setAudioErrors((e) => ({ ...e, [id]: true }));
                // Start synth if fallback also fails
                if (inst.synth) {
                  const ctx = getCtx();
                  synthNodes.current[id] = createSynthNode(
                    ctx,
                    inst.synth.type,
                  );
                }
              });
            } else {
              setAudioErrors((e) => ({ ...e, [id]: true }));
            }
          };
          el.src = inst.audioUrl;
          audioEls.current[id] = el;
        }
        const el = audioEls.current[id];
        el.muted = isMuted;
        el.currentTime = 0;
        el.play().catch(() => {
          setAudioErrors((e) => ({ ...e, [id]: true }));
        });
      } else if (!isMuted) {
        // Synthesize
        const ctx = getCtx();
        synthNodes.current[id] = createSynthNode(ctx, inst.synth.type);
      }
    },
    [activeInstrument, isMuted, stopAll, getCtx],
  );

  // ── Mute toggle ─────────────────────────────────────────────────────────────
  useEffect(() => {
    Object.values(audioEls.current).forEach((a) => {
      a.muted = isMuted;
    });
    if (isMuted && activeInstrument) {
      const inst = instruments.find((i) => i.id === activeInstrument);
      if (inst?.synth && synthNodes.current[activeInstrument]) {
        synthNodes.current[activeInstrument].stop();
        delete synthNodes.current[activeInstrument];
      }
    }
  }, [isMuted, activeInstrument]);

  // ── Ambient sound ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (!ambientSound) {
      if (ambientRef.current) {
        ambientRef.current.pause();
        ambientRef.current = null;
      }
      return;
    }
    if (isMuted) return;

    const urls = {
      rain: "https://upload.wikimedia.org/wikipedia/commons/transcoded/6/62/Rain_on_tent.ogg/Rain_on_tent.ogg.mp3",
      wind: "https://upload.wikimedia.org/wikipedia/commons/transcoded/5/55/Wind_in_leaves.ogg/Wind_in_leaves.ogg.mp3",
    };

    const url = urls[ambientSound];
    if (!url) return;

    const el = new Audio(url);
    el.loop = true;
    el.volume = 0.25;
    el.muted = isMuted;
    el.play().catch(() => {});
    if (ambientRef.current) ambientRef.current.pause();
    ambientRef.current = el;

    return () => {
      el.pause();
    };
  }, [ambientSound, isMuted]);

  // ── Cleanup on unmount ──────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      stopAll();
      if (ambientRef.current) ambientRef.current.pause();
    };
  }, [stopAll]);

  const toggleAmbient = (type) =>
    setAmbientSound((prev) => (prev === type ? null : type));

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-gray-100 font-sans selection:bg-[#7851A9] selection:text-white">
      {/* ── Hero ── */}
      <section className="relative h-screen flex flex-col items-center justify-center px-4 overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
          <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-[#7851A9]/10 rounded-full blur-[120px]" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-[#D4AF37]/5 rounded-full blur-[120px]" />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }}
          className="text-center z-10"
        >
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="h-[1px] w-12 bg-[#7851A9]" />
            <span className="text-xs uppercase tracking-[0.5em] text-white/50">
              Armenian Music Box
            </span>
            <div className="h-[1px] w-12 bg-[#7851A9]" />
          </div>
          <h1 className="text-5xl md:text-8xl font-serif mb-6 tracking-tighter text-white">
            The Voice of the <span className="text-[#D4AF37]">Highlands</span>
          </h1>
          <p className="text-lg md:text-2xl text-[#7851A9] font-light tracking-[0.2em] uppercase">
            Explore the soul-stirring instruments of Armenia
          </p>
          <p className="mt-6 text-xs text-gray-600 tracking-widest uppercase">
            🎵 Real recordings · Open-source audio · CC Licensed
          </p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1, duration: 1 }}
          className="absolute bottom-10 scroll-indicator"
        >
          <ChevronRight className="rotate-90 text-gray-500" size={32} />
        </motion.div>
      </section>

      {/* ── Console ── */}
      <section className="max-w-7xl mx-auto px-6 py-24">
        <div className="flex flex-col md:flex-row justify-between items-end mb-16 gap-8">
          <div className="space-y-4">
            <h2 className="text-3xl font-serif text-white">
              The Music Console
            </h2>
            <p className="text-gray-400 max-w-md">
              Tap any instrument to hear it. Four use real Wikimedia Commons
              recordings; Tar and Zurna play synthesized tones. Only one plays
              at a time.
            </p>
          </div>

          {/* Atmosphere Controls */}
          <div className="flex items-center gap-4 bg-[#1A1A1A] p-2 rounded-2xl border border-white/5">
            <button
              onClick={() => toggleAmbient("rain")}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${ambientSound === "rain" ? "bg-[#7851A9] text-white shadow-lg shadow-[#7851A9]/20" : "text-gray-400 hover:bg-white/5"}`}
            >
              <CloudRain size={18} />
              <span className="text-sm font-medium">Mountain Rain</span>
            </button>
            <button
              onClick={() => toggleAmbient("wind")}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${ambientSound === "wind" ? "bg-[#7851A9] text-white shadow-lg shadow-[#7851A9]/20" : "text-gray-400 hover:bg-white/5"}`}
            >
              <Wind size={18} />
              <span className="text-sm font-medium">Highland Wind</span>
            </button>
            <div className="w-[1px] h-6 bg-white/10 mx-2" />
            <button
              onClick={() => setIsMuted(!isMuted)}
              className="p-2 text-gray-400 hover:text-white transition-colors"
            >
              {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
            </button>
          </div>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {instruments.map((instrument) => (
            <InstrumentCard
              key={instrument.id}
              instrument={instrument}
              isPlaying={activeInstrument === instrument.id}
              onPlay={() => handlePlayInstrument(instrument.id)}
              audioError={audioErrors[instrument.id]}
            />
          ))}
        </div>

        {/* Audio credits */}
        <div className="mt-12 p-6 rounded-2xl bg-[#111] border border-white/5 text-xs text-gray-500 space-y-1">
          <p className="text-gray-400 font-medium mb-2">🎵 Audio Sources</p>
          <p>
            • <strong className="text-gray-300">Duduk</strong>: "Sound of
            Armenian Duduk" — I. Mazia, Wikimedia Commons (CC BY-SA 4.0)
          </p>
          <p>
            • <strong className="text-gray-300">Dhol</strong>: "Dhol Thap Punjab
            Folk" — Aphijoiya, Wikimedia Commons (CC BY-SA 4.0)
          </p>
          <p>
            • <strong className="text-gray-300">Kanun</strong>: "Arabic Qanun
            Sample" — Ariel Qassis, Wikimedia Commons (CC BY-SA 2.5)
          </p>
          <p>
            • <strong className="text-gray-300">Kamancha</strong>: "Dokhtaran-e
            Quchan" — Arya Tabibzadeh, Wikimedia Commons (CC0)
          </p>
          <p>
            • <strong className="text-gray-300">Tar · Zurna</strong>:
            Synthesized tones generated by Web Audio API
          </p>
        </div>
      </section>

      {/* ── Modern Masters ── */}
      <section className="bg-[#050505] py-24 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-serif text-white mb-4">
              Modern Masters
            </h2>
            <div className="w-24 h-1 bg-[#D4AF37] mx-auto rounded-full" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {masters.map((master, idx) => (
              <motion.a
                key={idx}
                href={master.link}
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ scale: 1.02 }}
                className="group flex items-center justify-between p-6 bg-[#1A1A1A] rounded-2xl border border-white/5 hover:border-[#7851A9]/30 transition-all"
              >
                <div>
                  <h4 className="text-lg font-medium text-white group-hover:text-[#D4AF37] transition-colors">
                    {master.name}
                  </h4>
                  <p className="text-sm text-gray-500 tracking-wide uppercase">
                    {master.role}
                  </p>
                </div>
                <ExternalLink
                  size={18}
                  className="text-gray-600 group-hover:text-[#7851A9] transition-all"
                />
              </motion.a>
            ))}
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="py-12 border-t border-white/5 text-center">
        <div className="flex items-center justify-center gap-2 mb-4">
          <div className="w-2 h-2 rounded-full bg-[#7851A9]" />
          <div className="w-2 h-2 rounded-full bg-[#D4AF37]" />
          <div className="w-2 h-2 rounded-full bg-red-600" />
        </div>
        <p className="text-gray-600 text-sm font-light uppercase tracking-widest">
          Armenian Music Box &copy; 2026
        </p>
      </footer>

      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400..900;1,400..900&family=Inter:wght@100..900&display=swap');
        body { margin: 0; padding: 0; font-family: 'Inter', sans-serif; }
        .font-serif { font-family: 'Playfair Display', serif; }
        @keyframes bounceCustom {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        .scroll-indicator { animation: bounceCustom 2s infinite ease-in-out; }
      `}</style>
    </div>
  );
}

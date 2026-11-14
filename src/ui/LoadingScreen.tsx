import React, { useCallback, useEffect, useState } from 'react';
import { useSimulationStore } from '../engine/store';
import { audioManager } from '../engine/AudioManager';
import lucyFacePFP from '../assets/lucy_FACE_PFP_clean.png';

const BOOT_PHRASES_EN = [
  'SYS_INIT: Booting Quantum Molecular Engine v2.5...',
  'CALIBRATING: 118 IUPAC Element Wavefunctions [STABLE]',
  'ALLOCATING: Thermodynamic Reaction Matrices [NOMINAL]',
  'ACTIVATING: Real-Time Hydrodynamic Fluid Solvers [ONLINE]',
  'CONNECTING: Neural Commlink with Prof. Lucy [SYNCHRONIZED]',
  'FINALIZING: Preparing Virtual Workbench Reality Matrix...'
];

const BOOT_PHRASES_VI = [
  'SYS_INIT: Khởi động Động cơ Lượng tử Phân tử v2.5...',
  'HIỆU CHUẨN: Hàm sóng 118 Nguyên tố chuẩn IUPAC [ỔN ĐỊNH]',
  'PHÂN BỔ: Ma trận Phản ứng Nhiệt động học [ĐẠT CHUẨN]',
  'KÍCH HOẠT: Bộ giải Thủy động lực học Thời gian thực [ONLINE]',
  'KẾT NỐI: Liên kết Nơ-ron với Giáo sư Lucy [ĐÃ ĐỒNG BỘ]',
  'HOÀN TẤT: Sẵn sàng Bàn Thí Nghiệm Lượng tử...'
];

const LUCY_QUOTES_EN = [
  "Synchronizing lab instruments... Please make sure your virtual safety goggles are on!",
  "Calibrating atomic orbitals and reaction kinetics. We are almost ready to experiment!",
  "Excited to synthesize new compounds with you today! Initializing workbench..."
];

const LUCY_QUOTES_VI = [
  "Đang đồng bộ hóa dụng cụ thí nghiệm... Em hãy chuẩn bị kính bảo hộ nhé!",
  "Đang hiệu chuẩn các orbital nguyên tử và động học phản ứng. Sắp bắt đầu rồi!",
  "Rất hào hứng được cùng em khám phá các phản ứng hôm nay! Đang hoàn tất bàn thí nghiệm..."
];

const LoadingScreen: React.FC = () => {
  const setAppState = useSimulationStore(state => state.setAppState);
  const rawLanguage = useSimulationStore(state => state.language);
  const isVi = rawLanguage === 'VN' || rawLanguage === 'vi';

  const [progress, setProgress] = useState(0);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [typedText, setTypedText] = useState('');
  const [logHistory, setLogHistory] = useState<string[]>([]);
  const [isExiting, setIsExiting] = useState(false);

  const bootPhrases = isVi ? BOOT_PHRASES_VI : BOOT_PHRASES_EN;
  const lucyQuote = isVi ? LUCY_QUOTES_VI[phraseIndex % LUCY_QUOTES_VI.length] : LUCY_QUOTES_EN[phraseIndex % LUCY_QUOTES_EN.length];

  const finishLoading = useCallback(() => {
    if (isExiting) return;
    setIsExiting(true);
    setTimeout(() => {
      setAppState('WORKBENCH');
    }, 260);
  }, [isExiting, setAppState]);

  // Typewriter effect for current log line
  useEffect(() => {
    const currentPhrase = bootPhrases[phraseIndex] || bootPhrases[0];
    let i = 0;
    setTypedText('');

    const interval = setInterval(() => {
      if (i <= currentPhrase.length) {
        setTypedText(currentPhrase.slice(0, i));
        i++;
      } else {
        clearInterval(interval);
      }
    }, 14);

    return () => clearInterval(interval);
  }, [phraseIndex, bootPhrases]);

  // Loading progress simulation with instant keyboard skip
  useEffect(() => {
    const steps = 64;
    let currentStep = 0;

    const phraseSwitchInterval = setInterval(() => {
      setPhraseIndex(prev => {
        const next = prev + 1;
        if (next < bootPhrases.length) {
          setLogHistory(h => [...h, bootPhrases[prev]]);
          return next;
        }
        return prev;
      });
    }, 380);

    const timer = setInterval(() => {
      currentStep++;
      const nextProgress = Math.min((currentStep / steps) * 100, 100);
      setProgress(nextProgress);

      if (currentStep >= steps) {
        clearInterval(timer);
        clearInterval(phraseSwitchInterval);
        finishLoading();
      }
    }, 32);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        finishLoading();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearInterval(timer);
      clearInterval(phraseSwitchInterval);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [bootPhrases, finishLoading]);

  return (
    <div
      style={{
        zIndex: 300,
        background: 'radial-gradient(circle at 50% 48%, rgba(2,10,24,0.44) 0%, rgba(1,4,12,0.86) 100%)',
        backdropFilter: 'blur(7px)',
        WebkitBackdropFilter: 'blur(7px)'
      }}
      className={`fixed inset-0 flex flex-col items-center justify-between text-cyan-300 font-sans select-none overflow-hidden p-6 md:p-10 transition-all duration-300 ${
        isExiting ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100 pointer-events-auto'
      }`}
    >
      
      {/* Ambient Cyber Nebulae & Radial Glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Cyberpunk Grid Overlay */}
      <div 
        className="absolute inset-0 opacity-[0.04] pointer-events-none"
        style={{
          backgroundImage: `linear-gradient(to right, #00f3ff 1px, transparent 1px), linear-gradient(to bottom, #00f3ff 1px, transparent 1px)`,
          backgroundSize: '40px 40px'
        }}
      />

      {/* Top Header Status Ribbon */}
      <div className="relative z-10 w-full flex items-center justify-between border-b border-cyan-500/20 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399] animate-pulse" />
          <span className="font-mono font-black text-sm tracking-[0.22em] uppercase">
            <span className="chemic-gradient-cycle">
              CHEMIC-AI
            </span>{' '}
            <span className="text-cyan-300 font-normal">
              {isVi ? '// HIỆU CHUẨN BÀN THÍ NGHIỆM 3D' : '// LIVE WORKBENCH CALIBRATION'}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-[10px] font-mono">
          <span className="hidden sm:inline-block px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 font-bold">
            {isVi ? '3D LAB: ĐANG CHẠY NỀN' : '3D ENGINE: MOUNTED LIVE'}
          </span>
          <button
            type="button"
            onClick={() => { audioManager.playClick(); finishLoading(); }}
            onMouseEnter={() => audioManager.playHover()}
            className="px-3 py-1.5 rounded-xl bg-cyan-950/80 hover:bg-cyan-500/25 border border-cyan-400/60 hover:border-cyan-200 text-cyan-200 hover:text-white font-bold uppercase tracking-wider transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 shadow-[0_0_15px_rgba(34,211,238,0.2)]"
          >
            <span>{isVi ? 'VÀO LAB NGAY' : 'ENTER LAB NOW'}</span>
            <span>→</span>
          </button>
        </div>
      </div>

      {/* Center Stage: Holographic Particle Accelerator Core */}
      <div className="relative z-10 flex flex-col items-center justify-center my-auto">
        {/* Quantum Orbital Gyroscope */}
        <div className="relative w-64 h-64 md:w-72 md:h-72 flex items-center justify-center">
          
          {/* Outer Compass Reticle */}
          <div className="absolute inset-0 rounded-full border border-cyan-400/25 border-dashed animate-[spin_20s_linear_infinite]" />
          
          {/* Reticle Angle Marks */}
          <div className="absolute -top-3 text-[9px] font-mono text-cyan-400/70 tracking-widest">000°</div>
          <div className="absolute -bottom-3 text-[9px] font-mono text-cyan-400/70 tracking-widest">180°</div>

          {/* Dynamic 3D Orbital Rings */}
          <div className="absolute inset-4 rounded-full border-2 border-t-cyan-400 border-r-transparent border-b-emerald-400 border-l-transparent animate-[spin_2.4s_linear_infinite] shadow-[0_0_25px_rgba(34,211,238,0.3)]" />
          <div className="absolute inset-9 rounded-full border-2 border-r-cyan-300 border-b-transparent border-l-indigo-500 border-t-transparent animate-[spin_3.2s_linear_infinite_reverse]" />
          <div className="absolute inset-14 rounded-full border border-cyan-400/40 border-dashed animate-[spin_6s_linear_infinite]" />
          
          {/* Center Digital Percentage Readout */}
          <div className="absolute flex flex-col items-center justify-center select-none">
            <span className="text-5xl font-black font-mono tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-white via-cyan-100 to-cyan-400 drop-shadow-[0_0_20px_rgba(34,211,238,0.85)]">
              {Math.floor(progress)}<span className="text-2xl text-cyan-400 font-sans font-light">%</span>
            </span>
            <span className="text-[9px] font-mono tracking-[0.25em] text-emerald-300 mt-1 uppercase font-bold">
              {isVi ? 'ĐỒNG BỘ VẬT LÝ' : 'CALIBRATING'}
            </span>
          </div>
        </div>

        {/* Futuristic Glowing Progress Bar */}
        <div className="w-72 sm:w-96 md:w-[460px] mt-5 flex flex-col gap-2">
          <div className="h-2 w-full bg-[#030914]/90 border border-cyan-500/40 rounded-full overflow-hidden p-0.5 shadow-inner">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-blue-500 rounded-full shadow-[0_0_12px_#22d3ee] transition-all duration-100"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="flex justify-between items-center text-[10px] font-mono text-cyan-300/80 uppercase tracking-widest">
            <span>
              {isVi ? 'ĐANG KHỞI TẠO CỐC THỦY TINH & CẢM BIẾN...' : 'CALIBRATING GLASSWARE & SENSORS...'}
            </span>
            <span className="font-bold text-white">
              {Math.floor(progress)}%
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Section: Split Lucy Comms & Cyber Boot Terminal */}
      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-4">
        
        {/* Left: Holographic AI Assistant Comms Capsule */}
        <div className="lg:col-span-5 bg-[#030a16]/85 backdrop-blur-2xl border border-cyan-500/35 rounded-2xl p-4 shadow-[0_0_30px_rgba(0,0,0,0.65)] flex items-center gap-4">
          <div className="relative shrink-0">
            <img 
              src={lucyFacePFP} 
              alt="Lucy Holographic Assistant" 
              className="w-14 h-14 rounded-2xl border-2 border-cyan-400/80 object-cover shadow-[0_0_15px_rgba(34,211,238,0.4)]"
            />
            <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-400 border-2 border-[#030a16] rounded-full animate-pulse shadow-[0_0_8px_#34d399]" />
          </div>

          <div className="flex flex-col min-w-0 flex-1">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-black text-white tracking-wider uppercase font-sans">
                {isVi ? 'GS. LUCY // CỐ VẤN AI' : 'PROF. LUCY // AI MENTOR'}
              </span>
              <span className="text-[9px] font-mono text-emerald-400 uppercase font-bold tracking-widest bg-emerald-950/50 px-2 py-0.5 rounded-md border border-emerald-800/40">
                LIVE
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-snug font-sans italic line-clamp-2">
              "{lucyQuote}"
            </p>
          </div>
        </div>

        {/* Right: Cyber Boot Diagnostic Console */}
        <div className="lg:col-span-7 bg-[#020813]/90 backdrop-blur-2xl border border-cyan-500/35 rounded-2xl overflow-hidden shadow-[0_0_30px_rgba(0,0,0,0.65)] flex flex-col justify-between h-24">
          {/* Terminal Title Bar */}
          <div className="px-4 py-1.5 bg-[#030d1e] border-b border-cyan-950 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex gap-1.5">
                <div className="w-2 h-2 rounded-full bg-rose-500/80" />
                <div className="w-2 h-2 rounded-full bg-amber-500/80" />
                <div className="w-2 h-2 rounded-full bg-emerald-500/80" />
              </div>
              <span className="text-[9px] font-mono text-cyan-400 tracking-[0.2em] uppercase font-bold">
                {isVi ? 'NHẬT KÝ ĐỒNG BỘ MÔ PHỎNG' : 'SIMULATION CALIBRATION LOG'}
              </span>
            </div>
            <span className="text-[9px] font-mono text-slate-400">{isVi ? 'ESC để bỏ qua' : 'ESC to skip'}</span>
          </div>

          {/* Terminal Log Lines */}
          <div className="p-2.5 font-mono text-xs flex flex-col justify-end gap-1 overflow-hidden">
            {logHistory.slice(-1).map((log, idx) => (
              <div key={idx} className="text-cyan-500/55 truncate text-[10.5px]">
                {log}
              </div>
            ))}
            <div className="text-cyan-300 font-bold flex items-center min-h-[18px] text-[11px] truncate">
              <span>{typedText}</span>
              <span className="inline-block w-2 h-3.5 bg-cyan-400 ml-1.5 animate-pulse shadow-[0_0_8px_#22d3ee]" />
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};

export default LoadingScreen;

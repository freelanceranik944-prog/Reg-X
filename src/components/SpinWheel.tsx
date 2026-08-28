import React, { useState, useRef, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { SpinOption, SpinResult } from '../types';
import { Sparkles, Trophy, CheckCircle, RefreshCw, AlertCircle, ArrowDown } from 'lucide-react';

interface SpinWheelProps {
  courseId: string;
  courseTitle: string;
  courseFee: number;
  spinOptions: SpinOption[];
  existingSpin: SpinResult | null;
  onSpinSuccess: (result: SpinResult) => void;
  onSpinRequest: () => Promise<{ spin: SpinResult; selectedOptionIndex: number }>;
}

export const SpinWheel: React.FC<SpinWheelProps> = ({
  courseId,
  courseTitle,
  courseFee,
  spinOptions,
  existingSpin,
  onSpinSuccess,
  onSpinRequest,
}) => {
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotationAngle, setRotationAngle] = useState(0);
  const [currentResult, setCurrentResult] = useState<SpinResult | null>(existingSpin);
  const [spinError, setSpinError] = useState<string | null>(null);
  const [showCelebrationModal, setShowCelebrationModal] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const options = spinOptions && spinOptions.length > 0 ? spinOptions : [
    { id: '1', label: '100% Discount', discount_percentage: 100, probability: 5, color: '#2563eb' },
    { id: '2', label: '90% Discount', discount_percentage: 90, probability: 10, color: '#3b82f6' },
    { id: '3', label: '75% Discount', discount_percentage: 75, probability: 15, color: '#60a5fa' },
    { id: '4', label: '50% Discount', discount_percentage: 50, probability: 25, color: '#93c5fd' },
    { id: '5', label: '25% Discount', discount_percentage: 25, probability: 30, color: '#1d4ed8' },
    { id: '6', label: 'Better Luck Next Time', discount_percentage: 0, probability: 15, color: '#64748b' },
  ];

  const totalSegments = options.length;
  const arcSize = (2 * Math.PI) / totalSegments;

  // Sound synthesis using Web Audio API
  const playTickSound = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(580, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.05);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    } catch {
      // Audio autoplay policy fallback
    }
  };

  const playWinFanfare = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6 chord
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.1, ctx.currentTime + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.08 + 0.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.08);
        osc.stop(ctx.currentTime + idx * 0.08 + 0.45);
      });
    } catch {
      // Audio autoplay policy fallback
    }
  };

  // Draw the Sophisticated Dark Wheel onto Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 320;
    canvas.width = size * window.devicePixelRatio;
    canvas.height = size * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    const centerX = size / 2;
    const centerY = size / 2;
    const radius = size / 2 - 16;

    ctx.clearRect(0, 0, size, size);

    // Draw Slices in Sophisticated Dark Gold & Charcoal palette
    const sliceColors = [
      '#D4AF37', // 100% Gold
      '#B89228', // 90% Deep Gold
      '#99771F', // 75% Antique Gold
      '#6E5417', // 50% Bronze Gold
      '#3D3012', // 25% Dark Bronze
      '#262626', // Better luck Obsidian
    ];

    options.forEach((opt, index) => {
      const angle = index * arcSize;
      ctx.beginPath();
      ctx.fillStyle = opt.color || sliceColors[index % sliceColors.length];
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, angle, angle + arcSize);
      ctx.lineTo(centerX, centerY);
      ctx.fill();

      // Inner divider line
      ctx.strokeStyle = '#0A0A0A';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Text label inside slice
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(angle + arcSize / 2);
      ctx.textAlign = 'right';
      // Contrast check for text
      ctx.fillStyle = (opt.discount_percentage >= 90) ? '#0A0A0A' : '#F5F5F5';
      ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
      ctx.shadowBlur = 3;
      ctx.fillText(opt.label, radius - 14, 4);
      ctx.restore();
    });

    // Outer rim & pins
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 5;
    ctx.stroke();

    // Decorative perimeter brass pins
    for (let i = 0; i < totalSegments * 2; i++) {
      const pinAngle = (i * Math.PI) / totalSegments;
      const pinX = centerX + Math.cos(pinAngle) * (radius - 3);
      const pinY = centerY + Math.sin(pinAngle) * (radius - 3);
      ctx.beginPath();
      ctx.arc(pinX, pinY, 3, 0, 2 * Math.PI);
      ctx.fillStyle = '#FFF2B2';
      ctx.fill();
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Center Hub Rim
    ctx.beginPath();
    ctx.arc(centerX, centerY, 38, 0, 2 * Math.PI);
    ctx.fillStyle = '#141414';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.6)';
    ctx.lineWidth = 3;
    ctx.stroke();

  }, [options, arcSize, totalSegments]);

  // Position the wheel if existing spin exists
  useEffect(() => {
    if (existingSpin) {
      setCurrentResult(existingSpin);
      const matchIdx = options.findIndex(
        o => o.discount_percentage === existingSpin.discount_percentage
      );
      if (matchIdx !== -1) {
        // Pointer is at TOP (270 degrees or -90 deg)
        // Slice i covers [i * arcSize, (i+1) * arcSize]
        // Center of slice i is (i + 0.5) * arcSize
        // To align with Top (270° = 1.5 * PI = 270 deg):
        const sliceCenterDeg = ((matchIdx + 0.5) / totalSegments) * 360;
        const targetAngle = 270 - sliceCenterDeg + 360 * 5;
        setRotationAngle(targetAngle);
      }
    }
  }, [existingSpin, options, totalSegments]);

  const handleStartSpin = async () => {
    if (isSpinning || currentResult) return;
    setSpinError(null);
    setIsSpinning(true);

    try {
      // 1. Call server API atomically
      const { spin, selectedOptionIndex } = await onSpinRequest();

      // 2. Calculate final target rotation angle to land on selectedOptionIndex
      const fullRotations = 360 * (5 + Math.floor(Math.random() * 2)); // 5 to 6 full spins
      const sliceCenterDeg = ((selectedOptionIndex + 0.5) / totalSegments) * 360;
      // Offset slightly within slice for organic feel (-10 to +10 degrees)
      const sliceJitter = (Math.random() - 0.5) * (360 / totalSegments * 0.4);
      const finalAngle = rotationAngle + fullRotations + (270 - (rotationAngle % 360) - sliceCenterDeg + sliceJitter);

      // Trigger tick sound loop
      const tickInterval = setInterval(() => {
        playTickSound();
      }, 180);

      setTimeout(() => clearInterval(tickInterval), 3200);

      setRotationAngle(finalAngle);

      // Wait for CSS animation (4000ms)
      setTimeout(() => {
        setIsSpinning(false);
        setCurrentResult(spin);
        onSpinSuccess(spin);

        if (spin.discount_percentage > 0) {
          playWinFanfare();
          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#3b82f6', '#60a5fa', '#93c5fd', '#fbbf24', '#ffffff'],
          });
        }

        setShowCelebrationModal(true);
      }, 4200);

    } catch (err: any) {
      setIsSpinning(false);
      setSpinError(err.message || 'Failed to complete spin. Please try again.');
    }
  };

  return (
    <div className="w-full flex flex-col items-center select-none" id={`spin-wheel-container-${courseId}`}>
      {/* Top Pointer Indicator */}
      <div className="relative flex flex-col items-center z-20 -mb-5">
        <div className="w-7 h-9 bg-gradient-to-b from-[#E5C158] to-[#99771F] rounded-b-md shadow-lg flex items-center justify-center text-[#0A0A0A] border-2 border-[#D4AF37] transform -translate-y-1">
          <ArrowDown className="w-4 h-4 animate-bounce text-[#0A0A0A] font-extrabold" />
        </div>
      </div>

      {/* Wheel Outer Housing with Sophisticated Shadow */}
      <div className="relative p-3.5 sm:p-4 rounded-full neo-surface border border-[#D4AF37]/30 flex items-center justify-center max-w-full overflow-hidden shadow-[0_0_30px_rgba(212,175,55,0.15)]">
        <div
          className="relative w-[280px] h-[280px] sm:w-[320px] sm:h-[320px] rounded-full transition-transform duration-[4000ms] ease-out will-change-transform flex items-center justify-center"
          style={{
            transform: `rotate(${rotationAngle}deg)`,
            transitionTimingFunction: 'cubic-bezier(0.15, 0.9, 0.25, 1)',
          }}
        >
          <canvas
            ref={canvasRef}
            className="w-full h-full rounded-full cursor-pointer"
            style={{ width: '100%', height: '100%' }}
          />
        </div>

        {/* Center Spin Trigger Hub */}
        <div className="absolute z-10">
          <button
            id={`spin-wheel-action-btn-${courseId}`}
            onClick={handleStartSpin}
            disabled={isSpinning || Boolean(currentResult)}
            className={`w-20 h-20 sm:w-22 sm:h-22 rounded-full flex flex-col items-center justify-center p-2 text-center transition-all ${
              currentResult
                ? 'neo-inset bg-[#141414] text-[#A3A3A3] cursor-not-allowed opacity-90 border border-white/10'
                : isSpinning
                ? 'neo-inset bg-[#1A1A1A] text-[#F5D77F] animate-pulse border border-[#D4AF37]/40'
                : 'neo-btn-primary hover:scale-105 active:scale-95 cursor-pointer shadow-[0_0_20px_rgba(212,175,55,0.3)]'
            }`}
          >
            {isSpinning ? (
              <>
                <RefreshCw className="w-5 h-5 animate-spin mb-0.5" />
                <span className="text-[10px] font-bold tracking-wider uppercase">Rolling</span>
              </>
            ) : currentResult ? (
              <>
                <CheckCircle className="w-5 h-5 text-emerald-400 mb-0.5" />
                <span className="text-[10px] font-extrabold leading-tight text-[#F5F5F5]">
                  {currentResult.discount_percentage}% OFF
                </span>
                <span className="text-[8px] text-[#A3A3A3] font-semibold">Locked</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5 text-[#0A0A0A] animate-pulse mb-0.5" />
                <span className="text-xs font-black tracking-wider uppercase">SPIN</span>
                <span className="text-[8px] text-[#262626] font-bold tracking-tighter">1 Try Only</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Spin Error Feedback */}
      {spinError && (
        <div className="mt-3 p-3 rounded-xl bg-rose-950/60 border border-rose-800/60 text-rose-300 text-xs flex items-center gap-2 max-w-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{spinError}</span>
        </div>
      )}

      {/* Result Status Banner */}
      {currentResult && (
        <div className="mt-4 w-full max-w-md p-4 rounded-2xl neo-surface text-center animate-in fade-in zoom-in duration-300 border border-[#D4AF37]/30">
          <div className="flex items-center justify-center gap-2 mb-1">
            <Trophy className="w-5 h-5 text-[#D4AF37]" />
            <h4 className="text-base font-extrabold text-[#F5F5F5] font-serif">
              {currentResult.discount_percentage > 0
                ? `You unlocked ${currentResult.discount_label}!`
                : 'Better Luck Next Time!'}
            </h4>
          </div>

          <p className="text-xs text-[#A3A3A3] mb-3">
            {currentResult.discount_percentage > 0
              ? 'This discount is permanently locked and applied to your course application.'
              : 'The standard registration fee applies for this course.'}
          </p>

          <div className="grid grid-cols-3 gap-2 bg-[#101010] p-2.5 rounded-xl border border-white/5 text-xs">
            <div>
              <div className="text-[10px] text-[#737373]">Regular Fee</div>
              <div className="font-bold text-[#A3A3A3] line-through">৳{courseFee}</div>
            </div>
            <div>
              <div className="text-[10px] text-[#737373]">Discount</div>
              <div className="font-extrabold text-[#F5D77F]">
                {currentResult.discount_percentage}% OFF
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#737373]">Final Fee</div>
              <div className="font-extrabold text-emerald-400 text-sm">
                ৳{currentResult.final_payable_amount}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Celebration Popup Modal */}
      {showCelebrationModal && currentResult && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-sm rounded-3xl neo-surface p-6 text-center space-y-4 border border-[#D4AF37]/40 shadow-2xl relative">
            <div className="w-16 h-16 mx-auto rounded-2xl neo-surface border border-[#D4AF37]/30 flex items-center justify-center text-3xl">
              {currentResult.discount_percentage > 0 ? '🎉' : '🎯'}
            </div>

            <div>
              <span className="text-xs uppercase font-bold tracking-wider text-[#D4AF37]">
                Reg-X Prize Spin
              </span>
              <h3 className="text-2xl font-black text-[#F5F5F5] font-serif mt-1">
                {currentResult.discount_percentage > 0 ? 'Congratulations!' : 'Spin Completed!'}
              </h3>
              <p className="text-sm font-semibold text-[#F5D77F] mt-0.5">
                {currentResult.discount_label}
              </p>
            </div>

            <div className="p-3.5 rounded-2xl neo-inset space-y-1.5 text-xs text-[#D4D4D4] border border-white/5">
              <div className="flex justify-between">
                <span className="text-[#737373]">Course:</span>
                <span className="font-bold truncate max-w-[170px] text-[#F5F5F5]">{courseTitle}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#737373]">Standard Price:</span>
                <span className="font-semibold text-[#A3A3A3]">৳{courseFee}</span>
              </div>
              <div className="flex justify-between text-emerald-400 font-bold border-t border-white/10 pt-1.5 text-sm">
                <span>Final Payable:</span>
                <span>৳{currentResult.final_payable_amount} BDT</span>
              </div>
            </div>

            <button
              onClick={() => setShowCelebrationModal(false)}
              className="w-full py-3 rounded-2xl neo-btn-primary font-bold text-sm"
            >
              Continue to Application Form
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

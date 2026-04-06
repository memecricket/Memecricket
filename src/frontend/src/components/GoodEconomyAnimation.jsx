import React, { useEffect, useState } from 'react';

/**
 * GoodEconomyAnimation — Professional, celebratory animation for
 * bowlers with excellent economy rates (< 6.0 after 2+ overs).
 */
export default function GoodEconomyAnimation({ onComplete }) {
    const [phase, setPhase] = useState('enter');

    useEffect(() => {
        const t1 = setTimeout(() => setPhase('peak'), 500);
        const t2 = setTimeout(() => setPhase('exit'), 3500);
        const t3 = setTimeout(() => onComplete?.(), 4500);
        return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
    }, [onComplete]);

    return (
        <div className="fixed inset-0 pointer-events-none z-[999] overflow-hidden flex items-center justify-center">
            <div className={`absolute inset-0 transition-opacity duration-700 ${phase === 'exit' ? 'opacity-0' : 'opacity-100'}`}
                style={{ background: 'radial-gradient(ellipse at center, rgba(0,40,20,0.8) 0%, rgba(0,0,0,0.95) 100%)' }} />

            {/* Green concentric rings */}
            <div className="absolute inset-0 flex items-center justify-center">
                {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="absolute rounded-full border-2 border-emerald-500/30"
                        style={{
                            width: `${(i + 1) * 25}vmin`,
                            height: `${(i + 1) * 25}vmin`,
                            animation: `ring-pulse 2s ease-in-out ${i * 0.3}s infinite alternate`,
                            opacity: 0.3 - i * 0.05
                        }} />
                ))}
            </div>

            <div className={`relative z-10 text-center transition-all duration-600 ${phase === 'enter' ? 'scale-0 rotate-180 opacity-0' : phase === 'exit' ? 'scale-50 opacity-0' : 'scale-100 rotate-0 opacity-100'}`}>
                <div className="text-[80px] md:text-[120px]"
                    style={{ animation: 'target-pulse 1.2s ease-in-out infinite alternate', filter: 'drop-shadow(0 0 30px rgba(16,185,129,0.6))' }}>
                    🎯
                </div>
                <h1 className="text-3xl md:text-5xl font-black mt-4 tracking-wider"
                    style={{
                        background: 'linear-gradient(135deg, #10B981, #34D399, #6EE7B7)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        filter: 'drop-shadow(0 0 12px rgba(16,185,129,0.5))'
                    }}>
                    INCREDIBLE BOWLING!
                </h1>
                <p className="text-emerald-400/70 text-base md:text-xl mt-2 font-bold tracking-widest uppercase">
                    🏆 Economical spell • Masterclass 🏆
                </p>
            </div>

            <style>{`
                @keyframes ring-pulse {
                    0% { transform: scale(0.95); opacity: 0.2; }
                    100% { transform: scale(1.05); opacity: 0.4; }
                }
                @keyframes target-pulse {
                    0% { transform: scale(1); }
                    100% { transform: scale(1.12); }
                }
            `}</style>
        </div>
    );
}

import React, { useEffect, useState } from 'react';

/**
 * SlowBatterAnimation — Humorous animation for batters with very
 * poor strike rates. Turtle walks across screen with a comedic tone.
 */
export default function SlowBatterAnimation({ onComplete }) {
    const [phase, setPhase] = useState('enter');

    useEffect(() => {
        const t1 = setTimeout(() => setPhase('peak'), 300);
        const t2 = setTimeout(() => setPhase('exit'), 3800);
        const t3 = setTimeout(() => onComplete?.(), 4500);
        return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
    }, [onComplete]);

    return (
        <div className="fixed inset-0 pointer-events-none z-[999] overflow-hidden flex items-center justify-center">
            <div className={`absolute inset-0 transition-opacity duration-700 ${phase === 'exit' ? 'opacity-0' : 'opacity-100'}`}
                style={{ background: 'radial-gradient(ellipse at center, rgba(20,20,30,0.75) 0%, rgba(10,10,15,0.9) 100%)' }} />

            {/* Slow-moving turtle */}
            <div className="absolute flex items-center"
                style={{
                    top: '40%',
                    animation: 'turtle-walk 4s linear forwards',
                    right: '-150px'
                }}>
                <span className="text-[100px] md:text-[140px]"
                    style={{ animation: 'turtle-bob 0.8s ease-in-out infinite', filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.5))' }}>
                    🐢
                </span>
                <span className="text-4xl md:text-5xl ml-4 opacity-60">💤</span>
            </div>

            {/* Text overlay */}
            <div className={`relative z-10 text-center transition-all duration-700 ${phase === 'enter' ? 'opacity-0 translate-y-8' : phase === 'exit' ? 'opacity-0 -translate-y-8' : 'opacity-100 translate-y-0'}`}
                style={{ marginTop: '30vh' }}>
                <h1 className="text-3xl md:text-5xl font-black tracking-wider text-slate-400"
                    style={{ textShadow: '0 0 10px rgba(100,100,120,0.3)' }}>
                    SNAIL PACE 🐌
                </h1>
                <p className="text-slate-600 text-sm md:text-lg mt-2 font-bold tracking-widest uppercase">
                    Time to pick up the pace!
                </p>
            </div>

            <style>{`
                @keyframes turtle-walk {
                    0% { right: -200px; }
                    100% { right: 110vw; }
                }
                @keyframes turtle-bob {
                    0%, 100% { transform: translateY(0) rotate(-2deg); }
                    50% { transform: translateY(-10px) rotate(2deg); }
                }
            `}</style>
        </div>
    );
}

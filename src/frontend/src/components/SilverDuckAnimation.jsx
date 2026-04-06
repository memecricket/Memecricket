import React, { useEffect, useState } from 'react';

/**
 * SilverDuckAnimation — Subdued, mournful animation for a player
 * dismissed for 0 runs after facing multiple deliveries.
 */
export default function SilverDuckAnimation({ onComplete }) {
    const [phase, setPhase] = useState('enter');

    useEffect(() => {
        const t1 = setTimeout(() => setPhase('peak'), 600);
        const t2 = setTimeout(() => setPhase('exit'), 3500);
        const t3 = setTimeout(() => onComplete?.(), 4500);
        return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
    }, [onComplete]);

    return (
        <div className="fixed inset-0 pointer-events-none z-[999] overflow-hidden flex items-center justify-center">
            <div className={`absolute inset-0 transition-opacity duration-700 ${phase === 'exit' ? 'opacity-0' : 'opacity-100'}`}
                style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.88) 100%)' }} />

            {/* Slow falling dots */}
            <div className="absolute inset-0 overflow-hidden">
                {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="absolute rounded-full bg-slate-400/30"
                        style={{
                            width: `${4 + Math.random() * 6}px`,
                            height: `${4 + Math.random() * 6}px`,
                            left: `${Math.random() * 100}%`,
                            top: `-5%`,
                            animation: `silver-drift ${4 + Math.random() * 3}s linear ${Math.random() * 2}s infinite`
                        }} />
                ))}
            </div>

            <div className={`relative z-10 text-center transition-all duration-700 ${phase === 'enter' ? 'translate-x-[100vw]' : phase === 'exit' ? 'translate-x-[-100vw]' : 'translate-x-0'}`}>
                <span className="text-[100px] md:text-[140px] block"
                    style={{
                        filter: 'grayscale(40%) drop-shadow(0 0 20px rgba(192,192,192,0.6))',
                        animation: phase === 'peak' ? 'silver-waddle 1.2s ease-in-out infinite' : 'none'
                    }}>
                    🦆
                </span>
                <h1 className="text-3xl md:text-5xl font-black mt-4 tracking-wider text-slate-300"
                    style={{ textShadow: '0 0 15px rgba(192,192,192,0.4)' }}>
                    SILVER DUCK
                </h1>
                <p className="text-slate-500 text-base md:text-lg mt-2 font-medium tracking-widest uppercase">
                    Fought but fell • Zero runs 😔
                </p>
            </div>

            <style>{`
                @keyframes silver-drift {
                    0% { transform: translateY(-10px); opacity: 0; }
                    20% { opacity: 0.5; }
                    100% { transform: translateY(110vh); opacity: 0; }
                }
                @keyframes silver-waddle {
                    0%, 100% { transform: rotate(-3deg) translateY(0); }
                    25% { transform: rotate(3deg) translateY(-8px); }
                    50% { transform: rotate(-3deg) translateY(0); }
                    75% { transform: rotate(3deg) translateY(-8px); }
                }
            `}</style>
        </div>
    );
}

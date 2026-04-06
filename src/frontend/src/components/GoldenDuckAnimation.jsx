import React, { useEffect, useState } from 'react';

/**
 * GoldenDuckAnimation — Dramatic gold-themed animation for a player
 * dismissed on the very first ball for 0 runs. Premium broadcast feel.
 */
export default function GoldenDuckAnimation({ onComplete }) {
    const [phase, setPhase] = useState('enter');

    useEffect(() => {
        const t1 = setTimeout(() => setPhase('peak'), 800);
        const t2 = setTimeout(() => setPhase('exit'), 3500);
        const t3 = setTimeout(() => onComplete?.(), 4500);
        return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
    }, [onComplete]);

    return (
        <div className="fixed inset-0 pointer-events-none z-[999] overflow-hidden flex items-center justify-center">
            {/* Dark vignette backdrop */}
            <div className={`absolute inset-0 transition-opacity duration-700 ${phase === 'exit' ? 'opacity-0' : 'opacity-100'}`}
                style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.92) 100%)' }} />

            {/* Gold sparkle particles */}
            <div className="absolute inset-0 overflow-hidden">
                {Array.from({ length: 20 }).map((_, i) => (
                    <div key={i} className="absolute text-2xl"
                        style={{
                            left: `${Math.random() * 100}%`,
                            top: `-10%`,
                            animation: `sparkle-fall ${2 + Math.random() * 2}s linear ${Math.random() * 2}s infinite`,
                            opacity: 0.6 + Math.random() * 0.4,
                            fontSize: `${14 + Math.random() * 20}px`
                        }}>✨</div>
                ))}
            </div>

            {/* Central content */}
            <div className={`relative z-10 text-center transition-all duration-700 ${phase === 'enter' ? 'scale-50 opacity-0' : phase === 'exit' ? 'scale-110 opacity-0' : 'scale-100 opacity-100'}`}>
                <div className="relative inline-block">
                    <span className="text-[120px] md:text-[160px] block" style={{ filter: 'drop-shadow(0 0 30px rgba(255,215,0,0.8))' }}>
                        🦆
                    </span>
                    <span className="absolute -top-8 left-1/2 -translate-x-1/2 text-[60px] md:text-[80px]"
                        style={{ animation: 'crown-bounce 1s ease-in-out infinite', filter: 'drop-shadow(0 0 15px gold)' }}>
                        👑
                    </span>
                </div>
                <h1 className="text-4xl md:text-6xl font-black mt-4 tracking-wider"
                    style={{
                        background: 'linear-gradient(135deg, #FFD700, #FFA500, #FFD700)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        textShadow: 'none',
                        filter: 'drop-shadow(0 0 20px rgba(255,215,0,0.5))'
                    }}>
                    GOLDEN DUCK!
                </h1>
                <p className="text-yellow-400/80 text-lg md:text-xl mt-2 font-bold tracking-widest uppercase">
                    Out first ball • Zero runs
                </p>
            </div>

            <style>{`
                @keyframes sparkle-fall {
                    0% { transform: translateY(-20px) rotate(0deg); opacity: 0; }
                    10% { opacity: 1; }
                    90% { opacity: 0.8; }
                    100% { transform: translateY(110vh) rotate(720deg); opacity: 0; }
                }
                @keyframes crown-bounce {
                    0%, 100% { transform: translateX(-50%) translateY(0) rotate(-5deg); }
                    50% { transform: translateX(-50%) translateY(-12px) rotate(5deg); }
                }
            `}</style>
        </div>
    );
}

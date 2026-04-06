import React, { useEffect, useState } from 'react';

/**
 * FireStrikeRateAnimation — Explosive celebration for batters
 * with 200+ strike rate. High-energy broadcast feel.
 */
export default function FireStrikeRateAnimation({ onComplete }) {
    const [phase, setPhase] = useState('enter');

    useEffect(() => {
        const t1 = setTimeout(() => setPhase('peak'), 500);
        const t2 = setTimeout(() => setPhase('exit'), 3500);
        const t3 = setTimeout(() => onComplete?.(), 4500);
        return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
    }, [onComplete]);

    return (
        <div className="fixed inset-0 pointer-events-none z-[999] overflow-hidden flex items-center justify-center">
            <div className={`absolute inset-0 transition-opacity duration-500 ${phase === 'exit' ? 'opacity-0' : 'opacity-100'}`}
                style={{ background: 'radial-gradient(ellipse at bottom, rgba(180,40,0,0.85) 0%, rgba(0,0,0,0.95) 70%)' }} />

            {/* Rising fire emojis from bottom */}
            <div className="absolute inset-0 overflow-hidden">
                {Array.from({ length: 24 }).map((_, i) => (
                    <div key={i} className="absolute text-3xl md:text-4xl"
                        style={{
                            left: `${5 + Math.random() * 90}%`,
                            bottom: `-10%`,
                            animation: `fire-rise ${1.5 + Math.random() * 2}s ease-out ${Math.random() * 1.5}s infinite`,
                            fontSize: `${20 + Math.random() * 30}px`
                        }}>
                        {['🔥', '💥', '⚡'][Math.floor(Math.random() * 3)]}
                    </div>
                ))}
            </div>

            <div className={`relative z-10 text-center transition-all duration-500 ${phase === 'enter' ? 'scale-0 opacity-0' : phase === 'exit' ? 'scale-150 opacity-0' : 'scale-100 opacity-100'}`}>
                <div className="text-[80px] md:text-[120px]" style={{ animation: 'fire-pulse 0.5s ease-in-out infinite alternate' }}>
                    🔥🏏🔥
                </div>
                <h1 className="text-4xl md:text-7xl font-black mt-2 tracking-wider"
                    style={{
                        background: 'linear-gradient(135deg, #FF4500, #FF8C00, #FFD700, #FF4500)',
                        backgroundSize: '300% 100%',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        animation: 'fire-text-shimmer 1.5s ease-in-out infinite',
                        filter: 'drop-shadow(0 0 15px rgba(255,69,0,0.6))'
                    }}>
                    ON FIRE!
                </h1>
                <p className="text-orange-300 text-lg md:text-2xl mt-3 font-black tracking-widest uppercase"
                    style={{ animation: 'fire-pulse 0.8s ease-in-out infinite alternate' }}>
                    ⚡ Strike Rate 200+ ⚡
                </p>
            </div>

            <style>{`
                @keyframes fire-rise {
                    0% { transform: translateY(0) scale(1); opacity: 0.8; }
                    100% { transform: translateY(-110vh) scale(0.3); opacity: 0; }
                }
                @keyframes fire-pulse {
                    0% { transform: scale(1); }
                    100% { transform: scale(1.08); }
                }
                @keyframes fire-text-shimmer {
                    0% { background-position: 0% 50%; }
                    50% { background-position: 100% 50%; }
                    100% { background-position: 0% 50%; }
                }
            `}</style>
        </div>
    );
}

import React, { useEffect, useState } from 'react';

/**
 * BadEconomyAnimation — Humorous animation for bowlers conceding
 * runs at a high rate (economy > 10.0 after 2+ overs).
 */
export default function BadEconomyAnimation({ onComplete }) {
    const [phase, setPhase] = useState('enter');

    useEffect(() => {
        const t1 = setTimeout(() => setPhase('peak'), 400);
        const t2 = setTimeout(() => setPhase('exit'), 3500);
        const t3 = setTimeout(() => onComplete?.(), 4500);
        return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
    }, [onComplete]);

    return (
        <div className="fixed inset-0 pointer-events-none z-[999] overflow-hidden flex items-center justify-center">
            <div className={`absolute inset-0 transition-opacity duration-500 ${phase === 'exit' ? 'opacity-0' : 'opacity-100'}`}
                style={{ background: 'radial-gradient(ellipse at center, rgba(100,0,0,0.8) 0%, rgba(0,0,0,0.93) 100%)' }} />

            {/* Money flying away */}
            <div className="absolute inset-0 overflow-hidden">
                {Array.from({ length: 18 }).map((_, i) => {
                    const angle = (i / 18) * 360;
                    return (
                        <div key={i} className="absolute text-3xl md:text-4xl"
                            style={{
                                left: '50%',
                                top: '50%',
                                animation: `money-fly ${2 + Math.random() * 1.5}s ease-out ${Math.random() * 0.8}s infinite`,
                                '--fly-x': `${Math.cos(angle * Math.PI / 180) * (60 + Math.random() * 40)}vw`,
                                '--fly-y': `${Math.sin(angle * Math.PI / 180) * (60 + Math.random() * 40)}vh`,
                            }}>
                            {['💸', '💰', '🤑', '💵'][Math.floor(Math.random() * 4)]}
                        </div>
                    );
                })}
            </div>

            <div className={`relative z-10 text-center transition-all duration-500 ${phase === 'enter' ? 'scale-150 opacity-0' : phase === 'exit' ? 'opacity-0 translate-y-12' : 'scale-100 opacity-100'}`}>
                <div className="text-[80px] md:text-[110px]"
                    style={{ animation: 'shake 0.4s ease-in-out infinite' }}>
                    😱
                </div>
                <h1 className="text-4xl md:text-6xl font-black mt-2 tracking-wider text-red-400"
                    style={{ textShadow: '0 0 20px rgba(239,68,68,0.5)', animation: 'shake 0.5s ease-in-out infinite' }}>
                    EXPENSIVE!
                </h1>
                <p className="text-red-300/70 text-base md:text-xl mt-2 font-bold tracking-widest uppercase">
                    💸 Runs leaking everywhere! 💸
                </p>
            </div>

            <style>{`
                @keyframes money-fly {
                    0% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
                    100% { transform: translate(calc(-50% + var(--fly-x)), calc(-50% + var(--fly-y))) scale(0.3) rotate(360deg); opacity: 0; }
                }
                @keyframes shake {
                    0%, 100% { transform: translateX(0); }
                    25% { transform: translateX(-5px) rotate(-2deg); }
                    75% { transform: translateX(5px) rotate(2deg); }
                }
            `}</style>
        </div>
    );
}

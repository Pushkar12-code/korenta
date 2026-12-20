import { useRef } from 'react';

export default function SpotlightDomainCard({ children, delayMs = 0 }) {
  const cardRef = useRef(null);

  const handleMouseMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    el.style.setProperty('--mx', `${x}px`);
    el.style.setProperty('--my', `${y}px`);

    // Subtle GPU-friendly 3D tilt (desktop pointer only)
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const rotateY = ((x - rect.width / 2) / rect.width) * 4.5;
      const rotateX = -((y - rect.height / 2) / rect.height) * 4.5;
      el.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-4px)`;
    }
  };

  const handleMouseLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)';
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ animationDelay: `${delayMs}ms` }}
      className="reveal-card spotlight-card group rounded-2xl border border-slate-200 bg-white shadow-sm hover:shadow-[0_24px_48px_-22px_rgba(16,185,129,0.32)]"
    >
      {children}
    </div>
  );
}

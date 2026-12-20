import React from 'react';
import { Code2 } from 'lucide-react';

export default function BrandLogo({ dark = false, showTagline = false, showLegal = false, size = 'md' }) {
  const iconClass = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const glyphClass = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-6 w-6' : 'h-5 w-5';
  const textClass = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`relative ${iconClass} rounded-xl flex items-center justify-center shadow-sm ${
          dark
            ? 'bg-gradient-to-br from-emerald-500 to-cyan-500 text-[#0B1120]'
            : 'bg-[#0B1120] text-emerald-400 border border-emerald-500/20'
        }`}
      >
        <Code2 className={glyphClass} strokeWidth={2.5} />
      </div>
      <div className="flex flex-col leading-none">
        <span className={`font-display font-extrabold tracking-tight ${textClass}`}>
          <span className={dark ? 'text-white' : 'text-[#0B1120]'}>Code</span>
          <span className={dark ? 'text-emerald-400' : 'text-emerald-600'}>Mint</span>
          {showLegal && (
            <span
              className={`ml-1.5 text-[10px] font-bold uppercase tracking-widest align-middle ${
                dark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              Technologies
            </span>
          )}
        </span>
        {showTagline && (
          <span
            className={`mt-1 text-[10px] font-medium tracking-wide ${
              dark ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            Build Real Skills. Mint Your Proof.
          </span>
        )}
      </div>
    </div>
  );
}

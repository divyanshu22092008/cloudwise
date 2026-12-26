import React from 'react';
import { Loader2 } from 'lucide-react';

export default function LoadingState({ message = 'Calculating your cloud options...' }) {
  return (
    <div className="cw-card flex flex-col items-center justify-center py-12 px-6 text-center animate-fade-up">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF4C2] text-[#202020] mb-3">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
      <p className="text-sm font-semibold text-[#202020]">{message}</p>
      <p className="text-xs text-[#69675F] mt-1">
        Evaluating ABES Cloud rate card and 24-hour elasticity curve
      </p>
    </div>
  );
}

import React from 'react';
import { ShieldCheck } from 'lucide-react';
import type { SignedQRToken } from '../types/session';

interface QRDisplayProps {
  qrDataUrl: string;
  token: SignedQRToken | null;
  secondsRemaining: number;
  rotationDuration?: number;
}

export const QRDisplay: React.FC<QRDisplayProps> = ({
  qrDataUrl,
  token,
  secondsRemaining,
  rotationDuration = 15,
}) => {
  const progressPct = Math.max(0, Math.min(100, (secondsRemaining / rotationDuration) * 100));

  return (
    <div className="flex flex-col items-center">
      <div className="relative rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 shadow-sm">
        {/* Corner brackets */}
        <div className="pointer-events-none absolute top-3 left-3 h-5 w-5 border-t-2 border-l-2 border-navy-900 rounded-tl-md" />
        <div className="pointer-events-none absolute top-3 right-3 h-5 w-5 border-t-2 border-r-2 border-navy-900 rounded-tr-md" />
        <div className="pointer-events-none absolute bottom-3 left-3 h-5 w-5 border-b-2 border-l-2 border-navy-900 rounded-bl-md" />
        <div className="pointer-events-none absolute bottom-3 right-3 h-5 w-5 border-b-2 border-r-2 border-navy-900 rounded-br-md" />

        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt="Teacher-controlled rotating attendance QR code"
            className="h-64 w-64 sm:h-80 sm:w-80 object-contain select-none"
          />
        ) : (
          <div className="h-64 w-64 sm:h-80 sm:w-80 flex items-center justify-center rounded-xl bg-slate-50 text-xs text-slate-500">
            Generating signed QR token...
          </div>
        )}
      </div>

      {/* Rotation Countdown Bar */}
      <div className="mt-5 w-full max-w-xs space-y-2">
        <div className="flex items-center justify-between text-xs font-medium">
          <span className="text-slate-600 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-indigo-600" />
            ECDSA P-256 Signed
          </span>
          <span className="font-mono font-semibold text-navy-900 tabular-nums">
            Rotates in {secondsRemaining}s
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-linear-to-r from-navy-900 via-indigo-600 to-purple-600 transition-transform duration-300 origin-left"
            style={{ transform: `scaleX(${progressPct / 100})` }}
          />
        </div>
        {token && (
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 tabular-nums pt-1">
            <span>Token: {token.payload.tokenId}</span>
            <span>Window #{token.payload.timeWindow}</span>
          </div>
        )}
      </div>
    </div>
  );
};

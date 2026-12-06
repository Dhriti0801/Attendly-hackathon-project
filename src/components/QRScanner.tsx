import React, { useEffect, useId, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, ClipboardPaste, ImageUp } from 'lucide-react';

interface QRScannerProps {
  onScanSuccess: (decodedText: string) => void;
  onCameraError?: (message: string) => void;
  disabled?: boolean;
}

export const QRScanner: React.FC<QRScannerProps> = ({
  onScanSuccess,
  onCameraError,
  disabled,
}) => {
  const reactId = useId().replace(/:/g, '');
  const scannerElementId = `attendly-qr-reader-${reactId}`;
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStatus, setCameraStatus] = useState<string>('');
  const [manualOpen, setManualOpen] = useState(false);
  const [manualText, setManualText] = useState('');

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
      } catch {
        // ignore stop errors
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    if (disabled) return;
    setCameraStatus('');
    try {
      const instance = new Html5Qrcode(scannerElementId);
      scannerRef.current = instance;
      await instance.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        async (decodedText) => {
          await stopCamera();
          onScanSuccess(decodedText);
        },
        () => {
          // ignore per-frame decode misses
        }
      );
      setCameraActive(true);
    } catch (err) {
      const msg =
        err instanceof Error && /permission|notallowed|denied/i.test(err.message)
          ? 'Camera permission required.'
          : 'Camera permission required. Allow camera access or upload/paste a scanned QR token.';
      setCameraStatus(msg);
      onCameraError?.(msg);
      setCameraActive(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCameraStatus('');
    try {
      const tempScanner = new Html5Qrcode(`${scannerElementId}-file`);
      const decoded = await tempScanner.scanFile(file, false);
      tempScanner.clear();
      onScanSuccess(decoded);
    } catch {
      setCameraStatus('Could not decode a valid Attendly QR code from that image.');
    } finally {
      e.target.value = '';
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualText.trim()) return;
    onScanSuccess(manualText.trim());
  };

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-navy-950 text-white">
        <div id={scannerElementId} className="min-h-[260px] w-full flex items-center justify-center">
          {!cameraActive && (
            <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
              <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl border border-white/15 bg-white/5">
                <Camera className="w-8 h-8 text-indigo-300" />
              </div>
              <p className="mt-4 text-sm font-medium text-white">
                Point camera at teacher’s projected QR code
              </p>
              <p className="mt-1 text-xs text-slate-300 max-w-xs">
                Signature and 15-second expiry are verified locally on your device, even offline.
              </p>
            </div>
          )}
        </div>

        {cameraActive && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="relative h-56 w-56 rounded-xl border-2 border-indigo-400/80">
              <div className="animate-scan-sweep absolute left-2 right-2 top-0 h-0.5 bg-linear-to-r from-blue-400 via-purple-400 to-blue-400 shadow-sm" />
            </div>
          </div>
        )}
      </div>

      {/* Hidden container for html5-qrcode file scan */}
      <div id={`${scannerElementId}-file`} className="hidden" />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageUpload}
        className="hidden"
      />

      {cameraStatus && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
          {cameraStatus}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {!cameraActive ? (
          <button
            type="button"
            disabled={disabled}
            onClick={startCamera}
            className="sm:col-span-1 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Camera className="w-4 h-4" />
            Open Camera
          </button>
        ) : (
          <button
            type="button"
            onClick={stopCamera}
            className="sm:col-span-1 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 cursor-pointer whitespace-nowrap"
          >
            <CameraOff className="w-4 h-4" />
            Stop Camera
          </button>
        )}

        <button
          type="button"
          disabled={disabled}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
        >
          <ImageUp className="w-4 h-4" />
          Scan QR Image
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => setManualOpen(!manualOpen)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
        >
          <ClipboardPaste className="w-4 h-4" />
          Paste Token
        </button>
      </div>

      {manualOpen && (
        <form onSubmit={handleManualSubmit} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
          <label className="block text-xs font-medium text-slate-700">
            Paste Signed QR Token JSON (single-device verification)
          </label>
          <textarea
            rows={3}
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
            placeholder='{"payload":{"v":1,"sessionId":"SES-..."},"signature":"..."}'
            className="w-full rounded-lg border border-slate-300 bg-white p-2.5 font-mono text-xs text-slate-800 focus:border-indigo-600 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800 cursor-pointer"
          >
            Validate Scanned Token
          </button>
        </form>
      )}
    </div>
  );
};

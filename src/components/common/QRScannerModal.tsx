import React, { useState, useEffect, useRef } from 'react';
import jsQR from 'jsqr';
import { Camera, X, RefreshCw, CheckCircle2, AlertCircle, Search } from 'lucide-react';

interface QRScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (passkey: string) => void;
  title?: string;
  subtitle?: string;
  samplePasskeys?: { passkey: string; label: string; type: string }[];
}

export const QRScannerModal: React.FC<QRScannerModalProps> = ({
  isOpen,
  onClose,
  onScanSuccess,
  title = 'Scan Access Pass / QR Code',
  subtitle = 'Point camera at visitor pass or enter passkey manually',
  samplePasskeys = [],
}) => {
  const [manualCode, setManualCode] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameId = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }

    startCamera();
    return () => {
      stopCamera();
    };
  }, [isOpen]);

  const startCamera = async () => {
    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Camera API not supported on this browser/environment.');
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        videoRef.current.play();
        setCameraActive(true);
        requestAnimationFrame(tick);
      }
    } catch (err: any) {
      console.warn('Camera stream error:', err);
      setCameraError('Camera access unavailable. Use manual code or quick select below.');
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
    }
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  const tick = () => {
    if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
      if (!canvasRef.current) return;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        canvas.height = videoRef.current.videoHeight;
        canvas.width = videoRef.current.videoWidth;
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert',
        });

        if (code && code.data) {
          stopCamera();
          onScanSuccess(code.data);
          return;
        }
      }
    }
    animationFrameId.current = requestAnimationFrame(tick);
  };

  if (!isOpen) return null;

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualCode.trim()) {
      stopCamera();
      onScanSuccess(manualCode.trim());
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#111111] border border-gray-700 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl text-white">
        {/* Header */}
        <div className="p-4 bg-[#161616] border-b border-gray-800 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Camera className="w-5 h-5 text-indigo-400" />
            <div>
              <h3 className="text-sm font-bold text-gray-100">{title}</h3>
              <p className="text-[11px] text-gray-400">{subtitle}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-[#1a1a1a] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Video / Camera Viewport */}
        <div className="p-5 space-y-4">
          <div className="relative aspect-video bg-black rounded-xl overflow-hidden border border-gray-800 flex items-center justify-center">
            {cameraActive ? (
              <>
                <video ref={videoRef} className="w-full h-full object-cover" />
                <canvas ref={canvasRef} className="hidden" />
                {/* Scanner Target Box Overlay */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-48 h-48 border-2 border-indigo-400/80 rounded-2xl relative animate-pulse">
                    <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-indigo-400 -mt-1 -ml-1"></div>
                    <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-indigo-400 -mt-1 -mr-1"></div>
                    <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-indigo-400 -mb-1 -ml-1"></div>
                    <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-indigo-400 -mb-1 -mr-1"></div>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center p-6 space-y-2">
                <Camera className="w-10 h-10 text-gray-600 mx-auto mb-2" />
                <p className="text-xs text-gray-400">{cameraError || 'Camera scanner inactive'}</p>
                <button
                  onClick={startCamera}
                  className="px-3 py-1.5 bg-[#1a1a1a] hover:bg-[#222222] border border-gray-700 rounded-lg text-xs text-indigo-400 font-medium inline-flex items-center space-x-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry Camera Stream</span>
                </button>
              </div>
            )}
          </div>

          {/* Manual Numeric / Passkey Input */}
          <form onSubmit={handleManualSubmit} className="space-y-2">
            <label className="block text-xs font-semibold text-gray-300">Or Enter Passkey Code</label>
            <div className="flex space-x-2">
              <input
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="e.g. QR-SCHED-THORNE-991"
                className="flex-1 bg-[#1a1a1a] border border-gray-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 font-mono"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-xs font-semibold shadow transition cursor-pointer"
              >
                Verify
              </button>
            </div>
          </form>

          {/* Quick Select Pre-seeded Passes */}
          {samplePasskeys.length > 0 && (
            <div className="pt-2 border-t border-gray-800">
              <span className="text-[11px] font-semibold text-gray-400 block mb-2">Quick Test Passkeys:</span>
              <div className="grid grid-cols-1 gap-1.5 max-h-36 overflow-y-auto">
                {samplePasskeys.map((p) => (
                  <button
                    key={p.passkey}
                    onClick={() => {
                      stopCamera();
                      onScanSuccess(p.passkey);
                    }}
                    className="w-full text-left px-3 py-2 bg-[#1a1a1a] hover:bg-[#222222] border border-gray-800 hover:border-indigo-500/50 rounded-xl transition flex items-center justify-between cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-medium text-gray-200">{p.label}</div>
                      <div className="text-[10px] font-mono text-indigo-400">{p.passkey}</div>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#222222] text-gray-300">{p.type}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

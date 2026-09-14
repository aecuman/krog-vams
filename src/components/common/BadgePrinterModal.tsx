import React, { useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { Visitor } from '../../types';
import { Printer, X, ShieldCheck, UserCheck, Calendar, Clock, Building2 } from 'lucide-react';

interface BadgePrinterModalProps {
  visitor: Visitor | null;
  isOpen: boolean;
  onClose: () => void;
}

export const BadgePrinterModal: React.FC<BadgePrinterModalProps> = ({ visitor, isOpen, onClose }) => {
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (visitor && qrCanvasRef.current) {
      QRCode.toCanvas(qrCanvasRef.current, visitor.qr_passkey, {
        width: 130,
        margin: 1,
        color: {
          dark: '#0f172a',
          light: '#ffffff',
        },
      });
    }
  }, [visitor, isOpen]);

  if (!isOpen || !visitor) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#111111] border border-gray-700 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl text-white">
        {/* Header */}
        <div className="p-4 bg-[#161616] border-b border-gray-800 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Printer className="w-5 h-5 text-indigo-400" />
            <h3 className="text-sm font-bold text-gray-100">Official Visitor Pass Ready</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-gray-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Card Area */}
        <div className="p-6">
          <div
            id="printable-badge"
            className="bg-white text-slate-900 rounded-2xl p-6 border-2 border-slate-300 shadow-lg text-center relative overflow-hidden"
          >
            {/* Header Ribbon */}
            <div className="bg-slate-900 text-white -mx-6 -mt-6 p-3 mb-4 flex items-center justify-between px-6">
              <div className="flex items-center space-x-1.5 font-black tracking-wider text-xs">
                <Building2 className="w-4 h-4 text-indigo-400" />
                <span>ST. JUDE INTERNATIONAL ACADEMY</span>
              </div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-300">
                {visitor.visitor_type} PASS
              </span>
            </div>

            {/* Badge Number */}
            <div className="text-xs font-mono font-black text-indigo-700 tracking-wider">
              {visitor.badge_number || 'BADGE-#042'}
            </div>

            {/* Visitor Name */}
            <h2 className="text-xl font-black text-slate-900 mt-1 uppercase tracking-tight">
              {visitor.visitor_name}
            </h2>

            {/* Purpose & Host */}
            <div className="my-3 py-2 border-y border-slate-200 text-xs space-y-1">
              <div className="text-slate-600">
                <span className="font-semibold text-slate-800">Authorized Host:</span> {visitor.host_name || 'School Staff'}
              </div>
              <div className="text-slate-500 italic truncate max-w-xs mx-auto">"{visitor.purpose}"</div>
              {visitor.vehicle_plate && (
                <div className="text-[11px] text-slate-600">
                  <span className="font-semibold">Vehicle Plate:</span> {visitor.vehicle_plate}
                </div>
              )}
            </div>

            {/* QR Code */}
            <div className="flex justify-center my-2">
              <canvas ref={qrCanvasRef} className="rounded-lg shadow-sm" />
            </div>

            {/* Timestamp & Security Note */}
            <div className="mt-3 text-[10px] text-slate-500 flex justify-between items-center border-t border-slate-100 pt-2">
              <span className="flex items-center">
                <Clock className="w-3 h-3 mr-1 text-slate-400" />
                Issued: {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
              <span className="flex items-center font-semibold text-emerald-700">
                <ShieldCheck className="w-3 h-3 mr-1" />
                Identity Verified
              </span>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="p-4 bg-[#161616] border-t border-gray-800 flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-[#1a1a1a] hover:bg-[#222222] text-gray-300 border border-gray-700 rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            Close
          </button>
          <button
            onClick={handlePrint}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-md transition flex items-center space-x-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Badge (Thermal / Paper)</span>
          </button>
        </div>
      </div>
    </div>
  );
};

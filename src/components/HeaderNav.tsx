import React from 'react';
import { Download } from 'lucide-react';
import appIconImg from '../assets/images/app_meter_icon_1788727678794.jpg';

interface HeaderNavProps {
  onOpenExport?: () => void;
}

export const HeaderNav: React.FC<HeaderNavProps> = ({ onOpenExport }) => {
  return (
    <header className="border-b border-white/10 bg-black/55 backdrop-blur-xl sticky top-0 z-40 transition-colors">
      <div className="max-w-md mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img
            src={appIconImg}
            alt="Parking♠️Timer App Icon"
            className="h-8 w-8 rounded-lg object-cover border border-white/20 shadow-md"
            referrerPolicy="no-referrer"
          />
          <h1 className="text-sm font-bold text-white tracking-wide drop-shadow-sm flex items-center gap-1">
            <span>Parking♠️Timer</span>
          </h1>
        </div>

        {onOpenExport && (
          <button
            onClick={onOpenExport}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400/15 border border-amber-400/30 text-amber-300 hover:bg-amber-400/25 transition-all text-xs font-semibold shadow-sm"
            title="Export to GitHub or Download Files"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export</span>
          </button>
        )}
      </div>
    </header>
  );
};

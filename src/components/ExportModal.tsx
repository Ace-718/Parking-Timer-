import React, { useState } from 'react';
import { X, Download, Copy, Check, Github, FileCode, Archive, Sparkles, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({ isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownloadFile = async (url: string, filename: string) => {
    try {
      setIsDownloading(true);
      const res = await fetch(url);
      if (!res.ok) throw new Error('File not found');
      const blob = await res.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);
    } catch {
      // Fallback
      window.open(url, '_blank');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleCopyCode = async () => {
    try {
      const res = await fetch('/standalone-index.html');
      const text = await res.text();
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (e) {
      console.error(e);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="w-full max-w-lg bg-neutral-900/95 border border-white/15 rounded-2xl shadow-2xl p-5 md:p-6 text-neutral-100 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center text-amber-400">
              <Github className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Export Parking♠️Timer</h2>
              <p className="text-xs text-neutral-400">Download files or copy code for GitHub</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3.5 text-sm">
          {/* Option 1: AI Studio Direct Export (Easiest) */}
          <div className="p-3.5 rounded-xl bg-gradient-to-r from-amber-500/10 to-blue-500/10 border border-amber-500/30">
            <div className="flex items-center gap-2 text-amber-300 font-semibold text-xs uppercase tracking-wider mb-1">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Fastest Method (No Downloads Needed)</span>
            </div>
            <p className="text-xs text-neutral-300 leading-relaxed mb-2">
              In Google AI Studio on your screen, tap the top menu (<strong>⋮</strong> or Settings) and select <strong>&quot;Export to GitHub&quot;</strong>. AI Studio will push all files directly into your GitHub account with 1 tap.
            </p>
          </div>

          {/* Option 2: Download Full GitHub ZIP */}
          <div className="p-3.5 rounded-xl bg-black/50 border border-white/10">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Archive className="h-4 w-4 text-emerald-400" />
                <span className="font-semibold text-neutral-200">Complete GitHub ZIP</span>
              </div>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-bold">
                All Assets
              </span>
            </div>
            <p className="text-xs text-neutral-400 mb-3">
              Includes <code>index.html</code>, Ace meter icons, audio alarms, manifest, and CSS.
            </p>
            <button
              onClick={() => handleDownloadFile('/parking-timer-github-ready.zip', 'parking-timer-github-ready.zip')}
              disabled={isDownloading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-semibold text-xs shadow-lg shadow-emerald-900/30 transition-all"
            >
              <Download className="h-4 w-4" />
              <span>{isDownloading ? 'Downloading...' : 'Download ZIP to Phone / PC'}</span>
            </button>
          </div>

          {/* Option 3: Direct 1-Tap index.html file */}
          <div className="p-3.5 rounded-xl bg-black/50 border border-white/10">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <FileCode className="h-4 w-4 text-sky-400" />
                <span className="font-semibold text-neutral-200">Download index.html</span>
              </div>
              <span className="text-[10px] bg-sky-500/20 text-sky-400 px-2 py-0.5 rounded-full font-bold">
                1-File GitHub Ready
              </span>
            </div>
            <p className="text-xs text-neutral-400 mb-3">
              Self-contained HTML file with embedded styling, timer logic, and sound alarms. Ready to upload directly to GitHub.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleDownloadFile('/standalone-index.html', 'index.html')}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 bg-sky-600 hover:bg-sky-500 text-white rounded-xl font-semibold text-xs transition-colors shadow-md shadow-sky-900/30"
              >
                <Download className="h-4 w-4" />
                <span>Save index.html</span>
              </button>

              <button
                onClick={handleCopyCode}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 bg-white/10 border border-white/15 hover:bg-white/20 text-neutral-200 rounded-xl font-medium text-xs transition-colors"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? 'Code Copied!' : 'Copy Code'}</span>
              </button>
            </div>
          </div>

          {/* Quick GitHub Guide */}
          <div className="p-3 rounded-xl bg-neutral-950/60 border border-white/5 text-xs text-neutral-400 space-y-1.5">
            <div className="font-bold text-neutral-300 mb-1">To Publish on GitHub Pages:</div>
            <div>1. In GitHub &rarr; Click <strong>Add file</strong> &rarr; <strong>Upload files</strong> (or create <code>index.html</code> and paste the copied code).</div>
            <div>2. Go to <strong>Settings</strong> &rarr; <strong>Pages</strong>.</div>
            <div>3. Set Branch to <strong>main</strong> and click <strong>Save</strong>.</div>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-white/10 hover:bg-white/15 text-neutral-200 rounded-xl text-xs font-semibold transition-colors"
          >
            Done
          </button>
        </div>
      </motion.div>
    </div>
  );
};

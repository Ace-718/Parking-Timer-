import React, { useState, useEffect } from 'react';
import { Smartphone, Download, Check, ExternalLink, Shield } from 'lucide-react';

export const PwaInstallBanner: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSModal, setShowIOSModal] = useState(false);

  useEffect(() => {
    // Check if running standalone
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstall = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
    } else if (isIOS) {
      setShowIOSModal(true);
    }
  };

  return (
    <>
      <div className="rounded-xl bg-slate-900/60 border border-slate-800/80 p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400 shrink-0">
            <Smartphone className="h-4 w-4" />
          </div>
          <div>
            <span className="font-semibold text-slate-200 block">Phone & GitHub Pages Ready</span>
            <span className="text-slate-400">Embedded manifest & SVG icon for instant 1-tap download</span>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {deferredPrompt && (
            <button
              type="button"
              id="install-pwa-btn"
              onClick={handleInstallClick}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold transition whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Install App</span>
            </button>
          )}

          {isIOS && !isInstalled && (
            <button
              type="button"
              id="ios-install-guide-btn"
              onClick={() => setShowIOSModal(true)}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-medium transition whitespace-nowrap"
            >
              Add to iPhone
            </button>
          )}

          <a
            href="/download.html"
            id="open-download-page-btn"
            className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600/90 hover:bg-emerald-500 text-white font-semibold transition whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>/download.html</span>
          </a>
        </div>
      </div>

      {/* iOS Safari Guide Modal */}
      {showIOSModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-5 text-center shadow-2xl">
            <div className="h-10 w-10 mx-auto mb-3 rounded-full bg-sky-500/10 flex items-center justify-center text-sky-400">
              <Smartphone className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-white mb-2">Install on iPhone / iPad</h3>
            <div className="text-left text-xs text-slate-300 space-y-2 mb-4 bg-slate-950 p-3.5 rounded-xl border border-slate-800">
              <p>1. Open this app in <strong>Safari</strong>.</p>
              <p>2. Tap the <strong>Share</strong> button (box with upward arrow) at the bottom.</p>
              <p>3. Scroll down and tap <strong>Add to Home Screen</strong>.</p>
              <p>4. The app runs in full-screen standalone mode with your VIP access saved!</p>
            </div>
            <button
              type="button"
              onClick={() => setShowIOSModal(false)}
              className="w-full py-2.5 rounded-xl bg-slate-800 text-white font-semibold text-xs hover:bg-slate-700 transition"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};

import React, { useState } from 'react';
import { Lock, KeyRound, Eye, EyeOff, Sparkles, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import appIconImg from '../assets/images/app_meter_icon_1788727678794.jpg';

interface VipLockScreenProps {
  onUnlock: () => void;
}

export const VipLockScreen: React.FC<VipLockScreenProps> = ({ onUnlock }) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPass = password.trim();

    // User requirement: Password [ Ace ] that unlocks once per device
    if (cleanPass.toLowerCase() === 'ace') {
      setError(null);
      setIsSuccess(true);
      // Persist unlock once per device
      try {
        localStorage.setItem('meter_vip_unlocked_device', 'true');
        localStorage.setItem('meter_vip_unlocked_at', new Date().toISOString());
      } catch (err) {
        console.warn('LocalStorage error:', err);
      }
      setTimeout(() => {
        onUnlock();
      }, 700);
    } else {
      setError('Incorrect password. Please try again.');
      setPassword('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md px-4 py-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-md rounded-2xl bg-black/65 border border-white/10 p-6 md:p-8 shadow-2xl shadow-black/90 backdrop-blur-2xl"
      >
        {/* VIP Shield / App Icon Badge */}
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-4 flex items-center justify-center">
            <div className="h-20 w-20 rounded-2xl overflow-hidden border-2 border-amber-400/40 shadow-xl shadow-amber-500/10 bg-black/60 flex items-center justify-center">
              <img
                src={appIconImg}
                alt="Ace Parking Meter Icon"
                className="h-full w-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="absolute -top-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 text-black text-[11px] font-black shadow-md">
              VIP
            </div>
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-white mb-1">
            {isSuccess ? 'Device Authorized!' : 'VIP Protected Access'}
          </h2>
          <p className="text-sm text-neutral-400 mb-6 max-w-xs">
            {isSuccess
              ? 'Device authorized. Loading parking meter timer...'
              : 'Enter password to unlock this device and access the parking meter timer.'}
          </p>
        </div>

        {/* Unlock Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="vip-password-input"
              className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1.5"
            >
              Enter password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-500">
                <KeyRound className="h-4 w-4" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                id="vip-password-input"
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Enter password"
                disabled={isSuccess}
                autoFocus
                className="w-full rounded-xl bg-black/55 border border-white/10 pl-10 pr-11 py-3 text-sm text-white placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400 transition"
              />
              <button
                type="button"
                id="toggle-password-visibility"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-neutral-500 hover:text-neutral-300 transition"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="rounded-lg bg-red-950/40 border border-red-800/60 p-2.5 text-xs text-red-300 flex items-center gap-2"
              >
                <Lock className="h-3.5 w-3.5 shrink-0 text-red-400" />
                <span>{error}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            type="submit"
            id="vip-unlock-btn"
            disabled={isSuccess || !password.trim()}
            className={`w-full flex items-center justify-center gap-2 rounded-xl py-3.5 px-4 font-semibold text-sm transition shadow-lg ${
              isSuccess
                ? 'bg-emerald-600 text-white shadow-emerald-950/40'
                : 'bg-gradient-to-r from-amber-500 to-emerald-600 hover:from-amber-400 hover:to-emerald-500 text-black font-bold shadow-amber-950/30 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99]'
            }`}
          >
            {isSuccess ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>Access Granted</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Unlock Device</span>
              </>
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
};

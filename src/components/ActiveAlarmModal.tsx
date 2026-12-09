import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { MeterTicket } from '../types';
import { ShieldAlert, Plus, Sparkles } from 'lucide-react';

interface ActiveAlarmModalProps {
  reason: 'reminder' | 'expired';
  ticket: MeterTicket;
  currentTime: number;
  snoozeDurationMinutes?: number;
  onDismiss: () => void;
  onSnooze: (minutes?: number) => void;
  onExtendTicket: (additionalMinutes: number) => void;
}

export const ActiveAlarmModal: React.FC<ActiveAlarmModalProps> = ({
  reason,
  ticket,
  currentTime,
  snoozeDurationMinutes = 10,
  onDismiss,
  onSnooze,
  onExtendTicket,
}) => {
  const [sliderPosition, setSliderPosition] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const sliderTrackRef = useRef<HTMLDivElement>(null);
  const maxDragWidthRef = useRef<number>(220);

  // Live time for the giant iOS digital clock
  const [nowDate, setNowDate] = useState<Date>(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNowDate(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const hours = nowDate.getHours();
  const minutes = nowDate.getMinutes();
  const timeString = `${hours % 12 || 12}:${minutes.toString().padStart(2, '0')}`;
  const ampm = hours >= 12 ? 'PM' : 'AM';

  const remainingMs = ticket.isActive ? ticket.expiresAt - currentTime : 0;
  const isExpired = reason === 'expired' || remainingMs <= 0;
  const remainingMinutesNum = Math.max(0, Math.ceil(remainingMs / (60 * 1000)));

  // Drag handlers for the iOS "slide to stop"
  const handleTouchStart = () => {
    setIsDragging(true);
    if (sliderTrackRef.current) {
      maxDragWidthRef.current = sliderTrackRef.current.clientWidth - 56;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || !sliderTrackRef.current) return;
    const touch = e.touches[0];
    const rect = sliderTrackRef.current.getBoundingClientRect();
    const offsetX = touch.clientX - rect.left - 28;
    const clamped = Math.max(0, Math.min(offsetX, maxDragWidthRef.current));
    setSliderPosition(clamped);

    // If dragged at least 80% to the right, trigger stop
    if (clamped >= maxDragWidthRef.current * 0.8) {
      setIsDragging(false);
      onDismiss();
    }
  };

  const handleTouchEnd = () => {
    if (sliderPosition < maxDragWidthRef.current * 0.8) {
      setSliderPosition(0);
    }
    setIsDragging(false);
  };

  const handleMouseDown = () => {
    setIsDragging(true);
    if (sliderTrackRef.current) {
      maxDragWidthRef.current = sliderTrackRef.current.clientWidth - 56;
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !sliderTrackRef.current) return;
    const rect = sliderTrackRef.current.getBoundingClientRect();
    const offsetX = e.clientX - rect.left - 28;
    const clamped = Math.max(0, Math.min(offsetX, maxDragWidthRef.current));
    setSliderPosition(clamped);

    if (clamped >= maxDragWidthRef.current * 0.8) {
      setIsDragging(false);
      onDismiss();
    }
  };

  const handleMouseUp = () => {
    if (sliderPosition < maxDragWidthRef.current * 0.8) {
      setSliderPosition(0);
    }
    setIsDragging(false);
  };

  return (
    <motion.div
      id="active-alarm-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex flex-col justify-between bg-black text-white select-none overflow-hidden px-6 pt-10 pb-8 sm:py-14"
      onMouseUp={handleMouseUp}
      onMouseMove={handleMouseMove}
    >
      {/* Top Header Section - Pixel-Perfect Match to IMG_0395.jpeg */}
      <div className="flex flex-col items-center justify-center pt-2 space-y-2.5">
        {/* Brand App Pill with spade icons */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-neutral-900/90 border border-neutral-800 text-[11px] text-neutral-300 shadow-inner">
          <span className="text-neutral-400 font-bold">♠️</span>
          <span className="font-semibold tracking-wider uppercase text-[10px]">PARKING</span>
          <span className="text-neutral-400 font-bold">♠️</span>
          <span className="font-semibold tracking-wider uppercase text-[10px]">TIMER GUARDIAN</span>
        </div>

        {/* The Exact iOS Header: Bell Ring + 🅿️ PARKING METER 🅿️ */}
        <div className="flex items-center justify-center gap-2 text-neutral-200 font-bold tracking-widest text-sm uppercase mt-0.5">
          {/* Authentic orange ringing bell icon */}
          <svg className="w-5 h-5 text-amber-500 fill-none stroke-current stroke-2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.73 21a2 2 0 0 1-3.46 0" />
            {/* Sound waves on side */}
            <path strokeLinecap="round" d="M2 5a3 3 0 0 1 0 5" />
            <path strokeLinecap="round" d="M22 5a3 3 0 0 0 0 5" />
          </svg>
          <span className="bg-[#007AFF] text-white font-extrabold text-[11px] px-1.5 py-0.5 rounded leading-none shadow-sm">P</span>
          <span className="tracking-widest font-semibold text-white text-sm">PARKING METER</span>
          <span className="bg-[#007AFF] text-white font-extrabold text-[11px] px-1.5 py-0.5 rounded leading-none shadow-sm">P</span>
        </div>

        {/* Giant Ultra-Crisp Apple Alarm Clock: 11:56 AM */}
        <div className="flex items-baseline justify-center font-semibold tracking-tight text-white select-none mt-1">
          <span className="text-7xl sm:text-8xl md:text-9xl font-sans tracking-tight leading-none font-medium">
            {timeString}
          </span>
          <span className="text-2xl sm:text-3xl font-sans text-neutral-400 ml-2 font-normal">
            {ampm}
          </span>
        </div>

        {/* Golden Outline Pill: ✦ TIME TO WALK BACK TO VEHICLE! */}
        <div className="flex flex-col items-center text-center px-4 max-w-sm pt-1">
          {isExpired ? (
            <div className="px-4 py-1.5 rounded-full border border-red-500/80 bg-red-950/20 text-red-400 text-xs font-bold uppercase tracking-wider flex items-center gap-2">
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>TICKET EXPIRED! RETURN TO VEHICLE!</span>
            </div>
          ) : (
            <div className="px-4 py-1.5 rounded-full border border-amber-500/70 bg-amber-950/20 text-amber-400 text-xs font-bold uppercase tracking-wide flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              <span>TIME TO WALK BACK TO VEHICLE!</span>
            </div>
          )}

          {/* Subtext info */}
          <p className="text-neutral-400 text-xs sm:text-sm mt-2 font-normal">
            {isExpired ? (
              <span className="text-red-400 font-medium">
                Your meter expired. Head back now to avoid a citation.
              </span>
            ) : (
              <span>
                You have <strong className="text-amber-400 font-bold">{remainingMinutesNum} mins</strong> left before your meter ticket expires.
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Middle Optional Quick Add Time Pill */}
      <div className="flex justify-center my-auto py-2">
        <button
          type="button"
          id="alarm-quick-add-15m-btn"
          onClick={() => {
            onExtendTicket(15);
            onDismiss();
          }}
          className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-neutral-900/90 hover:bg-neutral-800 border border-white/10 text-neutral-300 text-xs font-medium active:scale-95 transition shadow-lg"
        >
          <Plus className="h-3.5 w-3.5 text-emerald-400" />
          <span>Add 15m to Meter</span>
        </button>
      </div>

      {/* Bottom Controls - Exact Match to iOS Alarm Buttons in IMG_0395.jpeg */}
      <div className="w-full max-w-sm mx-auto space-y-4 pb-2">
        {/* Big Orange iPhone Snooze Pill Button */}
        <button
          type="button"
          id="alarm-snooze-btn"
          onClick={() => onSnooze(snoozeDurationMinutes)}
          className="w-full py-4 sm:py-5 rounded-full bg-[#f99b26] hover:bg-[#e68d1f] active:scale-[0.98] text-black font-semibold text-2xl tracking-tight shadow-xl shadow-amber-950/20 transition duration-150 text-center flex items-center justify-center"
        >
          Snooze
        </button>

        {/* Authentic iOS "Slide to Stop" Slider Bar */}
        <div
          ref={sliderTrackRef}
          id="slide-to-stop-track"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onMouseDown={handleMouseDown}
          onClick={onDismiss}
          className="relative w-full h-16 rounded-full bg-[#202022] flex items-center px-2 cursor-pointer overflow-hidden border border-neutral-800 select-none"
        >
          {/* Slider background text */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="text-neutral-400 font-normal text-lg tracking-wide pl-8">
              slide to stop
            </span>
          </div>

          {/* Draggable Stop Handle Button */}
          <motion.div
            style={{ x: sliderPosition }}
            transition={{ type: isDragging ? 'just' : 'spring', stiffness: 400, damping: 25 }}
            className="z-10 flex items-center justify-center h-12 w-12 rounded-full bg-gradient-to-b from-neutral-700 to-neutral-800 shadow-md shadow-black"
          >
            {/* White iOS square stop symbol inside */}
            <div className="h-4 w-4 rounded-[3px] bg-white" />
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
};

"use client";

import { useEffect, useState } from "react";

const TARGET_DATE = new Date("2026-12-05T23:59:59-03:00").getTime();

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

function calculateTimeLeft(): TimeLeft {
  const now = Date.now();
  const diff = TARGET_DATE - now;

  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const remainingAfterDays = totalSeconds % 86400;
  const hours = Math.floor(remainingAfterDays / 3600);
  const minutes = Math.floor((remainingAfterDays % 3600) / 60);
  const seconds = remainingAfterDays % 60;

  return { days, hours, minutes, seconds, expired: false };
}

function padZero(value: number): string {
  return String(Math.max(0, value)).padStart(2, "0");
}

export default function BlackWeekBanner() {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    expired: false,
  });

  useEffect(() => {
    setTimeLeft(calculateTimeLeft());
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  if (timeLeft.expired) {
    return null;
  }

  return (
    <section
      aria-label="Semana Black Vascarin Beauty"
      className="w-full bg-black text-white px-4 py-4 border-b border-neutral-800"
    >
      <div className="max-w-5xl mx-auto flex flex-col items-center text-center gap-2">
        <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-neutral-300">
          SEMANA BLACK VASCARIN BEAUTY
        </p>

        <p className="text-sm sm:text-base md:text-lg font-extrabold uppercase tracking-wide leading-snug">
          CUPOM{" "}
          <span className="underline decoration-white/70 underline-offset-4">
            BLACKVASCARIN
          </span>{" "}
          NA CATEGORIA IMPORTADOS ATÉ 05/12 ÀS 23:59
        </p>

        <div className="flex items-start justify-center gap-3 sm:gap-5 mt-1">
          <div className="flex flex-col items-center min-w-[52px]">
            <span className="text-2xl sm:text-3xl font-black tabular-nums leading-none">
              {padZero(timeLeft.days)}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 mt-1">
              DIAS
            </span>
          </div>

          <span className="text-xl sm:text-2xl font-bold text-neutral-500 leading-none">
            :
          </span>

          <div className="flex flex-col items-center min-w-[52px]">
            <span className="text-2xl sm:text-3xl font-black tabular-nums leading-none">
              {padZero(timeLeft.hours)}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 mt-1">
              HORAS
            </span>
          </div>

          <span className="text-xl sm:text-2xl font-bold text-neutral-500 leading-none">
            :
          </span>

          <div className="flex flex-col items-center min-w-[52px]">
            <span className="text-2xl sm:text-3xl font-black tabular-nums leading-none">
              {padZero(timeLeft.minutes)}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 mt-1">
              MINUTOS
            </span>
          </div>

          <span className="text-xl sm:text-2xl font-bold text-neutral-500 leading-none">
            :
          </span>

          <div className="flex flex-col items-center min-w-[52px]">
            <span className="text-2xl sm:text-3xl font-black tabular-nums leading-none">
              {padZero(timeLeft.seconds)}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 mt-1">
              SEGUNDOS
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
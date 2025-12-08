"use client";

import { Calendar } from "lucide-react";
import React from "react";

type Props = React.InputHTMLAttributes<HTMLInputElement>;

export function DateInput(props: Props) {
  return (
    <div className="relative w-full">
      <input
        type="date"
        {...props}
        className={`w-full rounded-lg border border-slate-200 px-3 py-2 pr-10 text-sm outline-none focus:border-slate-400 focus:ring-0 appearance-none [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:cursor-pointer ${props.className || ""}`}
      />
      <Calendar className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
    </div>
  );
}

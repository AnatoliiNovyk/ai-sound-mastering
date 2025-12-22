"use client"

import { cn } from "@/lib/utils"

export function Waveform({ className }: { className?: string }) {
  return (
    <div className={cn("relative w-full h-32 bg-muted/50 rounded-lg overflow-hidden", className)}>
      <div className="absolute inset-0 flex items-center justify-center">
        <svg
          className="w-full h-full"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="waveform-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.7" />
              <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0.1" />
            </linearGradient>
            <mask id="waveform-mask">
              <path
                d="M0 50 L20 55 L40 45 L60 60 L80 50 L100 52 L120 48 L140 55 L160 53 L180 58 L200 50 L220 45 L240 55 L260 42 L280 50 L300 55 L320 45 L340 60 L360 50 L380 52 L400 48 L420 55 L440 53 L460 58 L480 50 L500 55 L520 45 L540 60 L560 50 L580 52 L600 48 L620 53 L640 48 L660 52 L680 60 L700 50"
                vectorEffect="non-scaling-stroke"
                strokeWidth="2"
                stroke="#fff"
                fill="none"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </mask>
          </defs>
          <rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill="url(#waveform-gradient)"
            mask="url(#waveform-mask)"
          />
        </svg>
      </div>
       <div className="absolute top-1/2 left-0 w-full h-px bg-primary/50" />
    </div>
  )
}

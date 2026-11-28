import React from "react";

export function BrandMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="14" fill="oklch(0.16 0.009 250)" />
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="13"
        stroke="oklch(0.32 0.014 250)"
        strokeWidth="2"
      />
      <path
        d="M16 47V17H45L39.5 24.5H24.5V30.5H36.5L32 37.5H24.5V47H16Z"
        fill="oklch(0.95 0.006 250)"
      />
      <path
        d="M31 45L39.5 34.5L44.5 38.5L51 27"
        stroke="oklch(0.84 0.17 132)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="51" cy="27" r="3.5" fill="oklch(0.84 0.17 132)" />
    </svg>
  );
}

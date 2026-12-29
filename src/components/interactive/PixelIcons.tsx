import React from 'react';

interface IconProps {
  size?: number;
  className?: string;
}

export const PixelHomeIcon: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" fill="currentColor" className={className} aria-hidden="true">
    <rect x="7" y="1" width="2" height="2" />
    <rect x="5" y="3" width="6" height="2" />
    <rect x="3" y="5" width="10" height="2" />
    <rect x="2" y="7" width="12" height="2" />
    <rect x="3" y="9" width="10" height="6" />
    <rect x="6" y="11" width="4" height="4" fill="#080a0e" />
  </svg>
);

export const PixelGamepadIcon: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" fill="currentColor" className={className} aria-hidden="true">
    <rect x="2" y="4" width="12" height="8" />
    <rect x="1" y="6" width="14" height="5" />
    <rect x="4" y="6" width="2" height="4" fill="#080a0e" />
    <rect x="3" y="7" width="4" height="2" fill="#080a0e" />
    <rect x="10" y="6" width="2" height="2" fill="#34d399" />
    <rect x="12" y="8" width="2" height="2" fill="#f43f5e" />
  </svg>
);

export const PixelBriefcaseIcon: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" fill="currentColor" className={className} aria-hidden="true">
    <rect x="5" y="2" width="6" height="2" />
    <rect x="2" y="4" width="12" height="10" />
    <rect x="2" y="8" width="12" height="1" fill="#080a0e" />
    <rect x="7" y="7" width="2" height="3" fill="#34d399" />
  </svg>
);

export const PixelChipIcon: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" fill="currentColor" className={className} aria-hidden="true">
    <rect x="4" y="4" width="8" height="8" />
    <rect x="6" y="6" width="4" height="4" fill="#080a0e" />
    <rect x="5" y="1" width="2" height="2" />
    <rect x="9" y="1" width="2" height="2" />
    <rect x="5" y="13" width="2" height="2" />
    <rect x="9" y="13" width="2" height="2" />
    <rect x="1" y="5" width="2" height="2" />
    <rect x="1" y="9" width="2" height="2" />
    <rect x="13" y="5" width="2" height="2" />
    <rect x="13" y="9" width="2" height="2" />
  </svg>
);

export const PixelTerminalIcon: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" fill="currentColor" className={className} aria-hidden="true">
    <rect x="1" y="2" width="14" height="12" />
    <rect x="2" y="4" width="12" height="9" fill="#080a0e" />
    <rect x="4" y="6" width="2" height="1" fill="#34d399" />
    <rect x="6" y="7" width="1" height="1" fill="#34d399" />
    <rect x="4" y="8" width="2" height="1" fill="#34d399" />
    <rect x="8" y="9" width="4" height="1" fill="#34d399" />
  </svg>
);

export const PixelDiscIcon: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" fill="currentColor" className={className} aria-hidden="true">
    <rect x="5" y="1" width="6" height="2" />
    <rect x="3" y="3" width="10" height="2" />
    <rect x="1" y="5" width="14" height="6" />
    <rect x="3" y="11" width="10" height="2" />
    <rect x="5" y="13" width="6" height="2" />
    <rect x="6" y="6" width="4" height="4" fill="#080a0e" />
    <rect x="7" y="7" width="2" height="2" fill="#e6e3da" />
  </svg>
);

export const PixelDocIcon: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" fill="currentColor" className={className} aria-hidden="true">
    <rect x="3" y="1" width="7" height="2" />
    <rect x="3" y="3" width="10" height="12" />
    <rect x="5" y="6" width="6" height="1" fill="#080a0e" />
    <rect x="5" y="8" width="6" height="1" fill="#080a0e" />
    <rect x="5" y="10" width="4" height="1" fill="#080a0e" />
  </svg>
);

export const PixelUserIcon: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" fill="currentColor" className={className} aria-hidden="true">
    <rect x="5" y="2" width="6" height="5" />
    <rect x="3" y="9" width="10" height="5" />
    <rect x="6" y="4" width="1" height="1" fill="#080a0e" />
    <rect x="9" y="4" width="1" height="1" fill="#080a0e" />
  </svg>
);

export const PixelCatMascot: React.FC<{
  mood: 'idle' | 'happy' | 'vibing' | 'coding';
  size?: number;
}> = ({ mood, size = 64 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    shapeRendering="crispEdges"
    aria-hidden="true"
  >
    {/* Outline / drop shadow base */}
    <rect x="4" y="19" width="16" height="3" fill="#0a0c10" />
    {/* Tail */}
    <rect x="19" y="12" width="2" height="6" fill="#0a0c10" />
    <rect x="20" y="10" width="2" height="4" fill="#d97706" />
    <rect x="19" y="13" width="2" height="4" fill="#f3f1ea" />
    {/* Ears */}
    <rect x="4" y="3" width="4" height="4" fill="#0a0c10" />
    <rect x="5" y="4" width="2" height="3" fill="#d97706" />
    <rect x="15" y="3" width="4" height="4" fill="#0a0c10" />
    <rect x="16" y="4" width="2" height="3" fill="#1f2937" />
    {/* Headphones when vibing to synth */}
    {mood === 'vibing' && (
      <>
        <rect x="5" y="2" width="13" height="2" fill="#10b981" />
        <rect x="2" y="7" width="2" height="5" fill="#10b981" />
        <rect x="19" y="7" width="2" height="5" fill="#10b981" />
      </>
    )}
    {/* Head & Body */}
    <rect x="4" y="6" width="15" height="13" fill="#0a0c10" />
    <rect x="5" y="7" width="13" height="11" fill="#f3f1ea" />
    {/* Calico patches */}
    <rect x="5" y="7" width="4" height="4" fill="#d97706" />
    <rect x="14" y="7" width="4" height="3" fill="#273042" />
    <rect x="14" y="14" width="4" height="4" fill="#d97706" />
    {/* Eyes */}
    {mood === 'happy' ? (
      <>
        <rect x="7" y="10" width="3" height="1" fill="#0a0c10" />
        <rect x="13" y="10" width="3" height="1" fill="#0a0c10" />
        <rect x="6" y="12" width="2" height="1" fill="#f43f5e" />
        <rect x="15" y="12" width="2" height="1" fill="#f43f5e" />
      </>
    ) : mood === 'coding' ? (
      <>
        <rect x="7" y="10" width="3" height="2" fill="#10b981" />
        <rect x="13" y="10" width="3" height="2" fill="#10b981" />
        <rect x="8" y="10" width="1" height="1" fill="#ffffff" />
        <rect x="14" y="10" width="1" height="1" fill="#ffffff" />
      </>
    ) : (
      <>
        <rect x="7" y="10" width="2" height="2" fill="#0a0c10" />
        <rect x="14" y="10" width="2" height="2" fill="#0a0c10" />
        <rect x="7" y="10" width="1" height="1" fill="#34d399" />
        <rect x="14" y="10" width="1" height="1" fill="#34d399" />
      </>
    )}
    {/* Nose & Whiskers */}
    <rect x="10" y="12" width="3" height="1" fill="#f43f5e" />
    <rect x="11" y="13" width="1" height="1" fill="#0a0c10" />
    {/* Paws */}
    <rect x="6" y="18" width="3" height="2" fill="#f3f1ea" />
    <rect x="14" y="18" width="3" height="2" fill="#f3f1ea" />
  </svg>
);

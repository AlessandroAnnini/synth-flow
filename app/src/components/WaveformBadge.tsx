/** Lightweight waveform hint (full Mafs plots can replace later). */
export function WaveformBadge({ waveform }: { waveform: string }) {
  return (
    <svg viewBox="0 0 64 24" className="h-6 w-16 text-emerald-400" aria-hidden>
      {waveform === 'square' ? (
        <path
          d="M2 12 V4 H18 V20 H34 V4 H50 V12"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
      ) : waveform === 'triangle' ? (
        <path
          d="M2 12 L18 4 L34 20 L50 4 L62 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
      ) : waveform === 'sawtooth' ? (
        <path
          d="M2 20 L18 4 L18 20 L34 4 L34 20 L50 4 L50 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
      ) : (
        <path
          d="M2 12 C10 4, 14 4, 18 12 S26 20, 34 12 S42 4, 50 12 S58 20, 62 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
      )}
    </svg>
  )
}

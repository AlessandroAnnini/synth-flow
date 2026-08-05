import type { ReactElement } from 'react'
import { cn } from '@/lib/utils'
import type { ModuleType } from '@/types'

/** Subtle tint per module family — matches port / cable colors. */
const TINT: Record<ModuleType, string> = {
  vco: 'text-brand',
  vcf: 'text-amber-400',
  vca: 'text-sky-400',
  env: 'text-amber-300',
  lfo: 'text-violet-400',
  scope: 'text-cyan-400',
  out: 'text-muted-foreground',
  mix: 'text-brand',
  noise: 'text-foreground/80',
  att: 'text-amber-200',
}

type IconProps = { className?: string }

/** Shared stroke language for all module pictograms (Patch & Tweak–inspired). */
const svgProps = {
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true as const,
}

/** VCO — audio oscillator (sawtooth, classic osc glyph). */
function VcoIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={className}>
      <path d="M2 12 L6 4 L6 12 L10 4 L10 12 L14 4" />
    </svg>
  )
}

/** VCF — low-pass frequency response. */
function VcfIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={className}>
      <path d="M2 5 H7 C9 5 10 7 11 10 L14 13" />
      <path d="M2 13 H14" opacity={0.35} />
    </svg>
  )
}

/** VCA — amplifier / attenuator (diamond = Patch & Tweak CV/audio modifier). */
function VcaIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={className}>
      <path d="M8 2 L14 8 L8 14 L2 8 Z" />
      <path d="M5 8 H11" opacity={0.5} />
    </svg>
  )
}

/** ENV — ADSR contour. */
function EnvIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={className}>
      <path d="M2 13 L5 3 L7 8 H10 L14 13" />
    </svg>
  )
}

/** LFO — bipolar sine with zero reference. */
function LfoIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={className}>
      <path d="M2 8 H14" strokeDasharray="2 2" opacity={0.4} />
      <path d="M2 8 C4 3 6 3 8 8 S12 13 14 8" />
    </svg>
  )
}

/** SCOPE — spectrum / analyzer bars. */
function ScopeIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={className}>
      <path d="M3 12 V7" />
      <path d="M6 12 V4" />
      <path d="M9 12 V8" />
      <path d="M12 12 V5" />
      <path d="M2 13 H14" opacity={0.35} />
    </svg>
  )
}

/** OUT — speaker / destination. */
function OutIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={className}>
      <path d="M3 6 H6 L10 3 V13 L6 10 H3 Z" />
      <path d="M12 6 C13.2 7.2 13.2 8.8 12 10" />
    </svg>
  )
}

/** MIX — two channels into one. */
function MixIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={className}>
      <path d="M2 4 H6 L8 8 L10 4 H14" />
      <path d="M2 12 H6 L8 8 L10 12 H14" />
      <path d="M8 8 V13" />
    </svg>
  )
}

/** NOISE — scattered grain. */
function NoiseIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={className}>
      <path d="M3 5 V5.01" />
      <path d="M6 9 V9.01" />
      <path d="M4 12 V12.01" />
      <path d="M9 4 V4.01" />
      <path d="M11 8 V8.01" />
      <path d="M8 11 V11.01" />
      <path d="M13 6 V6.01" />
      <path d="M12 13 V13.01" />
      <path d="M5 7 V7.01" />
    </svg>
  )
}

/** ATT — bipolar attenuverter (±). */
function AttIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={className}>
      <path d="M3 8 H13" />
      <path d="M8 3 V13" />
      <path d="M5 5 L3 8 L5 11" />
      <path d="M11 5 L13 8 L11 11" />
    </svg>
  )
}

const ICONS: Record<ModuleType, (p: IconProps) => ReactElement> = {
  vco: VcoIcon,
  vcf: VcfIcon,
  vca: VcaIcon,
  env: EnvIcon,
  lfo: LfoIcon,
  scope: ScopeIcon,
  out: OutIcon,
  mix: MixIcon,
  noise: NoiseIcon,
  att: AttIcon,
}

type Props = {
  type: ModuleType
  className?: string
}

/** Distinctive pictogram for a synth module type. */
export function ModuleIcon({ type, className }: Props) {
  const Icon = ICONS[type]
  return (
    <Icon
      className={cn('size-3.5 shrink-0', TINT[type], className)}
    />
  )
}

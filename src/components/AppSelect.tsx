import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

export type AppSelectOption = {
  value: string
  label: string
  title?: string
}

type Props = {
  value: string
  onValueChange: (value: string) => void
  options: AppSelectOption[]
  placeholder?: string
  /** Remount key for action menus that should return to the placeholder. */
  resetKey?: string | number
  className?: string
  triggerClassName?: string
  title?: string
  'aria-label'?: string
  /** React Flow: keep pointer events off the canvas drag handlers. */
  inNode?: boolean
}

const triggerBase =
  'h-7 w-full min-w-0 gap-1 rounded-md border border-border bg-background px-1.5 py-0 text-[11px] text-foreground shadow-none focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/40 [&_svg:not([class*=\'size-\'])]:size-3'

const contentBase =
  'z-[200] rounded-md border border-border bg-popover text-popover-foreground shadow-xl ring-0'

/**
 * Compact select with a gapped popper menu so trigger/menu borders do not collide.
 */
export function AppSelect({
  value,
  onValueChange,
  options,
  placeholder,
  resetKey,
  className,
  triggerClassName,
  title,
  'aria-label': ariaLabel,
  inNode = false,
}: Props) {
  return (
    <Select
      key={resetKey}
      value={value || undefined}
      onValueChange={onValueChange}
    >
      <SelectTrigger
        size="sm"
        title={title}
        aria-label={ariaLabel}
        className={cn(
          triggerBase,
          inNode && 'nodrag nopan nowheel',
          triggerClassName,
          className,
        )}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent
        position="popper"
        sideOffset={6}
        align="start"
        className={contentBase}
      >
        {options.map((opt) => (
          <SelectItem
            key={opt.value}
            value={opt.value}
            title={opt.title}
            className="rounded-sm py-1 pl-2 pr-8 text-[11px]"
          >
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

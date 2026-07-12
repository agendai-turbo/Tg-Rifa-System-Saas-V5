import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold transition-colors',
  {
    variants: {
      variant: {
        default:
          'bg-primary/15 text-primary border border-primary/20',
        secondary:
          'bg-white/8 text-muted-foreground border border-white/10',
        destructive:
          'bg-destructive/10 text-destructive border border-destructive/20',
        outline:
          'border border-white/15 text-muted-foreground',
        success:
          'bg-[#3DD16A]/10 text-[#3DD16A] border border-[#3DD16A]/20',
        warning:
          'bg-[#F5B92F]/10 text-[#F5B92F] border border-[#F5B92F]/20',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }

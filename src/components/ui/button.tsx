import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 whitespace-nowrap text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-40',
  {
    variants: {
      variant: {
        default:
          'gradient-accent text-white rounded-full shadow-button hover:brightness-110 active:scale-[0.98]',
        destructive:
          'bg-destructive/90 text-destructive-foreground rounded-full hover:bg-destructive active:scale-[0.98]',
        outline:
          'border border-white/10 bg-white/5 text-foreground rounded-full hover:bg-white/10 hover:border-white/20 active:scale-[0.98]',
        secondary:
          'bg-secondary text-secondary-foreground rounded-full hover:bg-white/10 active:scale-[0.98]',
        ghost:
          'text-muted-foreground rounded-full hover:bg-white/6 hover:text-foreground active:scale-[0.98]',
        link: 'text-primary underline-offset-4 hover:underline',
        success:
          'bg-[#3DD16A]/20 text-[#3DD16A] border border-[#3DD16A]/30 rounded-full hover:bg-[#3DD16A]/30 active:scale-[0.98]',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 px-3 text-xs',
        lg: 'h-11 px-6',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button'
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    )
  }
)
Button.displayName = 'Button'

export { Button, buttonVariants }

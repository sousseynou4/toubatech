import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

type Variant = 'primary' | 'secondary' | 'ghost' | 'emerald';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const variants: Record<Variant, string> = {
  primary:
    'bg-ink text-bone hover:bg-ink-700 active:bg-ink-800 shadow-soft hover:shadow-lift',
  secondary:
    'bg-bone text-ink border border-ink/12 hover:border-ink/25 hover:bg-mist/40',
  ghost:
    'bg-transparent text-ink hover:bg-ink/5',
  emerald:
    'bg-emerald-500 text-bone hover:bg-emerald-600 active:bg-emerald-700 shadow-soft',
};

const sizes: Record<Size, string> = {
  sm: 'h-9 px-4 text-sm',
  md: 'h-11 px-5 text-sm',
  lg: 'h-13 px-7 text-[15px]',
};

/** Les mêmes styles pour un vrai lien (tel:, page) : un bouton dans un lien ne s'ouvre pas partout. */
export const buttonClass = (variant: Variant = 'primary', size: Size = 'md', className?: string) =>
  cn(
    'inline-flex items-center justify-center gap-2 rounded-full font-medium tracking-tight transition-all duration-200',
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
    'disabled:pointer-events-none disabled:opacity-50',
    variants[variant],
    sizes[size],
    className
  );

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return <button ref={ref} className={buttonClass(variant, size, className)} {...props} />;
  }
);

Button.displayName = 'Button';

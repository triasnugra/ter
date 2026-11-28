import * as React from 'react'; import { cn } from '@/lib/utils';
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, ...p }, ref) => <input ref={ref} className={cn('h-6 w-full bg-zinc-900 border border-zinc-700 px-2 text-xs outline-none focus:border-amber-500', className)} {...p} />);
Input.displayName = 'Input';

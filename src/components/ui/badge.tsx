import { cn } from '@/lib/utils';
export const Badge = ({ className, ok, ...p }: any) => <span className={cn('px-1.5 text-[10px] rounded-sm', ok === undefined ? 'bg-zinc-800' : ok ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300', className)} {...p} />;

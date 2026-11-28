'use client';
import * as React from 'react'; import * as T from '@radix-ui/react-tabs'; import { cn } from '@/lib/utils';
export const Tabs = T.Root;
export const TabsList = ({ className, ...p }: any) => <T.List className={cn('flex gap-1 mb-1', className)} {...p} />;
export const TabsTrigger = ({ className, ...p }: any) => <T.Trigger className={cn('px-2 py-0.5 bg-zinc-800 text-xs data-[state=active]:bg-amber-500 data-[state=active]:text-black', className)} {...p} />;
export const TabsContent = ({ className, ...p }: any) => <T.Content className={cn('outline-none', className)} {...p} />;

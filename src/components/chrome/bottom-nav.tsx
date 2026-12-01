'use client';

import { useT } from '@/i18n/use-t';
import { ClipboardList, House, User, Zap } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const shownClass = 'hidden standalone:max-md:flex in-data-editing:hidden!';

export function BottomNav({ userId }: { userId: string }) {
    const t = useT();
    const pathname = usePathname();
    const profile = `/profile/${userId}`;

    const links = [
        {
            href: '/',
            label: t('nav.home'),
            Icon: House,
            active: pathname === '/',
        },
        {
            href: '/workouts',
            label: t('nav.workouts'),
            Icon: Zap,
            active: pathname.startsWith('/workouts'),
        },
        {
            href: '/routines',
            label: t('nav.routines'),
            Icon: ClipboardList,
            active: pathname.startsWith('/routines'),
        },
        {
            href: profile,
            label: t('nav.profile'),
            Icon: User,
            active: pathname.startsWith(profile),
        },
    ];
    const activeIndex = links.findIndex((link) => link.active);

    // Scrolling down tucks the nav away, scrolling up brings it back. The
    // position is clamped so iOS rubber-banding past either end isn't read as
    // a direction, and small moves are ignored so a resting thumb can't flicker it.
    const [tucked, setTucked] = useState(false);
    useEffect(() => {
        const clamped = () =>
            Math.min(
                Math.max(scrollY, 0),
                document.documentElement.scrollHeight - innerHeight
            );
        let last = clamped();
        const onScroll = () => {
            const y = clamped();
            if (Math.abs(y - last) < 8) return;
            setTucked(y > last);
            last = y;
        };
        addEventListener('scroll', onScroll, { passive: true });
        return () => removeEventListener('scroll', onScroll);
    }, []);

    return (
        <>
            <div
                aria-hidden
                className={`${shownClass} h-[calc(6rem+env(safe-area-inset-bottom))] shrink-0`}
            />
            <nav
                className={`${shownClass} bg-surface/92 fixed inset-x-5 bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 h-16 gap-1 rounded-xl transition-[translate] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                    tucked
                        ? 'translate-y-[calc(100%+max(1rem,env(safe-area-inset-bottom))+1px)]'
                        : 'translate-y-0'
                } border-line shadow-lift border p-1.5 backdrop-blur-md`}
            >
                <div
                    aria-hidden
                    className={`bg-mark absolute inset-y-1.5 left-1.5 w-[calc((100%-1.5rem)/4)] rounded-lg transition-[translate,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                        activeIndex < 0 ? 'opacity-0' : ''
                    }`}
                    style={{
                        translate: `calc(${Math.max(activeIndex, 0)} * (100% + 0.25rem))`,
                    }}
                />
                {links.map(({ href, label, Icon, active }) => (
                    <Link
                        key={href}
                        href={href}
                        aria-current={active ? 'page' : undefined}
                        className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-lg transition-colors ${
                            active
                                ? 'text-on-mark'
                                : 'text-muted hover:text-ink'
                        }`}
                    >
                        <Icon
                            size={19}
                            aria-hidden
                        />
                        <span className="text-[0.6875rem] leading-none font-semibold">
                            {label}
                        </span>
                    </Link>
                ))}
            </nav>
        </>
    );
}

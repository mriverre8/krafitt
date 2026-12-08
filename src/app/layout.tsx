import { ModalHost } from '@/components/modal/modal-host';
import { ToastHost } from '@/components/toast/toast-host';
import { BottomNav } from '@/components/chrome/bottom-nav';
import { Footer } from '@/components/chrome/footer';
import { NavBar } from '@/components/chrome/nav-bar';
import { I18nProvider } from '@/i18n/i18n-provider';
import { getDictionary, getLocale } from '@/i18n/server';
import { currentUser } from '@/lib/auth';
import { THEME_COLOR } from '@/lib/theme';
import { getTheme } from '@/lib/theme-server';
import type { Metadata, Viewport } from 'next';
import { Archivo } from 'next/font/google';
import './globals.css';

// One variable family carries the whole app: the width axis gives the
// condensed display cut for names and numbers, and the wide cut for labels.
// latin-ext for Catalan's l·l and the accents of names people type.
const archivo = Archivo({
    variable: '--font-archivo',
    subsets: ['latin', 'latin-ext'],
    axes: ['wdth'],
});

// The price of sub-16px fields: iOS Safari zooms into any focused input whose
// font-size is under 16px, and capping the scale is the only thing that stops
// it. Costs pinch-to-zoom on the whole app (WCAG 1.4.4).
//
// `cover` is what gives env(safe-area-inset-*) a value on iOS, so the
// installed app's bottom bar can clear the home indicator.
//
// The browser's bars take the theme the app is in, not the device's: it is
// chosen in the app and read from the same cookie the <html> class is.
export async function generateViewport(): Promise<Viewport> {
    return {
        width: 'device-width',
        initialScale: 1,
        maximumScale: 1,
        viewportFit: 'cover',
        themeColor: THEME_COLOR[await getTheme()],
    };
}

export const metadata: Metadata = {
    title: 'Krafitt',
    description: 'Track your gym progress',
    appleWebApp: {
        title: 'Krafitt',
    },
};

export default async function RootLayout({ children }: LayoutProps<'/'>) {
    const [user, theme, locale, dict] = await Promise.all([
        currentUser(),
        getTheme(),
        getLocale(),
        getDictionary(),
    ]);

    return (
        <html
            lang={locale}
            className={`${archivo.variable} h-full antialiased ${
                theme === 'dark' ? 'dark' : ''
            }`}
        >
            <body className="flex min-h-full flex-col">
                <I18nProvider
                    locale={locale}
                    dict={dict}
                >
                    <header
                        data-chrome="top"
                        className="border-line bg-bg/90 sticky top-0 z-20 border-b backdrop-blur-md"
                    >
                        <NavBar
                            userId={user?.id ?? null}
                            userName={user?.name ?? null}
                            username={user?.username ?? null}
                            userImage={user?.image ?? null}
                            theme={theme}
                        />
                    </header>
                    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
                        {children}
                    </main>
                    <Footer navSpace={!!user} />
                    {user && <BottomNav userId={user.id} />}
                    <ModalHost />
                    <ToastHost />
                </I18nProvider>
            </body>
        </html>
    );
}

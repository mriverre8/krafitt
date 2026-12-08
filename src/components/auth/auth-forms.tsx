'use client';

import { useT } from '@/i18n/use-t';
import { authClient } from '@/lib/auth-client';
import {
    EMAIL_PATTERN,
    USERNAME_MAX,
    USERNAME_MIN,
    USERNAME_PATTERN,
    USER_NAME_MAX,
} from '@/lib/constants';
import { inputClass, primaryClass } from '@/lib/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { FormError } from '@/components/ui/form-error';
import { SocialButtons } from '@/components/auth/social-buttons';

type Mode = 'login' | 'signup';

export function AuthForms() {
    const t = useT();
    const router = useRouter();
    const [mode, setMode] = useState<Mode>('login');
    const [error, setError] = useState<string | undefined>();
    const [loading, setLoading] = useState(false);

    async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const password = String(data.get('password'));

        setLoading(true);
        setError(undefined);
        const result =
            mode === 'login'
                ? await signIn(String(data.get('identifier')).trim(), password)
                : await authClient.signUp.email({
                      email: String(data.get('email')),
                      password,
                      name: String(data.get('name')),
                      username: String(data.get('username')),
                  });
        setLoading(false);

        if (result.error) setError(result.error.message ?? t('auth.failed'));
        else router.refresh();
    }

    function signIn(identifier: string, password: string) {
        return identifier.includes('@')
            ? authClient.signIn.email({ email: identifier, password })
            : authClient.signIn.username({ username: identifier, password });
    }

    return (
        <div className="border-line bg-surface shadow-sheet rounded-lg border p-5">
            <div className="border-line bg-surface2 mb-5 flex gap-1 rounded-md border p-1">
                {(['login', 'signup'] as const).map((option) => (
                    <button
                        key={option}
                        type="button"
                        onClick={() => {
                            setMode(option);
                            setError(undefined);
                        }}
                        aria-pressed={mode === option}
                        className={`font-display flex-1 rounded-[4px] py-2.5 text-[0.9375rem] font-semibold transition-colors ${
                            mode === option
                                ? 'bg-surface text-ink shadow-sheet'
                                : 'text-muted hover:text-ink'
                        }`}
                    >
                        {option === 'login'
                            ? t('auth.login')
                            : t('auth.signup')}
                    </button>
                ))}
            </div>

            <form
                onSubmit={onSubmit}
                className="space-y-3"
            >
                {mode === 'signup' && (
                    <>
                        <input
                            name="name"
                            required
                            maxLength={USER_NAME_MAX}
                            aria-label={t('auth.name')}
                            placeholder={t('auth.name')}
                            className={inputClass}
                        />
                        <input
                            name="username"
                            required
                            minLength={USERNAME_MIN}
                            maxLength={USERNAME_MAX}
                            pattern={USERNAME_PATTERN}
                            title={t('auth.usernameHint')}
                            autoComplete="username"
                            aria-label={t('auth.username')}
                            placeholder={t('auth.username')}
                            className={inputClass}
                        />
                    </>
                )}
                {mode === 'login' ? (
                    <input
                        name="identifier"
                        required
                        autoComplete="username"
                        aria-label={t('auth.emailOrUsername')}
                        placeholder={t('auth.emailOrUsername')}
                        className={inputClass}
                    />
                ) : (
                    <input
                        name="email"
                        type="email"
                        required
                        pattern={EMAIL_PATTERN}
                        title={t('auth.emailHint')}
                        autoComplete="email"
                        aria-label={t('auth.email')}
                        placeholder={t('auth.email')}
                        className={inputClass}
                    />
                )}
                <input
                    name="password"
                    type="password"
                    required
                    minLength={8}
                    autoComplete={
                        mode === 'login' ? 'current-password' : 'new-password'
                    }
                    aria-label={t('auth.password')}
                    placeholder={t('auth.passwordPlaceholder')}
                    className={inputClass}
                />

                <FormError message={error} />

                <button
                    type="submit"
                    disabled={loading}
                    className={`${primaryClass} w-full py-4 text-xl`}
                >
                    {mode === 'login'
                        ? t('auth.submitLogin')
                        : t('auth.submitSignup')}
                </button>
            </form>

            <SocialButtons onError={setError} />
        </div>
    );
}

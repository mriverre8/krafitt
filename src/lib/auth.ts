import { getT } from '@/i18n/server';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { nextCookies } from 'better-auth/next-js';
import { username } from 'better-auth/plugins';
import { headers } from 'next/headers';
import { cache } from 'react';
import { prisma } from './db';
import { usernameCandidate, usernameFromEmail } from './usernames';

/** Gives OAuth users the same mandatory, unique username as email sign-ups. */
async function usernameForEmail(email: string) {
    const base = usernameFromEmail(email);

    for (let ordinal = 1; ; ordinal += 1) {
        const candidate = usernameCandidate(base, ordinal);
        const existing = await prisma.user.findUnique({
            where: { username: candidate },
            select: { id: true },
        });

        if (!existing) return candidate;
    }
}

export const auth = betterAuth({
    database: prismaAdapter(prisma, { provider: 'postgresql' }),
    emailAndPassword: { enabled: true },
    // Both providers hand back a verified email, which is what BetterAuth needs
    // to link a social sign-in to an account that already exists under that
    // address — so signing up by email and later using Google lands on one user.
    socialProviders: {
        google: {
            clientId: process.env.GOOGLE_CLIENT_ID as string,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
        },
        github: {
            clientId: process.env.GITHUB_CLIENT_ID as string,
            clientSecret: process.env.GITHUB_CLIENT_SECRET as string,
        },
    },
    user: { deleteUser: { enabled: true } },
    // The session and its user in one query instead of two.
    advanced: { database: { joins: true } },
    databaseHooks: {
        user: {
            create: {
                before: async (user) => {
                    if (typeof user.username === 'string' && user.username)
                        return;
                    return {
                        data: { username: await usernameForEmail(user.email) },
                    };
                },
            },
        },
    },
    plugins: [username({ displayUsername: false }), nextCookies()],
});

/** The current request's user, or null. Read once per render: the layout and
    the page both ask. */
export const currentUser = cache(async () => {
    const session = await auth.api.getSession({ headers: await headers() });
    return session?.user ?? null;
});

/** Same as currentUser but throws: for server actions. */
export async function requireUser() {
    const user = await currentUser();
    if (!user) throw new Error((await getT())('error.notSignedIn'));
    return user;
}

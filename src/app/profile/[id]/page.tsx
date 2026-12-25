import { Avatar } from '@/components/ui/avatar';
import { FollowButton } from '@/components/profile/follow-button';
import { PlanCard } from '@/components/profile/plan-card';
import { ShareProfileButton } from '@/components/profile/share-profile-button';
import { TrainingYear } from '@/components/profile/training-year';
import { Pagination } from '@/components/ui/pagination';
import { getT } from '@/i18n/server';
import { currentUser } from '@/lib/auth';
import { paginate } from '@/lib/pagination';
import { toKind } from '@/lib/progress';
import {
    countPublicPlans,
    isFollowing,
    profileUser,
    publicPlansOf,
    trainingDays,
} from '@/lib/queries';
import { dayKey, utc } from '@/lib/training-year';
import { cardClass } from '@/lib/ui';
import { isRoutineComplete } from '@/lib/validate';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';

export default async function ProfilePage({
    params,
    searchParams,
}: PageProps<'/profile/[id]'>) {
    const viewer = await currentUser();
    if (!viewer) redirect('/');

    const today = new Date();
    const end = dayKey(today);
    const yearStart = new Date(utc(today.getUTCFullYear(), 0, 1));
    const [{ id }, { page: askedPage }, t] = await Promise.all([
        params,
        searchParams,
        getT(),
    ]);
    const me = id === viewer.id;
    const [user, total, days, following] = await Promise.all([
        profileUser(id),
        countPublicPlans(id),
        trainingDays(id, yearStart),
        me ? false : isFollowing(viewer.id, id),
    ]);
    if (!user) notFound();

    const { page, totalPages, skip, take } = paginate(askedPage, total);
    // An edit takes an incomplete plan back to private (`hideIncomplete`); this
    // is for whatever was public from before, and leaves its page a card short.
    const plans = (await publicPlansOf(id, { skip, take })).filter((plan) =>
        isRoutineComplete(plan, t)
    );

    return (
        <div className="space-y-6">
            <div className="space-y-4">
                <header className={`${cardClass} flex items-center gap-4`}>
                    <Avatar
                        name={user.name}
                        src={user.image}
                        className="size-16 text-2xl md:size-20 md:text-3xl"
                    />
                    <div className="min-w-0">
                        <h1 className="display truncate text-4xl md:text-5xl">
                            {user.name}
                        </h1>
                        <p className="text-muted truncate text-sm font-medium">
                            @{user.username}
                        </p>
                        <p className="figure text-muted mt-2 flex flex-wrap gap-x-4 text-sm">
                            <Link
                                href={`/profile/${id}/follows`}
                                className="hover:text-accent transition-colors"
                            >
                                {t('profile.followers', {
                                    count: user._count.followers,
                                })}
                            </Link>
                            <Link
                                href={`/profile/${id}/follows?tab=following`}
                                className="hover:text-accent transition-colors"
                            >
                                {t('profile.following', {
                                    count: user._count.following,
                                })}
                            </Link>
                        </p>
                    </div>
                </header>

                {me ? (
                    <ShareProfileButton name={user.name} />
                ) : (
                    <FollowButton
                        userId={id}
                        following={following}
                        className="block w-full md:py-2.5!"
                    />
                )}
            </div>

            <TrainingYear
                days={days}
                end={end}
            />

            {(plans.length > 0 || totalPages > 1) && (
                <section className="space-y-3">
                    <h2 className="eyebrow text-muted">
                        {t('profile.publicTitle')}
                    </h2>
                    <ul className="space-y-3">
                        {plans.map((plan) => (
                            <li key={plan.id}>
                                <PlanCard
                                    id={plan.id}
                                    name={plan.name}
                                    kind={toKind(plan.kind)}
                                    durationWeeks={plan.durationWeeks}
                                    days={plan._count.workouts}
                                    exercises={
                                        plan.workouts[0]?.exercises.length ?? 0
                                    }
                                />
                            </li>
                        ))}
                    </ul>
                    <Pagination
                        page={page}
                        totalPages={totalPages}
                    />
                </section>
            )}
        </div>
    );
}

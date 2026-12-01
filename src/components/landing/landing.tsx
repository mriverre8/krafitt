'use client';

import { useT } from '@/i18n/use-t';
import { ghostClass, primaryClass } from '@/lib/ui';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { AuthForms } from '@/components/auth/auth-forms';
import { ProgressPreview } from '@/components/landing/progress-preview';
import { TodayPreview } from '@/components/landing/today-preview';
import { EditorSpecs } from '@/components/landing/editor-specs';
import { Section } from '@/components/landing/section';
import { CHIPS } from '@/lib/landing';

export function Landing() {
    const t = useT();

    return (
        <div
            data-landing
            className="space-y-24 py-2 sm:space-y-32 sm:py-6"
        >
            {/* The first screen is the claim and the proof together: what
                Krafitt is, in one line, and the page it opens on, already
                filled in, right under it. */}
            <section
                aria-labelledby="hero-title"
                className="space-y-10"
            >
                <div className="space-y-6">
                    <h1
                        id="hero-title"
                        className="display text-[3.4rem] text-balance sm:text-7xl"
                    >
                        {t('app.tagline')}
                    </h1>
                    <p className="text-muted max-w-lg text-lg text-pretty">
                        {t('landing.lead')}
                    </p>

                    <div className="flex flex-wrap items-stretch gap-2.5">
                        <a
                            href="#join"
                            className={`${primaryClass} inline-flex items-center justify-center gap-2`}
                        >
                            {t('landing.ctaStart')}
                            <ArrowRight
                                size={16}
                                aria-hidden
                            />
                        </a>
                        <a
                            href="#editor"
                            className={`${ghostClass} inline-flex items-center justify-center gap-2`}
                        >
                            {t('landing.ctaTour')}
                            <ArrowDown
                                size={14}
                                aria-hidden
                            />
                        </a>
                    </div>

                    <ul className="text-muted flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
                        {CHIPS.map((key) => (
                            <li
                                key={key}
                                className="flex items-center gap-2"
                            >
                                <span
                                    aria-hidden
                                    className="bg-mark ring-ink size-2 rounded-[2px] ring-1"
                                />
                                {t(key)}
                            </li>
                        ))}
                    </ul>
                </div>

                <TodayPreview />
            </section>

            <Section
                id="editor"
                title="landing.editorTitle"
                lead="landing.feature1"
            >
                <EditorSpecs />
            </Section>

            <Section
                id="progress"
                title="landing.progressTitle"
                lead="landing.progressLead"
            >
                <ProgressPreview />
            </Section>

            <Section
                id="join"
                title="landing.joinTitle"
                lead="landing.joinLead"
            >
                <AuthForms />
            </Section>
        </div>
    );
}

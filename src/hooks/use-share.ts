'use client';

import { useState } from 'react';

/**
 * Hands out the address of the page you are on: the device's share sheet where
 * there is one, the clipboard where there is not.
 *
 * `copied` only ever goes true on the clipboard path — a share sheet announces
 * itself — and clears after two seconds. A cancelled share or a refused
 * clipboard lands in the catch and leaves the button as it was.
 */
export function useShare(title: string) {
    const [copied, setCopied] = useState(false);

    /** Hands back whether the address went to the clipboard, for a caller with
        nowhere of its own to show `copied` — a menu row that closes behind
        itself — and has to say so another way. */
    async function share() {
        const url = window.location.href;
        try {
            if (navigator.share) {
                await navigator.share({ title, url });
                return false;
            }
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
            return true;
        } catch {
            setCopied(false);
            return false;
        }
    }

    return { copied, share };
}

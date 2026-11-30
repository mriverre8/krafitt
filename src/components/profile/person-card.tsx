import { Avatar } from '@/components/ui/avatar';
import { cardLinkClass } from '@/lib/ui';
import Link from 'next/link';

/**
 * One person as a card that opens their profile: the row the follow and member
 * lists are built of, for the pages that are about a single person rather than
 * a list of them — whose routine this is, and whose workout.
 */
export function PersonCard({
    id,
    name,
    image,
}: {
    id: string;
    name: string;
    image?: string | null;
}) {
    return (
        <Link
            href={`/profile/${id}`}
            className={`${cardLinkClass} hover:text-accent flex items-center gap-3 p-2! md:p-3!`}
        >
            <Avatar
                name={name}
                src={image}
                className="size-8 text-sm md:size-10 md:text-base"
            />
            <span className="display truncate text-xl md:text-2xl">{name}</span>
        </Link>
    );
}

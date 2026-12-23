import { redirect } from 'next/navigation';

/** Shared routines are a tab of the index now; old links still land on it. */
export default function SharedRoutinesPage() {
    redirect('/routines?tab=shared');
}

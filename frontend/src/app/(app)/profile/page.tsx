import { redirect } from 'next/navigation';

/** Profile now lives in Settings (real account data from /users/me). */
export default function ProfilePage() {
  redirect('/settings#profile');
}

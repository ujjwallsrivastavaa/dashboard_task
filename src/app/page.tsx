import { redirect } from 'next/navigation';
import { getAuthUserFromCookies } from '@/lib/auth-server';

export default async function HomePage() {
  const user = await getAuthUserFromCookies();
  redirect(user ? '/dashboard' : '/login');
}

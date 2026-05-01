import { redirect } from 'next/navigation';
import { getAuthUserFromCookies } from '@/lib/auth-server';
import { DashboardClient } from '@/components/dashboard-client';

export default async function DashboardPage() {
  const user = await getAuthUserFromCookies();

  if (!user) {
    redirect('/login');
  }

  return <DashboardClient />;
}

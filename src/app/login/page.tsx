import { redirect } from 'next/navigation';
import { getAuthUserFromCookies } from '@/lib/auth-server';
import { AuthForm } from '@/components/auth-form';

export default async function LoginPage() {
  if (await getAuthUserFromCookies()) {
    redirect('/dashboard');
  }

  return <AuthForm mode="login" />;
}

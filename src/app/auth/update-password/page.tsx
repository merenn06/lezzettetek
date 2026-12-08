import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth/actions';
import UpdatePasswordForm from './UpdatePasswordForm';

export const dynamic = 'force-dynamic';

export default async function UpdatePasswordPage() {
  const user = await getUser();
  if (!user) {
    redirect('/login?next=/auth/update-password');
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-amber-50 py-12 px-4">
      <div className="container mx-auto max-w-md">
        <div className="bg-white rounded-2xl shadow-lg p-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">Yeni şifre belirle</h1>
          <UpdatePasswordForm />
        </div>
      </div>
    </div>
  );
}
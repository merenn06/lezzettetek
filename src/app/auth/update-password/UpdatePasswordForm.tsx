'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { updateUserPassword } from '@/lib/auth/actions';

export default function UpdatePasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError('Şifreler eşleşmiyor.');
      return;
    }
    setIsLoading(true);
    const result = await updateUserPassword(password);
    setIsLoading(false);
    if (!result.success) {
      setError(result.error || 'Şifre güncellenemedi.');
      return;
    }
    router.push('/account');
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-lg px-4 py-3">
          {error}
        </p>
      )}
      <div>
        <label htmlFor="new-password" className="block text-sm font-semibold text-gray-700 mb-2">
          Yeni şifre
        </label>
        <input
          id="new-password"
          type="password"
          minLength={6}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-xl border border-gray-200 px-4 py-3"
        />
      </div>
      <div>
        <label htmlFor="confirm-password" className="block text-sm font-semibold text-gray-700 mb-2">
          Yeni şifre (tekrar)
        </label>
        <input
          id="confirm-password"
          type="password"
          minLength={6}
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className="w-full rounded-xl border border-gray-200 px-4 py-3"
        />
      </div>
      <button
        type="submit"
        disabled={isLoading}
        className="w-full rounded-xl bg-green-700 py-3 font-semibold text-white hover:bg-green-800 disabled:opacity-60"
      >
        {isLoading ? 'Kaydediliyor…' : 'Şifreyi güncelle'}
      </button>
    </form>
  );
}
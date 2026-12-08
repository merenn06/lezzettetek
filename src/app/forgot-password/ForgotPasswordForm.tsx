'use client';

import { useState } from 'react';
import { requestPasswordReset } from '@/lib/auth/actions';

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setIsLoading(true);
    try {
      const result = await requestPasswordReset(email);
      setMessage(result.message || 'Talebiniz alındı.');
    } catch {
      setMessage('Talebiniz alındı.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="forgot-email" className="block text-sm font-semibold text-gray-700 mb-2">
          E-posta
        </label>
        <input
          id="forgot-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-xl border border-gray-200 px-4 py-3"
        />
      </div>
      {message && (
        <p className="text-sm text-green-800 bg-green-50 border border-green-100 rounded-lg px-4 py-3">
          {message}
        </p>
      )}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full rounded-xl bg-green-700 py-3 font-semibold text-white hover:bg-green-800 disabled:opacity-60"
      >
        {isLoading ? 'Gönderiliyor…' : 'Sıfırlama bağlantısı gönder'}
      </button>
    </form>
  );
}
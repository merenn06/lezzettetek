import Link from 'next/link';
import ForgotPasswordForm from './ForgotPasswordForm';

export const metadata = {
  title: 'Şifremi Unuttum | Tek Lezzet',
};

export default function ForgotPasswordPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-amber-50 py-12 px-4">
      <div className="container mx-auto max-w-md">
        <div className="bg-white rounded-2xl shadow-lg p-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Şifremi unuttum</h1>
          <p className="text-sm text-gray-600 mb-6">
            Kayıtlı e-posta adresinize şifre sıfırlama bağlantısı gönderilir.
          </p>
          <ForgotPasswordForm />
          <p className="mt-6 text-center text-sm">
            <Link href="/login" className="font-medium text-green-800 hover:underline">
              Girişe dön
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
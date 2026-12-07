import Link from "next/link";
import type { ReactNode } from "react";
import { requireAdminPage } from "@/lib/auth/require-admin";
import LogoutButton from "./LogoutButton";

export default async function AdminPanelLayout({
  children,
}: {
  children: ReactNode;
}) {
  const admin = await requireAdminPage();

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <aside className="hidden md:flex w-64 flex-col bg-white border-r border-gray-200">
        <div className="h-16 flex items-center px-6 border-b border-gray-100">
          <span className="text-lg font-bold text-gray-900">Admin Panel</span>
        </div>
        <nav className="flex-1 px-4 py-4 space-y-1 text-sm">
          <Link
            href="/admin"
            className="block rounded-lg px-3 py-2 text-gray-700 hover:bg-green-50 hover:text-green-800 transition-colors"
          >
            Dashboard
          </Link>
          <Link
            href="/admin/siparisler"
            className="block rounded-lg px-3 py-2 text-gray-700 hover:bg-green-50 hover:text-green-800 transition-colors"
          >
            Siparişler
          </Link>
          <Link
            href="/admin/urunler"
            className="block rounded-lg px-3 py-2 text-gray-700 hover:bg-green-50 hover:text-green-800 transition-colors"
          >
            Ürünler
          </Link>
          <Link
            href="/admin/kutu-olusturma"
            className="block rounded-lg px-3 py-2 text-gray-700 hover:bg-green-50 hover:text-green-800 transition-colors"
          >
            Kutu Oluşturma
          </Link>
          <Link
            href="/admin/online-odeme-indirimi"
            className="block rounded-lg px-3 py-2 text-gray-700 hover:bg-green-50 hover:text-green-800 transition-colors"
          >
            Online Ödeme İndirimi
          </Link>
        </nav>
      </aside>

      <div className="flex-1 flex flex-col">
        <header className="h-16 flex items-center justify-between border-b border-gray-200 bg-white px-4 md:px-6">
          <div className="md:hidden text-sm font-semibold text-gray-900">
            Admin Panel
          </div>
          <div className="flex items-center gap-4">
            <div className="text-xs text-gray-500">
              Rol:{" "}
              <span className="font-medium text-gray-800">
                {admin.role || "—"}
              </span>
            </div>
            <LogoutButton />
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
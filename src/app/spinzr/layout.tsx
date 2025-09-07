import Link from 'next/link';
import React from 'react';
import { useSupabaseSession } from '@/lib/useSupabaseSession';
import { supabase } from '@/lib/supabaseClient';

export default function SpinzrLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-[calc(100vh-0px)] flex flex-col">
      <TopBar />
      <div className="flex-1 container mx-auto p-4">{children}</div>
    </div>
  );
}

function TopBar() {
  const { session } = useSupabaseSession();

  return (
    <div className="w-full border-b bg-wheat/60">
      <div className="container mx-auto flex items-center justify-between py-3 px-4">
        <Link href="/spinzr" className="text-xl font-semibold text-chocolate">
          Spinzr
        </Link>
        <nav className="flex items-center gap-3">
          <Link href="/spinzr/create" className="px-3 py-1 rounded bg-olive text-white hover:opacity-90">
            Create listing
          </Link>
          {session ? (
            <button
              className="px-3 py-1 rounded border border-chocolate text-chocolate hover:bg-calico/40"
              onClick={() => supabase.auth.signOut()}
            >
              Sign out
            </button>
          ) : (
            <Link href="/spinzr/auth" className="px-3 py-1 rounded border border-chocolate text-chocolate hover:bg-calico/40">
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </div>
  );
}
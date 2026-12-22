'use client';

import React from 'react';
import Link from 'next/link';
import { Wallet, Sparkles, LogOut, Shield, History } from 'lucide-react';
import { useAuth } from './AuthProvider';

export function Header() {
  const { user, loading, logout, openAuthModal } = useAuth();

  return (
    <header className="bg-[#1e1e1e] py-3.5 shadow-lg sticky top-0 z-50 border-b border-white/5">
      <div className="max-w-[1200px] mx-auto px-5 flex flex-wrap justify-between items-center gap-4">
        <Link href="/" className="text-2xl font-bold text-[#4a6fa5] tracking-tight">
          GameHub
        </Link>

        <nav>
          <ul className="flex flex-wrap items-center gap-5 text-sm font-medium">
            <li>
              <Link href="/#buy" className="text-[#e0e0e0] hover:text-[#4a6fa5] transition">
                Buy Accounts
              </Link>
            </li>
            <li>
              <Link href="/#sell" className="text-[#e0e0e0] hover:text-[#4a6fa5] transition">
                Sell Accounts
              </Link>
            </li>
            <li>
              <Link href="/#topup" className="text-[#e0e0e0] hover:text-[#4a6fa5] transition">
                Top Up
              </Link>
            </li>
            <li>
              <Link href="/#spin" className="text-[#e0e0e0] hover:text-[#4a6fa5] transition">
                Lucky Spin
              </Link>
            </li>
            <li>
              <Link href="/history" className="text-[#e0e0e0] hover:text-[#4a6fa5] transition flex items-center gap-1">
                <History className="w-4 h-4" /> History
              </Link>
            </li>
            {user?.role === 'ADMIN' && (
              <li>
                <Link href="/admin" className="text-amber-400 hover:text-amber-300 transition flex items-center gap-1">
                  <Shield className="w-4 h-4" /> Admin
                </Link>
              </li>
            )}
            <li>
              <Link href="/#contact" className="text-[#e0e0e0] hover:text-[#4a6fa5] transition">
                Contact
              </Link>
            </li>
          </ul>
        </nav>

        <div className="flex items-center gap-2.5">
          {loading ? (
            <span className="text-xs text-gray-400">Loading...</span>
          ) : user ? (
            <>
              <div className="flex items-center gap-3 bg-[#121212] px-3 py-1.5 rounded-md border border-white/10 text-xs">
                <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                  <Wallet className="w-3.5 h-3.5" /> ${user.balance.toFixed(2)}
                </span>
                <span className="text-gray-600">|</span>
                <span className="flex items-center gap-1 text-amber-400 font-semibold">
                  <Sparkles className="w-3.5 h-3.5" /> {user.spinTokens}
                </span>
              </div>
              <span className="text-sm font-medium text-white hidden sm:inline">
                {user.name}
              </span>
              <button
                onClick={logout}
                className="p-2 text-gray-400 hover:text-red-400 transition cursor-pointer"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => openAuthModal('login')}
                className="px-4 py-2 rounded bg-[#4a6fa5] text-white border border-[#4a6fa5] hover:bg-transparent hover:text-[#4a6fa5] transition text-sm font-medium cursor-pointer"
              >
                Login
              </button>
              <button
                onClick={() => openAuthModal('register')}
                className="px-4 py-2 rounded bg-transparent text-[#4a6fa5] border border-[#4a6fa5] hover:bg-[#4a6fa5] hover:text-white transition text-sm font-medium cursor-pointer"
              >
                Register
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

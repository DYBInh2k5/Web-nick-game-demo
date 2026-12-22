'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, ShoppingCart, X, CheckCircle2, Tag, ShieldCheck, Copy } from 'lucide-react';
import { GAME_OPTIONS } from '@/lib/constants';
import { useAuth } from './AuthProvider';
import { useToast } from './ToastProvider';

export interface MarketplaceAccount {
  id: string;
  title: string;
  game: string;
  gameLabel: string;
  rankLevel: string;
  statsLeft: string;
  statsRight: string;
  description: string;
  price: number;
  images: string[];
  status: string;
  seller?: { id: string; name: string };
}

interface PurchasedCredentials {
  username: string;
  password: string;
  email?: string;
  note?: string;
}

export function AccountMarketplace() {
  const { user, openAuthModal, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [accounts, setAccounts] = useState<MarketplaceAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [gameFilter, setGameFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');

  const [selectedAccount, setSelectedAccount] = useState<MarketplaceAccount | null>(null);
  const [voucherCode, setVoucherCode] = useState('');
  const [buying, setBuying] = useState(false);
  const [deliveredCreds, setDeliveredCreds] = useState<PurchasedCredentials | null>(null);

  const fetchAccounts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (gameFilter !== 'all') params.set('game', gameFilter);
      if (search.trim()) params.set('search', search.trim());
      params.set('sort', sort);

      const res = await fetch(`/api/accounts?${params.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      setAccounts(data.accounts || []);
    } catch {
      showToast('Failed to load accounts.', 'error');
    } finally {
      setLoading(false);
    }
  }, [gameFilter, search, sort, showToast]);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  async function handlePurchase() {
    if (!selectedAccount) return;
    if (!user) {
      openAuthModal('login');
      return;
    }

    setBuying(true);
    try {
      const res = await fetch(`/api/accounts/${selectedAccount.id}/purchase`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voucherCode: voucherCode.trim() || null }),
      });
      const data = await res.json();

      if (!res.ok) {
        showToast(data.error || 'Purchase failed', 'error');
        return;
      }

      setDeliveredCreds(data.credentials);
      await refreshUser();
      await fetchAccounts();
      showToast('Purchase successful! Account credentials unlocked.', 'success');
    } catch {
      showToast('Network error during purchase.', 'error');
    } finally {
      setBuying(false);
    }
  }

  function copyText(text: string) {
    navigator.clipboard.writeText(text);
    showToast('Copied to clipboard!', 'info');
  }

  return (
    <section className="max-w-[1200px] mx-auto px-5 py-12" id="buy">
      <h2 className="text-3xl md:text-4xl font-bold text-center mb-10 relative pb-3">
        Available Accounts
        <span className="block w-24 h-0.5 bg-[#4a6fa5] mx-auto mt-3" />
      </h2>

      {/* Filter & Search Bar */}
      <div className="bg-[#1e1e1e] p-4 rounded-lg mb-8 flex flex-col md:flex-row gap-4 items-center justify-between border border-white/5">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setGameFilter('all')}
            className={`px-3.5 py-1.5 rounded text-sm font-medium transition cursor-pointer ${
              gameFilter === 'all'
                ? 'bg-[#4a6fa5] text-white'
                : 'bg-[#121212] text-gray-300 hover:bg-[#2a2a2a]'
            }`}
          >
            All Games
          </button>
          {GAME_OPTIONS.map((g) => (
            <button
              key={g.value}
              onClick={() => setGameFilter(g.value)}
              className={`px-3.5 py-1.5 rounded text-sm font-medium transition cursor-pointer ${
                gameFilter === g.value
                  ? 'bg-[#4a6fa5] text-white'
                  : 'bg-[#121212] text-gray-300 hover:bg-[#2a2a2a]'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-56">
            <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search rank, skins..."
              className="w-full pl-9 pr-3 py-2 bg-[#121212] border border-[#333] rounded text-sm text-white focus:outline-none focus:border-[#4a6fa5]"
            />
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="px-3 py-2 bg-[#121212] border border-[#333] rounded text-sm text-white focus:outline-none focus:border-[#4a6fa5]"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="bg-[#1e1e1e] h-80 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : accounts.length === 0 ? (
        <div className="text-center py-12 bg-[#1e1e1e] rounded-lg text-gray-400">
          No accounts match your filter. Try clearing the search or check back soon!
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
          {accounts.map((acc) => (
            <div
              key={acc.id}
              className="bg-[#1e1e1e] rounded-lg overflow-hidden shadow-lg hover:-translate-y-1.5 transition duration-300 flex flex-col border border-white/5"
            >
              <div className="h-44 overflow-hidden relative bg-[#121212]">
                <img
                  src={acc.images[0]}
                  alt={acc.title}
                  className="w-full h-full object-cover hover:scale-110 transition duration-500"
                />
                <span className="absolute top-2.5 left-2.5 bg-black/75 text-xs px-2.5 py-1 rounded text-[#e0e0e0] font-medium">
                  {acc.gameLabel}
                </span>
              </div>

              <div className="p-5 flex-1 flex flex-col">
                <Link href={`/accounts/${acc.id}`} className="hover:text-[#4a6fa5] transition">
                  <h3 className="text-lg font-bold text-white mb-1">{acc.title}</h3>
                </Link>
                <p className="text-sm text-gray-400 mb-3">{acc.rankLevel}</p>
                <div className="flex justify-between text-xs text-gray-400 mb-4">
                  <span>{acc.statsLeft}</span>
                  <span>{acc.statsRight}</span>
                </div>
                <div className="mt-auto">
                  <p className="text-2xl font-bold text-[#2e7d32] mb-3">${acc.price.toFixed(2)}</p>
                  <div className="flex gap-2">
                    <Link
                      href={`/accounts/${acc.id}`}
                      className="px-3 py-2.5 bg-[#121212] hover:bg-[#2a2a2a] text-gray-200 text-sm font-medium rounded border border-white/10 transition"
                    >
                      Details
                    </Link>
                    <button
                      onClick={() => {
                        setSelectedAccount(acc);
                        setDeliveredCreds(null);
                        setVoucherCode('');
                      }}
                      className="flex-1 py-2.5 bg-[#2e7d32] hover:bg-[#1b5e20] text-white font-semibold rounded transition cursor-pointer flex items-center justify-center gap-2"
                    >
                      <ShoppingCart className="w-4 h-4" /> Buy Now
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Account Detail & Checkout Modal */}
      {selectedAccount && (
        <div
          className="fixed inset-0 z-[1000] bg-black/80 flex items-center justify-center p-4"
          onClick={() => setSelectedAccount(null)}
        >
          <div
            className="bg-[#1e1e1e] border border-white/10 rounded-xl max-w-lg w-full p-6 relative max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedAccount(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>

            {deliveredCreds ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3 text-emerald-400">
                  <CheckCircle2 className="w-8 h-8" />
                  <div>
                    <h3 className="text-xl font-bold text-white">Purchase Complete!</h3>
                    <p className="text-sm text-gray-400">Instant delivery unlocked below</p>
                  </div>
                </div>

                <div className="bg-[#121212] p-4 rounded-lg border border-emerald-500/30 space-y-2.5 text-sm">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Username:</span>
                    <button
                      onClick={() => copyText(deliveredCreds.username)}
                      className="font-mono text-white flex items-center gap-1.5 hover:text-[#4a6fa5] cursor-pointer"
                    >
                      {deliveredCreds.username} <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Password:</span>
                    <button
                      onClick={() => copyText(deliveredCreds.password)}
                      className="font-mono text-white flex items-center gap-1.5 hover:text-[#4a6fa5] cursor-pointer"
                    >
                      {deliveredCreds.password} <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {deliveredCreds.email && (
                    <div className="flex justify-between items-center">
                      <span className="text-gray-400">Recovery Email:</span>
                      <span className="font-mono text-white">{deliveredCreds.email}</span>
                    </div>
                  )}
                  {deliveredCreds.note && (
                    <p className="text-xs text-amber-300 pt-2 border-t border-white/10">
                      Note: {deliveredCreds.note}
                    </p>
                  )}
                </div>

                <button
                  onClick={() => setSelectedAccount(null)}
                  className="w-full py-2.5 bg-[#4a6fa5] text-white font-semibold rounded cursor-pointer"
                >
                  Done (Also saved in Purchase History)
                </button>
              </div>
            ) : (
              <>
                <img
                  src={selectedAccount.images[0]}
                  alt={selectedAccount.title}
                  className="w-full h-48 object-cover rounded-lg mb-4"
                />
                <span className="text-xs uppercase tracking-wider text-[#4a6fa5] font-semibold">
                  {selectedAccount.gameLabel}
                </span>
                <h3 className="text-2xl font-bold text-white mt-1">{selectedAccount.title}</h3>
                <p className="text-sm text-gray-400 mb-3">{selectedAccount.rankLevel}</p>
                <p className="text-sm text-gray-300 mb-4 leading-relaxed">
                  {selectedAccount.description}
                </p>

                <div className="grid grid-cols-2 gap-3 bg-[#121212] p-3 rounded-lg text-sm mb-4">
                  <div>
                    <span className="text-gray-500 block text-xs">Highlight 1</span>
                    <span className="text-white font-medium">{selectedAccount.statsLeft}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block text-xs">Highlight 2</span>
                    <span className="text-white font-medium">{selectedAccount.statsRight}</span>
                  </div>
                </div>

                <div className="mb-4">
                  <label className="text-xs text-gray-400 flex items-center gap-1 mb-1">
                    <Tag className="w-3.5 h-3.5" /> Lucky Spin Voucher Code (Optional)
                  </label>
                  <input
                    type="text"
                    value={voucherCode}
                    onChange={(e) => setVoucherCode(e.target.value)}
                    placeholder="e.g. GH10-A1B2"
                    className="w-full px-3 py-2 bg-[#121212] border border-[#333] rounded text-sm text-white uppercase focus:outline-none focus:border-[#4a6fa5]"
                  />
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-white/10">
                  <div>
                    <span className="text-xs text-gray-400 block">Price</span>
                    <span className="text-2xl font-bold text-[#2e7d32]">
                      ${selectedAccount.price.toFixed(2)}
                    </span>
                  </div>
                  <button
                    onClick={handlePurchase}
                    disabled={buying}
                    className="px-6 py-2.5 bg-[#2e7d32] hover:bg-[#1b5e20] text-white font-semibold rounded-md transition cursor-pointer disabled:opacity-50 flex items-center gap-2"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    {buying ? 'Processing...' : 'Confirm Purchase'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

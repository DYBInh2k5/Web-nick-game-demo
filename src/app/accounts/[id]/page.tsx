'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Star,
  ShieldCheck,
  Tag,
  CheckCircle2,
  Copy,
  ShoppingCart,
} from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { useToast } from '@/components/ToastProvider';

interface AccountDetail {
  id: string;
  title: string;
  gameLabel: string;
  rankLevel: string;
  statsLeft: string;
  statsRight: string;
  description: string;
  price: number;
  images: string[];
  status: string;
  seller: {
    id: string;
    name: string;
    avgRating: number;
    reviewCount: number;
    reviews: {
      id: string;
      rating: number;
      comment: string;
      createdAt: string;
      buyer: { name: string };
    }[];
  };
}

export default function AccountDetailPage() {
  const params = useParams<{ id: string }>();
  const { user, openAuthModal, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [account, setAccount] = useState<AccountDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [voucherCode, setVoucherCode] = useState('');
  const [buying, setBuying] = useState(false);
  const [creds, setCreds] = useState<{
    username: string;
    password: string;
    email?: string;
    note?: string;
  } | null>(null);

  const loadAccount = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/accounts/${params.id}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setAccount(data.account);
      }
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    loadAccount();
  }, [loadAccount]);

  async function handleBuy() {
    if (!account) return;
    if (!user) {
      openAuthModal('login');
      return;
    }

    setBuying(true);
    try {
      const res = await fetch(`/api/accounts/${account.id}/purchase`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voucherCode: voucherCode.trim() || null }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Purchase failed', 'error');
        return;
      }
      setCreds(data.credentials);
      await refreshUser();
      await loadAccount();
      showToast('Purchase complete! Credentials unlocked.', 'success');
    } finally {
      setBuying(false);
    }
  }

  function copy(text: string) {
    navigator.clipboard.writeText(text);
    showToast('Copied!', 'info');
  }

  if (loading) {
    return (
      <div className="max-w-[1100px] mx-auto px-5 py-16 text-center text-gray-400">
        Loading account details...
      </div>
    );
  }

  if (!account) {
    return (
      <div className="max-w-[1100px] mx-auto px-5 py-16 text-center">
        <h1 className="text-2xl font-bold text-white mb-3">Account Not Found</h1>
        <Link href="/#buy" className="text-[#4a6fa5] hover:underline">
          Back to Marketplace
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1100px] mx-auto px-5 py-10">
      <Link
        href="/#buy"
        className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Marketplace
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Gallery */}
        <div className="space-y-3">
          <div className="bg-[#1e1e1e] rounded-xl overflow-hidden border border-white/10 h-80">
            <img
              src={account.images[activeImage] || account.images[0]}
              alt={account.title}
              className="w-full h-full object-cover"
            />
          </div>
          {account.images.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {account.images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setActiveImage(i)}
                  className={`h-20 rounded overflow-hidden border-2 cursor-pointer ${
                    activeImage === i ? 'border-[#4a6fa5]' : 'border-transparent'
                  }`}
                >
                  <img src={img} alt={`Screenshot ${i + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info & Checkout */}
        <div className="bg-[#1e1e1e] p-6 rounded-xl border border-white/10 space-y-5">
          <div>
            <span className="text-xs uppercase tracking-wider text-[#4a6fa5] font-semibold">
              {account.gameLabel}
            </span>
            <h1 className="text-3xl font-bold text-white mt-1">{account.title}</h1>
            <p className="text-sm text-gray-400 mt-1">{account.rankLevel}</p>
          </div>

          <div className="grid grid-cols-2 gap-3 bg-[#121212] p-3.5 rounded-lg text-sm">
            <div>
              <span className="text-xs text-gray-500 block">Highlight 1</span>
              <span className="text-white font-medium">{account.statsLeft}</span>
            </div>
            <div>
              <span className="text-xs text-gray-500 block">Highlight 2</span>
              <span className="text-white font-medium">{account.statsRight}</span>
            </div>
          </div>

          <p className="text-sm text-gray-300 leading-relaxed">{account.description}</p>

          <div className="flex items-center justify-between bg-[#121212] p-3.5 rounded-lg text-sm">
            <div>
              <span className="text-xs text-gray-500 block">Verified Seller</span>
              <span className="text-white font-semibold">{account.seller.name}</span>
            </div>
            <div className="flex items-center gap-1 text-amber-400 font-semibold">
              <Star className="w-4 h-4 fill-amber-400" />
              {account.seller.avgRating} ({account.seller.reviewCount})
            </div>
          </div>

          {creds ? (
            <div className="bg-[#121212] p-4 rounded-lg border border-emerald-500/40 space-y-2 text-sm">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                <CheckCircle2 className="w-5 h-5" /> Account Unlocked!
              </div>
              <div className="flex justify-between font-mono text-xs">
                <span className="text-gray-400">Username:</span>
                <button onClick={() => copy(creds.username)} className="text-white flex items-center gap-1 cursor-pointer">
                  {creds.username} <Copy className="w-3 h-3" />
                </button>
              </div>
              <div className="flex justify-between font-mono text-xs">
                <span className="text-gray-400">Password:</span>
                <button onClick={() => copy(creds.password)} className="text-white flex items-center gap-1 cursor-pointer">
                  {creds.password} <Copy className="w-3 h-3" />
                </button>
              </div>
            </div>
          ) : account.status === 'AVAILABLE' ? (
            <div className="space-y-3 pt-2 border-t border-white/10">
              <div>
                <label className="text-xs text-gray-400 flex items-center gap-1 mb-1">
                  <Tag className="w-3.5 h-3.5" /> Voucher Code (Optional)
                </label>
                <input
                  type="text"
                  value={voucherCode}
                  onChange={(e) => setVoucherCode(e.target.value)}
                  placeholder="GH10-XXXX"
                  className="w-full px-3 py-2 bg-[#121212] border border-[#333] rounded text-sm text-white uppercase"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-3xl font-bold text-[#2e7d32]">${account.price.toFixed(2)}</span>
                <button
                  onClick={handleBuy}
                  disabled={buying}
                  className="px-6 py-3 bg-[#2e7d32] hover:bg-[#1b5e20] text-white font-semibold rounded-lg flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <ShoppingCart className="w-4 h-4" />
                  {buying ? 'Processing...' : 'Buy Now'}
                </button>
              </div>
              <p className="text-xs text-gray-400 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#4a6fa5]" />
                Escrow protected: report issues anytime in Purchase History.
              </p>
            </div>
          ) : (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded text-center text-red-300 text-sm font-semibold">
              Status: {account.status}
            </div>
          )}
        </div>
      </div>

      {/* Seller Reviews */}
      <div className="mt-10 bg-[#1e1e1e] p-6 rounded-xl border border-white/10">
        <h2 className="text-xl font-bold text-white mb-4">
          Seller Reviews ({account.seller.reviewCount})
        </h2>
        {account.seller.reviews.length === 0 ? (
          <p className="text-sm text-gray-400">No reviews yet for this seller.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {account.seller.reviews.map((r) => (
              <div key={r.id} className="bg-[#121212] p-4 rounded-lg border border-white/5">
                <div className="flex justify-between items-center mb-1">
                  <span className="font-semibold text-white text-sm">{r.buyer.name}</span>
                  <span className="flex items-center gap-1 text-amber-400 text-xs font-semibold">
                    <Star className="w-3.5 h-3.5 fill-amber-400" /> {r.rating}/5
                  </span>
                </div>
                <p className="text-xs text-gray-300">{r.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

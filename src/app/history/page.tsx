'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  KeyRound,
  Receipt,
  Tag,
  Store,
  Copy,
  Eye,
  EyeOff,
  Star,
  AlertTriangle,
  Banknote,
} from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { useToast } from '@/components/ToastProvider';

interface OrderItem {
  id: string;
  originalPrice: number;
  discountAmount: number;
  finalPrice: number;
  voucherCode: string | null;
  createdAt: string;
  dispute: { id: string; status: string; reason: string; resolution: string | null } | null;
  review: { id: string; rating: number; comment: string } | null;
  account: {
    id: string;
    title: string;
    gameLabel: string;
    rankLevel: string;
    images: string[];
    credentials: {
      username: string;
      password: string;
      email?: string;
      note?: string;
    };
  };
}

interface TransactionItem {
  id: string;
  type: string;
  amount: number;
  description: string;
  method: string | null;
  createdAt: string;
}

interface VoucherItem {
  id: string;
  code: string;
  discountPercent: number;
  isUsed: boolean;
  createdAt: string;
}

interface ListingItem {
  id: string;
  title: string;
  gameLabel: string;
  rankLevel: string;
  price: number;
  status: string;
  createdAt: string;
}

interface WithdrawalItem {
  id: string;
  amount: number;
  method: string;
  destination: string;
  status: string;
  createdAt: string;
}

export default function HistoryPage() {
  const { user, openAuthModal, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'orders' | 'vouchers' | 'listings' | 'transactions'>('orders');
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [vouchers, setVouchers] = useState<VoucherItem[]>([]);
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  // Dispute & Review modal state
  const [disputeOrderId, setDisputeOrderId] = useState<string | null>(null);
  const [disputeReason, setDisputeReason] = useState('');
  const [reviewOrderId, setReviewOrderId] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  // Withdraw state
  const [withdrawAmount, setWithdrawAmount] = useState('25');
  const [withdrawMethod, setWithdrawMethod] = useState('BANK');
  const [withdrawDest, setWithdrawDest] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);

  const loadHistory = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/history', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
        setTransactions(data.transactions || []);
        setVouchers(data.vouchers || []);
        setListings(data.listings || []);
        setWithdrawals(data.withdrawals || []);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  function copy(text: string) {
    navigator.clipboard.writeText(text);
    showToast('Copied to clipboard!', 'info');
  }

  async function submitDispute(e: React.FormEvent) {
    e.preventDefault();
    if (!disputeOrderId) return;
    const res = await fetch('/api/disputes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: disputeOrderId, reason: disputeReason }),
    });
    const data = await res.json();
    if (res.ok) {
      showToast('Dispute submitted. Admin will review shortly.', 'success');
      setDisputeOrderId(null);
      setDisputeReason('');
      loadHistory();
    } else {
      showToast(data.error || 'Failed to submit dispute', 'error');
    }
  }

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewOrderId) return;
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId: reviewOrderId,
        rating: reviewRating,
        comment: reviewComment,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      showToast('Thank you for your review!', 'success');
      setReviewOrderId(null);
      setReviewComment('');
      loadHistory();
    } else {
      showToast(data.error || 'Failed to submit review', 'error');
    }
  }

  async function submitWithdraw(e: React.FormEvent) {
    e.preventDefault();
    setWithdrawing(true);
    try {
      const res = await fetch('/api/withdrawals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Number(withdrawAmount),
          method: withdrawMethod,
          destination: withdrawDest,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast('Withdrawal request submitted!', 'success');
        setWithdrawDest('');
        await refreshUser();
        await loadHistory();
      } else {
        showToast(data.error || 'Withdrawal failed', 'error');
      }
    } finally {
      setWithdrawing(false);
    }
  }

  if (!user) {
    return (
      <div className="max-w-[900px] mx-auto px-5 py-20 text-center">
        <h1 className="text-3xl font-bold text-white mb-3">Purchase & Wallet History</h1>
        <p className="text-gray-400 mb-6">
          Please login to view your purchased accounts, vouchers, and transactions.
        </p>
        <button
          onClick={() => openAuthModal('login')}
          className="px-6 py-2.5 bg-[#4a6fa5] text-white rounded font-semibold cursor-pointer"
        >
          Login Now
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1100px] mx-auto px-5 py-10">
      <h1 className="text-3xl font-bold text-white mb-6">My Account & History</h1>

      <div className="flex flex-wrap gap-2 mb-6">
        <button
          onClick={() => setTab('orders')}
          className={`px-4 py-2 rounded text-sm font-medium flex items-center gap-2 cursor-pointer ${
            tab === 'orders' ? 'bg-[#4a6fa5] text-white' : 'bg-[#1e1e1e] text-gray-300'
          }`}
        >
          <KeyRound className="w-4 h-4" /> Purchased Accounts ({orders.length})
        </button>
        <button
          onClick={() => setTab('vouchers')}
          className={`px-4 py-2 rounded text-sm font-medium flex items-center gap-2 cursor-pointer ${
            tab === 'vouchers' ? 'bg-[#4a6fa5] text-white' : 'bg-[#1e1e1e] text-gray-300'
          }`}
        >
          <Tag className="w-4 h-4" /> Vouchers ({vouchers.filter((v) => !v.isUsed).length})
        </button>
        <button
          onClick={() => setTab('listings')}
          className={`px-4 py-2 rounded text-sm font-medium flex items-center gap-2 cursor-pointer ${
            tab === 'listings' ? 'bg-[#4a6fa5] text-white' : 'bg-[#1e1e1e] text-gray-300'
          }`}
        >
          <Store className="w-4 h-4" /> My Listings ({listings.length})
        </button>
        <button
          onClick={() => setTab('transactions')}
          className={`px-4 py-2 rounded text-sm font-medium flex items-center gap-2 cursor-pointer ${
            tab === 'transactions' ? 'bg-[#4a6fa5] text-white' : 'bg-[#1e1e1e] text-gray-300'
          }`}
        >
          <Receipt className="w-4 h-4" /> Wallet & Withdrawals ({transactions.length})
        </button>
      </div>

      {loading ? (
        <div className="bg-[#1e1e1e] p-10 rounded-lg text-center text-gray-400">Loading history...</div>
      ) : (
        <>
          {tab === 'orders' && (
            <div className="space-y-4">
              {orders.length === 0 ? (
                <div className="bg-[#1e1e1e] p-8 rounded-lg text-center text-gray-400">
                  You haven&apos;t purchased any accounts yet.
                </div>
              ) : (
                orders.map((order) => {
                  const revealed = !!revealedIds[order.id];
                  return (
                    <div
                      key={order.id}
                      className="bg-[#1e1e1e] border border-white/10 rounded-lg p-5 flex flex-col md:flex-row gap-5 justify-between"
                    >
                      <div className="flex gap-4">
                        <img
                          src={order.account.images[0]}
                          alt={order.account.title}
                          className="w-24 h-24 object-cover rounded"
                        />
                        <div>
                          <span className="text-xs text-[#4a6fa5] font-semibold">
                            {order.account.gameLabel}
                          </span>
                          <h3 className="text-lg font-bold text-white">{order.account.title}</h3>
                          <p className="text-sm text-gray-400">{order.account.rankLevel}</p>
                          <p className="text-sm text-emerald-400 font-semibold mt-1">
                            Paid: ${order.finalPrice.toFixed(2)}
                            {order.discountAmount > 0 && (
                              <span className="text-xs text-gray-400 ml-2">
                                (Saved ${order.discountAmount.toFixed(2)})
                              </span>
                            )}
                          </p>
                          <div className="flex flex-wrap gap-2 mt-2">
                            {order.review ? (
                              <span className="text-xs px-2 py-0.5 bg-amber-500/20 text-amber-300 rounded flex items-center gap-1">
                                <Star className="w-3 h-3 fill-amber-300" /> Reviewed ({order.review.rating}/5)
                              </span>
                            ) : (
                              <button
                                onClick={() => setReviewOrderId(order.id)}
                                className="text-xs px-2.5 py-1 bg-[#4a6fa5]/20 hover:bg-[#4a6fa5]/40 text-blue-200 rounded flex items-center gap-1 cursor-pointer"
                              >
                                <Star className="w-3 h-3" /> Leave Review
                              </button>
                            )}

                            {order.dispute ? (
                              <span className="text-xs px-2 py-0.5 bg-red-500/20 text-red-300 rounded">
                                Dispute: {order.dispute.status}
                              </span>
                            ) : (
                              <button
                                onClick={() => setDisputeOrderId(order.id)}
                                className="text-xs px-2.5 py-1 bg-red-500/15 hover:bg-red-500/30 text-red-300 rounded flex items-center gap-1 cursor-pointer"
                              >
                                <AlertTriangle className="w-3 h-3" /> Report Issue
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="bg-[#121212] p-4 rounded-lg border border-white/10 min-w-[280px]">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-semibold text-gray-400 uppercase">
                            Account Credentials
                          </span>
                          <button
                            onClick={() =>
                              setRevealedIds((prev) => ({ ...prev, [order.id]: !prev[order.id] }))
                            }
                            className="text-xs text-[#4a6fa5] flex items-center gap-1 cursor-pointer"
                          >
                            {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            {revealed ? 'Hide' : 'Reveal'}
                          </button>
                        </div>

                        {revealed ? (
                          <div className="space-y-1.5 text-xs font-mono">
                            <div className="flex justify-between">
                              <span className="text-gray-400">User:</span>
                              <button
                                onClick={() => copy(order.account.credentials.username)}
                                className="text-white flex items-center gap-1 cursor-pointer hover:text-[#4a6fa5]"
                              >
                                {order.account.credentials.username} <Copy className="w-3 h-3" />
                              </button>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-400">Pass:</span>
                              <button
                                onClick={() => copy(order.account.credentials.password)}
                                className="text-white flex items-center gap-1 cursor-pointer hover:text-[#4a6fa5]"
                              >
                                {order.account.credentials.password} <Copy className="w-3 h-3" />
                              </button>
                            </div>
                            {order.account.credentials.email && (
                              <div className="flex justify-between">
                                <span className="text-gray-400">Email:</span>
                                <span className="text-white">{order.account.credentials.email}</span>
                              </div>
                            )}
                          </div>
                        ) : (
                          <p className="text-xs text-gray-500">Click Reveal to view login details.</p>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === 'vouchers' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {vouchers.length === 0 ? (
                <div className="col-span-full bg-[#1e1e1e] p-8 rounded-lg text-center text-gray-400">
                  No vouchers yet. Try the Lucky Spin wheel!
                </div>
              ) : (
                vouchers.map((v) => (
                  <div
                    key={v.id}
                    className={`p-4 rounded-lg border ${
                      v.isUsed
                        ? 'bg-[#1e1e1e]/50 border-white/5 opacity-60'
                        : 'bg-[#1e1e1e] border-[#4a6fa5]/40'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-mono font-bold text-lg text-amber-300">{v.code}</span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded ${
                          v.isUsed ? 'bg-gray-700 text-gray-300' : 'bg-[#2e7d32] text-white'
                        }`}
                      >
                        {v.isUsed ? 'USED' : `${v.discountPercent}% OFF`}
                      </span>
                    </div>
                    {!v.isUsed && (
                      <button
                        onClick={() => copy(v.code)}
                        className="text-xs text-[#4a6fa5] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" /> Copy Code
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'listings' && (
            <div className="bg-[#1e1e1e] rounded-lg overflow-hidden border border-white/10">
              {listings.length === 0 ? (
                <div className="p-8 text-center text-gray-400">You haven&apos;t listed any accounts.</div>
              ) : (
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#121212] text-gray-400 text-xs uppercase">
                    <tr>
                      <th className="p-3">Account</th>
                      <th className="p-3">Game</th>
                      <th className="p-3">Price</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {listings.map((item) => (
                      <tr key={item.id}>
                        <td className="p-3 font-medium text-white">
                          {item.title}
                          <span className="block text-xs text-gray-400">{item.rankLevel}</span>
                        </td>
                        <td className="p-3 text-gray-300">{item.gameLabel}</td>
                        <td className="p-3 text-emerald-400 font-semibold">${item.price.toFixed(2)}</td>
                        <td className="p-3">
                          <span
                            className={`text-xs px-2.5 py-1 rounded font-medium ${
                              item.status === 'AVAILABLE'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : item.status === 'PENDING'
                                ? 'bg-amber-500/20 text-amber-300'
                                : item.status === 'SOLD'
                                ? 'bg-blue-500/20 text-blue-300'
                                : 'bg-red-500/20 text-red-300'
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {tab === 'transactions' && (
            <div className="space-y-6">
              {/* Withdraw Form */}
              <div className="bg-[#1e1e1e] p-5 rounded-lg border border-white/10">
                <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-3">
                  <Banknote className="w-5 h-5 text-emerald-400" /> Withdraw Seller Earnings (Min $10)
                </h2>
                <form onSubmit={submitWithdraw} className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <input
                    type="number"
                    min="10"
                    step="0.01"
                    required
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    placeholder="Amount (USD)"
                    className="p-2.5 bg-[#121212] border border-[#333] rounded text-sm text-white"
                  />
                  <select
                    value={withdrawMethod}
                    onChange={(e) => setWithdrawMethod(e.target.value)}
                    className="p-2.5 bg-[#121212] border border-[#333] rounded text-sm text-white"
                  >
                    <option value="BANK">Bank Transfer / VietQR</option>
                    <option value="MOMO">MoMo E-Wallet</option>
                    <option value="PAYPAL">PayPal</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={withdrawDest}
                    onChange={(e) => setWithdrawDest(e.target.value)}
                    placeholder="Account No / Phone / Email"
                    className="p-2.5 bg-[#121212] border border-[#333] rounded text-sm text-white"
                  />
                  <button
                    type="submit"
                    disabled={withdrawing}
                    className="py-2.5 bg-[#2e7d32] hover:bg-[#1b5e20] text-white text-sm font-semibold rounded cursor-pointer disabled:opacity-50"
                  >
                    {withdrawing ? 'Submitting...' : 'Request Payout'}
                  </button>
                </form>

                {withdrawals.length > 0 && (
                  <div className="mt-4 space-y-2 text-xs">
                    {withdrawals.map((w) => (
                      <div key={w.id} className="flex justify-between bg-[#121212] p-2.5 rounded">
                        <span className="text-gray-300">
                          ${w.amount.toFixed(2)} via {w.method} ({w.destination})
                        </span>
                        <span
                          className={`font-semibold ${
                            w.status === 'PAID'
                              ? 'text-emerald-400'
                              : w.status === 'PENDING'
                              ? 'text-amber-400'
                              : 'text-red-400'
                          }`}
                        >
                          {w.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-[#1e1e1e] rounded-lg overflow-hidden border border-white/10">
                {transactions.length === 0 ? (
                  <div className="p-8 text-center text-gray-400">No transactions yet.</div>
                ) : (
                  <table className="w-full text-sm text-left">
                    <thead className="bg-[#121212] text-gray-400 text-xs uppercase">
                      <tr>
                        <th className="p-3">Type</th>
                        <th className="p-3">Description</th>
                        <th className="p-3">Amount</th>
                        <th className="p-3">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {transactions.map((tx) => (
                        <tr key={tx.id}>
                          <td className="p-3 font-mono text-xs text-gray-300">{tx.type}</td>
                          <td className="p-3 text-white">{tx.description}</td>
                          <td
                            className={`p-3 font-semibold ${
                              tx.amount >= 0 ? 'text-emerald-400' : 'text-red-400'
                            }`}
                          >
                            {tx.amount >= 0 ? `+$${tx.amount.toFixed(2)}` : `-$${Math.abs(tx.amount).toFixed(2)}`}
                          </td>
                          <td className="p-3 text-xs text-gray-400">
                            {new Date(tx.createdAt).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* Dispute Modal */}
      {disputeOrderId && (
        <div
          className="fixed inset-0 z-[1000] bg-black/80 flex items-center justify-center p-4"
          onClick={() => setDisputeOrderId(null)}
        >
          <form
            onSubmit={submitDispute}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#1e1e1e] border border-white/10 rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-xl font-bold text-white">Report Account Issue</h3>
            <textarea
              required
              minLength={5}
              value={disputeReason}
              onChange={(e) => setDisputeReason(e.target.value)}
              placeholder="Describe what is wrong (e.g., invalid password, wrong rank...)"
              className="w-full p-3 bg-[#121212] border border-[#333] rounded text-sm text-white min-h-[100px]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDisputeOrderId(null)}
                className="px-4 py-2 bg-[#333] text-white text-sm rounded cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-[#c62828] text-white text-sm font-semibold rounded cursor-pointer"
              >
                Submit Dispute
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Review Modal */}
      {reviewOrderId && (
        <div
          className="fixed inset-0 z-[1000] bg-black/80 flex items-center justify-center p-4"
          onClick={() => setReviewOrderId(null)}
        >
          <form
            onSubmit={submitReview}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#1e1e1e] border border-white/10 rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-xl font-bold text-white">Rate Seller</h3>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setReviewRating(n)}
                  className="cursor-pointer"
                >
                  <Star
                    className={`w-7 h-7 ${
                      n <= reviewRating ? 'text-amber-400 fill-amber-400' : 'text-gray-600'
                    }`}
                  />
                </button>
              ))}
            </div>
            <textarea
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share your experience with this seller..."
              className="w-full p-3 bg-[#121212] border border-[#333] rounded text-sm text-white min-h-[90px]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewOrderId(null)}
                className="px-4 py-2 bg-[#333] text-white text-sm rounded cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-[#4a6fa5] text-white text-sm font-semibold rounded cursor-pointer"
              >
                Submit Review
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

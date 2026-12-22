'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  X,
  Shield,
  Users,
  DollarSign,
  ShoppingBag,
  Clock,
  Gift,
  Banknote,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { useToast } from '@/components/ToastProvider';

interface AdminAccount {
  id: string;
  title: string;
  gameLabel: string;
  rankLevel: string;
  price: number;
  status: string;
  seller: { name: string; email: string | null };
}

interface GiftCodeItem {
  id: string;
  code: string;
  amount: number;
  spinTokens: number;
  usedCount: number;
  maxUses: number;
}

interface TicketItem {
  id: string;
  name: string;
  email: string;
  message: string;
  status: string;
  createdAt: string;
}

interface WithdrawalItem {
  id: string;
  amount: number;
  method: string;
  destination: string;
  status: string;
  user: { name: string; email: string | null };
}

interface DisputeItem {
  id: string;
  reason: string;
  status: string;
  buyer: { name: string; email: string | null };
  order: { finalPrice: number; account: { title: string } };
}

export default function AdminPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [stats, setStats] = useState({
    usersCount: 0,
    totalOrders: 0,
    totalRevenue: 0,
    pendingAccounts: 0,
    pendingWithdrawals: 0,
    openDisputes: 0,
  });
  const [accounts, setAccounts] = useState<AdminAccount[]>([]);
  const [giftCodes, setGiftCodes] = useState<GiftCodeItem[]>([]);
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalItem[]>([]);
  const [disputes, setDisputes] = useState<DisputeItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [newCode, setNewCode] = useState('');
  const [newAmount, setNewAmount] = useState('25');
  const [newTokens, setNewTokens] = useState('2');

  const fetchAdminData = useCallback(async () => {
    if (!user || user.role !== 'ADMIN') {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/admin', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats);
        setAccounts(data.accounts || []);
        setGiftCodes(data.giftCodes || []);
        setTickets(data.tickets || []);
        setWithdrawals(data.withdrawals || []);
        setDisputes(data.disputes || []);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchAdminData();
  }, [fetchAdminData]);

  async function reviewAccount(accountId: string, status: 'AVAILABLE' | 'REJECTED') {
    const res = await fetch('/api/admin', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'review_account', accountId, status }),
    });
    if (res.ok) {
      showToast(`Account marked as ${status}`, 'success');
      fetchAdminData();
    } else {
      showToast('Failed to update account status', 'error');
    }
  }

  async function reviewWithdrawal(withdrawalId: string, status: 'PAID' | 'REJECTED') {
    const res = await fetch('/api/admin', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'review_withdrawal', withdrawalId, status }),
    });
    if (res.ok) {
      showToast(`Withdrawal marked ${status}`, 'success');
      fetchAdminData();
    }
  }

  async function resolveDispute(disputeId: string, decision: 'REFUNDED' | 'DISMISSED') {
    const res = await fetch('/api/admin', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'resolve_dispute', disputeId, decision }),
    });
    if (res.ok) {
      showToast(`Dispute ${decision}`, 'success');
      fetchAdminData();
    }
  }

  async function createGiftCode(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/admin', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create_giftcode',
        code: newCode,
        amount: Number(newAmount),
        spinTokens: Number(newTokens),
      }),
    });
    if (res.ok) {
      showToast('Gift code created!', 'success');
      setNewCode('');
      fetchAdminData();
    } else {
      const data = await res.json();
      showToast(data.error || 'Failed to create gift code', 'error');
    }
  }

  async function resolveTicket(ticketId: string) {
    const res = await fetch('/api/admin', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'resolve_ticket', ticketId }),
    });
    if (res.ok) {
      showToast('Ticket resolved', 'success');
      fetchAdminData();
    }
  }

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="max-w-[800px] mx-auto px-5 py-20 text-center">
        <Shield className="w-12 h-12 text-amber-400 mx-auto mb-3" />
        <h1 className="text-2xl font-bold text-white mb-2">Admin Access Required</h1>
        <p className="text-gray-400 text-sm">
          Please log in with an administrator account to access the dashboard.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-5 py-10 space-y-10">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-white flex items-center gap-2">
          <Shield className="w-7 h-7 text-amber-400" /> Admin Dashboard
        </h1>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-[#1e1e1e] p-5 rounded-lg border border-white/10">
          <Users className="w-5 h-5 text-[#4a6fa5] mb-2" />
          <p className="text-xs text-gray-400">Total Users</p>
          <p className="text-2xl font-bold text-white">{stats.usersCount}</p>
        </div>
        <div className="bg-[#1e1e1e] p-5 rounded-lg border border-white/10">
          <ShoppingBag className="w-5 h-5 text-emerald-400 mb-2" />
          <p className="text-xs text-gray-400">Total Orders</p>
          <p className="text-2xl font-bold text-white">{stats.totalOrders}</p>
        </div>
        <div className="bg-[#1e1e1e] p-5 rounded-lg border border-white/10">
          <DollarSign className="w-5 h-5 text-emerald-400 mb-2" />
          <p className="text-xs text-gray-400">Gross Volume</p>
          <p className="text-2xl font-bold text-emerald-400">${stats.totalRevenue.toFixed(2)}</p>
        </div>
        <div className="bg-[#1e1e1e] p-5 rounded-lg border border-white/10">
          <Clock className="w-5 h-5 text-amber-400 mb-2" />
          <p className="text-xs text-gray-400">Pending Items</p>
          <p className="text-2xl font-bold text-amber-400">
            {stats.pendingAccounts + stats.pendingWithdrawals + stats.openDisputes}
          </p>
        </div>
      </div>

      {/* Account Listings Approval */}
      <div className="bg-[#1e1e1e] rounded-lg border border-white/10 overflow-hidden">
        <div className="p-4 border-b border-white/10 font-semibold text-white">
          Account Listings & Moderation
        </div>
        {loading ? (
          <div className="p-6 text-gray-400">Loading...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#121212] text-gray-400 text-xs uppercase">
                <tr>
                  <th className="p-3">Title</th>
                  <th className="p-3">Game</th>
                  <th className="p-3">Seller</th>
                  <th className="p-3">Price</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {accounts.map((acc) => (
                  <tr key={acc.id}>
                    <td className="p-3 font-medium text-white">
                      {acc.title}
                      <span className="block text-xs text-gray-400">{acc.rankLevel}</span>
                    </td>
                    <td className="p-3 text-gray-300">{acc.gameLabel}</td>
                    <td className="p-3 text-gray-300">{acc.seller?.name}</td>
                    <td className="p-3 text-emerald-400 font-semibold">${acc.price.toFixed(2)}</td>
                    <td className="p-3">
                      <span
                        className={`text-xs px-2 py-0.5 rounded font-medium ${
                          acc.status === 'PENDING'
                            ? 'bg-amber-500/20 text-amber-300'
                            : acc.status === 'AVAILABLE'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : acc.status === 'SOLD'
                            ? 'bg-blue-500/20 text-blue-300'
                            : 'bg-red-500/20 text-red-300'
                        }`}
                      >
                        {acc.status}
                      </span>
                    </td>
                    <td className="p-3">
                      {acc.status === 'PENDING' && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => reviewAccount(acc.id, 'AVAILABLE')}
                            className="p-1.5 bg-[#2e7d32] hover:bg-[#1b5e20] text-white rounded cursor-pointer"
                            title="Approve"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => reviewAccount(acc.id, 'REJECTED')}
                            className="p-1.5 bg-[#c62828] hover:bg-red-800 text-white rounded cursor-pointer"
                            title="Reject"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Withdrawals + Disputes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#1e1e1e] p-5 rounded-lg border border-white/10">
          <h2 className="font-semibold text-white flex items-center gap-2 mb-4">
            <Banknote className="w-5 h-5 text-emerald-400" /> Seller Withdrawals
          </h2>
          {withdrawals.length === 0 ? (
            <p className="text-sm text-gray-400">No withdrawal requests.</p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {withdrawals.map((w) => (
                <div key={w.id} className="bg-[#121212] p-3 rounded border border-white/5 flex justify-between items-center">
                  <div>
                    <span className="font-semibold text-white block">
                      {w.user.name} — ${w.amount.toFixed(2)}
                    </span>
                    <span className="text-gray-400">
                      {w.method}: {w.destination}
                    </span>
                  </div>
                  {w.status === 'PENDING' ? (
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => reviewWithdrawal(w.id, 'PAID')}
                        className="px-2.5 py-1 bg-[#2e7d32] text-white rounded cursor-pointer"
                      >
                        Mark Paid
                      </button>
                      <button
                        onClick={() => reviewWithdrawal(w.id, 'REJECTED')}
                        className="px-2.5 py-1 bg-[#c62828] text-white rounded cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  ) : (
                    <span className="text-emerald-400 font-semibold">{w.status}</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#1e1e1e] p-5 rounded-lg border border-white/10">
          <h2 className="font-semibold text-white flex items-center gap-2 mb-4">
            <AlertTriangle className="w-5 h-5 text-red-400" /> Buyer Disputes
          </h2>
          {disputes.length === 0 ? (
            <p className="text-sm text-gray-400">No disputes opened.</p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {disputes.map((d) => (
                <div key={d.id} className="bg-[#121212] p-3 rounded border border-white/5 space-y-2">
                  <div className="flex justify-between">
                    <span className="font-semibold text-white">
                      {d.buyer.name} — {d.order.account.title} (${d.order.finalPrice.toFixed(2)})
                    </span>
                    <span className="text-amber-300 font-semibold">{d.status}</span>
                  </div>
                  <p className="text-gray-300">{d.reason}</p>
                  {d.status === 'OPEN' && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => resolveDispute(d.id, 'REFUNDED')}
                        className="px-2.5 py-1 bg-[#c62828] text-white rounded cursor-pointer"
                      >
                        Refund Buyer
                      </button>
                      <button
                        onClick={() => resolveDispute(d.id, 'DISMISSED')}
                        className="px-2.5 py-1 bg-[#333] text-white rounded cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Gift Codes + Support Tickets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#1e1e1e] p-5 rounded-lg border border-white/10">
          <h2 className="font-semibold text-white flex items-center gap-2 mb-4">
            <Gift className="w-5 h-5 text-[#4a6fa5]" /> Gift Codes
          </h2>
          <form onSubmit={createGiftCode} className="grid grid-cols-3 gap-2 mb-4">
            <input
              type="text"
              required
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              placeholder="CODE2026"
              className="p-2 bg-[#121212] border border-[#333] rounded text-xs text-white uppercase"
            />
            <input
              type="number"
              required
              min="1"
              value={newAmount}
              onChange={(e) => setNewAmount(e.target.value)}
              placeholder="USD"
              className="p-2 bg-[#121212] border border-[#333] rounded text-xs text-white"
            />
            <div className="flex gap-1">
              <input
                type="number"
                min="0"
                value={newTokens}
                onChange={(e) => setNewTokens(e.target.value)}
                placeholder="Tokens"
                className="w-16 p-2 bg-[#121212] border border-[#333] rounded text-xs text-white"
              />
              <button
                type="submit"
                className="flex-1 bg-[#4a6fa5] text-white text-xs font-semibold rounded cursor-pointer"
              >
                Add
              </button>
            </div>
          </form>

          <div className="space-y-2 text-xs">
            {giftCodes.map((g) => (
              <div
                key={g.id}
                className="flex justify-between items-center bg-[#121212] p-2.5 rounded border border-white/5"
              >
                <span className="font-mono font-bold text-amber-300">{g.code}</span>
                <span className="text-gray-300">
                  ${g.amount} + {g.spinTokens} tokens ({g.usedCount}/{g.maxUses} used)
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#1e1e1e] p-5 rounded-lg border border-white/10">
          <h2 className="font-semibold text-white mb-4">Support Tickets</h2>
          {tickets.length === 0 ? (
            <p className="text-sm text-gray-400">No support tickets yet.</p>
          ) : (
            <div className="space-y-3 text-sm">
              {tickets.map((t) => (
                <div key={t.id} className="bg-[#121212] p-3 rounded border border-white/5">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-semibold text-white">
                      {t.name} ({t.email})
                    </span>
                    {t.status === 'OPEN' ? (
                      <button
                        onClick={() => resolveTicket(t.id)}
                        className="text-xs px-2 py-0.5 bg-[#2e7d32] text-white rounded cursor-pointer"
                      >
                        Mark Resolved
                      </button>
                    ) : (
                      <span className="text-xs text-emerald-400">RESOLVED</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-300">{t.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

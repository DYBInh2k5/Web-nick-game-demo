'use client';

import React, { useEffect, useState } from 'react';
import { CreditCard, Wallet, Gift, X } from 'lucide-react';
import { useAuth } from './AuthProvider';
import { useToast } from './ToastProvider';

type TopUpMethod = 'card' | 'wallet' | 'giftcard' | null;

export function TopUpSection() {
  const { user, openAuthModal, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [activeMethod, setActiveMethod] = useState<TopUpMethod>(null);
  const [amount, setAmount] = useState('50');
  const [giftCode, setGiftCode] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const topupStatus = params.get('topup');
    const sessionId = params.get('session_id');

    if (topupStatus === 'success' && sessionId) {
      fetch('/api/topup/stripe/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      })
        .then((res) => res.json())
        .then(async (data) => {
          if (data.amount && !data.alreadyProcessed) {
            await refreshUser();
            showToast(
              `Stripe payment verified! Added $${Number(data.amount).toFixed(2)}${
                data.bonusTokens > 0 ? ` + ${data.bonusTokens} Spin Token(s)` : ''
              }`,
              'success'
            );
          }
          window.history.replaceState({}, '', '/#topup');
        })
        .catch(() => {});
    } else if (topupStatus === 'cancelled') {
      showToast('Stripe checkout was cancelled.', 'info');
      window.history.replaceState({}, '', '/#topup');
    }
  }, [refreshUser, showToast]);

  function openTopUp(method: TopUpMethod) {
    if (!user) {
      openAuthModal('login');
      return;
    }
    setActiveMethod(method);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeMethod) return;

    setLoading(true);
    try {
      if (activeMethod === 'card') {
        const stripeRes = await fetch('/api/topup/stripe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount: Number(amount) }),
        });
        const stripeData = await stripeRes.json();

        if (stripeRes.ok && stripeData.url) {
          window.location.href = stripeData.url;
          return;
        }
        // If Stripe keys are not configured yet (501), fall through to instant demo top-up
        if (stripeRes.status !== 501) {
          showToast(stripeData.error || 'Stripe checkout failed', 'error');
          return;
        }
      }

      const payload =
        activeMethod === 'giftcard'
          ? { method: 'giftcard', code: giftCode }
          : { method: activeMethod, amount: Number(amount) };

      const res = await fetch('/api/topup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        showToast(data.error || 'Top-up failed', 'error');
        return;
      }

      await refreshUser();
      showToast(
        `Added $${data.amount.toFixed(2)}${
          data.bonusTokens > 0 ? ` + ${data.bonusTokens} Spin Token(s)!` : '!'
        }`,
        'success'
      );
      setActiveMethod(null);
      setGiftCode('');
    } catch {
      showToast('Network error during top-up.', 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="max-w-[1200px] mx-auto px-5 py-12" id="topup">
      <h2 className="text-3xl md:text-4xl font-bold text-center mb-10 relative pb-3">
        Top Up Options
        <span className="block w-24 h-0.5 bg-[#4a6fa5] mx-auto mt-3" />
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
        <div className="bg-[#4a6fa5]/10 border border-[#4a6fa5]/30 rounded-lg p-6 text-center hover:bg-white/5 transition">
          <CreditCard className="w-10 h-10 text-[#4a6fa5] mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">Card Top-up</h3>
          <p className="text-sm text-gray-300 mb-5">
            Quickly add funds using credit/debit cards (+1 Spin Token per $25)
          </p>
          <button
            onClick={() => openTopUp('card')}
            className="w-full py-2.5 bg-[#2e7d32] hover:bg-[#1b5e20] text-white font-semibold rounded transition cursor-pointer"
          >
            Top Up Now
          </button>
        </div>

        <div className="bg-[#4a6fa5]/10 border border-[#4a6fa5]/30 rounded-lg p-6 text-center hover:bg-white/5 transition">
          <Wallet className="w-10 h-10 text-[#4a6fa5] mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">Wallet / QR Top-up</h3>
          <p className="text-sm text-gray-300 mb-5">
            Add funds via E-Wallet or Bank QR for instant zero-fee purchases
          </p>
          <button
            onClick={() => openTopUp('wallet')}
            className="w-full py-2.5 bg-[#2e7d32] hover:bg-[#1b5e20] text-white font-semibold rounded transition cursor-pointer"
          >
            Top Up Now
          </button>
        </div>

        <div className="bg-[#4a6fa5]/10 border border-[#4a6fa5]/30 rounded-lg p-6 text-center hover:bg-white/5 transition">
          <Gift className="w-10 h-10 text-[#4a6fa5] mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">Gift Cards</h3>
          <p className="text-sm text-gray-300 mb-5">
            Redeem GameHub gift codes (Try <code className="text-amber-300">WELCOME10</code> or{' '}
            <code className="text-amber-300">GAMEHUB50</code>)
          </p>
          <button
            onClick={() => openTopUp('giftcard')}
            className="w-full py-2.5 bg-[#2e7d32] hover:bg-[#1b5e20] text-white font-semibold rounded transition cursor-pointer"
          >
            Redeem Now
          </button>
        </div>
      </div>

      {activeMethod && (
        <div
          className="fixed inset-0 z-[1000] bg-black/80 flex items-center justify-center p-4"
          onClick={() => setActiveMethod(null)}
        >
          <div
            className="bg-[#1e1e1e] border border-white/10 rounded-xl max-w-md w-full p-6 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setActiveMethod(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>

            <h3 className="text-xl font-bold text-white mb-4">
              {activeMethod === 'card'
                ? 'Card Top-Up'
                : activeMethod === 'wallet'
                ? 'E-Wallet / Bank QR Top-Up'
                : 'Redeem Gift Card'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              {activeMethod === 'giftcard' ? (
                <div>
                  <label className="block text-sm font-medium mb-1">Gift Card Code</label>
                  <input
                    type="text"
                    required
                    value={giftCode}
                    onChange={(e) => setGiftCode(e.target.value)}
                    placeholder="WELCOME10"
                    className="w-full p-3 bg-[#333] border border-[#444] rounded text-white uppercase focus:outline-none focus:border-[#4a6fa5]"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium mb-2">Select or Enter Amount (USD)</label>
                  <div className="grid grid-cols-4 gap-2 mb-3">
                    {['10', '25', '50', '100'].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setAmount(preset)}
                        className={`py-2 rounded text-sm font-semibold cursor-pointer ${
                          amount === preset
                            ? 'bg-[#4a6fa5] text-white'
                            : 'bg-[#121212] text-gray-300 border border-[#333]'
                        }`}
                      >
                        ${preset}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min="5"
                    max="5000"
                    step="1"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full p-3 bg-[#333] border border-[#444] rounded text-white focus:outline-none focus:border-[#4a6fa5]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-[#2e7d32] hover:bg-[#1b5e20] text-white font-semibold rounded cursor-pointer disabled:opacity-50"
              >
                {loading
                  ? 'Processing...'
                  : activeMethod === 'giftcard'
                  ? 'Redeem Code'
                  : `Confirm $${amount} Top-Up`}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

'use client';

import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { SPIN_SEGMENTS } from '@/lib/constants';
import { useAuth } from './AuthProvider';
import { useToast } from './ToastProvider';

export function LuckySpinSection() {
  const { user, openAuthModal, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [lastResult, setLastResult] = useState<{ label: string; voucherCode?: string | null } | null>(
    null
  );

  async function handleSpin(buyWithBalance = false) {
    if (!user) {
      openAuthModal('login');
      return;
    }
    if (spinning) return;

    setSpinning(true);
    setLastResult(null);

    try {
      const res = await fetch('/api/spin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ buyWithBalance }),
      });
      const data = await res.json();

      if (!res.ok) {
        showToast(data.error || 'Could not spin', 'error');
        setSpinning(false);
        return;
      }

      const segmentIndex: number = data.segment.index;
      // Each segment is 60 deg. Center of segment i is i * 60 + 30.
      const targetAngle = 360 - (segmentIndex * 60 + 30);
      const nextRotation = rotation - (rotation % 360) + 360 * 5 + targetAngle;
      setRotation(nextRotation);

      setTimeout(async () => {
        setSpinning(false);
        setLastResult({ label: data.segment.label, voucherCode: data.voucherCode });
        await refreshUser();

        if (data.segment.type === 'CASH') {
          showToast(`You won ${data.segment.label}! Credited to your wallet.`, 'success');
        } else if (data.segment.type === 'VOUCHER') {
          showToast(`Won ${data.segment.label}! Code: ${data.voucherCode}`, 'success');
        } else {
          showToast('Better luck next time!', 'info');
        }
      }, 4500);
    } catch {
      showToast('Network error during spin.', 'error');
      setSpinning(false);
    }
  }

  return (
    <section className="max-w-[1200px] mx-auto px-5 py-12 text-center" id="spin">
      <h2 className="text-3xl md:text-4xl font-bold text-center mb-10 relative pb-3">
        Lucky Spin
        <span className="block w-24 h-0.5 bg-[#4a6fa5] mx-auto mt-3" />
      </h2>

      <div className="relative w-[300px] h-[300px] mx-auto">
        {/* Pointer */}
        <div
          className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 w-0 h-0"
          style={{
            borderLeft: '14px solid transparent',
            borderRight: '14px solid transparent',
            borderTop: '24px solid #fbbf24',
          }}
        />

        {/* Wheel */}
        <div
          className="w-full h-full rounded-full relative overflow-hidden shadow-2xl border-4 border-[#4a6fa5]"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: spinning ? 'transform 4.5s cubic-bezier(0.17, 0.67, 0.12, 0.99)' : 'none',
            background: `conic-gradient(${SPIN_SEGMENTS.map(
              (s, i) => `${s.color} ${i * 60}deg ${(i + 1) * 60}deg`
            ).join(', ')})`,
          }}
        >
          {SPIN_SEGMENTS.map((seg, idx) => (
            <div
              key={seg.index}
              className="absolute inset-0 flex justify-center pt-5 text-xs font-bold text-white pointer-events-none"
              style={{ transform: `rotate(${idx * 60 + 30}deg)` }}
            >
              <span>{seg.label}</span>
            </div>
          ))}
        </div>

        {/* Center Hub */}
        <div className="w-12 h-12 bg-[#121212] border-4 border-[#4a6fa5] rounded-full absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-amber-400" />
        </div>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          onClick={() => handleSpin(false)}
          disabled={spinning}
          className="px-7 py-3 bg-[#4a6fa5] hover:bg-[#3c5b8a] text-white rounded-md font-semibold text-lg transition cursor-pointer disabled:opacity-50"
        >
          {spinning
            ? 'Spinning...'
            : `Spin Now (${user ? `${user.spinTokens} token${user.spinTokens === 1 ? '' : 's'}` : '1 token'})`}
        </button>

        {user && user.spinTokens === 0 && (
          <button
            onClick={() => handleSpin(true)}
            disabled={spinning}
            className="px-6 py-3 bg-[#2e7d32] hover:bg-[#1b5e20] text-white rounded-md font-semibold text-base transition cursor-pointer disabled:opacity-50"
          >
            Spin with Wallet ($5)
          </button>
        )}
      </div>

      {lastResult && (
        <div className="mt-5 inline-block bg-[#1e1e1e] border border-[#4a6fa5]/40 px-5 py-3 rounded-lg text-sm">
          Result: <strong className="text-amber-300">{lastResult.label}</strong>
          {lastResult.voucherCode && (
            <span className="ml-2 text-emerald-400 font-mono">
              (Voucher: {lastResult.voucherCode})
            </span>
          )}
        </div>
      )}
    </section>
  );
}

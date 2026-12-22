import React from 'react';
import Link from 'next/link';

export function Footer() {
  return (
    <footer className="bg-[#1e1e1e] pt-10 pb-5 mt-16 border-t border-white/5">
      <div className="max-w-[1200px] mx-auto px-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 mb-8">
          <div>
            <h3 className="text-white text-xl font-bold mb-4">GameHub</h3>
            <p className="text-gray-400 text-sm">
              Your premium marketplace for buying and selling gaming accounts with complete security and instant delivery.
            </p>
          </div>
          <div>
            <h3 className="text-white text-lg font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><Link href="/" className="hover:text-[#4a6fa5]">Home</Link></li>
              <li><Link href="/#buy" className="hover:text-[#4a6fa5]">Buy Accounts</Link></li>
              <li><Link href="/#sell" className="hover:text-[#4a6fa5]">Sell Accounts</Link></li>
              <li><Link href="/#topup" className="hover:text-[#4a6fa5]">Top Up</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-white text-lg font-semibold mb-4">Account & Support</h3>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><Link href="/history" className="hover:text-[#4a6fa5]">Purchase History</Link></li>
              <li><Link href="/#spin" className="hover:text-[#4a6fa5]">Lucky Spin</Link></li>
              <li><Link href="/#contact" className="hover:text-[#4a6fa5]">Contact Us</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-white text-lg font-semibold mb-4">Connect With Us</h3>
            <p className="text-sm text-gray-400">support@gamehub.com</p>
            <p className="text-sm text-gray-400 mt-1">+1 (555) 123-4567</p>
            <p className="text-sm text-emerald-400 mt-2">24/7 Escrow Protection</p>
          </div>
        </div>
        <div className="text-center pt-5 border-t border-[#444] text-gray-500 text-sm">
          <p>© 2026 GameHub. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

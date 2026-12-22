'use client';

import React, { useState } from 'react';
import { Mail, Phone, MessageCircle, Send } from 'lucide-react';
import { useToast } from './ToastProvider';

export function ContactSection() {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, message }),
      });
      if (res.ok) {
        showToast('Support ticket submitted! We will reply shortly.', 'success');
        setName('');
        setEmail('');
        setMessage('');
      } else {
        const data = await res.json();
        showToast(data.error || 'Failed to send message', 'error');
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="max-w-[1200px] mx-auto px-5 py-12" id="contact">
      <h2 className="text-3xl md:text-4xl font-bold text-center mb-10 relative pb-3">
        Contact Us
        <span className="block w-24 h-0.5 bg-[#4a6fa5] mx-auto mt-3" />
      </h2>

      <div className="bg-[#4a6fa5]/10 border border-[#4a6fa5]/30 rounded-lg p-7">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center mb-8">
          <div>
            <h3 className="text-lg font-semibold text-white flex items-center justify-center gap-2 mb-1">
              <Mail className="w-5 h-5 text-[#4a6fa5]" /> Email
            </h3>
            <p className="text-gray-300 text-sm">support@gamehub.com</p>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white flex items-center justify-center gap-2 mb-1">
              <Phone className="w-5 h-5 text-[#4a6fa5]" /> Phone
            </h3>
            <p className="text-gray-300 text-sm">+1 (555) 123-4567</p>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white flex items-center justify-center gap-2 mb-1">
              <MessageCircle className="w-5 h-5 text-[#4a6fa5]" /> Live Support
            </h3>
            <p className="text-gray-300 text-sm">Available 24/7</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="max-w-xl mx-auto space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your Name"
              className="p-3 bg-[#1e1e1e] border border-[#444] rounded text-sm text-white focus:outline-none focus:border-[#4a6fa5]"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your Email"
              className="p-3 bg-[#1e1e1e] border border-[#444] rounded text-sm text-white focus:outline-none focus:border-[#4a6fa5]"
            />
          </div>
          <textarea
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="How can we help you?"
            className="w-full p-3 bg-[#1e1e1e] border border-[#444] rounded text-sm text-white min-h-[90px] focus:outline-none focus:border-[#4a6fa5]"
          />
          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#4a6fa5] hover:bg-[#3c5b8a] text-white text-sm font-semibold rounded cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            {sending ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      </div>
    </section>
  );
}

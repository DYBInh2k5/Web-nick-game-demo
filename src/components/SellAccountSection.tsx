'use client';

import React, { useRef, useState } from 'react';
import { Upload, Send } from 'lucide-react';
import { GAME_OPTIONS } from '@/lib/constants';
import { useAuth } from './AuthProvider';
import { useToast } from './ToastProvider';

export function SellAccountSection() {
  const { user, openAuthModal } = useAuth();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [game, setGame] = useState('');
  const [title, setTitle] = useState('');
  const [rankLevel, setRankLevel] = useState('');
  const [statsLeft, setStatsLeft] = useState('');
  const [statsRight, setStatsRight] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [credUsername, setCredUsername] = useState('');
  const [credPassword, setCredPassword] = useState('');
  const [credEmail, setCredEmail] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (!user) {
      openAuthModal('login');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      Array.from(files)
        .slice(0, 4)
        .forEach((file) => {
          if (file.type.startsWith('image/')) {
            formData.append('files', file);
          }
        });

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Image upload failed', 'error');
        return;
      }

      setImages((prev) => [...prev, ...(data.urls || [])].slice(0, 4));
      showToast(
        data.storage === 'supabase'
          ? 'Images uploaded to Supabase Storage!'
          : 'Images uploaded locally!',
        'success'
      );
    } catch {
      showToast('Network error uploading images.', 'error');
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      openAuthModal('login');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          game,
          title,
          rankLevel,
          statsLeft,
          statsRight,
          description,
          price: Number(price),
          credUsername,
          credPassword,
          credEmail,
          images,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        showToast(data.error || 'Submission failed', 'error');
        return;
      }

      showToast(data.message || 'Account submitted for approval!', 'success');
      setGame('');
      setTitle('');
      setRankLevel('');
      setStatsLeft('');
      setStatsRight('');
      setDescription('');
      setPrice('');
      setCredUsername('');
      setCredPassword('');
      setCredEmail('');
      setImages([]);
    } catch {
      showToast('Network error submitting account.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="max-w-[1200px] mx-auto px-5 py-12" id="sell">
      <h2 className="text-3xl md:text-4xl font-bold text-center mb-10 relative pb-3">
        Sell Your Account
        <span className="block w-24 h-0.5 bg-[#4a6fa5] mx-auto mt-3" />
      </h2>

      <form
        onSubmit={handleSubmit}
        className="bg-[#1e1e1e] p-7 rounded-lg max-w-[800px] mx-auto shadow-xl border border-white/5 space-y-5"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block mb-2 font-semibold text-sm">Game *</label>
            <select
              required
              value={game}
              onChange={(e) => setGame(e.target.value)}
              className="w-full p-3 bg-[#333] border border-[#444] rounded text-white focus:outline-none focus:border-[#4a6fa5]"
            >
              <option value="">Select Game</option>
              {GAME_OPTIONS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block mb-2 font-semibold text-sm">Listing Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Valorant Radiant Account"
              className="w-full p-3 bg-[#333] border border-[#444] rounded text-white focus:outline-none focus:border-[#4a6fa5]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block mb-2 font-semibold text-sm">Rank / Level</label>
            <input
              type="text"
              value={rankLevel}
              onChange={(e) => setRankLevel(e.target.value)}
              placeholder="Level 50 | Diamond"
              className="w-full p-3 bg-[#333] border border-[#444] rounded text-white focus:outline-none focus:border-[#4a6fa5]"
            />
          </div>
          <div>
            <label className="block mb-2 font-semibold text-sm">Highlight 1</label>
            <input
              type="text"
              value={statsLeft}
              onChange={(e) => setStatsLeft(e.target.value)}
              placeholder="30+ Skins"
              className="w-full p-3 bg-[#333] border border-[#444] rounded text-white focus:outline-none focus:border-[#4a6fa5]"
            />
          </div>
          <div>
            <label className="block mb-2 font-semibold text-sm">Highlight 2</label>
            <input
              type="text"
              value={statsRight}
              onChange={(e) => setStatsRight(e.target.value)}
              placeholder="Champs: 80"
              className="w-full p-3 bg-[#333] border border-[#444] rounded text-white focus:outline-none focus:border-[#4a6fa5]"
            />
          </div>
        </div>

        <div>
          <label className="block mb-2 font-semibold text-sm">Account Details *</label>
          <textarea
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe your account (level, rank, achievements, items, etc.)"
            className="w-full p-3 bg-[#333] border border-[#444] rounded text-white min-h-[110px] focus:outline-none focus:border-[#4a6fa5]"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block mb-2 font-semibold text-sm">Price (USD) *</label>
            <input
              type="number"
              required
              min="1"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Enter your asking price"
              className="w-full p-3 bg-[#333] border border-[#444] rounded text-white focus:outline-none focus:border-[#4a6fa5]"
            />
          </div>
          <div>
            <label className="block mb-2 font-semibold text-sm">Recovery Email</label>
            <input
              type="email"
              value={credEmail}
              onChange={(e) => setCredEmail(e.target.value)}
              placeholder="account-recovery@email.com"
              className="w-full p-3 bg-[#333] border border-[#444] rounded text-white focus:outline-none focus:border-[#4a6fa5]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#121212] p-4 rounded border border-white/10">
          <div>
            <label className="block mb-1 font-semibold text-xs text-gray-300">
              Game Login Username * (Hidden until sold)
            </label>
            <input
              type="text"
              required
              value={credUsername}
              onChange={(e) => setCredUsername(e.target.value)}
              placeholder="account_username"
              className="w-full p-2.5 bg-[#333] border border-[#444] rounded text-sm text-white focus:outline-none focus:border-[#4a6fa5]"
            />
          </div>
          <div>
            <label className="block mb-1 font-semibold text-xs text-gray-300">
              Game Login Password * (Hidden until sold)
            </label>
            <input
              type="text"
              required
              value={credPassword}
              onChange={(e) => setCredPassword(e.target.value)}
              placeholder="account_password"
              className="w-full p-2.5 bg-[#333] border border-[#444] rounded text-sm text-white focus:outline-none focus:border-[#4a6fa5]"
            />
          </div>
        </div>

        <div>
          <label className="block mb-2 font-semibold text-sm">Account Images</label>
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 bg-[#444] hover:bg-[#555] text-white px-4 py-2.5 rounded cursor-pointer text-sm transition disabled:opacity-50"
          >
            <Upload className="w-4 h-4" /> {uploading ? 'Uploading...' : 'Choose Images'}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileChange}
            className="hidden"
          />
          {images.length > 0 && (
            <div className="grid grid-cols-4 gap-3 mt-3">
              {images.map((src, idx) => (
                <img
                  key={idx}
                  src={src}
                  alt={`Preview ${idx + 1}`}
                  className="w-full h-24 object-cover rounded border border-white/10"
                />
              ))}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 bg-[#4a6fa5] hover:bg-[#3c5b8a] text-white px-6 py-3 rounded font-semibold cursor-pointer transition disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          {submitting ? 'Submitting...' : 'Submit For Approval'}
        </button>
      </form>
    </section>
  );
}

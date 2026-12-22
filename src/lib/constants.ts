export const GAME_OPTIONS = [
  { value: 'lol', label: 'League of Legends' },
  { value: 'valorant', label: 'Valorant' },
  { value: 'genshin', label: 'Genshin Impact' },
  { value: 'fortnite', label: 'Fortnite' },
  { value: 'other', label: 'Other' },
] as const;

export const GAME_LABEL_MAP: Record<string, string> = {
  lol: 'League of Legends',
  valorant: 'Valorant',
  genshin: 'Genshin Impact',
  fortnite: 'Fortnite',
  other: 'Other',
};

export interface SpinSegment {
  index: number;
  label: string;
  color: string;
  type: 'CASH' | 'VOUCHER' | 'NONE';
  value: number; // USD for CASH, % for VOUCHER
  weight: number;
}

export const SPIN_SEGMENTS: SpinSegment[] = [
  { index: 0, label: 'Free $5', color: '#4a6fa5', type: 'CASH', value: 5, weight: 15 },
  { index: 1, label: 'Account 10%', color: '#3c5b8a', type: 'VOUCHER', value: 10, weight: 20 },
  { index: 2, label: 'Discount 25%', color: '#2e7d32', type: 'VOUCHER', value: 25, weight: 10 },
  { index: 3, label: 'Try Again', color: '#c62828', type: 'NONE', value: 0, weight: 25 },
  { index: 4, label: 'Account 5%', color: '#4a6fa5', type: 'VOUCHER', value: 5, weight: 20 },
  { index: 5, label: 'Discount 10%', color: '#3c5b8a', type: 'VOUCHER', value: 10, weight: 10 },
];

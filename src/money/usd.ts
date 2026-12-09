import type { ImageSourcePropType } from 'react-native';

export type MoneyItem = {
  id: string;
  kind: 'coin' | 'bill';
  name: string;
  cents: number;
  image: ImageSourcePropType;
  audio: number;
};

// Statically required assets are bundled into iOS, Android, and web releases.
// Source details are recorded in assets/money/SOURCES.md.
export const usdMoney: MoneyItem[] = [
  { id: 'penny', kind: 'coin', name: 'Penny', cents: 1, image: require('../../assets/money/penny.png'), audio: require('../../assets/audio/penny.wav') },
  { id: 'nickel', kind: 'coin', name: 'Nickel', cents: 5, image: require('../../assets/money/nickel.png'), audio: require('../../assets/audio/nickel.wav') },
  { id: 'dime', kind: 'coin', name: 'Dime', cents: 10, image: require('../../assets/money/dime.png'), audio: require('../../assets/audio/dime.wav') },
  { id: 'quarter', kind: 'coin', name: 'Quarter', cents: 25, image: require('../../assets/money/quarter.png'), audio: require('../../assets/audio/quarter.wav') },
  { id: 'dollar-1', kind: 'bill', name: 'One-dollar bill', cents: 100, image: require('../../assets/money/dollar-1.jpg'), audio: require('../../assets/audio/dollar-1.wav') },
  { id: 'dollar-2', kind: 'bill', name: 'Two-dollar bill', cents: 200, image: require('../../assets/money/dollar-2.jpg'), audio: require('../../assets/audio/dollar-2.wav') },
  { id: 'dollar-5', kind: 'bill', name: 'Five-dollar bill', cents: 500, image: require('../../assets/money/dollar-5.jpg'), audio: require('../../assets/audio/dollar-5.wav') },
  { id: 'dollar-10', kind: 'bill', name: 'Ten-dollar bill', cents: 1000, image: require('../../assets/money/dollar-10.jpg'), audio: require('../../assets/audio/dollar-10.wav') },
  { id: 'dollar-20', kind: 'bill', name: 'Twenty-dollar bill', cents: 2000, image: require('../../assets/money/dollar-20.jpg'), audio: require('../../assets/audio/dollar-20.wav') },
  { id: 'dollar-50', kind: 'bill', name: 'Fifty-dollar bill', cents: 5000, image: require('../../assets/money/dollar-50.jpg'), audio: require('../../assets/audio/dollar-50.wav') },
  { id: 'dollar-100', kind: 'bill', name: 'Hundred-dollar bill', cents: 10000, image: require('../../assets/money/dollar-100.jpg'), audio: require('../../assets/audio/dollar-100.wav') },
];

import type { MoneyItem } from './usd';

export const eurMoney: MoneyItem[] = [
  { id: 'eur-cent-1', kind: 'coin', name: '1-cent coin', cents: 1, image: require('../../assets/money/eur/cent-1.jpg'), audio: require('../../assets/audio/eur/cent-1.wav') },
  { id: 'eur-cent-2', kind: 'coin', name: '2-cent coin', cents: 2, image: require('../../assets/money/eur/cent-2.jpg'), audio: require('../../assets/audio/eur/cent-2.wav') },
  { id: 'eur-cent-5', kind: 'coin', name: '5-cent coin', cents: 5, image: require('../../assets/money/eur/cent-5.jpg'), audio: require('../../assets/audio/eur/cent-5.wav') },
  { id: 'eur-cent-10', kind: 'coin', name: '10-cent coin', cents: 10, image: require('../../assets/money/eur/cent-10.png'), audio: require('../../assets/audio/eur/cent-10.wav') },
  { id: 'eur-cent-20', kind: 'coin', name: '20-cent coin', cents: 20, image: require('../../assets/money/eur/cent-20.jpg'), audio: require('../../assets/audio/eur/cent-20.wav') },
  { id: 'eur-cent-50', kind: 'coin', name: '50-cent coin', cents: 50, image: require('../../assets/money/eur/cent-50.jpg'), audio: require('../../assets/audio/eur/cent-50.wav') },
  { id: 'eur-coin-1', kind: 'coin', name: '1-euro coin', cents: 100, image: require('../../assets/money/eur/coin-1.jpg'), audio: require('../../assets/audio/eur/euro-1.wav') },
  { id: 'eur-coin-2', kind: 'coin', name: '2-euro coin', cents: 200, image: require('../../assets/money/eur/coin-2.jpg'), audio: require('../../assets/audio/eur/euro-2.wav') },
  { id: 'eur-note-5', kind: 'bill', name: '5-euro note', cents: 500, image: require('../../assets/money/eur/note-5.jpg'), audio: require('../../assets/audio/eur/euro-5.wav') },
  { id: 'eur-note-10', kind: 'bill', name: '10-euro note', cents: 1000, image: require('../../assets/money/eur/note-10.jpg'), audio: require('../../assets/audio/eur/euro-10.wav') },
  { id: 'eur-note-20', kind: 'bill', name: '20-euro note', cents: 2000, image: require('../../assets/money/eur/note-20.gif'), audio: require('../../assets/audio/eur/euro-20.wav') },
  { id: 'eur-note-50', kind: 'bill', name: '50-euro note', cents: 5000, image: require('../../assets/money/eur/note-50.jpg'), audio: require('../../assets/audio/eur/euro-50.wav') },
  { id: 'eur-note-100', kind: 'bill', name: '100-euro note', cents: 10000, image: require('../../assets/money/eur/note-100.jpg'), audio: require('../../assets/audio/eur/euro-100.wav') },
  { id: 'eur-note-200', kind: 'bill', name: '200-euro note', cents: 20000, image: require('../../assets/money/eur/note-200.jpg'), audio: require('../../assets/audio/eur/euro-200.wav') },
];

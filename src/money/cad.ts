import type { MoneyItem } from './usd';

// Everyday Canadian cash: five familiar circulation coins and five polymer notes.
// Sources and image reproduction details: assets/money/cad/SOURCES.json.
export const cadMoney: MoneyItem[] = [
  { id: 'cad-cent-5', kind: 'coin', name: '5-cent coin', cents: 5, image: require('../../assets/money/cad/cent-5.png'), audio: require('../../assets/audio/nickel.wav') },
  { id: 'cad-cent-10', kind: 'coin', name: '10-cent coin', cents: 10, image: require('../../assets/money/cad/cent-10.png'), audio: require('../../assets/audio/dime.wav') },
  { id: 'cad-cent-25', kind: 'coin', name: '25-cent coin', cents: 25, image: require('../../assets/money/cad/cent-25.png'), audio: require('../../assets/audio/quarter.wav') },
  { id: 'cad-coin-1', kind: 'coin', name: 'Loonie', cents: 100, image: require('../../assets/money/cad/coin-1.png'), audio: require('../../assets/audio/dollar-1.wav') },
  { id: 'cad-coin-2', kind: 'coin', name: 'Toonie', cents: 200, image: require('../../assets/money/cad/coin-2.png'), audio: require('../../assets/audio/dollar-2.wav') },
  { id: 'cad-note-5', kind: 'bill', name: '5-dollar bill', cents: 500, image: require('../../assets/money/cad/note-5.png'), audio: require('../../assets/audio/dollar-5.wav') },
  { id: 'cad-note-10', kind: 'bill', name: '10-dollar bill', cents: 1000, image: require('../../assets/money/cad/note-10.png'), audio: require('../../assets/audio/dollar-10.wav') },
  { id: 'cad-note-20', kind: 'bill', name: '20-dollar bill', cents: 2000, image: require('../../assets/money/cad/note-20.png'), audio: require('../../assets/audio/dollar-20.wav') },
  { id: 'cad-note-50', kind: 'bill', name: '50-dollar bill', cents: 5000, image: require('../../assets/money/cad/note-50.png'), audio: require('../../assets/audio/dollar-50.wav') },
  { id: 'cad-note-100', kind: 'bill', name: '100-dollar bill', cents: 10000, image: require('../../assets/money/cad/note-100.png'), audio: require('../../assets/audio/dollar-100.wav') },
];

import type { MoneyItem } from './usd';

export const plnMoney: MoneyItem[] = [
  { id: 'pln-grosz-1', kind: 'coin', name: 'Jeden grosz', cents: 1, image: require('../../assets/money/pln/grosz-1.jpg'), audio: require('../../assets/audio/pln/grosz-1.wav') },
  { id: 'pln-grosz-2', kind: 'coin', name: 'Dwa grosze', cents: 2, image: require('../../assets/money/pln/grosz-2.jpg'), audio: require('../../assets/audio/pln/grosz-2.wav') },
  { id: 'pln-grosz-5', kind: 'coin', name: 'Pięć groszy', cents: 5, image: require('../../assets/money/pln/grosz-5.jpg'), audio: require('../../assets/audio/pln/grosz-5.wav') },
  { id: 'pln-grosz-10', kind: 'coin', name: 'Dziesięć groszy', cents: 10, image: require('../../assets/money/pln/grosz-10.png'), audio: require('../../assets/audio/pln/grosz-10.wav') },
  { id: 'pln-grosz-20', kind: 'coin', name: 'Dwadzieścia groszy', cents: 20, image: require('../../assets/money/pln/grosz-20.png'), audio: require('../../assets/audio/pln/grosz-20.wav') },
  { id: 'pln-grosz-50', kind: 'coin', name: 'Pięćdziesiąt groszy', cents: 50, image: require('../../assets/money/pln/grosz-50.png'), audio: require('../../assets/audio/pln/grosz-50.wav') },
  { id: 'pln-coin-1', kind: 'coin', name: 'Jeden złoty', cents: 100, image: require('../../assets/money/pln/coin-1.png'), audio: require('../../assets/audio/pln/coin-1.wav') },
  { id: 'pln-coin-2', kind: 'coin', name: 'Dwa złote', cents: 200, image: require('../../assets/money/pln/coin-2.png'), audio: require('../../assets/audio/pln/coin-2.wav') },
  { id: 'pln-coin-5', kind: 'coin', name: 'Pięć złotych', cents: 500, image: require('../../assets/money/pln/coin-5.png'), audio: require('../../assets/audio/pln/coin-5.wav') },
  { id: 'pln-note-10', kind: 'bill', name: 'Dziesięć złotych', cents: 1000, image: require('../../assets/money/pln/note-10.jpg'), audio: require('../../assets/audio/pln/note-10.wav') },
  { id: 'pln-note-20', kind: 'bill', name: 'Dwadzieścia złotych', cents: 2000, image: require('../../assets/money/pln/note-20.jpg'), audio: require('../../assets/audio/pln/note-20.wav') },
  { id: 'pln-note-50', kind: 'bill', name: 'Pięćdziesiąt złotych', cents: 5000, image: require('../../assets/money/pln/note-50.jpg'), audio: require('../../assets/audio/pln/note-50.wav') },
  { id: 'pln-note-100', kind: 'bill', name: 'Sto złotych', cents: 10000, image: require('../../assets/money/pln/note-100.jpg'), audio: require('../../assets/audio/pln/note-100.wav') },
  { id: 'pln-note-200', kind: 'bill', name: 'Dwieście złotych', cents: 20000, image: require('../../assets/money/pln/note-200.jpg'), audio: require('../../assets/audio/pln/note-200.wav') },
  { id: 'pln-note-500', kind: 'bill', name: 'Pięćset złotych', cents: 50000, image: require('../../assets/money/pln/note-500.jpg'), audio: require('../../assets/audio/pln/note-500.wav') },
];

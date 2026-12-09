import type { MoneyItem } from './usd';

export const uahMoney: MoneyItem[] = [
  { id: 'uah-kopiika-50', kind: 'coin', name: "П'ятдесят копійок", cents: 50, image: require('../../assets/money/uah/kopiika-50.png'), audio: require('../../assets/audio/uah/kopiika-50.wav') },
  { id: 'uah-coin-1', kind: 'coin', name: "Одна гривня", cents: 100, image: require('../../assets/money/uah/coin-1.png'), audio: require('../../assets/audio/uah/coin-1.wav') },
  { id: 'uah-coin-2', kind: 'coin', name: "Дві гривні", cents: 200, image: require('../../assets/money/uah/coin-2.png'), audio: require('../../assets/audio/uah/coin-2.wav') },
  { id: 'uah-coin-5', kind: 'coin', name: "П'ять гривень", cents: 500, image: require('../../assets/money/uah/coin-5.png'), audio: require('../../assets/audio/uah/coin-5.wav') },
  { id: 'uah-coin-10', kind: 'coin', name: "Десять гривень", cents: 1000, image: require('../../assets/money/uah/coin-10.png'), audio: require('../../assets/audio/uah/coin-10.wav') },
  { id: 'uah-note-20', kind: 'bill', name: "Двадцять гривень", cents: 2000, image: require('../../assets/money/uah/note-20.jpeg'), audio: require('../../assets/audio/uah/note-20.wav') },
  { id: 'uah-note-50', kind: 'bill', name: "П'ятдесят гривень", cents: 5000, image: require('../../assets/money/uah/note-50.jpeg'), audio: require('../../assets/audio/uah/note-50.wav') },
  { id: 'uah-note-100', kind: 'bill', name: "Сто гривень", cents: 10000, image: require('../../assets/money/uah/note-100.png'), audio: require('../../assets/audio/uah/note-100.wav') },
  { id: 'uah-note-200', kind: 'bill', name: "Двісті гривень", cents: 20000, image: require('../../assets/money/uah/note-200.jpeg'), audio: require('../../assets/audio/uah/note-200.wav') },
  { id: 'uah-note-500', kind: 'bill', name: "П'ятсот гривень", cents: 50000, image: require('../../assets/money/uah/note-500.jpeg'), audio: require('../../assets/audio/uah/note-500.wav') },
  { id: 'uah-note-1000', kind: 'bill', name: "Тисяча гривень", cents: 100000, image: require('../../assets/money/uah/note-1000.jpeg'), audio: require('../../assets/audio/uah/note-1000.wav') },
  { id: 'uah-note-2000', kind: 'bill', name: "Дві тисячі гривень", cents: 200000, image: require('../../assets/money/uah/note-2000.jpeg'), audio: require('../../assets/audio/uah/note-2000.wav') },
];

import { deal, task, type ExampleSales } from './sales.js';

export const cleaningSales: ExampleSales = {
  leads: [
    { key: 'clara', name: 'Clara', about: 'Dance studio, saw our van', daysAgo: 1 },
    { key: 'noah', name: 'Noah', about: 'Three holiday flats', daysAgo: 6 },
    { key: 'emma', name: 'Emma', about: 'Moves out at the end of the month', daysAgo: 3 },
    { key: 'olivia', name: 'Olivia', about: 'Flower shop', daysAgo: 20 },
  ],
  deals: [
    deal('clara', 'Studio, twice a week', 680, 'new', 'owner', [1, 1]),
    deal('emma', 'Cleaning after moving out', 390, 'new', 'sara', [3, 3]),
    deal('noah', 'Three holiday flats', 540, 'talking', 'owner', [6, 4]),
    deal('tom', 'Windows, inside and outside', 210, 'talking', 'leo', [5, 2]),
    deal('daniel', 'Carpet cleaning', 320, 'offer', 'owner', [9, 5]),
    deal('ruth', 'Spring cleaning', 260, 'offer', 'sara', [4, 2]),
    deal('ivan', 'Dentist, contract for next year', 1_450, 'offer', 'owner', [16, 8]),
    deal('lena', 'Second flat', 95, 'won', 'sara', [14, 6]),
    {
      ...deal('olivia', 'Shop windows, every week', 180, 'lost', 'owner', [20, 11]),
      lostBecause: 'Too expensive for a small shop',
    },
  ],
  tasks: [
    task('owner', 'Ask Ivan about the contract', 'ivan', -1, '10:00'),
    task('owner', 'Send Clara a price', 'clara', 0, '11:00'),
    task('owner', 'Call Daniel about the carpet', 'daniel', 0, '15:00'),
    task('sara', 'Take photos of the flats', 'noah', 1, '10:00'),
    task('leo', 'Buy new window cleaner', null, 1, '09:00'),
    task('owner', 'Send Lena the bill', 'lena', 3, '12:00'),
    { ...task('sara', 'Send Ruth the offer', 'ruth', -2, '14:00'), isDone: true },
  ],
  notes: [
    {
      customer: 'daniel',
      writtenBy: 'sara',
      daysAgo: 5,
      at: '16:30',
      words: 'He has two big carpets and one small one. The cat sleeps on the small one.',
    },
    {
      customer: 'noah',
      writtenBy: 'owner',
      daysAgo: 4,
      at: '12:10',
      words: 'Call him after 17:00. He wants one person for all three flats.',
    },
  ],
};

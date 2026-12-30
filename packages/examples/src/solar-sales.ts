import { deal, task, type ExampleSales } from './sales.js';

export const solarSales: ExampleSales = {
  leads: [
    { key: 'priya', name: 'Priya', about: 'New house, the roof is ready in spring', daysAgo: 2 },
    { key: 'walter', name: 'Walter', about: 'Horse farm with two big roofs', daysAgo: 10 },
  ],
  deals: [
    deal('priya', '12 panels', 9_600, 'new', 'adam', [2, 2]),
    deal('walter', 'Two farm roofs', 41_000, 'talking', 'owner', [10, 5]),
    deal('amira', '10 panels and a car charger', 10_900, 'talking', 'adam', [12, 3]),
    deal('helen', '14 panels', 11_800, 'offer', 'adam', [15, 6]),
    deal('victor', '60 panels', 47_500, 'offer', 'owner', [25, 7]),
    deal('george', '8 panels', 8_400, 'won', 'adam', [28, 10]),
  ],
  tasks: [
    task('owner', 'Calculate the price for Victor again', 'victor', -1, '11:00'),
    task('owner', 'Look at the farm roofs', 'walter', 0, '13:00'),
    task('lina', 'Plan the install day', 'george', 1, '09:00'),
    task('adam', 'Ask for the photo of the electric box', 'amira', 1, '10:00'),
  ],
  notes: [
    {
      customer: 'walter',
      writtenBy: 'owner',
      daysAgo: 5,
      at: '15:20',
      words: 'The old roof is not strong enough. He will ask a builder first.',
    },
  ],
};

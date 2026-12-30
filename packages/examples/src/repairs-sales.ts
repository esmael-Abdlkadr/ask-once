import { deal, task, type ExampleSales } from './sales.js';

export const repairsSales: ExampleSales = {
  leads: [
    { key: 'rosa', name: 'Rosa', about: 'Bakery, the oven room is too hot', daysAgo: 2 },
    { key: 'henry', name: 'Henry', about: 'Wants a new shower', daysAgo: 7 },
  ],
  deals: [
    deal('rosa', 'New fan for the oven room', 1_250, 'new', 'grace', [2, 2]),
    deal('henry', 'New shower', 2_100, 'talking', 'owner', [7, 3]),
    deal('dana', 'Pump for the pool', 640, 'talking', 'eli', [6, 2]),
    deal('olga', 'New boiler', 3_800, 'offer', 'owner', [18, 6]),
    deal('frank', 'Heating check for six flats', 900, 'offer', 'grace', [8, 4]),
    deal('yuki', 'New bathroom', 1_900, 'won', 'owner', [30, 9]),
  ],
  tasks: [
    task('owner', 'Ask Olga about the boiler', 'olga', -1, '09:30'),
    task('owner', 'Visit the bakery', 'rosa', 0, '14:00'),
    task('eli', 'Measure the pool pipe', 'dana', 1, '08:30'),
    task('grace', 'Send Frank the monthly bill', 'frank', 2, '10:00'),
  ],
  notes: [
    {
      customer: 'olga',
      writtenBy: 'owner',
      daysAgo: 6,
      at: '16:00',
      words: 'She wants to talk with her son before she says yes.',
    },
  ],
};

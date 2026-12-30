import { cleaning } from './cleaning.js';
import type { ExampleCompany } from './company.js';
import { repairs } from './repairs.js';
import { solar } from './solar.js';

export type * from './company.js';

export const exampleCompanies: readonly ExampleCompany[] = [cleaning, repairs, solar];

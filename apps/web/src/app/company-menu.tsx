import type { ExampleKey } from '@ask-once/contract';
import { ChevronDown } from 'lucide-react';
import { useRef } from 'react';
import { useNavigate } from 'react-router';
import { useSwitchCompany } from '../api/queries';
import styles from './company-menu.module.css';

const examples: { key: ExampleKey; name: string; trade: string }[] = [
  { key: 'cleaning', name: 'Bright Home Cleaning', trade: 'Cleaning' },
  { key: 'repairs', name: 'Northside Repairs', trade: 'Heating and water' },
  { key: 'solar', name: 'Clear Sky Solar', trade: 'Solar' },
];

export function CompanyMenu({ current }: { current: string }) {
  const menu = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const change = useSwitchCompany();

  async function open(key: ExampleKey) {
    menu.current?.hidePopover();
    await change.mutateAsync(key);
    await navigate('/weeks/1');
  }

  return (
    <div className={styles.company}>
      <button type="button" popoverTarget="companies" className={styles.current}>
        <span>Example company: </span>
        {current}
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      <div ref={menu} id="companies" popover="auto" className={styles.menu}>
        {examples.map(({ key, name, trade }) => (
          <button
            key={key}
            type="button"
            disabled={change.isPending}
            onClick={() => void open(key)}
          >
            <strong>{name}</strong>
            <span>{trade}</span>
          </button>
        ))}
        <p>All names and numbers are invented. A company starts new when you open it.</p>
      </div>
    </div>
  );
}

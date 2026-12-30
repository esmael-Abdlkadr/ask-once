import { waitText, type CustomerSummary } from '@ask-once/contract';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useCustomers } from '../api/customers';
import { AddButton } from '../ui/add-button';
import { Button } from '../ui/button';
import { Choices } from '../ui/choices';
import { Initial } from '../ui/initial';
import { PageTitle } from '../ui/page-title';
import { seedOf, silkHeight, Silk } from '../ui/silk';
import { customersFile } from './customer-file';
import { CustomerForm } from './customer-form';
import styles from './customers-page.module.css';
import { ImportDialog } from './import-dialog';

type View = 'customer' | 'lead' | 'archived';

const views: { value: View; name: string }[] = [
  { value: 'customer', name: 'Customers' },
  { value: 'lead', name: 'Leads' },
  { value: 'archived', name: 'Archived' },
];

export function CustomersPage() {
  const customers = useCustomers();
  const navigate = useNavigate();
  const [view, setView] = useState<View>('customer');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<'form' | 'import' | null>(null);
  const waiting = customers.reduce((sum, { openForOwner }) => sum + openForOwner, 0);
  const inView = customers.filter((customer) => viewOf(customer) === view);
  const shown = inView.filter((customer) => isFound(customer, search));

  const close = () => {
    setOpen(null);
  };

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <PageTitle title="Customers">
          {waiting === 0
            ? 'Nothing is open for you.'
            : `${waiting === 1 ? '1 thing is' : `${waiting} things are`} open for you.`}
        </PageTitle>
        <div className={styles.actions}>
          <Button
            look="quiet"
            onClick={() => {
              download(customersFile(customers));
            }}
          >
            Download
          </Button>
          <Button
            look="quiet"
            onClick={() => {
              setOpen('import');
            }}
          >
            Bring in a file
          </Button>
          <AddButton
            onClick={() => {
              setOpen('form');
            }}
          >
            Add a customer
          </AddButton>
        </div>
      </div>
      <div className={styles.filter}>
        <Choices
          label="Which customers"
          value={view}
          choices={views.map((choice) => ({
            ...choice,
            count: customers.filter((customer) => viewOf(customer) === choice.value).length,
          }))}
          onChoose={setView}
        />
        <input
          type="search"
          value={search}
          placeholder="Search a name, phone or email"
          aria-label="Search customers"
          onChange={({ target }) => {
            setSearch(target.value);
          }}
        />
      </div>
      {shown.length === 0 ? (
        <p className={styles.nothing}>{search ? 'We found nobody.' : 'Nobody is here yet.'}</p>
      ) : (
        <ul className={styles.list}>
          {shown.map((customer) => (
            <CustomerRow key={customer.id} customer={customer} />
          ))}
        </ul>
      )}
      {open === 'form' && (
        <CustomerForm
          customer={null}
          onClose={close}
          onSaved={(id) => void navigate(`/customers/${id}`)}
        />
      )}
      {open === 'import' && <ImportDialog onClose={close} />}
    </div>
  );
}

function CustomerRow({ customer }: { customer: CustomerSummary }) {
  const { id, name, about, phone, email, waitedMs, openForOwner } = customer;
  const height = silkHeight(waitedMs) * 0.72;
  return (
    <li>
      <Link to={`/customers/${id}`}>
        <Initial name={name} />
        <span className={styles.name}>
          <strong>{name}</strong>
          {about}
        </span>
        <span className={styles.contact}>
          <span>{phone}</span>
          <span>{email}</span>
        </span>
        <svg width={170} height={56} overflow="visible" aria-hidden="true">
          {waitedMs > 0 && (
            <Silk seed={seedOf(id)} width={60 + height * 1.5} height={height} y={28} color="wait" />
          )}
        </svg>
        <span className={styles.waited}>{waitedMs > 0 && `Waited ${waitText(waitedMs)}`}</span>
        <span className={styles.open}>{openForOwner > 0 && `${openForOwner} open`}</span>
      </Link>
    </li>
  );
}

function viewOf({ isArchived, kind }: CustomerSummary): View {
  return isArchived ? 'archived' : kind;
}

function isFound({ name, about, phone, email }: CustomerSummary, search: string): boolean {
  const words = search.toLowerCase().trim();
  return [name, about, phone, email].some((text) => text?.toLowerCase().includes(words));
}

function download(file: string): void {
  const address = URL.createObjectURL(new Blob([`\uFEFF${file}`], { type: 'text/csv' }));
  const link = document.createElement('a');
  link.href = address;
  link.download = 'customers.csv';
  link.click();
  URL.revokeObjectURL(address);
}

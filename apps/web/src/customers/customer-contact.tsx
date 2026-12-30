import type { CustomerPage } from '@ask-once/contract';
import { Mail, Phone } from 'lucide-react';
import { useState } from 'react';
import { useArchiveCustomer } from '../api/customers';
import { Button } from '../ui/button';
import { useDates } from '../ui/dates';
import { Initial } from '../ui/initial';
import { PageTitle } from '../ui/page-title';
import styles from './customer-contact.module.css';
import { CustomerForm } from './customer-form';

export function CustomerContact({ customer }: { customer: CustomerPage }) {
  const { id, name, about, kind, since, phone, email, address, isArchived } = customer;
  const { month, day } = useDates();
  const archive = useArchiveCustomer(id);
  const [isOpen, setIsOpen] = useState(false);
  const start = about ? `${about}. ` : '';

  return (
    <div className={styles.person}>
      <Initial name={name} size="large" />
      <div className={styles.about}>
        <PageTitle title={name}>
          {start}
          {kind === 'lead' ? `Lead since ${day(since)}.` : `Customer since ${month(since)}.`}
        </PageTitle>
        <p className={styles.contact}>
          {phone && (
            <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>
              <Phone size={18} aria-hidden="true" />
              {phone}
            </a>
          )}
          {email && (
            <a href={`mailto:${email}`}>
              <Mail size={18} aria-hidden="true" />
              {email}
            </a>
          )}
          {address && <span>{address}</span>}
          {!phone && !email && !address && <span>No phone or email yet</span>}
        </p>
      </div>
      <div className={styles.actions}>
        <Button
          look="quiet"
          disabled={archive.isPending}
          onClick={() => {
            archive.mutate(!isArchived);
          }}
        >
          {isArchived ? 'Bring back' : 'Archive'}
        </Button>
        <Button
          look="quiet"
          onClick={() => {
            setIsOpen(true);
          }}
        >
          Change
        </Button>
      </div>
      {isOpen && (
        <CustomerForm
          customer={customer}
          onClose={() => {
            setIsOpen(false);
          }}
        />
      )}
    </div>
  );
}

import type { CustomerDetails, CustomerKind, CustomerSummary } from '@ask-once/contract';
import { useSaveCustomer } from '../api/customers';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { FieldPair, Form, FormEnd, FormProblem, SelectField, TextField, textOf } from '../ui/form';

type CustomerFormProps = {
  customer: CustomerSummary | null;
  onClose: () => void;
  onSaved?: (id: string) => void;
};

export function CustomerForm({ customer, onClose, onSaved }: CustomerFormProps) {
  const save = useSaveCustomer();

  function send(form: FormData) {
    save.mutate(
      { id: customer?.id ?? null, details: detailsOf(form) },
      {
        onSuccess: ({ id }) => {
          onClose();
          onSaved?.(id);
        },
      },
    );
  }

  return (
    <Dialog title={customer ? `Change ${customer.name}` : 'Add a customer'} onClose={onClose}>
      <Form onSave={send}>
        <FieldPair>
          <TextField
            label="Name"
            name="name"
            required
            maxLength={80}
            defaultValue={customer?.name}
          />
          <SelectField label="Type" name="kind" defaultValue={customer?.kind ?? 'customer'}>
            <option value="customer">Customer</option>
            <option value="lead">Lead, not a customer yet</option>
          </SelectField>
        </FieldPair>
        <TextField
          label="What do they need?"
          name="about"
          maxLength={160}
          placeholder="House, every week"
          defaultValue={customer?.about}
        />
        <FieldPair>
          <TextField
            label="Phone"
            name="phone"
            type="tel"
            maxLength={40}
            defaultValue={customer?.phone ?? ''}
          />
          <TextField
            label="Email"
            name="email"
            type="email"
            maxLength={160}
            defaultValue={customer?.email ?? ''}
          />
        </FieldPair>
        <TextField
          label="Address"
          name="address"
          maxLength={200}
          defaultValue={customer?.address ?? ''}
        />
        <FormProblem error={save.error} />
        <FormEnd>
          <Button type="submit" disabled={save.isPending}>
            Save
          </Button>
          <Button look="quiet" onClick={onClose}>
            Cancel
          </Button>
        </FormEnd>
      </Form>
    </Dialog>
  );
}

function detailsOf(form: FormData): CustomerDetails {
  const kind: CustomerKind = textOf(form, 'kind') === 'lead' ? 'lead' : 'customer';
  return {
    name: textOf(form, 'name'),
    about: textOf(form, 'about'),
    kind,
    phone: textOf(form, 'phone') || null,
    email: textOf(form, 'email') || null,
    address: textOf(form, 'address') || null,
  };
}

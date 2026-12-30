import { moneyText, stageText, type Deal, type Stage } from '@ask-once/contract';
import { useState } from 'react';
import { useSaveCustomer } from '../api/customers';
import { useMoveDeal, useRemoveDeal, useSaveDeal } from '../api/deals';
import { useCompany } from '../api/queries';
import { Button } from '../ui/button';
import { Choices } from '../ui/choices';
import { Dialog } from '../ui/dialog';
import { FieldPair, Form, FormEnd, FormProblem, SelectField, TextField, textOf } from '../ui/form';
import styles from './deal-form.module.css';
import { discountText, stages } from './stages';

export type OpenDeal = Deal | { customerId: string | null };

const newPerson = 'new';

export function DealForm({ deal: opened, onClose }: { deal: OpenDeal; onClose: () => void }) {
  const deal = 'id' in opened ? opened : null;
  const { customers, members, me } = useCompany();
  const [customerId, setCustomerId] = useState(opened.customerId ?? newPerson);
  const [stage, setStage] = useState<Stage>(deal?.stage ?? 'new');
  const addCustomer = useSaveCustomer();
  const save = useSaveDeal();
  const move = useMoveDeal();
  const remove = useRemoveDeal();
  const isBusy = [addCustomer, save, move, remove].some(({ isPending }) => isPending);

  async function send(form: FormData) {
    const customer = customerId === newPerson ? await addLead(form) : customerId;
    const details = {
      customerId: customer,
      title: textOf(form, 'title'),
      amount: Number(textOf(form, 'amount')),
      assignedTo: textOf(form, 'assignedTo'),
    };
    const saved = await save.mutateAsync({ id: deal?.id ?? null, details });
    const lostBecause = textOf(form, 'lostBecause') || null;
    if (stage !== saved.stage || lostBecause !== saved.lostBecause) {
      await move.mutateAsync({ id: saved.id, stage, lostBecause });
    }
    onClose();
  }

  async function addLead(form: FormData): Promise<string> {
    const { id } = await addCustomer.mutateAsync({
      id: null,
      details: {
        name: textOf(form, 'name'),
        about: '',
        kind: 'lead',
        phone: textOf(form, 'phone') || null,
        email: null,
        address: null,
      },
    });
    setCustomerId(id);
    return id;
  }

  return (
    <Dialog title={deal ? deal.title : 'Add a deal'} onClose={onClose}>
      {deal?.discount && (
        <p className={styles.discount}>
          {discountText(deal.discount)}. The price is {moneyText(deal.price)}, not{' '}
          {moneyText(deal.amount)}.
        </p>
      )}
      <Form
        onSave={(form) => {
          send(form).catch(() => undefined);
        }}
      >
        <SelectField
          label="Customer"
          value={customerId}
          onChange={({ target }) => {
            setCustomerId(target.value);
          }}
        >
          <option value={newPerson}>Somebody new</option>
          {customers
            .filter(({ id, isArchived }) => !isArchived || id === customerId)
            .map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
        </SelectField>
        {customerId === newPerson && (
          <FieldPair>
            <TextField label="Name" name="name" required maxLength={80} />
            <TextField label="Phone" name="phone" type="tel" maxLength={40} />
          </FieldPair>
        )}
        <TextField
          label="What is it about?"
          name="title"
          required
          minLength={2}
          maxLength={120}
          placeholder="Spring cleaning"
          defaultValue={deal?.title}
        />
        <FieldPair>
          <TextField
            label="Price in dollars"
            name="amount"
            type="number"
            required
            min={0}
            max={10_000_000}
            step={1}
            defaultValue={deal?.amount}
          />
          <SelectField label="Who" name="assignedTo" defaultValue={deal?.assignedTo ?? me.id}>
            {members
              .filter(({ id, hasLeft }) => !hasLeft || id === deal?.assignedTo)
              .map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
          </SelectField>
        </FieldPair>
        <Choices
          label="Stage"
          value={stage}
          choices={stages.map((value) => ({ value, name: stageText(value) }))}
          onChoose={setStage}
        />
        {stage === 'lost' && (
          <TextField
            label="Why is it lost?"
            name="lostBecause"
            maxLength={200}
            placeholder="Too expensive"
            defaultValue={deal?.lostBecause ?? ''}
          />
        )}
        <FormProblem error={addCustomer.error ?? save.error ?? move.error ?? remove.error} />
        <FormEnd>
          <Button type="submit" disabled={isBusy}>
            Save
          </Button>
          {deal && (
            <Button
              look="quiet"
              disabled={isBusy}
              onClick={() => {
                remove.mutate(deal.id, { onSuccess: onClose });
              }}
            >
              Delete this deal
            </Button>
          )}
        </FormEnd>
      </Form>
    </Dialog>
  );
}

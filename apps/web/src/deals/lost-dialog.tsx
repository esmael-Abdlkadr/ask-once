import type { Deal } from '@ask-once/contract';
import { useMoveDeal } from '../api/deals';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { Form, FormEnd, FormProblem, TextField, textOf } from '../ui/form';

export function LostDialog({ deal, onClose }: { deal: Deal; onClose: () => void }) {
  const move = useMoveDeal();
  return (
    <Dialog title="Why is it lost?" onClose={onClose}>
      <Form
        onSave={(form) => {
          const lostBecause = textOf(form, 'lostBecause') || null;
          move.mutate({ id: deal.id, stage: 'lost', lostBecause }, { onSuccess: onClose });
        }}
      >
        <TextField
          label="A few words help you next time"
          name="lostBecause"
          autoFocus
          maxLength={200}
          placeholder="Too expensive"
        />
        <FormProblem error={move.error} />
        <FormEnd>
          <Button type="submit" disabled={move.isPending}>
            Move to Lost
          </Button>
          <Button look="quiet" onClick={onClose}>
            Cancel
          </Button>
        </FormEnd>
      </Form>
    </Dialog>
  );
}

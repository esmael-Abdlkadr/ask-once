import { useAddMember } from '../api/own-company';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { Form, FormEnd, FormProblem, TextField, textOf } from '../ui/form';

export function MemberForm({ onClose }: { onClose: () => void }) {
  const add = useAddMember();
  return (
    <Dialog title="Add a person" onClose={onClose}>
      <Form
        onSave={(form) => {
          add.mutate(
            { name: textOf(form, 'name'), title: textOf(form, 'title') },
            { onSuccess: onClose },
          );
        }}
      >
        <TextField label="First name" name="name" required autoFocus maxLength={80} />
        <TextField label="What do they do?" name="title" maxLength={80} placeholder="Team lead" />
        <FormProblem error={add.error} />
        <FormEnd>
          <Button type="submit" disabled={add.isPending}>
            Add
          </Button>
          <Button look="quiet" onClick={onClose}>
            Cancel
          </Button>
        </FormEnd>
      </Form>
    </Dialog>
  );
}

import type { Task } from '@ask-once/contract';
import { useCompany } from '../api/queries';
import { useRemoveTask, useSaveTask } from '../api/tasks';
import { Button } from '../ui/button';
import { FieldPair, Form, FormEnd, FormProblem, SelectField, TextField, textOf } from '../ui/form';
import { useNow } from '../ui/use-now';
import { fieldValue, nextFullHour } from './date-field';

type TaskFormProps = { task?: Task; customerId?: string; onSaved: () => void };

export function TaskForm({ task, customerId, onSaved }: TaskFormProps) {
  const { members, customers, me } = useCompany();
  const save = useSaveTask();
  const remove = useRemoveTask();
  const now = useNow();
  const chosenCustomer = task?.customerId ?? customerId ?? '';
  const isBusy = save.isPending || remove.isPending;

  function send(form: FormData) {
    const details = {
      words: textOf(form, 'words'),
      dueAt: new Date(textOf(form, 'dueAt')).toISOString(),
      assignedTo: textOf(form, 'assignedTo'),
      customerId: textOf(form, 'customerId') || null,
    };
    save.mutate({ id: task?.id ?? null, details }, { onSuccess: onSaved });
  }

  return (
    <Form onSave={send}>
      <TextField
        label="What to do"
        name="words"
        required
        minLength={2}
        maxLength={200}
        placeholder="Call Maria about the key"
        defaultValue={task?.words}
      />
      <FieldPair>
        <TextField
          label="When"
          name="dueAt"
          type="datetime-local"
          required
          defaultValue={fieldValue(task ? Date.parse(task.dueAt) : nextFullHour(now))}
        />
        <SelectField label="Who" name="assignedTo" defaultValue={task?.assignedTo ?? me.id}>
          {members
            .filter(({ id, hasLeft }) => !hasLeft || id === task?.assignedTo)
            .map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
        </SelectField>
      </FieldPair>
      <SelectField label="Customer" name="customerId" defaultValue={chosenCustomer}>
        <option value="">No customer</option>
        {customers
          .filter(({ id, isArchived }) => !isArchived || id === chosenCustomer)
          .map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
      </SelectField>
      <FormProblem error={save.error ?? remove.error} />
      <FormEnd>
        <Button type="submit" disabled={isBusy}>
          {task ? 'Save' : 'Add the task'}
        </Button>
        {task && (
          <Button
            look="quiet"
            disabled={isBusy}
            onClick={() => {
              remove.mutate(task.id, { onSuccess: onSaved });
            }}
          >
            Delete this task
          </Button>
        )}
      </FormEnd>
    </Form>
  );
}

import { Navigate } from 'react-router';
import { useChangeCompany } from '../api/own-company';
import { useCompany } from '../api/queries';
import { Button } from '../ui/button';
import { Form, FormEnd, FormProblem, TextField, textOf } from '../ui/form';
import { PageTitle } from '../ui/page-title';
import styles from './company-page.module.css';
import { GmailConnection } from './gmail-connection';

export function CompanyPage() {
  const { isExample, name, trade, mailbox } = useCompany();
  const change = useChangeCompany();
  if (isExample) {
    return <Navigate to="/weeks/1" replace />;
  }
  return (
    <div className={styles.page}>
      <PageTitle title="Your company">Only you and your team can see it.</PageTitle>
      <div className={styles.columns}>
        <section>
          <h2>Name</h2>
          <Form
            onSave={(form) => {
              change.mutate({ name: textOf(form, 'name'), trade: textOf(form, 'trade') });
            }}
          >
            <TextField
              label="Company name, your customers see it"
              name="name"
              required
              maxLength={80}
              defaultValue={name}
            />
            <TextField
              label="What do you do?"
              name="trade"
              maxLength={80}
              placeholder="Cleaning"
              defaultValue={trade}
            />
            <FormProblem error={change.error} />
            <FormEnd>
              <Button type="submit" disabled={change.isPending}>
                Save
              </Button>
              {change.isSuccess && <span role="status">Saved.</span>}
            </FormEnd>
          </Form>
        </section>
        <section>
          <h2>Gmail</h2>
          <GmailConnection mailbox={mailbox} />
        </section>
      </div>
    </div>
  );
}

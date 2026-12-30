import { customersInOneFile, type CustomerKind, type ImportResult } from '@ask-once/contract';
import { useState } from 'react';
import { useImportCustomers } from '../api/customers';
import { Button } from '../ui/button';
import { Choices } from '../ui/choices';
import { Dialog } from '../ui/dialog';
import { Form, FormEnd, FormProblem, SelectField } from '../ui/form';
import {
  exampleFile,
  fields,
  guessColumns,
  readCustomers,
  type Columns,
  type FieldKey,
} from './customer-file';
import styles from './import-dialog.module.css';
import { readTable } from './read-table';

const biggestFile = 1_000_000;
const previewRows = 3;

type Table = { headers: string[]; rows: string[][] };

export function ImportDialog({ onClose }: { onClose: () => void }) {
  const [table, setTable] = useState<Table | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  return (
    <Dialog title="Bring in customers" onClose={onClose}>
      {result ? (
        <Done result={result} onClose={onClose} />
      ) : table ? (
        <CheckTable
          table={table}
          onBack={() => {
            setTable(null);
          }}
          onDone={setResult}
        />
      ) : (
        <ChooseFile onTable={setTable} />
      )}
    </Dialog>
  );
}

function ChooseFile({ onTable }: { onTable: (table: Table) => void }) {
  const [problem, setProblem] = useState<string | null>(null);

  function open(text: string) {
    const [headers = [], ...rows] = readTable(text);
    if (rows.length === 0) {
      setProblem('This file has no customers. The first line must have the names of the columns.');
    } else if (rows.length > customersInOneFile) {
      setProblem(`One file can have ${customersInOneFile} customers. This one has ${rows.length}.`);
    } else {
      onTable({ headers, rows });
    }
  }

  async function read(file: File | undefined) {
    if (!file) {
      return;
    }
    if (file.size > biggestFile) {
      setProblem('This file is too big. It can have 1 MB.');
      return;
    }
    open(await file.text());
  }

  return (
    <div className={styles.step}>
      <label
        className={styles.drop}
        onDragOver={(event) => {
          event.preventDefault();
        }}
        onDrop={(event) => {
          event.preventDefault();
          void read(event.dataTransfer.files[0]);
        }}
      >
        <strong>Drop a CSV file here, or click</strong>
        <span>In Excel or Google Sheets, save your list as CSV.</span>
        <input
          type="file"
          accept=".csv,.tsv,.txt,text/csv"
          onChange={({ target }) => void read(target.files?.[0])}
        />
      </label>
      {problem && (
        <p className={styles.problem} role="alert">
          {problem}
        </p>
      )}
      <p className={styles.hint}>
        This is an open example. Please do not bring in the data of real people.
      </p>
      <Button
        look="quiet"
        onClick={() => {
          open(exampleFile);
        }}
      >
        Try it with an example file
      </Button>
    </div>
  );
}

type CheckTableProps = {
  table: Table;
  onBack: () => void;
  onDone: (result: ImportResult) => void;
};

function CheckTable({ table: { headers, rows }, onBack, onDone }: CheckTableProps) {
  const [columns, setColumns] = useState<Columns>(() => guessColumns(headers));
  const [kind, setKind] = useState<CustomerKind>('customer');
  const bringIn = useImportCustomers();
  const { customers, problems } = readCustomers(rows, columns, kind);

  function choose(key: FieldKey, value: string) {
    setColumns((current) => ({ ...current, [key]: value === '' ? null : Number(value) }));
  }

  return (
    <Form
      onSave={() => {
        bringIn.mutate(customers, { onSuccess: onDone });
      }}
    >
      <Choices
        label="Type"
        value={kind}
        choices={[
          { value: 'customer', name: 'They are customers' },
          { value: 'lead', name: 'They are leads' },
        ]}
        onChoose={setKind}
      />
      <div className={styles.columns}>
        {fields.map(({ key, label }) => (
          <SelectField
            key={key}
            label={label}
            value={columns[key] ?? ''}
            onChange={({ target }) => {
              choose(key, target.value);
            }}
          >
            <option value="">Not in the file</option>
            {headers.map((header, index) => (
              <option key={index} value={index}>
                {header || `Column ${index + 1}`}
              </option>
            ))}
          </SelectField>
        ))}
      </div>
      <ul className={styles.preview}>
        {customers.slice(0, previewRows).map(({ name, phone, email }, index) => (
          <li key={index}>
            <strong>{name}</strong>
            <span>{[phone, email].filter(Boolean).join(', ')}</span>
          </li>
        ))}
        {customers.length > previewRows && <li>and {customers.length - previewRows} more</li>}
      </ul>
      {problems.length > 0 && (
        <p className={styles.problem}>
          We leave out {problems.length === 1 ? '1 line' : `${problems.length} lines`}. Line{' '}
          {problems[0]?.line}: {problems[0]?.reason}
        </p>
      )}
      <FormProblem error={bringIn.error} />
      <FormEnd>
        <Button type="submit" disabled={customers.length === 0 || bringIn.isPending}>
          Bring in {customers.length}
        </Button>
        <Button look="quiet" onClick={onBack}>
          Another file
        </Button>
      </FormEnd>
    </Form>
  );
}

function Done({
  result: { added, alreadyHere },
  onClose,
}: {
  result: ImportResult;
  onClose: () => void;
}) {
  return (
    <div className={styles.step}>
      <p className={styles.result}>
        {added === 1 ? '1 new customer is' : `${added} new customers are`} in your list.
        {alreadyHere > 0 && ` ${alreadyHere} ${alreadyHere === 1 ? 'was' : 'were'} already here.`}
      </p>
      <Button onClick={onClose}>Show my customers</Button>
    </div>
  );
}

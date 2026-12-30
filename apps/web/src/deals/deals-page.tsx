import { moneyText, type Deal } from '@ask-once/contract';
import { useState } from 'react';
import { useDeals, useMoveDeal } from '../api/deals';
import { useCompany } from '../api/queries';
import { Button } from '../ui/button';
import { FormProblem } from '../ui/form';
import { PageTitle } from '../ui/page-title';
import { useNow } from '../ui/use-now';
import { DealForm, type OpenDeal } from './deal-form';
import styles from './deals-page.module.css';
import { LostDialog } from './lost-dialog';
import { StageColumn } from './stage-column';
import { isOpenStage, quietDays, stages, totalOf } from './stages';

export function DealsPage() {
  const company = useCompany();
  const deals = useDeals();
  const move = useMoveDeal();
  const now = useNow();
  const [open, setOpen] = useState<OpenDeal | null>(null);
  const [lost, setLost] = useState<Deal | null>(null);
  const [movingId, setMovingId] = useState<string | null>(null);
  const columns = stages.map((stage) => ({
    stage,
    deals: deals.filter((deal) => deal.stage === stage),
  }));
  const mostMoney = Math.max(...columns.map((column) => totalOf(column.deals)));

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <PageTitle title="Deals">{summary(deals, now)}</PageTitle>
        <Button
          onClick={() => {
            setOpen({ customerId: null });
          }}
        >
          Add a deal
        </Button>
      </div>
      <FormProblem error={move.error} />
      <div className={styles.board}>
        {columns.map((column) => (
          <StageColumn
            key={column.stage}
            {...column}
            company={company}
            mostMoney={mostMoney}
            now={now}
            movingId={movingId}
            onOpen={setOpen}
            onDrag={setMovingId}
            onDrop={(id) => {
              const deal = deals.find((one) => one.id === id);
              if (!deal || deal.stage === column.stage) {
                return;
              }
              if (column.stage === 'lost') {
                setLost(deal);
              } else {
                move.mutate({ id, stage: column.stage, lostBecause: null });
              }
            }}
          />
        ))}
      </div>
      {open && (
        <DealForm
          deal={open}
          onClose={() => {
            setOpen(null);
          }}
        />
      )}
      {lost && (
        <LostDialog
          deal={lost}
          onClose={() => {
            setLost(null);
          }}
        />
      )}
    </div>
  );
}

function summary(deals: readonly Deal[], now: number): string {
  const open = deals.filter(({ stage }) => isOpenStage(stage));
  const quiet = open.filter((deal) => quietDays(deal, now) !== null).length;
  if (open.length === 0) {
    return 'No open deal.';
  }
  return [
    `${open.length === 1 ? '1 open deal' : `${open.length} open deals`} for ${moneyText(totalOf(open))}.`,
    ...(quiet > 0 ? [`${quiet === 1 ? '1 is' : `${quiet} are`} quiet for too long.`] : []),
  ].join(' ');
}

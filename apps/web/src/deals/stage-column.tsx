import { moneyText, stageText, type Company, type Deal, type Stage } from '@ask-once/contract';
import { useState } from 'react';
import { SilkStrip } from '../ui/silk-strip';
import { DealCard } from './deal-card';
import styles from './stage-column.module.css';
import { stageColors, totalOf } from './stages';

type StageColumnProps = {
  company: Company;
  stage: Stage;
  isShown: boolean;
  deals: readonly Deal[];
  mostMoney: number;
  now: number;
  movingId: string | null;
  onOpen: (deal: Deal) => void;
  onDrag: (id: string | null) => void;
  onDrop: (id: string) => void;
};

export function StageColumn({
  company,
  stage,
  isShown,
  deals,
  mostMoney,
  now,
  movingId,
  onOpen,
  onDrag,
  onDrop,
}: StageColumnProps) {
  const [isOver, setIsOver] = useState(false);
  const money = totalOf(deals);
  const height = 14 + 50 * Math.sqrt(mostMoney === 0 ? 0 : money / mostMoney);
  return (
    <section
      className={styles.column}
      data-shown={isShown}
      data-over={isOver && movingId !== null}
      aria-label={stageText(stage)}
      onDragOver={(event) => {
        event.preventDefault();
        setIsOver(true);
      }}
      onDragLeave={() => {
        setIsOver(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setIsOver(false);
        onDrop(event.dataTransfer.getData('text/plain'));
      }}
    >
      <header>
        <h2>{stageText(stage)}</h2>
        <p>{deals.length === 0 ? 'Nothing here' : `${deals.length} for ${moneyText(money)}`}</p>
        <div className={styles.wave}>
          <SilkStrip
            seed={stage.length * 7}
            height={height}
            color={stageColors[stage]}
            strength={money === 0 || stage === 'lost' ? 0.4 : 1}
          />
        </div>
      </header>
      <ul>
        {deals.map((deal) => (
          <DealCard
            key={deal.id}
            company={company}
            deal={deal}
            now={now}
            isMoving={movingId === deal.id}
            onOpen={() => {
              onOpen(deal);
            }}
            onDrag={(isMoving) => {
              onDrag(isMoving ? deal.id : null);
            }}
          />
        ))}
      </ul>
    </section>
  );
}

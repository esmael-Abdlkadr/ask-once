import { moneyText, type Company, type Deal } from '@ask-once/contract';
import { Link } from 'react-router';
import styles from './deal-card.module.css';
import { discountText, quietDays } from './stages';

type DealCardProps = {
  company: Company;
  deal: Deal;
  now: number;
  isMoving: boolean;
  onOpen: () => void;
  onDrag: (isMoving: boolean) => void;
};

export function DealCard({ company, deal, now, isMoving, onOpen, onDrag }: DealCardProps) {
  const { id, customerId, title, amount, price, discount, assignedTo, waitingQuestion } = deal;
  const customer = company.customers.find((one) => one.id === customerId)?.name;
  const person = company.members.find((one) => one.id === assignedTo)?.name;
  const quiet = quietDays(deal, now);
  return (
    <li
      className={styles.card}
      data-moving={isMoving}
      draggable
      onDragStart={({ dataTransfer }) => {
        dataTransfer.setData('text/plain', id);
        dataTransfer.effectAllowed = 'move';
        onDrag(true);
      }}
      onDragEnd={() => {
        onDrag(false);
      }}
    >
      <button type="button" className={styles.open} onClick={onOpen}>
        <strong>{customer}</strong>
        <span className={styles.title}>{title}</span>
        <span className={styles.price}>
          {moneyText(price)}
          {discount && <s>{moneyText(amount)}</s>}
        </span>
      </button>
      {discount && <p className={styles.good}>{discountText(discount)}</p>}
      {waitingQuestion ? (
        <Link to="/waiting" className={styles.wait}>
          Waits for your answer
        </Link>
      ) : (
        quiet !== null && <p className={styles.wait}>Quiet for {quiet} days</p>
      )}
      {deal.lostBecause && <p>{deal.lostBecause}</p>}
      <p>{person}</p>
    </li>
  );
}

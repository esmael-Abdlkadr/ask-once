import { useRouteError } from 'react-router';
import { startAgain } from '../api/queries';
import { RequestProblem } from '../api/request';
import { Button } from '../ui/button';
import styles from './problem.module.css';

export function Problem() {
  const error = useRouteError();
  const text = error instanceof RequestProblem ? error.message : 'This page did not open.';
  return (
    <section className={styles.problem} role="alert">
      <h1>Sorry.</h1>
      <p>{text}</p>
      <div>
        <Button
          onClick={() => {
            location.reload();
          }}
        >
          Try again
        </Button>
        <Button look="quiet" onClick={startAgain}>
          Start with a new example
        </Button>
      </div>
    </section>
  );
}

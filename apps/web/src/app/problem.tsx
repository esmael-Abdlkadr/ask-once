import { useRouteError } from 'react-router';
import { startAgain } from '../api/queries';
import { useGoogleIsReady, useSignIn } from '../api/google';
import { RequestProblem } from '../api/request';
import { Button } from '../ui/button';
import { GoogleButton } from '../ui/google-button';
import styles from './problem.module.css';

export function Problem() {
  const error = useRouteError();
  const isSignedOut = error instanceof RequestProblem && error.status === 401;
  const signIn = useSignIn();
  const isGoogleReady = useGoogleIsReady();
  const text = error instanceof RequestProblem ? error.message : 'This page did not open.';
  return (
    <section className={styles.problem} role="alert">
      <h1>Sorry.</h1>
      <p>{text}</p>
      <div>
        {isSignedOut && isGoogleReady ? (
          <GoogleButton
            disabled={signIn.isPending}
            onClick={() => {
              signIn.mutate();
            }}
          >
            Sign in with Google
          </GoogleButton>
        ) : (
          <Button
            onClick={() => {
              location.reload();
            }}
          >
            Try again
          </Button>
        )}
        <Button look="quiet" onClick={startAgain}>
          Start with a new example
        </Button>
      </div>
    </section>
  );
}

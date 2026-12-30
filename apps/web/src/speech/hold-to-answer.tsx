import { Mic } from 'lucide-react';
import { useRef, useState } from 'react';
import styles from './hold-to-answer.module.css';
import { useSpeech } from './use-speech';

type HoldToAnswerProps = {
  example: string;
  isBusy: boolean;
  isRead: boolean;
  spoken: string | null;
  onSaid: (words: string) => void;
};

const shortTapMs = 350;

export function HoldToAnswer({ example, isBusy, isRead, spoken, onSaid }: HoldToAnswerProps) {
  const speech = useSpeech(onSaid);
  const pressedAt = useRef(0);
  const [written, setWritten] = useState('');
  const shown = speech.isListening ? speech.words || 'I am listening…' : spoken;

  function press() {
    if (speech.isListening) {
      speech.stop();
      return;
    }
    pressedAt.current = performance.now();
    speech.start();
  }

  function release() {
    if (speech.isListening && performance.now() - pressedAt.current > shortTapMs) {
      speech.stop();
    }
  }

  return (
    <div className={styles.answer}>
      {speech.canListen && (
        <div className={styles.hold}>
          <button
            type="button"
            className={styles.microphone}
            data-listening={speech.isListening}
            disabled={isBusy}
            aria-label={speech.isListening ? 'Stop and read it' : 'Hold to answer'}
            onPointerDown={press}
            onPointerUp={release}
            onKeyDown={(event) => {
              if (!event.repeat && (event.key === 'Enter' || event.key === ' ')) {
                event.preventDefault();
                press();
              }
            }}
          >
            <Mic size={30} strokeWidth={1.8} />
          </button>
          <strong>{speech.isListening ? 'Let go when you are done' : 'Hold to answer'}</strong>
        </div>
      )}
      <p
        className={styles.words}
        data-example={shown === null || (speech.isListening && speech.words === '')}
        aria-live="polite"
      >
        {shown ?? example}
      </p>
      {speech.problem && <p className={styles.problem}>{speech.problem}</p>}
      {!isRead && (
        <form
          className={styles.write}
          onSubmit={(event) => {
            event.preventDefault();
            onSaid(written.trim() || example);
            setWritten('');
          }}
        >
          <input
            value={written}
            maxLength={400}
            placeholder="Or write it here"
            aria-label="Write your answer"
            onChange={({ target }) => {
              setWritten(target.value);
            }}
          />
          <button type="submit" disabled={isBusy || (written !== '' && written.trim().length < 3)}>
            {written.trim() ? 'Read it' : 'Use the example'}
          </button>
        </form>
      )}
    </div>
  );
}

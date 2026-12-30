import styles from './choices.module.css';

type ChoicesProps<Value extends string> = {
  label: string;
  value: Value;
  choices: readonly { value: Value; name: string; count?: number }[];
  onChoose: (value: Value) => void;
};

export function Choices<Value extends string>({
  label,
  value,
  choices,
  onChoose,
}: ChoicesProps<Value>) {
  return (
    <div className={styles.choices} role="group" aria-label={label}>
      {choices.map((choice) => (
        <button
          key={choice.value}
          type="button"
          aria-pressed={choice.value === value}
          onClick={() => {
            onChoose(choice.value);
          }}
        >
          {choice.name}
          {choice.count !== undefined && <span>{choice.count}</span>}
        </button>
      ))}
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';

type SpeechResult = { results: ArrayLike<ArrayLike<{ transcript: string }>> };

type Recognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechResult) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

const microphoneErrors = new Set(['not-allowed', 'service-not-allowed', 'audio-capture']);

export type Speech = {
  canListen: boolean;
  isListening: boolean;
  words: string;
  problem: string | null;
  start: () => void;
  stop: () => void;
};

export function useSpeech(onSaid: (words: string) => void): Speech {
  const speechWindow = window as SpeechWindow;
  const SpeechRecognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
  const recognition = useRef<Recognition | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [words, setWords] = useState('');
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => () => recognition.current?.abort(), []);

  function start() {
    if (!SpeechRecognition || isListening) {
      return;
    }
    const next = new SpeechRecognition();
    let heard = '';
    let failure: string | null = null;
    next.continuous = true;
    next.interimResults = true;
    next.lang = 'en-US';
    next.onresult = ({ results }) => {
      heard = Array.from(results, (result) => result[0]?.transcript ?? '')
        .join('')
        .trim();
      setWords(heard);
    };
    next.onerror = ({ error }) => {
      if (microphoneErrors.has(error)) {
        failure = 'The browser cannot use your microphone. Allow it, or write it below.';
      }
    };
    next.onend = () => {
      setIsListening(false);
      if (heard) {
        onSaid(heard);
      } else {
        setProblem(failure ?? 'I did not hear you. Try again, or write it below.');
      }
    };
    recognition.current = next;
    setWords('');
    setProblem(null);
    setIsListening(true);
    next.start();
  }

  return {
    canListen: SpeechRecognition !== undefined,
    isListening,
    words,
    problem,
    start,
    stop: () => recognition.current?.stop(),
  };
}

import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useRef, useState } from 'react';

const typeInstead = 'Type your question instead.';

export type Speech = {
  isListening: boolean;
  words: string;
  problem: string | null;
  start: () => Promise<void>;
  stop: () => void;
};

export function useSpeech(onSaid: (words: string) => void): Speech {
  const isHeld = useRef(false);
  const [isListening, setIsListening] = useState(false);
  const [words, setWords] = useState('');
  const [problem, setProblem] = useState<string | null>(null);

  useSpeechRecognitionEvent('result', ({ results }) => {
    setWords(results[0]?.transcript.trim() ?? '');
  });
  useSpeechRecognitionEvent('error', ({ error }) => {
    if (error === 'no-speech' || error === 'speech-timeout') {
      setProblem('I did not hear you. Hold the button and speak.');
    } else if (error !== 'aborted') {
      setProblem(`Voice does not work right now. ${typeInstead}`);
    }
  });
  useSpeechRecognitionEvent('end', () => {
    setIsListening(false);
    if (words) {
      onSaid(words);
      setWords('');
    }
  });

  const wasLetGo = () => !isHeld.current;

  async function start() {
    isHeld.current = true;
    setProblem(null);
    setWords('');
    const { granted } = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!granted) {
      setProblem(`The microphone is off for this app. ${typeInstead}`);
      return;
    }
    if (wasLetGo()) {
      return;
    }
    if (!ExpoSpeechRecognitionModule.isRecognitionAvailable()) {
      setProblem(`This phone cannot turn voice into words. ${typeInstead}`);
      return;
    }
    setIsListening(true);
    ExpoSpeechRecognitionModule.start({
      lang: 'en-US',
      interimResults: true,
      continuous: true,
      addsPunctuation: true,
    });
  }

  function stop() {
    isHeld.current = false;
    if (isListening) {
      ExpoSpeechRecognitionModule.stop();
    }
  }

  return { isListening, words, problem, start, stop };
}

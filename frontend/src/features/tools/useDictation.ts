import { useEffect, useRef, useState } from "react";

type Result = { isFinal: boolean; 0: { transcript: string } };
type Recognition = {
  lang: string;
  continuous: boolean;
  onresult: (event: { resultIndex: number; results: ArrayLike<Result> }) => void;
  onend: () => void;
  onerror: (event: { error: string }) => void;
  start: () => void;
  stop: () => void;
};

const engine = () => {
  const w = window as unknown as {
    SpeechRecognition?: new () => Recognition;
    webkitSpeechRecognition?: new () => Recognition;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

/** Speech to text with the browser's own engine (Chrome and Edge have one). */
export function useDictation(onText: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const current = useRef<Recognition | null>(null);
  const handler = useRef(onText);
  useEffect(() => {
    handler.current = onText;
  });
  useEffect(() => () => current.current?.stop(), []);

  const start = () => {
    const Engine = engine();
    if (!Engine) return;
    const recognition = new Engine();
    recognition.lang = "en-IN";
    recognition.continuous = true;
    recognition.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]!;
        if (result.isFinal) handler.current(result[0].transcript.trim());
      }
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = (event) =>
      setError(
        event.error === "not-allowed"
          ? "Allow the microphone for this site, then try again."
          : "Could not hear you. Try again.",
      );
    setError("");
    current.current = recognition;
    recognition.start();
    setListening(true);
  };

  return {
    supported: Boolean(engine()),
    listening,
    error,
    toggle: () => (listening ? current.current?.stop() : start()),
  };
}

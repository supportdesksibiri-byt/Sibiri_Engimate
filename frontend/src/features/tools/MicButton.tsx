import { Icon } from "@/components/brand/Icon";
import { Button } from "@/components/ui";
import { useDictation } from "./useDictation";

export function MicButton({ onText }: { onText: (text: string) => void }) {
  const mic = useDictation(onText);
  if (!mic.supported)
    return <p className="text-xs text-mute">Voice typing works in Chrome and Edge.</p>;
  return (
    <div className="space-y-1">
      <Button
        variant={mic.listening ? "amber" : "outline"}
        aria-pressed={mic.listening}
        onClick={mic.toggle}
      >
        <Icon name="mic" size={17} />
        {mic.listening ? "Stop listening" : "Speak"}
      </Button>
      <p className="text-xs text-mute">
        Your browser turns speech into text and may send the sound to its maker to do it.
      </p>
      {mic.error && (
        <p role="alert" className="text-xs font-semibold text-warn">
          {mic.error}
        </p>
      )}
    </div>
  );
}

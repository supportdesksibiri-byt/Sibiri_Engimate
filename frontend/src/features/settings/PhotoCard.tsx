import { useEffect, useState } from "react";
import { Card, CardHeader } from "@/components/ui";
import { Preview } from "@/features/tools/kit";

/** Choosing a profile photo (F-06). Saving waits for file storage. */
export function PhotoCard() {
  const [url, setUrl] = useState("");
  useEffect(() => () => URL.revokeObjectURL(url), [url]);

  return (
    <Card className="space-y-4">
      <CardHeader icon="camera" title="Profile photo" />
      <Preview>you can look at a photo here, but it is not saved yet.</Preview>
      <div className="flex flex-wrap items-center gap-4">
        {url && (
          <img src={url} alt="Chosen profile" className="size-20 rounded-full object-cover" />
        )}
        <input
          type="file"
          accept="image/*"
          aria-label="Choose a photo"
          className="text-sm"
          onChange={(e) => {
            const file = e.target.files?.[0];
            setUrl(file ? URL.createObjectURL(file) : "");
          }}
        />
      </div>
    </Card>
  );
}

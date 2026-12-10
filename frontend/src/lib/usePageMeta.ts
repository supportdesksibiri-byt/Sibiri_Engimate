import { useEffect } from "react";

/** Per-page <title> and meta description (F-12 SEO step). */
export function usePageMeta(title: string, description: string) {
  useEffect(() => {
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", description);
  }, [title, description]);
}

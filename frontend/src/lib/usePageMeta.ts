import { useEffect } from "react";

export type PageSeoOptions = {
  keywords?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  canonical?: string;
  robots?: string;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
};

function upsertMeta(attr: "name" | "property", key: string, content?: string) {
  if (!content) return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertLink(rel: string, href?: string) {
  const existing = document.head.querySelector(`link[rel="${rel}"]`);
  if (!href) {
    existing?.remove();
    return;
  }
  const el = existing ?? document.createElement("link");
  el.setAttribute("rel", rel);
  el.setAttribute("href", href);
  if (!existing) document.head.appendChild(el);
}

/** Per-page <title>, meta tags, Open Graph, Twitter cards, canonical link, and JSON-LD (F-12 SEO). */
export function usePageMeta(title: string, description: string, options: PageSeoOptions = {}) {
  const jsonLdString = options.jsonLd ? JSON.stringify(options.jsonLd) : "";
  useEffect(() => {
    document.title = title;
    upsertMeta("name", "description", description);
    upsertMeta("name", "keywords", options.keywords);
    upsertMeta("name", "robots", options.robots);
    upsertMeta("property", "og:title", options.ogTitle ?? title);
    upsertMeta("property", "og:description", options.ogDescription ?? description);
    upsertMeta("property", "og:image", options.ogImage);
    upsertMeta("property", "og:url", options.canonical);
    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", options.ogTitle ?? title);
    upsertMeta("name", "twitter:description", options.ogDescription ?? description);
    upsertMeta("name", "twitter:image", options.ogImage);
    upsertLink("canonical", options.canonical);

    const existingJsonLd = document.getElementById("engimate-jsonld");
    if (jsonLdString) {
      const script = existingJsonLd ?? document.createElement("script");
      script.id = "engimate-jsonld";
      script.setAttribute("type", "application/ld+json");
      script.textContent = jsonLdString;
      if (!existingJsonLd) document.head.appendChild(script);
    } else {
      existingJsonLd?.remove();
    }
  }, [
    title,
    description,
    options.keywords,
    options.robots,
    options.ogTitle,
    options.ogDescription,
    options.ogImage,
    options.canonical,
    jsonLdString,
  ]);
}

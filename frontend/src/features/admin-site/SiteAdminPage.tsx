import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Icon, type IconName } from "@/components/brand/Icon";
import {
  Button,
  buttonStyles,
  Card,
  CardHeader,
  cn,
  Input,
  PageHeader,
  Select,
  Textarea,
} from "@/components/ui";
import { DEFAULT_SITE_CONFIG } from "@/features/site-cms/defaults";
import { siteCmsApi } from "@/features/site-cms/api";
import type { SiteConfig, SitePlan } from "@/features/site-cms/types";
import { usePageMeta } from "@/lib/usePageMeta";

type EditorTab = "hero" | "subscriptions" | "content" | "seo";

const TABS: { id: EditorTab; label: string; icon: IconName }[] = [
  { id: "hero", label: "Hero & Media", icon: "rocket" },
  { id: "subscriptions", label: "Subscriptions & Demo", icon: "briefcase" },
  { id: "content", label: "Features & FAQs", icon: "book" },
  { id: "seo", label: "SEO & Metadata", icon: "search" },
];

const FEATURE_ICONS: IconName[] = [
  "book",
  "exam",
  "chat",
  "flask",
  "cal",
  "pen",
  "users",
  "rocket",
  "briefcase",
  "heart",
  "gear",
  "compass",
  "nodes",
  "mic",
  "chart",
];

function newPlan(): SitePlan {
  return {
    id: `plan-${Date.now()}`,
    name: "New plan",
    tagline: "Plan description",
    monthlyPrice: "₹99",
    annualPrice: "₹79",
    unit: "/ month",
    badge: "",
    trialNote: "",
    popular: false,
    items: ["Core feature"],
    cta: { label: "Get started", to: "/register" },
  };
}

/** Full CMS and SEO editor for the public landing page and subscription plans. */
export default function SiteAdminPage() {
  usePageMeta(
    "Landing & SEO - EngiMate",
    "Manage landing page content, media, subscriptions, and SEO.",
    {
      robots: "noindex, nofollow",
    },
  );
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<EditorTab>("hero");
  const [edited, setEdited] = useState<SiteConfig | null>(null);
  const [notice, setNotice] = useState("");

  const remote = useQuery({
    queryKey: ["admin", "site"],
    queryFn: siteCmsApi.getAdmin,
  });

  const draft = edited ?? remote.data ?? DEFAULT_SITE_CONFIG;
  const setDraft = (updater: (prev: SiteConfig) => SiteConfig) =>
    setEdited((prev) => updater(prev ?? remote.data ?? DEFAULT_SITE_CONFIG));

  const save = useMutation({
    mutationFn: (next: SiteConfig) => siteCmsApi.update(next),
    onSuccess: (updated) => {
      setEdited(updated);
      setNotice("Landing page and SEO changes published.");
      void queryClient.invalidateQueries({ queryKey: ["site"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "site"] });
    },
  });

  const reset = useMutation({
    mutationFn: siteCmsApi.reset,
    onSuccess: (updated) => {
      setEdited(updated);
      setNotice("Restored default landing page and SEO settings.");
      void queryClient.invalidateQueries({ queryKey: ["site"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "site"] });
    },
  });

  const busy = save.isPending || reset.isPending;
  const error = save.error ?? reset.error;

  const updatePlan = (idx: number, patch: Partial<SitePlan>) =>
    setDraft((d) => ({
      ...d,
      pricing: {
        ...d.pricing,
        plans: d.pricing.plans.map((p, i) => (i === idx ? { ...p, ...patch } : p)),
      },
    }));

  return (
    <div className="space-y-5">
      <PageHeader
        icon="rocket"
        title="Landing & SEO"
        hint="Edit hero, media/video, free interactive demo, subscriptions, FAQs, and SEO."
        back={{ to: "/admin", label: "← Admin home" }}
      />

      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div role="tablist" aria-label="Site editor sections" className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => {
                setTab(t.id);
                setNotice("");
              }}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition",
                tab === t.id ? "bg-brand text-white shadow-sm" : "bg-bg2 text-mute hover:text-pri",
              )}
            >
              <Icon name={t.icon} size={16} />
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/" target="_blank" rel="noreferrer" className={buttonStyles("outline")}>
            Preview site
          </Link>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => {
              if (window.confirm("Reset all landing page content and SEO tags to defaults?")) {
                setNotice("");
                reset.mutate();
              }
            }}
          >
            Reset defaults
          </Button>
          <Button
            loading={save.isPending}
            disabled={busy}
            onClick={() => {
              setNotice("");
              save.mutate(draft);
            }}
          >
            Publish changes
          </Button>
        </div>
      </Card>

      {error && (
        <p role="alert" className="rounded-xl bg-warnbg p-3 text-sm font-medium text-warn">
          {error.message}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="rounded-xl border border-ok/30 bg-[#e7f7ee] p-3 text-sm font-medium text-ok dark:bg-[#143324]"
        >
          {notice}
        </p>
      )}
      {remote.isPending && <p className="text-sm text-mute">Loading site configuration…</p>}

      {tab === "hero" && (
        <div className="space-y-5">
          <Card className="space-y-4">
            <CardHeader icon="bell" tone="amber" title="Top announcement banner" />
            <label className="flex items-center gap-2.5 text-sm font-semibold">
              <input
                type="checkbox"
                checked={draft.announcement.enabled}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    announcement: { ...d.announcement, enabled: e.target.checked },
                  }))
                }
                className="size-4 accent-btn"
              />
              Show announcement bar at top of landing page
            </label>
            <Input
              label="Banner text"
              value={draft.announcement.text}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  announcement: { ...d.announcement, text: e.target.value },
                }))
              }
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Banner button label"
                value={draft.announcement.ctaLabel}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    announcement: { ...d.announcement, ctaLabel: e.target.value },
                  }))
                }
              />
              <Input
                label="Banner link"
                value={draft.announcement.ctaTo}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    announcement: { ...d.announcement, ctaTo: e.target.value },
                  }))
                }
              />
            </div>
          </Card>

          <Card className="space-y-4">
            <CardHeader icon="home" tone="brand" title="Hero section" />
            <Input
              label="Eyebrow badge"
              value={draft.hero.eyebrow}
              onChange={(e) =>
                setDraft((d) => ({ ...d, hero: { ...d.hero, eyebrow: e.target.value } }))
              }
            />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Input
                label="Headline lead"
                value={draft.hero.headlineLead}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, hero: { ...d.hero, headlineLead: e.target.value } }))
                }
              />
              <Input
                label="Violet highlight word"
                value={draft.hero.headlineHighlight}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    hero: { ...d.hero, headlineHighlight: e.target.value },
                  }))
                }
              />
              <Input
                label="Connector word"
                value={draft.hero.headlineMiddle}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, hero: { ...d.hero, headlineMiddle: e.target.value } }))
                }
              />
              <Input
                label="Amber ending"
                value={draft.hero.headlineAmber}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, hero: { ...d.hero, headlineAmber: e.target.value } }))
                }
              />
            </div>
            <Textarea
              label="Hero subtitle"
              rows={3}
              value={draft.hero.subtitle}
              onChange={(e) =>
                setDraft((d) => ({ ...d, hero: { ...d.hero, subtitle: e.target.value } }))
              }
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Primary CTA label"
                value={draft.hero.primaryCta.label}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    hero: {
                      ...d.hero,
                      primaryCta: { ...d.hero.primaryCta, label: e.target.value },
                    },
                  }))
                }
              />
              <Input
                label="Primary CTA path"
                value={draft.hero.primaryCta.to}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    hero: { ...d.hero, primaryCta: { ...d.hero.primaryCta, to: e.target.value } },
                  }))
                }
              />
              <Input
                label="Secondary CTA label"
                value={draft.hero.secondaryCta.label}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    hero: {
                      ...d.hero,
                      secondaryCta: { ...d.hero.secondaryCta, label: e.target.value },
                    },
                  }))
                }
              />
              <Input
                label="Secondary CTA link"
                value={draft.hero.secondaryCta.to}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    hero: {
                      ...d.hero,
                      secondaryCta: { ...d.hero.secondaryCta, to: e.target.value },
                    },
                  }))
                }
              />
            </div>
            <Input
              label="Launch note"
              value={draft.hero.launchNote}
              onChange={(e) =>
                setDraft((d) => ({ ...d, hero: { ...d.hero, launchNote: e.target.value } }))
              }
            />
          </Card>

          <Card className="space-y-4">
            <CardHeader icon="camera" tone="soft" title="Image & video walkthrough showcase" />
            <label className="flex items-center gap-2.5 text-sm font-semibold">
              <input
                type="checkbox"
                checked={draft.showcase.enabled}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    showcase: { ...d.showcase, enabled: e.target.checked },
                  }))
                }
                className="size-4 accent-btn"
              />
              Show media & video walkthrough section on landing page
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Section eyebrow"
                value={draft.showcase.eyebrow}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    showcase: { ...d.showcase, eyebrow: e.target.value },
                  }))
                }
              />
              <Input
                label="Section title"
                value={draft.showcase.title}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    showcase: { ...d.showcase, title: e.target.value },
                  }))
                }
              />
            </div>
            <Textarea
              label="Showcase description"
              rows={2}
              value={draft.showcase.subtitle}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  showcase: { ...d.showcase, subtitle: e.target.value },
                }))
              }
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Primary image URL (optional override)"
                placeholder="Leave blank for built-in engineering lab photo"
                value={draft.showcase.imageUrl}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    showcase: { ...d.showcase, imageUrl: e.target.value },
                  }))
                }
              />
              <Input
                label="Secondary image URL (optional override)"
                placeholder="Leave blank for built-in field engineer photo"
                value={draft.showcase.secondaryImageUrl}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    showcase: { ...d.showcase, secondaryImageUrl: e.target.value },
                  }))
                }
              />
              <Input
                label="Demo video URL (YouTube, Vimeo, or MP4)"
                placeholder="Leave blank to use interactive 4-chapter walkthrough"
                value={draft.showcase.videoUrl}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    showcase: { ...d.showcase, videoUrl: e.target.value },
                  }))
                }
              />
              <Input
                label="Video poster image URL (optional)"
                value={draft.showcase.videoPosterUrl}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    showcase: { ...d.showcase, videoPosterUrl: e.target.value },
                  }))
                }
              />
            </div>
          </Card>
        </div>
      )}

      {tab === "subscriptions" && (
        <div className="space-y-5">
          <Card className="space-y-4">
            <CardHeader icon="play" tone="amber" title="Interactive free demo section" />
            <label className="flex items-center gap-2.5 text-sm font-semibold">
              <input
                type="checkbox"
                checked={draft.demo.enabled}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, demo: { ...d.demo, enabled: e.target.checked } }))
                }
                className="size-4 accent-btn"
              />
              Show interactive live demo on landing page
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Demo eyebrow"
                value={draft.demo.eyebrow}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, demo: { ...d.demo, eyebrow: e.target.value } }))
                }
              />
              <Input
                label="Free-use pill text"
                value={draft.demo.freeUseBadge}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, demo: { ...d.demo, freeUseBadge: e.target.value } }))
                }
              />
            </div>
            <Input
              label="Demo title"
              value={draft.demo.title}
              onChange={(e) =>
                setDraft((d) => ({ ...d, demo: { ...d.demo, title: e.target.value } }))
              }
            />
            <Textarea
              label="Demo subtitle"
              rows={2}
              value={draft.demo.subtitle}
              onChange={(e) =>
                setDraft((d) => ({ ...d, demo: { ...d.demo, subtitle: e.target.value } }))
              }
            />
          </Card>

          <Card className="space-y-4">
            <CardHeader icon="briefcase" tone="brand" title="Subscription & pricing settings" />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Pricing eyebrow"
                value={draft.pricing.eyebrow}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, pricing: { ...d.pricing, eyebrow: e.target.value } }))
                }
              />
              <Input
                label="Pricing heading"
                value={draft.pricing.title}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, pricing: { ...d.pricing, title: e.target.value } }))
                }
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Pricing subtitle"
                value={draft.pricing.subtitle}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, pricing: { ...d.pricing, subtitle: e.target.value } }))
                }
              />
              <Input
                label="Annual discount badge"
                value={draft.pricing.annualDiscountLabel}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    pricing: { ...d.pricing, annualDiscountLabel: e.target.value },
                  }))
                }
              />
            </div>
            <label className="flex items-center gap-2.5 text-sm font-semibold">
              <input
                type="checkbox"
                checked={draft.pricing.showComparison}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    pricing: { ...d.pricing, showComparison: e.target.checked },
                  }))
                }
                className="size-4 accent-btn"
              />
              Show Zoho-style expandable feature comparison table
            </label>
          </Card>

          {draft.pricing.plans.map((plan, idx) => (
            <Card key={plan.id} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold">
                  Plan {idx + 1}: {plan.name}
                </h3>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 text-sm font-semibold">
                    <input
                      type="checkbox"
                      checked={plan.popular}
                      onChange={(e) => updatePlan(idx, { popular: e.target.checked })}
                      className="size-4 accent-btn"
                    />
                    Highlight as popular
                  </label>
                  {draft.pricing.plans.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          pricing: {
                            ...d.pricing,
                            plans: d.pricing.plans.filter((_, i) => i !== idx),
                          },
                        }))
                      }
                      className="cursor-pointer text-xs font-semibold text-warn"
                    >
                      Remove plan
                    </button>
                  )}
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Input
                  label="Plan name"
                  value={plan.name}
                  onChange={(e) => updatePlan(idx, { name: e.target.value })}
                />
                <Input
                  label="Monthly price"
                  value={plan.monthlyPrice}
                  onChange={(e) => updatePlan(idx, { monthlyPrice: e.target.value })}
                />
                <Input
                  label="Annual price"
                  value={plan.annualPrice}
                  onChange={(e) => updatePlan(idx, { annualPrice: e.target.value })}
                />
                <Input
                  label="Unit"
                  value={plan.unit}
                  onChange={(e) => updatePlan(idx, { unit: e.target.value })}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <Input
                  label="Tagline"
                  value={plan.tagline}
                  onChange={(e) => updatePlan(idx, { tagline: e.target.value })}
                />
                <Input
                  label="Badge"
                  value={plan.badge}
                  onChange={(e) => updatePlan(idx, { badge: e.target.value })}
                />
                <Input
                  label="Free trial / note"
                  value={plan.trialNote}
                  onChange={(e) => updatePlan(idx, { trialNote: e.target.value })}
                />
              </div>
              <Textarea
                label="Included features (one per line)"
                rows={4}
                value={plan.items.join("\n")}
                onChange={(e) =>
                  updatePlan(idx, {
                    items: e.target.value
                      .split("\n")
                      .map((line) => line.trim())
                      .filter(Boolean),
                  })
                }
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Button label"
                  value={plan.cta.label}
                  onChange={(e) => updatePlan(idx, { cta: { ...plan.cta, label: e.target.value } })}
                />
                <Input
                  label="Button path"
                  value={plan.cta.to}
                  onChange={(e) => updatePlan(idx, { cta: { ...plan.cta, to: e.target.value } })}
                />
              </div>
            </Card>
          ))}

          {draft.pricing.plans.length < 5 && (
            <Button
              variant="outline"
              onClick={() =>
                setDraft((d) => ({
                  ...d,
                  pricing: { ...d.pricing, plans: [...d.pricing.plans, newPlan()] },
                }))
              }
            >
              + Add subscription plan
            </Button>
          )}
        </div>
      )}

      {tab === "content" && (
        <div className="space-y-5">
          <Card className="space-y-4">
            <CardHeader icon="book" tone="brand" title="Feature cards grid" />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Features eyebrow"
                value={draft.features.eyebrow}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, features: { ...d.features, eyebrow: e.target.value } }))
                }
              />
              <Input
                label="Features heading"
                value={draft.features.title}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, features: { ...d.features, title: e.target.value } }))
                }
              />
            </div>
            <Textarea
              label="Features subtitle"
              rows={2}
              value={draft.features.subtitle}
              onChange={(e) =>
                setDraft((d) => ({ ...d, features: { ...d.features, subtitle: e.target.value } }))
              }
            />
            <div className="space-y-3">
              {draft.features.items.map((item, idx) => (
                <div
                  key={idx}
                  className="grid gap-3 rounded-2xl border border-line bg-bg/50 p-3.5 sm:grid-cols-[140px_1fr_1.4fr_auto]"
                >
                  <Select
                    label="Icon"
                    value={item.icon}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        features: {
                          ...d.features,
                          items: d.features.items.map((it, i) =>
                            i === idx ? { ...it, icon: e.target.value as IconName } : it,
                          ),
                        },
                      }))
                    }
                  >
                    {FEATURE_ICONS.map((ic) => (
                      <option key={ic} value={ic}>
                        {ic}
                      </option>
                    ))}
                  </Select>
                  <Input
                    label="Title"
                    value={item.title}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        features: {
                          ...d.features,
                          items: d.features.items.map((it, i) =>
                            i === idx ? { ...it, title: e.target.value } : it,
                          ),
                        },
                      }))
                    }
                  />
                  <Input
                    label="Description"
                    value={item.text}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        features: {
                          ...d.features,
                          items: d.features.items.map((it, i) =>
                            i === idx ? { ...it, text: e.target.value } : it,
                          ),
                        },
                      }))
                    }
                  />
                  {draft.features.items.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          features: {
                            ...d.features,
                            items: d.features.items.filter((_, i) => i !== idx),
                          },
                        }))
                      }
                      className="self-end pb-2 text-xs font-semibold text-warn"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
            {draft.features.items.length < 12 && (
              <Button
                variant="outline"
                onClick={() =>
                  setDraft((d) => ({
                    ...d,
                    features: {
                      ...d.features,
                      items: [
                        ...d.features.items,
                        { icon: "book", title: "New capability", text: "Describe the feature." },
                      ],
                    },
                  }))
                }
              >
                + Add feature card
              </Button>
            )}
          </Card>

          <Card className="space-y-4">
            <CardHeader icon="chat" tone="amber" title="Frequently asked questions (SEO FAQPage)" />
            <div className="space-y-3">
              {draft.faqs.map((faq, idx) => (
                <div key={idx} className="space-y-2.5 rounded-2xl border border-line bg-bg/50 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-mute uppercase">FAQ {idx + 1}</span>
                    {draft.faqs.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((d) => ({
                            ...d,
                            faqs: d.faqs.filter((_, i) => i !== idx),
                          }))
                        }
                        className="cursor-pointer text-xs font-semibold text-warn"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <Input
                    label="Question"
                    value={faq.q}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        faqs: d.faqs.map((item, i) =>
                          i === idx ? { ...item, q: e.target.value } : item,
                        ),
                      }))
                    }
                  />
                  <Textarea
                    label="Answer"
                    rows={2}
                    value={faq.a}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        faqs: d.faqs.map((item, i) =>
                          i === idx ? { ...item, a: e.target.value } : item,
                        ),
                      }))
                    }
                  />
                </div>
              ))}
            </div>
            {draft.faqs.length < 20 && (
              <Button
                variant="outline"
                onClick={() =>
                  setDraft((d) => ({
                    ...d,
                    faqs: [...d.faqs, { q: "New question?", a: "Helpful answer." }],
                  }))
                }
              >
                + Add FAQ
              </Button>
            )}
          </Card>

          <Card className="space-y-4">
            <CardHeader icon="rocket" tone="soft" title="Bottom CTA banner" />
            <Input
              label="Headline"
              value={draft.finalCta.title}
              onChange={(e) =>
                setDraft((d) => ({ ...d, finalCta: { ...d.finalCta, title: e.target.value } }))
              }
            />
            <Input
              label="Subtitle"
              value={draft.finalCta.subtitle}
              onChange={(e) =>
                setDraft((d) => ({ ...d, finalCta: { ...d.finalCta, subtitle: e.target.value } }))
              }
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="CTA label"
                value={draft.finalCta.cta.label}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    finalCta: { ...d.finalCta, cta: { ...d.finalCta.cta, label: e.target.value } },
                  }))
                }
              />
              <Input
                label="CTA link"
                value={draft.finalCta.cta.to}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    finalCta: { ...d.finalCta, cta: { ...d.finalCta.cta, to: e.target.value } },
                  }))
                }
              />
            </div>
          </Card>
        </div>
      )}

      {tab === "seo" && (
        <div className="space-y-5">
          <Card className="space-y-2 border-pri/30 bg-bg2/60 p-5">
            <div className="text-xs font-bold tracking-wider text-pri uppercase">
              Search engine snippet preview
            </div>
            <div className="text-xs text-ok">
              {(draft.seo.canonicalBaseUrl || "https://engimate.in").replace(/\/$/, "")}/
            </div>
            <div className="font-display text-lg font-bold text-pri">{draft.seo.title}</div>
            <p className="text-sm text-mute">{draft.seo.description}</p>
          </Card>

          <Card className="space-y-4">
            <CardHeader icon="search" tone="brand" title="Search & Open Graph metadata" />
            <Input
              label="SEO page title"
              maxLength={120}
              value={draft.seo.title}
              onChange={(e) =>
                setDraft((d) => ({ ...d, seo: { ...d.seo, title: e.target.value } }))
              }
            />
            <Textarea
              label="Meta description"
              maxLength={320}
              rows={2}
              value={draft.seo.description}
              onChange={(e) =>
                setDraft((d) => ({ ...d, seo: { ...d.seo, description: e.target.value } }))
              }
            />
            <Textarea
              label="Meta keywords (comma-separated)"
              maxLength={400}
              rows={2}
              value={draft.seo.keywords}
              onChange={(e) =>
                setDraft((d) => ({ ...d, seo: { ...d.seo, keywords: e.target.value } }))
              }
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Open Graph title"
                value={draft.seo.ogTitle}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, seo: { ...d.seo, ogTitle: e.target.value } }))
                }
              />
              <Input
                label="Open Graph image path or URL"
                value={draft.seo.ogImage}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, seo: { ...d.seo, ogImage: e.target.value } }))
                }
              />
              <Input
                label="Canonical base URL"
                placeholder="https://engimate.in"
                value={draft.seo.canonicalBaseUrl}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    seo: { ...d.seo, canonicalBaseUrl: e.target.value },
                  }))
                }
              />
              <Select
                label="Search indexing (robots)"
                value={draft.seo.robots}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    seo: {
                      ...d.seo,
                      robots: e.target.value as "index, follow" | "noindex, nofollow",
                    },
                  }))
                }
              >
                <option value="index, follow">Index &amp; follow (Public)</option>
                <option value="noindex, nofollow">Noindex &amp; nofollow (Private)</option>
              </Select>
            </div>
            <Textarea
              label="Open Graph description"
              rows={2}
              value={draft.seo.ogDescription}
              onChange={(e) =>
                setDraft((d) => ({ ...d, seo: { ...d.seo, ogDescription: e.target.value } }))
              }
            />
          </Card>
        </div>
      )}
    </div>
  );
}

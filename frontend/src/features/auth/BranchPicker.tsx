import { useEffect, useId, useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/brand/Icon";
import { cn, Input } from "@/components/ui";
import { BRANCH_FAMILIES, BRANCHES, OTHER } from "@/shared";

const FAMILY_NAMES: Record<(typeof BRANCH_FAMILIES)[number], string> = {
  computing: "Computing",
  "electronics-electrical": "Electronics & Electrical",
  mechanical: "Mechanical family",
  "civil-earth": "Civil & Earth",
  "process-life-sciences": "Process & Life Sciences",
};

const searchText = (text: string) => text.toLowerCase().replace(/&/g, " and ").trim();

export function BranchPicker({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (branch: string) => void;
  error?: string;
}) {
  const { t } = useTranslation();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeCode, setActiveCode] = useState<string>();

  const search = searchText(query);
  const terms = search.split(/[\s/.-]+/).filter(Boolean);
  const results = BRANCHES.filter(({ code, name }) => {
    const label = searchText(name);
    return code.startsWith(search) || terms.every((term) => label.includes(term));
  });
  const options = [...results.map(({ code }) => code), OTHER];
  const otherLabel = t("auth.otherBranch");
  const selectedLabel = value === OTHER ? otherLabel : BRANCHES.find((b) => b.code === value)?.name;
  const activeId = open && activeCode ? `${listId}-${activeCode}` : undefined;

  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView?.({ block: "nearest" });
  }, [activeId]);

  function close() {
    setOpen(false);
    setQuery("");
    setActiveCode(undefined);
  }

  function select(code: string) {
    onChange(code);
    close();
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      const index = options.findIndex((code) => code === activeCode);
      const next = index < 0 && direction < 0 ? options.length - 1 : index + direction;
      setActiveCode(options[Math.max(0, Math.min(next, options.length - 1))]);
      setOpen(true);
    } else if (open && event.key === "Enter") {
      event.preventDefault();
      const exactMatch = results.find((b) => b.code === search || searchText(b.name) === search);
      const code =
        activeCode ?? exactMatch?.code ?? (results.length === 1 ? results[0]?.code : undefined);
      if (code) select(code);
    } else if (open && event.key === "Escape") {
      event.preventDefault();
      close();
    }
  }

  function renderOption(code: string, label: string) {
    return (
      <div
        key={code}
        id={`${listId}-${code}`}
        role="option"
        aria-selected={code === value}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => select(code)}
        className={cn(
          "flex min-h-10 cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm leading-snug text-ink hover:bg-soft",
          code === value && "font-semibold text-pri",
          code === activeCode && "bg-soft outline-1 -outline-offset-1 outline-pri/50",
        )}
      >
        {label}
        {code === value && <Icon name="check" size={16} className="shrink-0" />}
      </div>
    );
  }

  return (
    <div className="relative">
      <Input
        label={t("auth.branch")}
        icon="search"
        placeholder={t("auth.searchBranch")}
        autoComplete="off"
        spellCheck={false}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={activeId}
        aria-required="true"
        value={open ? query : (selectedLabel ?? "")}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={close}
        onChange={(event) => {
          setQuery(event.target.value);
          setActiveCode(undefined);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
        error={error}
      />
      {open && (
        <div className="absolute inset-x-0 top-full z-20 mt-1.5 rounded-xl border border-line bg-card p-1.5 shadow-lg">
          <p role="status" className={results.length ? "sr-only" : "px-2.5 py-2 text-sm text-mute"}>
            {results.length === 0 && t("auth.noBranchesFound")}
          </p>
          <div
            id={listId}
            role="listbox"
            aria-label={t("auth.branch")}
            className="max-h-60 overflow-y-auto overscroll-contain"
          >
            {BRANCH_FAMILIES.map((family) => {
              const branches = results.filter((branch) => branch.family === family);
              if (!branches.length) return null;
              return (
                <div key={family} role="group" aria-label={FAMILY_NAMES[family]}>
                  <p
                    aria-hidden="true"
                    className="px-2.5 pt-2 pb-1 text-xs font-semibold text-mute"
                  >
                    {FAMILY_NAMES[family]}
                  </p>
                  {branches.map(({ code, name }) => renderOption(code, name))}
                </div>
              );
            })}
            {renderOption(OTHER, otherLabel)}
          </div>
        </div>
      )}
    </div>
  );
}

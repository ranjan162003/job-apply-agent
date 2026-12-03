import {
  AlignLeft,
  Check,
  Copy,
  Loader2,
  Wand2,
  Calendar,
  CheckSquare,
  ChevronDown,
  CircleDot,
  Hash,
  Link,
  ListChecks,
  Mail,
  Paperclip,
  Phone,
  Search,
  Type,
  type LucideIcon,
} from "lucide-react";

import { useState } from "react";

import type { FieldKind } from "../../shared/fields";
import type { RowStatus } from "../autofill";
import { KIND_LABELS, type FieldSection, type ListedField } from "../fieldGroups";

const KIND_ICONS: Record<FieldKind, LucideIcon> = {
  text: Type,
  email: Mail,
  tel: Phone,
  url: Link,
  number: Hash,
  date: Calendar,
  textarea: AlignLeft,
  select: ChevronDown,
  "custom-select": ChevronDown,
  combobox: Search,
  radio: CircleDot,
  checkbox: CheckSquare,
  "checkbox-group": ListChecks,
  file: Paperclip,
};

const GUESSED_SOURCES = new Set(["nearby", "name", "placeholder"]);

interface FieldListProps {
  sections: FieldSection[];
  /** `${frameId}-${fieldId}` of the field shown on the page. */
  activeKey: string | null;
  onSelect: (field: ListedField) => void;
  /** After "Fill from profile": what happened to each field. */
  rowStatus?: Map<string, RowStatus>;
  /** Your answer for each field (key `${frameId}-${fieldId}`), shown as a copy button. */
  answers?: Map<string, string>;
  /** Keys of fields the row's Fill button can fill on its own. */
  fillable?: Set<string>;
  /** Key of the field being filled right now. */
  fillingKey?: string | null;
  onFillOne?: (field: ListedField) => void;
}

function optionsPreview(options: string[]): string {
  const shown = options.slice(0, 4).join(" · ");
  return options.length > 4 ? `${shown} · +${options.length - 4} more` : shown;
}

/** Copy icon on the right of a row: copies the answer and jumps to the field, so you only paste. */
function CopyButton({ value, label, onCopied }: { value: string; label: string; onCopied: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={`row-action${copied ? " row-action--done" : ""}`}
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        onCopied();
        window.setTimeout(() => setCopied(false), 1500);
      }}
      title={`Copy “${value.length > 60 ? `${value.slice(0, 60)}…` : value}”`}
      aria-label={`Copy your answer for ${label || "this field"}`}
    >
      {copied ? <Check size={14} /> : <Copy size={14} />}
    </button>
  );
}

function StatusLine({ status, answerShown }: { status: RowStatus; answerShown: boolean }) {
  if (status.kind === "filled") return <span className="field-row__status field-row__status--filled">✓ {status.value}</span>;
  if (status.kind === "kept") return <span className="field-row__status">Kept what was already there</span>;
  return (
    <span className={`field-row__status${status.kind === "needs-you" ? " field-row__status--needs-you" : ""}`}>
      {status.kind === "needs-you" ? "Needs you: " : ""}
      {status.reason}
      {status.kind === "needs-you" && status.copyValue && !answerShown && !status.reason.includes(status.copyValue) && <strong className="field-row__answer"> {status.copyValue}</strong>}
    </span>
  );
}

export function FieldList({ sections, activeKey, onSelect, rowStatus, answers, fillable, fillingKey, onFillOne }: FieldListProps) {
  return (
    <div className="field-list">
      {sections.map((section, index) => (
        <section key={`${section.title}-${index}`} className="field-list__section" aria-label={section.title}>
          <h3 className="field-list__section-title">{section.title}</h3>
          <ul>
            {section.fields.map((field) => {
              const Icon = KIND_ICONS[field.kind];
              const status = rowStatus?.get(`${field.frameId}-${field.id}`);
              const key = `${field.frameId}-${field.id}`;
              const answer = answers?.get(key);
              const canFill = Boolean(onFillOne && fillable?.has(key));
              const actions = (answer ? 1 : 0) + (canFill ? 1 : 0);
              // Your answer sits under the field; once filled, the ✓ line already shows it.
              const showAnswer = Boolean(answer) && status?.kind !== "filled";
              return (
                <li key={key} className={actions ? `has-actions has-actions--${actions}` : undefined}>
                  <button
                    type="button"
                    className={`field-row${activeKey === `${field.frameId}-${field.id}` ? " field-row--active" : ""}`}
                    onClick={() => onSelect(field)}
                    title="Show this field on the page"
                  >
                    <span className="field-row__icon" aria-hidden="true">
                      <Icon size={15} />
                    </span>
                    <span className="field-row__body">
                      <span className="field-row__label">
                        {field.label || <em className="muted">No label found</em>}
                        {field.required && (
                          <span className="field-row__required" aria-label="required">
                            *
                          </span>
                        )}
                      </span>
                      <span className="field-row__meta">
                        {KIND_LABELS[field.kind]}
                        {field.options.length > 0 && ` · ${optionsPreview(field.options)}`}
                        {field.maxLength && ` · max ${field.maxLength} chars`}
                      </span>
                      {showAnswer && (
                        <span className="field-row__value" title={answer}>
                          {answer}
                        </span>
                      )}
                      {status && <StatusLine status={status} answerShown={showAnswer} />}
                    </span>
                    <span className="field-row__tags">
                      {field.hasValue && <span className="tag tag--good">filled</span>}
                      {GUESSED_SOURCES.has(field.labelSource) && (
                        <span className="tag" title={`Label read from the field's ${field.labelSource === "nearby" ? "nearby text" : field.labelSource}`}>
                          guessed
                        </span>
                      )}
                    </span>
                  </button>
                  {actions > 0 && (
                    <span className="row-actions">
                      {canFill && (
                        <button
                          type="button"
                          className="row-action"
                          onClick={() => onFillOne!(field)}
                          disabled={Boolean(fillingKey)}
                          title={field.kind === "file" ? "Attach your resume to this field" : "Fill just this field (replaces what's in it)"}
                          aria-label={`Fill ${field.label || "this field"}`}
                        >
                          {fillingKey === key ? <Loader2 size={14} className="spin" /> : <Wand2 size={14} />}
                        </button>
                      )}
                      {answer && <CopyButton value={answer} label={field.label} onCopied={() => onSelect(field)} />}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

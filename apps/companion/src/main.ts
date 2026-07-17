import type {
  CompanionLocale,
  CompanionManualCondition,
} from "@summonstats/companion-core";

import { companionCopy, intentLabel } from "./copy";
import { buildReviewFixture } from "./review-fixture";
import { resolveCompanionReviewMode } from "./runtime";
import "@summonstats/ui/styles.css";
import "./styles.css";

const configuredReviewMode: unknown = import.meta.env
  .VITE_COMPANION_REVIEW_MODE;
resolveCompanionReviewMode(
  typeof configuredReviewMode === "string" ? configuredReviewMode : undefined,
);

const conditionChoices = ["even", "ahead", "behind", "recall_window"] as const;
let locale: CompanionLocale = "en";
const selected = new Set<CompanionManualCondition>(["recall_window"]);

function element(id: string): HTMLElement {
  const value = document.getElementById(id);
  if (!value) throw new Error(`missing_review_element:${id}`);
  return value;
}

function setText(id: string, value: string): void {
  element(id).textContent = value;
}

function render(): void {
  const text = companionCopy(locale);
  document.documentElement.lang = locale;
  setText("title", text.title);
  setText("locale-label", text.locale);
  setText("review-title", text.reviewTitle);
  setText("review-copy", text.review);
  setText("state-eyebrow", text.stateEyebrow);
  setText("state-title", text.stateTitle);
  setText("status-pill", text.fixture);
  setText("health-label", text.health);
  setText("gold-label", text.gold);
  setText("level-label", text.level);
  setText("time-label", text.time);
  setText("conditions-legend", text.conditions);
  setText("options-eyebrow", text.optionsEyebrow);
  setText("options-title", text.optionsTitle);
  setText("footer-copy", text.footer);

  const { snapshot, options } = buildReviewFixture([...selected]);
  setText(
    "health",
    `${String(Math.round(snapshot.self.currentHealth))} / ${String(Math.round(snapshot.self.maxHealth))}`,
  );
  setText("gold", Math.round(snapshot.self.currentGold).toString());
  setText("level", snapshot.self.level.toString());
  setText(
    "time",
    `${String(Math.floor(snapshot.game.gameTimeSeconds / 60))}:${String(
      Math.floor(snapshot.game.gameTimeSeconds % 60),
    ).padStart(2, "0")}`,
  );

  const conditionRoot = element("conditions");
  conditionRoot.replaceChildren();
  for (const condition of conditionChoices) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = selected.has(condition)
      ? "condition active"
      : "condition";
    button.textContent = text.conditionsMap[condition];
    button.setAttribute("aria-pressed", selected.has(condition).toString());
    button.addEventListener("click", () => {
      if (
        condition === "even" ||
        condition === "ahead" ||
        condition === "behind"
      ) {
        selected.delete("even");
        selected.delete("ahead");
        selected.delete("behind");
      }
      if (selected.has(condition)) selected.delete(condition);
      else selected.add(condition);
      render();
    });
    conditionRoot.append(button);
  }

  const optionRoot = element("options") as HTMLOListElement;
  optionRoot.replaceChildren();
  for (const option of options) {
    const item = document.createElement("li");
    item.className = `option option-${option.intent}`;
    const heading = document.createElement("strong");
    heading.textContent = `${intentLabel(locale, option.intent)} · ${text.titleKeys[option.titleKey as keyof typeof text.titleKeys]}`;
    const detail = document.createElement("p");
    detail.textContent = text.limitation;
    item.append(heading, detail);
    optionRoot.append(item);
  }
  setText("option-count", `${String(options.length)}/3`);
  setText("empty-options", options.length === 0 ? text.empty : "");
}

(element("locale") as HTMLSelectElement).addEventListener("change", (event) => {
  locale =
    (event.currentTarget as HTMLSelectElement).value === "tr" ? "tr" : "en";
  render();
});

render();

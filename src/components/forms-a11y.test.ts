// @vitest-environment jsdom
/**
 * Accessibility check for the driving form parts: the shared day and select fields and the payment form, rendered the
 * way their pages render them, in all three languages, through axe-core's WCAG
 * 2.1 A/AA rules (labels, names, ids, roles). Colour contrast is checked on
 * the tokens by src/lib/galmee/contrast.test.ts.
 */
import { createElement, type FC, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import am from "../../messages/am.json";
import en from "../../messages/en.json";
import om from "../../messages/om.json";
import { axeViolations } from "@/lib/galmee/a11y-check";
import { DateField, SelectField } from "./driving/fields";
import { PayForm } from "./driving/pay-form";

// Forms post to server actions and use the app router; the check only renders them.

vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {}, refresh() {}, replace() {} }), usePathname: () => "/" }));

const MESSAGES = { en, am, om } as const;
const LANGS = ["en", "am", "om"] as const;
const Intl = NextIntlClientProvider as unknown as FC<{ locale: string; messages: object; timeZone: string; children?: ReactNode }>;

/** A component's props, so children can go in as createElement's third argument. */
type Props<C extends (p: never) => unknown> = Parameters<C>[0];

const amountField = () =>
  createElement("div", null, createElement("label", { htmlFor: "amount" }, "Amount"), createElement("input", { id: "amount", name: "amount", inputMode: "decimal" }));

const cases: [string, () => ReactElement][] = [
  ["DateField", () => createElement(DateField, { name: "day", label: "Day", defaultValue: "2026-12-21" })],
  ["SelectField", () => createElement(SelectField, { name: "kind", label: "Kind", options: [{ value: "a", label: "A" }, { value: "b", label: "B" }] })],
  ["PayForm", () => createElement(PayForm, { enrollment: "e1", submitLabel: "Record payment" } as Props<typeof PayForm>, amountField())],
];

const render = (el: ReactElement, lang: (typeof LANGS)[number]) =>
  renderToStaticMarkup(createElement(Intl, { locale: lang, messages: MESSAGES[lang], timeZone: "Africa/Addis_Ababa" }, el));

describe("driving forms pass axe (WCAG 2.1 A/AA, contrast checked on the tokens)", () => {
  for (const [name, el] of cases) {
    it(name, async () => {
      for (const lang of LANGS) {
        const html = render(el(), lang);
        expect(html, `${name} (${lang}) renders a field`).toMatch(/<(input|select|textarea)\b/);
        expect(await axeViolations(html, lang), `${name} (${lang})`).toEqual([]);
      }
    });
  }
});

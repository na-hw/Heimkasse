import i18next, { type FormatterModule } from "i18next";
import { initReactI18next } from "react-i18next";
import { usePreferences } from "@/lib/preferences/store";
import { DEFAULT_LANGUAGE, type Language } from "./config";
import { formatNumber } from "./format";
import { resources } from "./resources";

/** Numbers in texts ("{{count}} …") use the digits and grouping of the user's locale. */
const numberFormatter: FormatterModule = {
  type: "formatter",
  init: () => undefined,
  add: () => undefined,
  addCached: () => undefined,
  format: (value: unknown, _format, language) => {
    if (typeof value !== "number") return value as string;
    const { digitStyle, calendar, currency } = usePreferences.getState();
    return formatNumber(value, {
      language: (language ?? DEFAULT_LANGUAGE) as Language,
      digits: digitStyle,
      calendar,
      currency,
    });
  },
};

/**
 * Single i18next instance. Resources are bundled and initialization is
 * synchronous, so switching languages is instant and works offline.
 */
export const i18n = i18next.createInstance();

void i18n
  .use(numberFormatter)
  .use(initReactI18next)
  .init({
    resources,
    lng: DEFAULT_LANGUAGE,
    fallbackLng: "de",
    defaultNS: "translation",
    interpolation: { escapeValue: false, alwaysFormat: true },
    returnNull: false,
    initAsync: false,
  });

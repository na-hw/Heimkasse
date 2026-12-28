import { afterEach, describe, expect, it } from "vitest";
import { usePreferences } from "@/lib/preferences/store";
import { DEFAULT_PREFERENCES } from "@/lib/preferences/types";
import { i18n } from "./i18n";

describe("numbers in translated texts", () => {
  afterEach(() => usePreferences.getState().setAll(DEFAULT_PREFERENCES));

  const count = (lng: string) => i18n.t("transactions.count", { lng, count: 1234 });

  it("uses German grouping", () => {
    expect(count("de")).toBe("1.234 Buchungen");
  });

  it("follows the digit preference in Persian", () => {
    usePreferences.getState().set("digitStyle", "persian");
    expect(count("fa")).toBe("۱٬۲۳۴ تراکنش");
    usePreferences.getState().set("digitStyle", "latin");
    expect(count("fa")).toMatch(/^1.234 تراکنش$/);
  });
});

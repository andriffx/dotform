import assert from "node:assert/strict";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { restoreThemeScript, toggleTheme } from "../app/theme.ts";

test("keeps the selected theme on reload even when the system prefers dark", () => {
  const saved = new Map();
  const localStorage = {
    getItem: (key) => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value),
  };
  const dataset = {};
  const document = { documentElement: { dataset } };
  globalThis.document = document;
  globalThis.window = { localStorage, matchMedia: () => ({ matches: true }) };

  try {
    runInNewContext(restoreThemeScript, { document, localStorage });
    assert.equal(dataset.theme, undefined);

    for (const theme of ["light", "dark"]) {
      toggleTheme();
      assert.equal(dataset.theme, theme);
      delete dataset.theme;
      runInNewContext(restoreThemeScript, { document, localStorage });
      assert.equal(dataset.theme, theme);
    }
  } finally {
    delete globalThis.document;
    delete globalThis.window;
  }
});

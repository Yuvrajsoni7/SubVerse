import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

for (const page of ["index.html", "workspace.html"]) {
  test(`${page} references existing local assets`, async () => {
    const html = await readFile(resolve(root, page), "utf8");
    const refs = [...html.matchAll(/\b(?:src|href)="([^"]+)"/g)].map((match) => match[1]);
    for (const ref of refs) {
      if (/^(?:https?:|data:|#|mailto:)/i.test(ref)) continue;
      const path = ref.split(/[?#]/)[0];
      if (path) await access(resolve(root, path));
    }
    assert.ok(refs.length > 0);
  });
}

import assert from "node:assert/strict";
import test from "node:test";
import { patientInitial, patientPhotoUrl } from "../src/lib/pedir/patientPhoto.ts";

test("solo acepta fotos con dirección https válida", () => {
  assert.equal(patientPhotoUrl("https://lh3.googleusercontent.com/a/x=s96-c"), "https://lh3.googleusercontent.com/a/x=s96-c");
  for (const value of [undefined, null, "", "no-es-url", "http://x.test/a.png", "javascript:alert(1)", "data:image/png;base64,AA", 5]) {
    assert.equal(patientPhotoUrl(value), undefined);
  }
});

test("usa la primera letra del nombre en mayúscula", () => {
  assert.equal(patientInitial("  martina"), "M");
  assert.equal(patientInitial("ángeles"), "Á");
  assert.equal(patientInitial(" "), "");
});

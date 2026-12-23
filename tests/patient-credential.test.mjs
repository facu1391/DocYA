import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

// El módulo importa sesión y red; se prueban solo sus funciones puras.
const source = (await readFile(new URL("../src/lib/pedir/patientCredential.ts", import.meta.url), "utf8")).replace(/^import .*$/m, "const patientFetch = undefined;");
const { stripTypeScriptTypes } = await import("node:module");
const { formatPatientNumber, parsePatientCredential } = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(source)));

test("conserva los ceros a la izquierda del número", () => {
  const data = parsePatientCredential({ full_name: " Ana Pérez ", patient_number: "000427", registered_year: 2024 });
  assert.deepEqual(data, { fullName: "Ana Pérez", patientNumber: "000427", registeredYear: 2024 });
  assert.equal(formatPatientNumber(data.patientNumber), "DY-000427");
});

test("no inventa datos cuando faltan", () => {
  assert.throws(() => parsePatientCredential({ full_name: "Ana" }));
  assert.throws(() => parsePatientCredential({ patient_number: "000427" }));
  assert.throws(() => parsePatientCredential(null));
  assert.equal(parsePatientCredential({ full_name: "Ana", patient_number: "000427" }).registeredYear, null);
});

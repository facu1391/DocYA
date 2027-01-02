import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const { stripTypeScriptTypes } = await import("node:module");
const source = (await readFile(new URL("../src/lib/pedir/patientStudies.ts", import.meta.url), "utf8"))
  .replace(/^import .*$/m, "const patientFetch = (...args) => globalThis.fakeFetch(...args);")
  .replace("process.env.NEXT_PUBLIC_API_BASE!", '"https://api.test"');
const { studyTitle, getPatientStudies, uploadPatientStudy, deletePatientStudy, prepareStudyFile } = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(source)));

test("el PDF conserva su nombre y la foto recibe un número", () => {
  assert.equal(studyTitle("Análisis de sangre.PDF", "application/pdf", 1, "Foto"), "Análisis de sangre");
  assert.equal(studyTitle(".pdf", "application/pdf", 1, "Foto"), "PDF");
  assert.equal(studyTitle("IMG_0042.jpg", "image/jpeg", 3, "Foto"), "Foto 3");
});

test("no se ofrece cuando el servidor la tiene apagada", async () => {
  globalThis.fakeFetch = async () => new Response("{}", { status: 404 });
  assert.equal(await getPatientStudies("7", "t"), null);
});

test("envía permiso, sesión y título apto para encabezados", async () => {
  let call;
  globalThis.fakeFetch = async (url, init) => { call = { url, init }; return new Response("{}"); };
  await uploadPatientStudy("7", "tok", { id: "abc", title: "Análisis", file: new Blob(["x"]), consent: "estudios-v1" }, "falló");
  assert.equal(call.url, "https://api.test/paciente/consultas/7/estudios/abc");
  assert.equal(call.init.method, "PUT");
  assert.equal(call.init.headers["X-Titulo"], "An%C3%A1lisis");
  assert.equal(call.init.headers["X-Consentimiento"], "estudios-v1");
  assert.equal(call.init.headers.Authorization, "Bearer tok");
});

test("muestra el motivo del servidor y tolera que ya no exista al quitar", async () => {
  globalThis.fakeFetch = async () => Response.json({ detail: "El PDF tiene contraseña" }, { status: 415 });
  await assert.rejects(uploadPatientStudy("7", "t", { id: "a", title: "a", file: new Blob(), consent: "c" }, "falló"), /contraseña/);
  globalThis.fakeFetch = async () => new Response("<html>", { status: 502 });
  await assert.rejects(uploadPatientStudy("7", "t", { id: "a", title: "a", file: new Blob(), consent: "c" }, "falló"), /falló/);
  globalThis.fakeFetch = async () => new Response("{}", { status: 404 });
  await deletePatientStudy("a", "t", "falló");
});

test("deja intactos los archivos que el servidor ya acepta", async () => {
  const file = new File(["%PDF-"], "a.pdf", { type: "application/pdf" });
  assert.equal(await prepareStudyFile(file, 100), file);
});

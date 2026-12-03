import test from "node:test";
import assert from "node:assert/strict";
import { composeLead, validPhone } from "./contact.mjs";

test("valida un número mexicano de diez dígitos o un número internacional", () => {
  for (const input of ["228 000 0000", "+52 (228) 000-0000", " +1 212.000.0000 "]) assert.ok(validPhone(input));
  for (const input of ["", "1234", "x2280000000", "1234567890123456"]) assert.equal(validPhone(input), false);
});

test("prepara una cotización codificada sin alterar caracteres", () => {
  const data = { name: " Ana Pérez ", phone: "228 000 0000", email: "ana@example.com", package: "Negocio", message: " Menú de café & pan. " };
  const { text, url } = composeLead(data);
  const next = new URL(url);
  assert.equal(next.origin + next.pathname, "https://wa.me/522282159353");
  assert.equal(next.searchParams.get("text"), text);
  assert.match(text, /Nombre: Ana Pérez\nWhatsApp: 228 000 0000\nCorreo: ana@example.com\nMe interesa: Negocio/);
  assert.match(text, /Sobre mi negocio: Menú de café & pan\./);
  assert.doesNotMatch(composeLead({ ...data, message: " " }).text, /Sobre mi negocio/);
});

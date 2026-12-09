import assert from "node:assert/strict";
import test from "node:test";
import { encodeContent } from "../app/qr-content.ts";

test("validates URLs and preserves text and password whitespace", () => {
  assert.equal(encodeContent("url", { url: "example.com/a" }), "https://example.com/a");
  assert.equal(encodeContent("url", { url: "javascript:alert(1)" }), "");
  assert.equal(encodeContent("text", { text: "你好 🌿" }), "你好 🌿");
  assert.equal(encodeContent("password", { password: " a b " }), " a b ");
});

test("escapes Wi-Fi delimiters and vCard line breaks", () => {
  assert.equal(encodeContent("wifi", { ssid: "a;b", security: "WPA", password: "x:y" }), "WIFI:T:WPA;S:a\\;b;P:x\\:y;;");
  assert.equal(encodeContent("wifi", { ssid: "Open", security: "nopass", password: "secret" }), "WIFI:T:nopass;S:Open;;");
  assert.match(encodeContent("vcard", { name: "Ada\nLovelace" }), /FN:Ada\\nLovelace/);
});

test("validates geographic bounds and encodes message payloads", () => {
  assert.equal(encodeContent("location", { latitude: "90.1", longitude: "0" }), "");
  assert.equal(encodeContent("location", { latitude: "0", longitude: "0" }), "geo:0,0");
  assert.equal(encodeContent("location", { latitude: "+000.0000001", longitude: "-.5" }), "geo:0.0000001,-0.5");
  assert.equal(encodeContent("whatsapp", { phone: "+62 812-3456", message: "Hi & bye" }), "https://wa.me/628123456?text=Hi%20%26%20bye");
  assert.equal(encodeContent("email", { email: "a+b@example.com", subject: "A & B" }), "mailto:a%2Bb@example.com?subject=A%20%26%20B");
});

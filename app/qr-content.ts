export type ContentType = "url" | "wifi" | "text" | "password" | "vcard" | "email" | "phone" | "sms" | "whatsapp" | "location";
export type Fields = Record<string, string>;

const wifiEscape = (value: string) => value.replace(/[\\;,:"]/g, "\\$&");
const cardEscape = (value: string) => value.replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/[;,]/g, "\\$&");
const normalizeDecimal = (value: string) => value
  .replace(/^\+/, "").replace(/^(-?)0+(?=\d)/, "$1").replace(/^(-?)\./, (_match, sign: string) => `${sign}0.`).replace(/\.$/, "");
const param = (value: string) => encodeURIComponent(value.toWellFormed());

export function encodeContent(type: ContentType, fields: Fields): string {
  const read = (key: string) => fields[key] ?? "";
  const phone = read("phone").replace(/[\s().-]/g, "");
  const validPhone = /^\+?\d{3,15}$/.test(phone);
  const mail = read("email").trim();
  const message = read("message");
  switch (type) {
    case "url": {
      const value = read("url").trim();
      if (!value || /\s/.test(value)) return "";
      try {
        const url = new URL(/^[a-z][\w+.-]*:\/\//i.test(value) ? value : `https://${value}`);
        return ["http:", "https:"].includes(url.protocol) ? url.href : "";
      } catch {
        return "";
      }
    }
    case "wifi": {
      const ssid = read("ssid");
      const security = read("security") || "WPA";
      if (!ssid || (security !== "nopass" && !read("password"))) return "";
      const password = security === "nopass" ? "" : `P:${wifiEscape(read("password"))};`;
      const hidden = read("hidden") === "true" ? "H:true;" : "";
      return `WIFI:T:${security};S:${wifiEscape(ssid)};${password}${hidden};`;
    }
    case "text":
    case "password":
      return read(type);
    case "vcard": {
      const name = read("name").trim();
      if (!name) return "";
      const items = [["FN", name], ["ORG", read("company")], ["TEL", read("phone")], ["EMAIL", mail]];
      return ["BEGIN:VCARD", "VERSION:3.0", `N:${cardEscape(name)};;;;`, ...items.filter(([, value]) => value).map(([key, value]) => `${key}:${cardEscape(value)}`), "END:VCARD"].join("\r\n");
    }
    case "email": {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return "";
      const [local, domain] = mail.split("@");
      const parts = [["subject", read("subject")], ["body", message]]
        .filter(([, value]) => value).map(([key, value]) => `${key}=${param(value)}`);
      return `mailto:${param(local)}@${param(domain)}${parts.length ? `?${parts.join("&")}` : ""}`;
    }
    case "phone":
      return validPhone ? `tel:${phone}` : "";
    case "sms":
      return validPhone ? `sms:${phone}${message ? `?body=${param(message)}` : ""}` : "";
    case "whatsapp":
      return /^[1-9]\d{5,14}$/.test(phone.replace(/^\+/, "")) ? `https://wa.me/${phone.replace(/^\+/, "")}${message ? `?text=${param(message)}` : ""}` : "";
    case "location": {
      const lat = read("latitude").trim();
      const lon = read("longitude").trim();
      const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;
      return decimal.test(lat) && decimal.test(lon) && Math.abs(+lat) <= 90 && Math.abs(+lon) <= 180 ? `geo:${normalizeDecimal(lat)},${normalizeDecimal(lon)}` : "";
    }
  }
}

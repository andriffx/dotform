import {
  ContactRound, KeyRound, Link2, Mail, MapPin, MessageCircle, MessageSquare, Phone, Type, Wifi,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { ContentType, Fields } from "./qr-content";

const contentTypes = [
  ["url", "URL", Link2], ["wifi", "WiFi", Wifi], ["text", "Text", Type],
  ["password", "Password", KeyRound], ["vcard", "vCard", ContactRound],
  ["email", "Email", Mail], ["phone", "Phone", Phone], ["sms", "SMS", MessageSquare],
  ["whatsapp", "WhatsApp", MessageCircle], ["location", "Location", MapPin],
] as const;

type Field = { key: string; label: string; placeholder: string; type?: string };
const phone = { key: "phone", label: "Phone number", placeholder: "+1 555 010 2020", type: "tel" };
const message = { key: "message", label: "Message", placeholder: "Write a message", type: "textarea" };
const password = { key: "password", label: "Password", placeholder: "Enter a password", type: "password" };

const fieldsByType: Record<ContentType, Field[]> = {
  url: [{ key: "url", label: "Website URL", placeholder: "https://example.com", type: "url" }],
  wifi: [{ key: "ssid", label: "Network name (SSID)", placeholder: "Enter your network name" }, password],
  text: [{ key: "text", label: "Plain text", placeholder: "Type or paste your text", type: "textarea" }],
  password: [password],
  vcard: [
    { key: "name", label: "Full name", placeholder: "Ada Lovelace" },
    { key: "company", label: "Company (optional)", placeholder: "Company name" },
    { ...phone, label: "Phone number (optional)" },
    { key: "email", label: "Email (optional)", placeholder: "hello@example.com", type: "email" },
  ],
  email: [
    { key: "email", label: "Email address", placeholder: "hello@example.com", type: "email" },
    { key: "subject", label: "Subject (optional)", placeholder: "Email subject" },
    { ...message, label: "Message (optional)" },
  ],
  phone: [phone],
  sms: [phone, { ...message, label: "Message (optional)" }],
  whatsapp: [{ ...phone, label: "Phone number with country code" }, { ...message, label: "Message (optional)" }],
  location: [
    { key: "latitude", label: "Latitude", placeholder: "-8.65", type: "decimal" },
    { key: "longitude", label: "Longitude", placeholder: "115.22", type: "decimal" },
  ],
};

type ContentEditorProps = {
  type: ContentType;
  fields: Fields;
  setType: (type: ContentType) => void;
  update: (key: string, value: string) => void;
};

export function ContentEditor({ type, fields, setType, update }: ContentEditorProps) {
  const fieldsToShow = fieldsByType[type].filter(({ key }) => type !== "wifi" || key !== "password" || fields.security !== "nopass");
  return (
    <>
      <div className="type-grid" role="group" aria-label="QR content type">
        {contentTypes.map(([value, label, Icon]) => (
          <Button key={value} variant="outline" className="type-button" aria-pressed={type === value} onClick={() => setType(value)}>
            <Icon size={17} strokeWidth={1.65} aria-hidden />
            {label}
          </Button>
        ))}
      </div>
      <div className={type === "vcard" || type === "location" ? "content-fields two-cols" : "content-fields"} key={type}>
        {fieldsToShow.map(({ key, label, placeholder, type: inputType }) => (
          <label className="field-label" key={key}>
            {label}
            {inputType === "textarea"
              ? <textarea className="field" value={fields[key] ?? ""} placeholder={placeholder} onChange={(event) => update(key, event.target.value)} autoComplete="off" spellCheck={false} rows={3} />
              : <span className={type === "url" ? "input-icon" : "contents"}>
                {type === "url" && <Link2 size={16} aria-hidden />}
                <Input
                  type={inputType === "decimal" ? "text" : inputType ?? "text"} placeholder={placeholder} value={fields[key] ?? ""}
                  inputMode={inputType === "decimal" ? "decimal" : undefined}
                  onChange={(event) => update(key, event.target.value)} autoComplete={inputType === "password" ? "new-password" : "off"} spellCheck={false}
                />
              </span>}
          </label>
        ))}
        {type === "wifi" && (
          <div className="two-cols">
            <div className="field-label">
              <label htmlFor="wifi-security">Security</label>
              <Select id="wifi-security" value={fields.security || "WPA"} onValueChange={(value) => update("security", value)}
                options={[["WPA", "WPA / WPA2 / WPA3"], ["WEP", "WEP"], ["nopass", "Open network"]]} />
            </div>
            <label className="check-label self-end min-h-11"><input type="checkbox" checked={fields.hidden === "true"} onChange={(event) => update("hidden", String(event.target.checked))} /> Hidden network</label>
          </div>
        )}
        {type === "url" && <p className="field-hint">The destination people will see when they scan.</p>}
        {type === "password" && <p className="field-hint">Anyone who scans this code can read the password.</p>}
      </div>
    </>
  );
}

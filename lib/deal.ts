import type {
  Deal,
  DealCartItem,
  DealContact,
  PipelineBoard,
} from "@/types/pipeline";

// Deals come from several places (the deal form, CSV imports, website
// checkouts) and each sends a different shape: fields go missing, numbers
// arrive as strings, company may be an object, a string or null, and
// custom_fields may be a JSON string. Everything is coerced here, once, so the
// UI can trust the Deal type.

type Raw = Record<string, unknown>;

const isObject = (v: unknown): v is Raw =>
  !!v && typeof v === "object" && !Array.isArray(v);

const text = (v: unknown): string | undefined => {
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  if (typeof v !== "string") return undefined;
  const t = v.trim();
  return t ? t : undefined;
};

// 5000000, "5000000", "₦5,000,000" -> 5000000; anything else -> 0
const toNumber = (v: unknown): number => {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  if (typeof v === "string") {
    const n = Number(v.replace(/[^\d.-]/g, ""));
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
};

const parseJson = (v: unknown): unknown => {
  if (typeof v !== "string") return v;
  try {
    return JSON.parse(v);
  } catch {
    return v;
  }
};

const toCustomFields = (v: unknown): Record<string, unknown> => {
  const parsed = parseJson(v);
  return isObject(parsed) ? parsed : {};
};

const toCompany = (v: unknown, fields: Raw): Deal["company"] => {
  if (isObject(v)) {
    const name = text(v.name);
    const id = text(v.id) ?? text(v._id);
    return name || id ? { id, name: name ?? "" } : null;
  }
  const name = text(v) ?? text(fields.company) ?? text(fields.company_name);
  return name ? { name } : null;
};

const toContact = (v: unknown): DealContact | null => {
  if (!isObject(v)) return null;
  const id = text(v.id) ?? text(v._id);
  const first_name = text(v.first_name);
  const last_name = text(v.last_name);
  const email = text(v.email);
  const phone = text(v.phone);
  const name =
    [first_name, last_name].filter(Boolean).join(" ") ||
    text(v.full_name) ||
    text(v.name) ||
    email ||
    phone;
  if (!id && !name) return null;
  return {
    id: id ?? "",
    name: name ?? "Unnamed contact",
    first_name,
    last_name,
    email,
    phone,
  };
};

// A value that may be a string, a list of strings, or a list of objects like
// { email: "..." } / { value: "..." }
const toList = (v: unknown, objectKey: string): string[] => {
  const items = Array.isArray(v) ? v : [v];
  return items
    .map((item) =>
      isObject(item) ? (text(item[objectKey]) ?? text(item.value)) : text(item),
    )
    .filter((s): s is string => !!s);
};

const EMAIL_KEYS = ["email", "emails", "email_address"];
const PHONE_KEYS = ["phone", "phones", "phone_number", "mobile"];

const unique = (list: string[]) =>
  Array.from(new Map(list.map((s) => [s.toLowerCase(), s])).values());

// Looks on the deal first, then in custom_fields. Returns the custom_fields
// keys it used so the detail view doesn't show them twice.
const collectContact = (
  raw: Raw,
  fields: Raw,
  keys: string[],
  objectKey: string,
) => {
  const fromDeal = keys.flatMap((k) => toList(raw[k], objectKey));
  const usedKeys: string[] = [];
  const fromFields = keys.flatMap((k) => {
    const list = toList(fields[k], objectKey);
    if (list.length) usedKeys.push(k);
    return list;
  });
  return { values: unique([...fromDeal, ...fromFields]), usedKeys };
};

export const parseCartItems = (v: unknown): DealCartItem[] => {
  const parsed = parseJson(v);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(isObject).map((item) => ({
    category: text(item.category),
    mediaId: text(item.mediaId) ?? text(item.id),
    mediaName: text(item.mediaName) ?? text(item.name),
    group: text(item.group),
    option: text(item.option),
    unitPrice: toNumber(item.unitPrice ?? item.price),
    currency: text(item.currency),
    quantity: Math.max(1, toNumber(item.quantity) || 1),
  }));
};

export const normalizeDeal = (input: unknown): Deal => {
  const raw: Raw = isObject(input) ? input : {};
  const fields = toCustomFields(raw.custom_fields);
  const contact = toContact(raw.contact);
  const emails = collectContact(raw, fields, EMAIL_KEYS, "email");
  const phones = collectContact(raw, fields, PHONE_KEYS, "phone");
  // The linked contact's details come first
  if (contact?.email) emails.values = unique([contact.email, ...emails.values]);
  if (contact?.phone) phones.values = unique([contact.phone, ...phones.values]);

  return {
    id: text(raw.id) ?? text(raw._id) ?? "",
    title:
      text(raw.title) ??
      text(raw.name) ??
      text(fields.name) ??
      emails.values[0] ??
      "Untitled deal",
    summary: text(raw.summary),
    emails: emails.values,
    phones: phones.values,
    contactFieldKeys: [...emails.usedKeys, ...phones.usedKeys],
    value: toNumber(raw.value),
    currency: text(raw.currency),
    source: text(raw.source),
    industry: text(raw.industry) ?? text(fields.industry),
    stage_id: text(raw.stage_id) ?? "",
    company: toCompany(raw.company, fields),
    contact,
    stage_changed_at: text(raw.stage_changed_at),
    custom_fields: fields,
    created_at: text(raw.created_at),
    updated_at: text(raw.updated_at),
  };
};

export const normalizeBoard = (input: unknown): PipelineBoard => {
  const raw: Raw = isObject(input) ? input : {};
  const stages = Array.isArray(raw.stages) ? raw.stages.filter(isObject) : [];
  return {
    stages: stages.map((s) => {
      const deals = Array.isArray(s.deals) ? s.deals.map(normalizeDeal) : [];
      return {
        id: text(s.id) ?? text(s._id) ?? "",
        name: text(s.name) ?? "Untitled stage",
        total_deals: toNumber(s.total_deals ?? deals.length),
        total_value: toNumber(s.total_value),
        position: toNumber(s.position),
        is_won: s.is_won === true,
        is_lost: s.is_lost === true,
        deals,
      };
    }),
    team_members: (Array.isArray(raw.team_members) ? raw.team_members : [])
      .filter(isObject)
      .map((m) => ({
        id: text(m.id) ?? text(m._id) ?? "",
        display_name: text(m.display_name) ?? text(m.name) ?? "",
        email: text(m.email) ?? "",
      })),
  };
};

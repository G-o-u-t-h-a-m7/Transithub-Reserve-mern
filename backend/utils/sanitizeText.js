import sanitizeHtml from "sanitize-html";

export const sanitizeText = (value) => {
  if (typeof value !== "string") {
    return "";
  }
  return sanitizeHtml(value, {
    allowedTags: [],
    allowedAttributes: {},
  }).trim();
};

export const sanitizeStringArray = (values) => {
  if (!Array.isArray(values)) {
    return [];
  }
  return values
    .map((item) => sanitizeText(String(item)))
    .filter((item) => item.length > 0);
};

const priceFormatter = new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" });
const dateFormatter = new Intl.DateTimeFormat("es-EC", { day: "numeric", month: "long", year: "numeric" });
const dateTimeFormatter = new Intl.DateTimeFormat("es-EC", { dateStyle: "long", timeStyle: "short" });

const LANGUAGES = { es: "Español", en: "Inglés", pt: "Portugués", fr: "Francés" };

export function formatPrice(value) {
  return priceFormatter.format(Number(value) || 0);
}

export function formatDate(value) {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date);
}

export function formatDateTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : dateTimeFormatter.format(date);
}

export function formatLanguage(code) {
  return LANGUAGES[code] ?? code;
}

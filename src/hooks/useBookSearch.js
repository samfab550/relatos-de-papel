import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";

const DEBOUNCE_MS = 300;
const MIN_CHARS = 2;

const normalizeText = (text) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

const toUrlTerm = (text) => {
  const trimmed = text.trim();
  return trimmed.length >= MIN_CHARS ? trimmed : "";
};

export function useBookSearch(books) {
  const [searchParams, setSearchParams] = useSearchParams();
  const term = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(term);

  const [syncedTerm, setSyncedTerm] = useState(term);
  if (term !== syncedTerm) {
    setSyncedTerm(term);
    if (toUrlTerm(query) !== term) setQuery(term);
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      const next = toUrlTerm(query);
      if (next === term) return;
      setSearchParams(
        (previous) => {
          const params = new URLSearchParams(previous);
          if (next) params.set("q", next);
          else params.delete("q");
          params.delete("page");
          return params;
        },
        { replace: true }
      );
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query, term, setSearchParams]);

  const normalizedTerm = normalizeText(term);
  const results =
    normalizedTerm.length >= MIN_CHARS
      ? books.filter((book) => normalizeText(book.title).includes(normalizedTerm))
      : books;

  const clearSearch = () => {
    setQuery("");
    setSearchParams(
      (previous) => {
        const params = new URLSearchParams(previous);
        params.delete("q");
        params.delete("page");
        return params;
      },
      { replace: true }
    );
  };

  return { query, setQuery, term, results, clearSearch };
}

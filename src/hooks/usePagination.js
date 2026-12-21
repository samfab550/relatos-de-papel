import { useSearchParams } from "react-router";

export function usePagination(items, pageSize = 20) {
  const [searchParams, setSearchParams] = useSearchParams();

  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  const requested = Number(searchParams.get("page") ?? 1);
  const page = Number.isFinite(requested) && requested >= 1
    ? Math.min(Math.floor(requested), totalPages)
    : 1;

  const start = (page - 1) * pageSize;
  const pageItems = items.slice(start, start + pageSize);

  const goToPage = (nextPage) => {
    const target = Math.min(Math.max(1, nextPage), totalPages);
    setSearchParams((previous) => {
      const params = new URLSearchParams(previous);
      if (target === 1) params.delete("page");
      else params.set("page", String(target));
      return params;
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return {
    page,
    totalPages,
    totalItems,
    pageItems,
    goToPage,
  };
}

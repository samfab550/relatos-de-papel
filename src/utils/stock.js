const LOW_STOCK_LIMIT = 3;

export function getStockStatus(stock) {
  if (stock <= 0) return { status: "out", label: "Agotado" };
  if (stock <= LOW_STOCK_LIMIT) {
    return { status: "low", label: stock === 1 ? "Última ud." : `Últimas ${stock} uds.` };
  }
  return { status: "available", label: "Disponible" };
}

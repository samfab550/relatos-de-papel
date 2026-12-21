import "./StockBadge.css";
import { getStockStatus } from "../../utils/stock.js";

export default function StockBadge({ stock }) {
  const { status, label } = getStockStatus(stock);
  return <span className={`stock-badge stock-badge--${status}`}>{label}</span>;
}

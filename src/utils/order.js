const TAX_RATE = 0.15;

const round2 = (value) => Math.round(value * 100) / 100;

export function calculateTotals(lines) {
  const subtotal = round2(lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0));
  const taxes = round2(subtotal * TAX_RATE);
  return { subtotal, taxes, total: round2(subtotal + taxes) };
}

// El número de pedido lo asigna el servidor al guardarlo en data/db.json.

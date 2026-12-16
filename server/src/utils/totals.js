export function computeOrderTotals(items, taxRate = 5, serviceChargeRate = 5) {
  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.price) * Number(item.quantity),
    0
  );
  const tax = Math.round((subtotal * Number(taxRate)) / 100);
  const serviceCharge = Math.round((subtotal * Number(serviceChargeRate)) / 100);
  return {
    subtotal,
    tax,
    serviceCharge,
    total: subtotal + tax + serviceCharge,
  };
}

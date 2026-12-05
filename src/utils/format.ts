// Inventory and recipe units are stored in plural; these are their singular forms
const SINGULAR_UNITS: Record<string, string> = {
  pieces: "piece",
  bags: "bag",
  bottles: "bottle",
  cartons: "carton",
  containers: "container",
  loaves: "loaf",
  lbs: "lb",
  cups: "cup",
  sprigs: "sprig",
  leaves: "leaf",
  cloves: "clove",
  slices: "slice",
  sticks: "stick",
  cans: "can",
  fillets: "fillet",
};

export function formatQuantity(quantity: number | string, unit: string) {
  const amount = Number(quantity);
  const label = amount === 1 ? (SINGULAR_UNITS[unit] ?? unit) : unit;
  return `${amount.toLocaleString()} ${label}`;
}

export function pluralize(count: number, singular: string, plural?: string) {
  return count === 1 ? singular : (plural ?? `${singular}s`);
}

export function formatMoney(amount: number, wholeDollars = false) {
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: wholeDollars ? 0 : undefined,
  });
}

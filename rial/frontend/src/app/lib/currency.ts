export const money = (cents: number, currency = "CAD") =>
    new Intl.NumberFormat("en-CA", { style: "currency", currency }).format(cents / 100);

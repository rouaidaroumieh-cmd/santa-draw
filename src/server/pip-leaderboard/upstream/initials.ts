const BLOCKED = new Set([
  "ASS", "AZZ", "CUM", "CNT", "COK", "DIK", "DIC", "DIX", "FAG", "FCK", "FUC", "FUK", "FUQ", "FKU",
  "JIZ", "KKK", "KYS", "NAZ", "NIG", "NGR", "PNS", "PUS", "SEX", "SHT", "SUK", "TIT", "TWT",
  "VAG", "WTF", "XXX", "HOE", "FAP",
]);

export function checkInitials(s: unknown): string | null {
  if (typeof s !== "string" || !/^[A-Z]{3}$/.test(s)) return "Initials must be three letters A to Z.";
  if (BLOCKED.has(s)) return "Let's keep the Nice List nice. Try different initials!";
  return null;
}
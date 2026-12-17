import bn from "@/messages/bn.json";
import en from "@/messages/en.json";

export type Locale = "bn" | "en";
export type Messages = typeof bn;

const catalogs: Record<Locale, Messages> = { bn, en };

export function getMessages(locale: Locale): Messages {
  return catalogs[locale];
}
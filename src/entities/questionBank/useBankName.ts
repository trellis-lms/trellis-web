"use client";

import { useTranslations } from "next-intl";
import { DEFAULT_BANK_SERVER_NAME } from "./questionBank.constants";
import type { BankView } from "./questionBank.types";

/** The server names the default bank in Vietnamese; until it is renamed it reads in the user's language. */
export function useBankName() {
  const t = useTranslations("teaching.banks");
  return (bank: Pick<BankView, "name" | "isDefault">) =>
    bank.isDefault && bank.name === DEFAULT_BANK_SERVER_NAME ? t("defaultName") : bank.name;
}

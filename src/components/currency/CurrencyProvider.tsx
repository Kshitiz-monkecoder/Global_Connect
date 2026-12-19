"use client";

import { createContext, useContext } from "react";
import type { Currency } from "@/config/currency";

const CurrencyContext = createContext<Currency | null>(null);

export function CurrencyProvider({
  initialCurrency,
  children,
}: {
  initialCurrency: Currency;
  children: React.ReactNode;
}) {
  return (
    <CurrencyContext.Provider value={initialCurrency}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency(): Currency {
  const currency = useContext(CurrencyContext);
  if (!currency) {
    throw new Error("useCurrency must be used within a CurrencyProvider");
  }
  return currency;
}

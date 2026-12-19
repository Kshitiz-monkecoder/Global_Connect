export type PhoneRegion = "IN" | "JP";

export type NormalizedPhone =
  | { ok: true; phone: string; region: PhoneRegion }
  | { ok: false };

export function normalizePhone(raw: string): NormalizedPhone {
  const input = raw.trim();
  if (!input) return { ok: false };

  const digits = input.replace(/\D/g, "");
  if (!digits) return { ok: false };

  if (input.startsWith("+")) {
    if (digits.startsWith("91") && digits.length === 12) {
      const national = digits.slice(2);
      if (/^[6-9]\d{9}$/.test(national)) {
        return { ok: true, phone: `+91${national}`, region: "IN" };
      }
    }
    if (digits.startsWith("81")) {
      const national = digits.slice(2).replace(/^0/, "");
      if (/^[1-9]\d{8,9}$/.test(national)) {
        return { ok: true, phone: `+81${national}`, region: "JP" };
      }
    }
    return { ok: false };
  }

  if (/^0(?:70|80|90)\d{8}$/.test(digits)) {
    return { ok: true, phone: `+81${digits.slice(1)}`, region: "JP" };
  }
  if (/^0[6-9]\d{9}$/.test(digits)) {
    return { ok: true, phone: `+91${digits.slice(1)}`, region: "IN" };
  }
  if (/^[6-9]\d{9}$/.test(digits)) {
    return { ok: true, phone: `+91${digits}`, region: "IN" };
  }
  if (/^91[6-9]\d{9}$/.test(digits)) {
    return { ok: true, phone: `+91${digits.slice(2)}`, region: "IN" };
  }

  if (/^0[1-9]\d{8,9}$/.test(digits)) {
    return { ok: true, phone: `+81${digits.replace(/^0/, "")}`, region: "JP" };
  }
  if (/^81[1-9]\d{8,9}$/.test(digits)) {
    return { ok: true, phone: `+81${digits.slice(2)}`, region: "JP" };
  }

  return { ok: false };
}

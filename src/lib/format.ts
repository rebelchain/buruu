export function truncateMiddle(value: string, head = 6, tail = 6): string {
  if (value.length <= head + tail + 3) return value;
  return `${value.slice(0, head)}...${value.slice(-tail)}`;
}

const STANDARD_USDC_FORMATTER = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const COMPACT_USDC_FORMATTER = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 2,
});

export interface FormattedUsdc {
  display: string;
  full: string;
  isCompact: boolean;
}

export function formatUsdc(
  amount: number,
  options?: { compactAbove?: number }
): FormattedUsdc {
  const compactAbove = options?.compactAbove ?? 10_000_000;

  if (!Number.isFinite(amount) || amount <= 0) {
    return {
      display: "0.00",
      full: "0.00 USDC",
      isCompact: false,
    };
  }

  if (amount > Number.MAX_SAFE_INTEGER) {
    return {
      display: ">9,007T",
      full: "Exceeds max safe integer (>9,007,199,254,740,991 USDC)",
      isCompact: true,
    };
  }

  const fullFormatted = `${STANDARD_USDC_FORMATTER.format(amount)} USDC`;

  if (amount >= compactAbove) {
    return {
      display: COMPACT_USDC_FORMATTER.format(amount),
      full: fullFormatted,
      isCompact: true,
    };
  }

  return {
    display: STANDARD_USDC_FORMATTER.format(amount),
    full: fullFormatted,
    isCompact: false,
  };
}

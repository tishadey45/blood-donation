export const FUNDING_MIN_AMOUNT = 1;
export const FUNDING_MAX_AMOUNT = 100000;
export const FUNDING_CURRENCY = "BDT";

export const BD_PHONE_PATTERN = /^(?:\+?880|0)1[3-9]\d{8}$/;
export const BD_POSTCODE_PATTERN = /^\d{4}$/;

export interface FundingFormValues {
  amount: string;
  phone: string;
  postcode: string;
}

export interface FundingFormErrors {
  amount?: string;
  phone?: string;
  postcode?: string;
}

export interface ValidatedFundingInput {
  amount: number;
  phone?: string;
  postcode?: string;
}

export interface FundingFormValidation {
  valid: boolean;
  errors: FundingFormErrors;
  value: ValidatedFundingInput | null;
}

export function validateFundingForm(
  values: FundingFormValues,
): FundingFormValidation {
  const errors: FundingFormErrors = {};
  const amountText = values.amount.trim();
  const phone = values.phone.trim();
  const postcode = values.postcode.trim();

  let amount: number | null = null;

  if (!amountText) {
    errors.amount = "Enter a funding amount.";
  } else if (!/^\d+(?:\.\d+)?$/.test(amountText)) {
    errors.amount = "Enter a valid funding amount using numbers only.";
  } else {
    const decimalPart = amountText.split(".")[1];
    if (decimalPart && decimalPart.length > 2) {
      errors.amount = "Amount can have at most 2 decimal places.";
    } else {
      const parsed = Number(amountText);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        errors.amount = "Amount must be a positive number.";
      } else if (
        parsed < FUNDING_MIN_AMOUNT ||
        parsed > FUNDING_MAX_AMOUNT
      ) {
        errors.amount = `Amount must be between ${FUNDING_MIN_AMOUNT} and ${FUNDING_MAX_AMOUNT} ${FUNDING_CURRENCY}.`;
      } else {
        amount = parsed;
      }
    }
  }

  if (phone && !BD_PHONE_PATTERN.test(phone)) {
    errors.phone = "Enter a valid Bangladeshi mobile number, for example 01712345678.";
  }

  if (postcode && !BD_POSTCODE_PATTERN.test(postcode)) {
    errors.postcode = "Enter a valid 4-digit postcode.";
  }

  if (Object.keys(errors).length > 0 || amount === null) {
    return { valid: false, errors, value: null };
  }

  return {
    valid: true,
    errors: {},
    value: {
      amount,
      ...(phone ? { phone } : {}),
      ...(postcode ? { postcode } : {}),
    },
  };
}

export function getSafeHttpsPaymentUrl(
  value: string | null | undefined,
): string | null {
  if (!value) {
    return null;
  }

  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

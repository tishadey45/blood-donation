export interface RegistrationFormValues {
  name: string;
  email: string;
  avatar: string;
  bloodGroup: string;
  district: string;
  upazila: string;
  password: string;
  confirmPassword: string;
}

export type RegistrationField = keyof RegistrationFormValues;

export type RegistrationErrors = Partial<Record<RegistrationField, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function validateRegistration(
  values: RegistrationFormValues,
): RegistrationErrors {
  const errors: RegistrationErrors = {};
  const name = values.name.trim();
  const email = values.email.trim().toLowerCase();
  const avatar = values.avatar.trim();
  const bloodGroup = values.bloodGroup.trim();
  const district = values.district.trim();
  const upazila = values.upazila.trim();

  if (!name) {
    errors.name = "Name is required.";
  } else if (name.length > 100) {
    errors.name = "Name must be at most 100 characters.";
  }

  if (!email) {
    errors.email = "Email is required.";
  } else if (email.length > 254) {
    errors.email = "Email must be at most 254 characters.";
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!avatar) {
    errors.avatar = "Please upload an avatar image.";
  } else if (avatar.length > 2048 || !isValidHttpUrl(avatar)) {
    errors.avatar = "Avatar must be a valid uploaded image URL.";
  }

  if (!bloodGroup) {
    errors.bloodGroup = "Blood group is required.";
  }

  if (!district) {
    errors.district = "District is required.";
  }

  if (!upazila) {
    errors.upazila = "Upazila is required.";
  }

  if (!values.password) {
    errors.password = "Password is required.";
  } else if (values.password.length < 8) {
    errors.password = "Password must be at least 8 characters.";
  } else if (values.password.length > 128) {
    errors.password = "Password must be at most 128 characters.";
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Please confirm your password.";
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return errors;
}

export interface ProfileFormValues {
  name: string;
  avatar: string;
  bloodGroup: string;
  district: string;
  upazila: string;
}

export type ProfileField = keyof ProfileFormValues;

export type ProfileErrors = Partial<Record<ProfileField, string>>;

export interface ProfileUpdatePayload {
  name: string;
  avatar: string;
  bloodGroup: string;
  district: string;
  upazila: string;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function validateProfile(values: ProfileFormValues): ProfileErrors {
  const errors: ProfileErrors = {};
  const name = values.name.trim();
  const avatar = values.avatar.trim();
  const bloodGroup = values.bloodGroup.trim();
  const district = values.district.trim();
  const upazila = values.upazila.trim();

  if (!name) {
    errors.name = "Name is required.";
  } else if (name.length > 100) {
    errors.name = "Name must be at most 100 characters.";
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

  return errors;
}

export function buildProfileUpdatePayload(
  values: ProfileFormValues,
): ProfileUpdatePayload {
  return {
    name: values.name.trim(),
    avatar: values.avatar.trim(),
    bloodGroup: values.bloodGroup.trim(),
    district: values.district.trim(),
    upazila: values.upazila.trim(),
  };
}

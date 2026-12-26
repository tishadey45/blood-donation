export interface DonationRequestFormValues {
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: string;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
}

export type DonationRequestField = keyof DonationRequestFormValues;

export type DonationRequestErrors = Partial<Record<DonationRequestField, string>>;

export interface DonationRequestUpdatePayload {
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: string;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
}

export type DonationRequestCreatePayload = DonationRequestUpdatePayload;

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

function isValidCalendarDate(value: string): boolean {
  const match = DATE_PATTERN.exec(value);
  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function validateDonationRequest(
  values: DonationRequestFormValues,
): DonationRequestErrors {
  const errors: DonationRequestErrors = {};
  const recipientName = values.recipientName.trim();
  const recipientDistrict = values.recipientDistrict.trim();
  const recipientUpazila = values.recipientUpazila.trim();
  const hospitalName = values.hospitalName.trim();
  const fullAddress = values.fullAddress.trim();
  const bloodGroup = values.bloodGroup.trim();
  const donationDate = values.donationDate.trim();
  const donationTime = values.donationTime.trim();
  const requestMessage = values.requestMessage.trim();

  if (!recipientName) {
    errors.recipientName = "Recipient name is required.";
  } else if (recipientName.length > 100) {
    errors.recipientName = "Recipient name must be at most 100 characters.";
  }

  if (!recipientDistrict) {
    errors.recipientDistrict = "Recipient district is required.";
  }

  if (!recipientUpazila) {
    errors.recipientUpazila = "Recipient upazila is required.";
  }

  if (!hospitalName) {
    errors.hospitalName = "Hospital name is required.";
  } else if (hospitalName.length > 150) {
    errors.hospitalName = "Hospital name must be at most 150 characters.";
  }

  if (!fullAddress) {
    errors.fullAddress = "Full address is required.";
  } else if (fullAddress.length > 250) {
    errors.fullAddress = "Full address must be at most 250 characters.";
  }

  if (!bloodGroup) {
    errors.bloodGroup = "Blood group is required.";
  }

  if (!donationDate) {
    errors.donationDate = "Donation date is required.";
  } else if (!isValidCalendarDate(donationDate)) {
    errors.donationDate = "Please enter a valid donation date.";
  }

  if (!donationTime) {
    errors.donationTime = "Donation time is required.";
  } else if (!TIME_PATTERN.test(donationTime)) {
    errors.donationTime = "Please enter a valid donation time.";
  }

  if (!requestMessage) {
    errors.requestMessage = "Request message is required.";
  } else if (requestMessage.length > 1000) {
    errors.requestMessage = "Request message must be at most 1000 characters.";
  }

  return errors;
}

export function buildDonationRequestUpdatePayload(
  values: DonationRequestFormValues,
): DonationRequestUpdatePayload {
  return {
    recipientName: values.recipientName.trim(),
    recipientDistrict: values.recipientDistrict.trim(),
    recipientUpazila: values.recipientUpazila.trim(),
    hospitalName: values.hospitalName.trim(),
    fullAddress: values.fullAddress.trim(),
    bloodGroup: values.bloodGroup.trim(),
    donationDate: values.donationDate.trim(),
    donationTime: values.donationTime.trim(),
    requestMessage: values.requestMessage.trim(),
  };
}

export function buildDonationRequestCreatePayload(
  values: DonationRequestFormValues,
): DonationRequestCreatePayload {
  return buildDonationRequestUpdatePayload(values);
}

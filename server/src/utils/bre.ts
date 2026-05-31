// BRE lives on the server - client cannot be trusted for eligibility decisions

interface BREInput {
  dob: Date;
  monthlySalary: number;
  pan: string;
  employmentMode: string;
}

interface BREResult {
  eligible: boolean;
  reason?: string;
}

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

export const runBRE = (data: BREInput): BREResult => {
  const today = new Date();
  const birthDate = new Date(data.dob);
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;

  if (age < 23 || age > 50) {
    return {
      eligible: false,
      reason: `Age must be between 23 and 50. Your age: ${age}`,
    };
  }

  if (data.monthlySalary < 25000) {
    return {
      eligible: false,
      reason: `Monthly salary must be at least ₹25,000. Yours: ₹${data.monthlySalary}`,
    };
  }

  if (!PAN_REGEX.test(data.pan.toUpperCase())) {
    return {
      eligible: false,
      reason:
        "Invalid PAN format. Expected: 5 letters + 4 digits + 1 letter (e.g. ABCDE1234F)",
    };
  }

  if (data.employmentMode === "unemployed") {
    return {
      eligible: false,
      reason: "Unemployed applicants are not eligible for a loan.",
    };
  }

  return { eligible: true };
};

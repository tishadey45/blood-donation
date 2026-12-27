import assert from "node:assert/strict";
import test from "node:test";
import {
  getSafeHttpsPaymentUrl,
  validateFundingForm,
} from "../src/lib/funding-validation.ts";

test("validateFundingForm accepts valid amounts with at most two decimals", () => {
  for (const [input, expected] of [
    ["1", 1],
    ["12.5", 12.5],
    ["100000", 100000],
    [" 25.50 ", 25.5],
  ]) {
    const result = validateFundingForm({ amount: input, phone: "", postcode: "" });
    assert.equal(result.valid, true, input);
    assert.equal(result.value?.amount, expected);
    assert.deepEqual(result.errors, {});
  }
});

test("validateFundingForm rejects invalid amounts with safe messages", () => {
  for (const input of ["", "0", "-10", "0.99", "10.001", "100000.01", "abc", "1e3", "1,000", ".5", "1."]) {
    const result = validateFundingForm({ amount: input, phone: "", postcode: "" });
    assert.equal(result.valid, false, input);
    assert.equal(result.value, null, input);
    assert.equal(typeof result.errors.amount, "string", input);
    assert.ok(result.errors.amount.length > 0, input);
  }
});

test("validateFundingForm validates optional phone and postcode fields", () => {
  const valid = validateFundingForm({
    amount: "50",
    phone: " 01712345678 ",
    postcode: " 1207 ",
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.value, {
    amount: 50,
    phone: "01712345678",
    postcode: "1207",
  });

  const invalidPhone = validateFundingForm({
    amount: "50",
    phone: "12345",
    postcode: "1207",
  });
  assert.equal(invalidPhone.valid, false);
  assert.ok(invalidPhone.errors.phone);

  const invalidPostcode = validateFundingForm({
    amount: "50",
    phone: "+8801712345678",
    postcode: "12",
  });
  assert.equal(invalidPostcode.valid, false);
  assert.ok(invalidPostcode.errors.postcode);
});

test("getSafeHttpsPaymentUrl accepts only safe HTTPS URLs", () => {
  assert.equal(
    getSafeHttpsPaymentUrl("https://sandbox.sslcommerz.com/gwprocess/v4/api.php?sessionkey=test"),
    "https://sandbox.sslcommerz.com/gwprocess/v4/api.php?sessionkey=test",
  );
  assert.equal(getSafeHttpsPaymentUrl("http://sandbox.sslcommerz.com/pay"), null);
  assert.equal(getSafeHttpsPaymentUrl("javascript:alert(1)"), null);
  assert.equal(getSafeHttpsPaymentUrl("not a url"), null);
  assert.equal(getSafeHttpsPaymentUrl("https://user:pass@example.com/pay"), null);
  assert.equal(getSafeHttpsPaymentUrl(null), null);
  assert.equal(getSafeHttpsPaymentUrl(""), null);
});

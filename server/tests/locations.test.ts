import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { registerSchema } from '../src/modules/auth/auth.validation.js';
import {
  createDonationRequestSchema,
  updateDonationRequestSchema,
} from '../src/modules/donation-request/donation-request.validation.js';
import { profileUpdateSchema } from '../src/modules/profile/profile.validation.js';
import locationsRoutes from '../src/modules/locations/locations.routes.js';
import {
  getDistricts,
  getUpazilasByDistrict,
  isValidDistrict,
  isValidDistrictUpazila,
} from '../src/lib/locations.js';

const validRegistration = {
  name: 'Location Test User',
  email: 'location-test@example.com',
  bloodGroup: 'O+',
  district: 'Dhaka',
  upazila: 'Savar',
  password: 'password123',
  confirmPassword: 'password123',
};

const validDonationRequest = {
  recipientName: 'Recipient',
  recipientDistrict: 'Dhaka',
  recipientUpazila: 'Savar',
  hospitalName: 'Hospital',
  fullAddress: '123 Road',
  bloodGroup: 'O+',
  donationDate: '2026-12-31',
  donationTime: '10:00',
  requestMessage: 'Need blood',
};

describe('Bangladesh district and upazila dataset', () => {
  it('contains 64 districts, 497 upazilas, and valid relationships', () => {
    const districts = getDistricts();
    const allUpazilas = districts.flatMap((district) => district.upazilas);

    expect(districts).toHaveLength(64);
    expect(allUpazilas).toHaveLength(497);

    const districtIds = new Set(districts.map((district) => district.id));
    const upazilaIds = new Set(allUpazilas.map((upazila) => upazila.id));
    expect(districtIds.size).toBe(64);
    expect(upazilaIds.size).toBe(497);

    for (const district of districts) {
      expect(district.id).toBeTruthy();
      expect(district.name).toBeTruthy();
      expect(district.bnName).toBeTruthy();
      expect(district.upazilas.length).toBeGreaterThan(0);

      const names = new Set<string>();
      for (const upazila of district.upazilas) {
        expect(upazila.id).toBeTruthy();
        expect(upazila.name).toBeTruthy();
        expect(upazila.bnName).toBeTruthy();
        expect(names.has(upazila.name)).toBe(false);
        names.add(upazila.name);
        expect(isValidDistrictUpazila(district.name, upazila.name)).toBe(true);
      }
    }

    expect(isValidDistrict('Dhaka')).toBe(true);
    expect(isValidDistrict('Not A Real District')).toBe(false);
    expect(isValidDistrictUpazila('Dhaka', 'Savar')).toBe(true);
    expect(isValidDistrictUpazila('Dhaka', 'Dhanmondi')).toBe(false);
    expect(isValidDistrictUpazila('Cumilla', 'Debidwar')).toBe(true);
    expect(isValidDistrictUpazila('Cumilla', 'Savar')).toBe(false);
    expect(getUpazilasByDistrict('Dhaka').map((upazila) => upazila.name)).toEqual(
      expect.arrayContaining(['Savar', 'Dhamrai', 'Keraniganj', 'Nawabganj', 'Dohar']),
    );
    expect(getUpazilasByDistrict('Dhaka').map((upazila) => upazila.name)).not.toContain(
      'Dhanmondi',
    );
    expect(getUpazilasByDistrict('Unknown')).toEqual([]);
  });

  it('supports normalized case-insensitive comparisons for known locations', () => {
    expect(isValidDistrict('  dhaka  ')).toBe(true);
    expect(isValidDistrictUpazila('  DHAKA ', ' savar ')).toBe(true);
  });

  it('serves normalized public locations without upstream metadata', async () => {
    const app = express();
    app.use('/api/v1/locations', locationsRoutes);

    const response = await request(app).get('/api/v1/locations');

    expect(response.status).toBe(200);
    expect(Object.keys(response.body.data)).toEqual(['districts']);
    expect(response.body.data.districts).toHaveLength(64);
    const totalUpazilas = response.body.data.districts.reduce(
      (total: number, district: { upazilas: unknown[] }) => total + district.upazilas.length,
      0,
    );
    expect(totalUpazilas).toBe(497);

    const dhaka = response.body.data.districts.find(
      (district: { name: string }) => district.name === 'Dhaka',
    );
    expect(dhaka).toBeDefined();
    expect(Object.keys(dhaka).sort()).toEqual(['bnName', 'id', 'name', 'upazilas']);
    expect(dhaka.upazilas.map((upazila: { name: string }) => upazila.name)).toContain('Savar');
    expect(JSON.stringify(response.body)).not.toContain('sha256');
    expect(JSON.stringify(response.body)).not.toContain('github.com');
  });
});

describe('Location validation in schemas', () => {
  it('validates registration district/upazila pairs', () => {
    expect(registerSchema.safeParse(validRegistration).success).toBe(true);

    const mismatch = registerSchema.safeParse({
      ...validRegistration,
      upazila: 'Dhanmondi',
    });
    expect(mismatch.success).toBe(false);
    if (!mismatch.success) {
      expect(mismatch.error.issues.some((issue) => issue.path.includes('upazila'))).toBe(true);
    }

    const invalidDistrict = registerSchema.safeParse({
      ...validRegistration,
      district: 'Unknown District',
    });
    expect(invalidDistrict.success).toBe(false);
    if (!invalidDistrict.success) {
      expect(
        invalidDistrict.error.issues.some((issue) => issue.path.includes('district')),
      ).toBe(true);
    }
  });

  it('validates donation request create and update location pairs', () => {
    expect(createDonationRequestSchema.safeParse(validDonationRequest).success).toBe(true);

    expect(
      createDonationRequestSchema.safeParse({
        ...validDonationRequest,
        recipientUpazila: 'Dhanmondi',
      }).success,
    ).toBe(false);

    expect(
      updateDonationRequestSchema.safeParse({
        recipientDistrict: 'Cumilla',
        recipientUpazila: 'Savar',
      }).success,
    ).toBe(false);

    expect(
      updateDonationRequestSchema.safeParse({
        recipientDistrict: 'Cumilla',
        recipientUpazila: 'Debidwar',
      }).success,
    ).toBe(true);

    expect(
      updateDonationRequestSchema.safeParse({ recipientUpazila: 'Savar' }).success,
    ).toBe(true);
  });

  it('validates profile location updates when both fields are supplied', () => {
    expect(profileUpdateSchema.safeParse({ name: 'Updated Name' }).success).toBe(true);
    expect(profileUpdateSchema.safeParse({ upazila: 'Savar' }).success).toBe(true);
    expect(profileUpdateSchema.safeParse({ district: 'Cumilla' }).success).toBe(true);

    expect(
      profileUpdateSchema.safeParse({ district: 'Cumilla', upazila: 'Savar' }).success,
    ).toBe(false);

    expect(
      profileUpdateSchema.safeParse({ district: 'Cumilla', upazila: 'Debidwar' }).success,
    ).toBe(true);
  });
});

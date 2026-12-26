/**
 * Input validation for workload estimation and scenario creation.
 * Returns normalized payload or structured field-level errors.
 */

const VALID_VM_SIZES = ['small', 'medium', 'large'];

function toFiniteNumber(val) {
  if (typeof val === 'number') return Number.isFinite(val) ? val : NaN;
  if (typeof val === 'string' && val.trim() !== '') {
    const parsed = Number(val);
    return Number.isFinite(parsed) ? parsed : NaN;
  }
  return NaN;
}

function validateWorkloadInput(raw = {}, options = { requireName: false }) {
  const errors = {};

  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (options.requireName && !name) {
    errors.name = 'Scenario name is required (up to 120 characters).';
  } else if (name.length > 120) {
    errors.name = 'Scenario name must be 120 characters or fewer.';
  }

  const description = typeof raw.description === 'string' ? raw.description.trim() : '';
  if (description.length > 600) {
    errors.description = 'Description must be 600 characters or fewer.';
  }

  const users = toFiniteNumber(raw.users);
  if (!Number.isInteger(users) || users < 1 || users > 1000000) {
    errors.users = 'Users must be a whole number between 1 and 1,000,000.';
  }

  const storageGb = toFiniteNumber(raw.storageGb);
  if (Number.isNaN(storageGb) || storageGb < 0 || storageGb > 1000000) {
    errors.storageGb = 'Storage (GB) must be a number between 0 and 1,000,000.';
  }

  const dataOutGb = toFiniteNumber(raw.dataOutGb);
  if (Number.isNaN(dataOutGb) || dataOutGb < 0 || dataOutGb > 1000000) {
    errors.dataOutGb = 'Data transfer out (GB) must be a number between 0 and 1,000,000.';
  }

  const vmSize = typeof raw.vmSize === 'string' ? raw.vmSize.trim().toLowerCase() : 'medium';
  if (!VALID_VM_SIZES.includes(vmSize)) {
    errors.vmSize = 'VM size must be one of: small, medium, or large.';
  }

  const osControl = Boolean(raw.osControl);
  const dataOnCampus = Boolean(raw.dataOnCampus);
  const communityShared = Boolean(raw.communityShared);
  const templateUsed = typeof raw.templateUsed === 'string' ? raw.templateUsed.trim().slice(0, 60) : 'custom';

  if (!Array.isArray(raw.trafficCurve)) {
    errors.trafficCurve = 'Traffic curve must be an array of exactly 24 hourly values (req/s).';
  } else if (raw.trafficCurve.length !== 24) {
    errors.trafficCurve = `Traffic curve must contain exactly 24 hourly values (received ${raw.trafficCurve.length}).`;
  }

  let trafficCurve = [];
  if (Array.isArray(raw.trafficCurve) && raw.trafficCurve.length === 24) {
    const invalidHours = [];
    trafficCurve = raw.trafficCurve.map((val, hour) => {
      const n = toFiniteNumber(val);
      if (Number.isNaN(n) || n < 0 || n > 100000) {
        invalidHours.push(hour);
        return 0;
      }
      return Math.round(n * 100) / 100;
    });

    if (invalidHours.length > 0) {
      errors.trafficCurve = `Hourly traffic values must be numbers between 0 and 100,000 req/s (invalid hour indices: ${invalidHours.join(', ')}).`;
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors, data: null };
  }

  return {
    valid: true,
    errors: {},
    data: {
      name: name || 'Untitled Workload',
      description,
      templateUsed: templateUsed || 'custom',
      users,
      storageGb: Math.round(storageGb * 100) / 100,
      dataOutGb: Math.round(dataOutGb * 100) / 100,
      osControl,
      dataOnCampus,
      communityShared,
      vmSize,
      trafficCurve,
    },
  };
}

module.exports = {
  VALID_VM_SIZES,
  validateWorkloadInput,
};

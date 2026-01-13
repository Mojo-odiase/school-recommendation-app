/**
 * Normalize Module
 * Handles value normalization and data cleaning utilities
 */

const Normalize = (function() {

  // Truthy values that should be normalized to true/Yes
  const TRUTHY_VALUES = ['yes', 'y', 'true', '1', 1, true];

  /**
   * Convert various truthy/falsy representations to boolean
   * @param {*} value - The value to normalize
   * @returns {boolean}
   */
  function toBoolean(value) {
    if (value === null || value === undefined || value === '') {
      return false;
    }
    const normalized = String(value).toLowerCase().trim();
    return TRUTHY_VALUES.includes(normalized) || TRUTHY_VALUES.includes(value);
  }

  /**
   * Convert boolean to Yes/No string for sheet storage
   * @param {boolean} value
   * @returns {string} 'Yes' or 'No'
   */
  function toYesNo(value) {
    return toBoolean(value) ? 'Yes' : 'No';
  }

  /**
   * Parse a number, returning null if invalid
   * @param {*} value
   * @returns {number|null}
   */
  function toNumber(value) {
    if (value === null || value === undefined || value === '') {
      return null;
    }
    const num = Number(value);
    return isNaN(num) ? null : num;
  }

  /**
   * Parse a number with a default value
   * @param {*} value
   * @param {number} defaultValue
   * @returns {number}
   */
  function toNumberWithDefault(value, defaultValue) {
    const num = toNumber(value);
    return num !== null ? num : defaultValue;
  }

  /**
   * Normalize exam month to YYYY-MM format
   * @param {string} value
   * @returns {string|null}
   */
  function toExamMonth(value) {
    if (!value) return null;
    const str = String(value).trim();
    // Already in correct format
    if (/^\d{4}-\d{2}$/.test(str)) {
      return str;
    }
    // Try to parse date
    try {
      const date = new Date(str);
      if (!isNaN(date.getTime())) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        return `${year}-${month}`;
      }
    } catch (e) {
      // Fall through to return null
    }
    return null;
  }

  /**
   * Normalize vertical for matching (handles OTA/ATA variations)
   * @param {string} vertical - The vertical to normalize
   * @returns {string}
   */
  function normalizeVertical(vertical) {
    if (!vertical) return '';
    const v = String(vertical).trim().toUpperCase();

    // Normalize OTA/ATA variations
    if (v === 'OTA' || v === 'ATA' || v === 'OTA/ATA') {
      return 'OTA/ATA';
    }
    if (v === 'NURSE') {
      return 'Nurse';
    }
    return vertical.trim();
  }

  /**
   * Check if a school's vertical support matches the requested vertical
   * @param {Object} school - School object with supports_nurse, supports_ota, supports_ata
   * @param {string} vertical - Requested vertical
   * @returns {boolean}
   */
  function schoolSupportsVertical(school, vertical) {
    const normalizedVertical = normalizeVertical(vertical);

    if (normalizedVertical === 'Nurse') {
      return toBoolean(school.supports_nurse);
    }
    if (normalizedVertical === 'OTA/ATA') {
      return toBoolean(school.supports_ota) || toBoolean(school.supports_ata);
    }
    return false;
  }

  /**
   * Check if a fixed connection's vertical matches the requested vertical
   * @param {string} connectionVertical - The vertical in the fixed connection
   * @param {string} requestedVertical - The requested vertical
   * @returns {boolean}
   */
  function verticalMatches(connectionVertical, requestedVertical) {
    const connNorm = normalizeVertical(connectionVertical);
    const reqNorm = normalizeVertical(requestedVertical);

    if (connNorm === reqNorm) {
      return true;
    }

    // OTA/ATA matches OTA, ATA, or OTA/ATA
    if (reqNorm === 'OTA/ATA') {
      const connUpper = String(connectionVertical).trim().toUpperCase();
      return connUpper === 'OTA' || connUpper === 'ATA' || connUpper === 'OTA/ATA';
    }

    return false;
  }

  /**
   * Trim and clean string value
   * @param {*} value
   * @returns {string}
   */
  function toString(value) {
    if (value === null || value === undefined) {
      return '';
    }
    return String(value).trim();
  }

  /**
   * Parse comma-separated string to array
   * @param {string} value
   * @returns {string[]}
   */
  function toArray(value) {
    if (!value) return [];
    return String(value)
      .split(',')
      .map(s => s.trim())
      .filter(s => s.length > 0);
  }

  /**
   * Convert array to comma-separated string
   * @param {string[]} arr
   * @returns {string}
   */
  function fromArray(arr) {
    if (!Array.isArray(arr)) return '';
    return arr.join(', ');
  }

  /**
   * Parse latitude/longitude to number
   * @param {*} value
   * @returns {number|null}
   */
  function toCoordinate(value) {
    const num = toNumber(value);
    if (num === null) return null;
    // Basic validation for lat/long ranges
    if (num < -180 || num > 180) return null;
    return num;
  }

  /**
   * Format currency value for display
   * @param {number} value
   * @param {string} currency - Default 'EUR'
   * @returns {string}
   */
  function formatCurrency(value, currency = 'EUR') {
    if (value === null || value === undefined) {
      return 'N/A';
    }
    const num = toNumber(value);
    if (num === null) return 'N/A';

    return new Intl.NumberFormat('de-DE', {
      style: 'currency',
      currency: currency
    }).format(num);
  }

  /**
   * Format distance in km for display
   * @param {number} value
   * @returns {string}
   */
  function formatDistance(value) {
    if (value === null || value === undefined) {
      return 'Unknown';
    }
    const num = toNumber(value);
    if (num === null) return 'Unknown';
    return `${num.toFixed(1)} km`;
  }

  // ============================================================================
  // CAPACITY STATUS
  // ============================================================================

  /**
   * Valid capacity status values
   */
  const CAPACITY_STATUSES = ['high', 'medium', 'low', 'blocked'];

  /**
   * Normalize capacity status value
   * @param {string} value
   * @returns {string|null} 'high', 'medium', 'low', 'blocked', or null if empty
   */
  function normalizeCapacityStatus(value) {
    if (!value) return null;
    const v = String(value).toLowerCase().trim();

    if (v === 'blocked' || v === 'blocked (no capacity)' || v === 'no' || v === 'none') {
      return 'blocked';
    }
    if (v === 'low') return 'low';
    if (v === 'medium' || v === 'med') return 'medium';
    if (v === 'high' || v === 'yes' || v === 'available') return 'high';

    return null;
  }

  /**
   * Check if capacity status means school is blocked
   * @param {string} status
   * @returns {boolean}
   */
  function isCapacityBlocked(status) {
    return normalizeCapacityStatus(status) === 'blocked';
  }

  // Public API
  return {
    toBoolean,
    toYesNo,
    toNumber,
    toNumberWithDefault,
    toExamMonth,
    normalizeVertical,
    schoolSupportsVertical,
    verticalMatches,
    toString,
    toArray,
    fromArray,
    toCoordinate,
    formatCurrency,
    formatDistance,
    normalizeCapacityStatus,
    isCapacityBlocked,
    CAPACITY_STATUSES
  };

})();

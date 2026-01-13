/**
 * Repositories Module
 * Data access layer for all sheet operations with caching
 *
 * STRUCTURE:
 * - Generic helpers: getCachedOrFetch, fetchSheetData
 * - Settings: getSettings, getSetting, updateSetting
 * - Entity getters: getHospitals, getSchools, etc.
 * - Specialized queries: getFixedConnection, hasNoCapacity, etc.
 * - Write operations: appendRecommendationLog, appendCoordinatorFeedback
 *
 * CACHING:
 * - Read-only data is cached for CONFIG.CACHE_DURATION_SECONDS
 * - Cache is per-script, shared across users
 * - Call clearAllCaches() to force refresh
 */

const Repositories = (function() {

  // ============================================================================
  // GENERIC HELPERS
  // ============================================================================

  /**
   * Get data from cache or fetch from sheet
   */
  function getCachedOrFetch(cacheKey, sheetName) {
    const cache = CacheService.getScriptCache();
    const cached = cache.get(cacheKey);

    if (cached) {
      try {
        return JSON.parse(cached);
      } catch (e) {
        // Cache corrupted, fetch fresh
      }
    }

    const data = fetchSheetData(sheetName);

    // Try to cache (may fail if data too large - 100KB limit)
    try {
      const jsonStr = JSON.stringify(data);
      if (jsonStr.length < 100000) {
        cache.put(cacheKey, jsonStr, CONFIG.CACHE_DURATION_SECONDS);
      }
    } catch (e) {
      Logger.log('Cache put failed for ' + cacheKey + ': ' + e.message);
    }

    return data;
  }

  /**
   * Fetch all data from a sheet and convert to array of objects
   * Headers become object keys
   */
  function fetchSheetData(sheetName) {
    const ss = getSpreadsheet();
    const sheet = ss.getSheetByName(sheetName);

    if (!sheet) {
      throw new Error('Sheet not found: ' + sheetName);
    }

    const data = sheet.getDataRange().getValues();
    if (data.length < 2) {
      return []; // Only headers or empty
    }

    const headers = data[0].map(h => Normalize.toString(h));
    const rows = data.slice(1);

    return rows
      .filter(row => row.some(cell => cell !== '')) // Skip empty rows
      .map(row => {
        const obj = {};
        headers.forEach((header, index) => {
          if (header) {
            obj[header] = row[index];
          }
        });
        return obj;
      });
  }

  // ============================================================================
  // SETTINGS
  // ============================================================================

  /**
   * Get settings as key-value object
   */
  function getSettings() {
    const cache = CacheService.getScriptCache();
    const cached = cache.get('settings');

    if (cached) {
      try {
        return JSON.parse(cached);
      } catch (e) {
        // Cache corrupted
      }
    }

    const data = fetchSheetData(CONFIG.SHEETS.SETTINGS);
    const settings = {};

    data.forEach(row => {
      const key = Normalize.toString(row.key);
      if (key) {
        settings[key] = row.value;
      }
    });

    try {
      cache.put('settings', JSON.stringify(settings), CONFIG.CACHE_DURATION_SECONDS);
    } catch (e) {
      Logger.log('Cache put failed for settings: ' + e.message);
    }

    return settings;
  }

  /**
   * Get setting value by key with optional default
   */
  function getSetting(key, defaultValue) {
    const settings = getSettings();
    const value = settings[key];
    if (value !== undefined && value !== '') {
      return value;
    }
    return defaultValue !== undefined ? defaultValue : DEFAULTS[key];
  }

  /**
   * Update a setting value in the sheet (managers only)
   */
  function updateSetting(key, value) {
    const ss = getSpreadsheet();
    const sheet = ss.getSheetByName(CONFIG.SHEETS.SETTINGS);

    if (!sheet) {
      throw new Error('Settings sheet not found');
    }

    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    const keyCol = headers.indexOf('key');
    const valueCol = headers.indexOf('value');

    if (keyCol === -1 || valueCol === -1) {
      throw new Error('Settings sheet missing key or value column');
    }

    // Find and update existing row, or append new one
    let found = false;
    for (let i = 1; i < data.length; i++) {
      if (data[i][keyCol] === key) {
        sheet.getRange(i + 1, valueCol + 1).setValue(value);
        found = true;
        break;
      }
    }

    if (!found) {
      // Append new setting
      const newRow = new Array(headers.length).fill('');
      newRow[keyCol] = key;
      newRow[valueCol] = value;
      sheet.appendRow(newRow);
    }

    // Clear settings cache
    CacheService.getScriptCache().remove('settings');
  }

  // ============================================================================
  // HOSPITALS
  // ============================================================================

  /**
   * Get all hospitals
   */
  function getHospitals() {
    return getCachedOrFetch('hospitals', CONFIG.SHEETS.HOSPITALS);
  }

  /**
   * Get hospital by ID
   */
  function getHospitalById(hospitalId) {
    const hospitals = getHospitals();
    return hospitals.find(h => h.hospital_id === hospitalId) || null;
  }

  // ============================================================================
  // SCHOOLS
  // ============================================================================

  /**
   * Get all schools
   */
  function getSchools() {
    return getCachedOrFetch('schools', CONFIG.SHEETS.SCHOOLS);
  }

  /**
   * Get school by ID
   */
  function getSchoolById(schoolId) {
    const schools = getSchools();
    return schools.find(s => s.school_id === schoolId) || null;
  }

  /**
   * Get active schools that support a vertical
   * @param {string} vertical - The vertical to filter by
   * @param {boolean} includeUnused - Include schools with unused_flag=Yes
   */
  function getActiveSchoolsForVertical(vertical, includeUnused) {
    const schools = getSchools();

    return schools.filter(school => {
      // Must be active
      if (!Normalize.toBoolean(school.is_active)) {
        return false;
      }

      // Must support vertical
      if (!Normalize.schoolSupportsVertical(school, vertical)) {
        return false;
      }

      // Check unused flag
      if (!includeUnused && Normalize.toBoolean(school.unused_flag)) {
        return false;
      }

      return true;
    });
  }

  /**
   * Get unused schools that support a vertical
   */
  function getUnusedSchoolsForVertical(vertical) {
    const schools = getSchools();

    return schools.filter(school => {
      if (!Normalize.toBoolean(school.is_active)) {
        return false;
      }
      if (!Normalize.schoolSupportsVertical(school, vertical)) {
        return false;
      }
      // Only unused schools
      return Normalize.toBoolean(school.unused_flag);
    });
  }

  // ============================================================================
  // FIXED CONNECTIONS
  // ============================================================================

  /**
   * Get all fixed connections
   */
  function getFixedConnections() {
    return getCachedOrFetch('fixedConnections', CONFIG.SHEETS.FIXED_CONNECTIONS);
  }

  /**
   * Get fixed connection for hospital and vertical
   */
  function getFixedConnection(hospitalId, vertical) {
    const connections = getFixedConnections();

    return connections.find(conn => {
      return conn.hospital_id === hospitalId &&
             Normalize.verticalMatches(conn.vertical, vertical) &&
             Normalize.toBoolean(conn.is_active);
    }) || null;
  }

  // ============================================================================
  // CAPACITY STATUS
  // Schema: school_id, vertical, exam_month, capacity_status, last_updated, notes
  // capacity_status values: high, medium, low, blocked
  // ============================================================================

  /**
   * Get all capacity status entries
   */
  function getCapacityStatus() {
    return getCachedOrFetch('capacityStatus', CONFIG.SHEETS.CAPACITY_STATUS);
  }

  /**
   * Get capacity status for a school/vertical/month
   * @returns {string|null} 'high', 'medium', 'low', 'blocked', or null if no entry
   */
  function getSchoolCapacityStatus(schoolId, vertical, examMonth) {
    const capacityList = getCapacityStatus();

    const match = capacityList.find(cap => {
      const monthMatch = Normalize.toExamMonth(cap.exam_month) === examMonth;
      const schoolMatch = cap.school_id === schoolId;
      const verticalMatch = Normalize.verticalMatches(cap.vertical, vertical);

      return schoolMatch && monthMatch && verticalMatch;
    });

    if (!match) return null;
    return Normalize.normalizeCapacityStatus(match.capacity_status);
  }

  /**
   * Check if a school is blocked (no capacity) for a specific month and vertical
   */
  function hasNoCapacity(schoolId, vertical, examMonth) {
    const status = getSchoolCapacityStatus(schoolId, vertical, examMonth);
    return status === 'blocked';
  }

  /**
   * Get set of school IDs that are blocked for a specific month and vertical
   */
  function getNoCapacitySchoolIds(vertical, examMonth) {
    const capacityList = getCapacityStatus();
    const blockedIds = new Set();

    capacityList.forEach(cap => {
      const monthMatch = Normalize.toExamMonth(cap.exam_month) === examMonth;
      const verticalMatch = Normalize.verticalMatches(cap.vertical, vertical);
      const isBlocked = Normalize.isCapacityBlocked(cap.capacity_status);

      if (monthMatch && verticalMatch && isBlocked) {
        blockedIds.add(cap.school_id);
      }
    });

    return blockedIds;
  }

  /**
   * Get capacity info for all schools for a specific month and vertical
   * @returns {Map<string, string>} Map of school_id to capacity status
   */
  function getCapacityMap(vertical, examMonth) {
    const capacityList = getCapacityStatus();
    const capacityMap = new Map();

    capacityList.forEach(cap => {
      const monthMatch = Normalize.toExamMonth(cap.exam_month) === examMonth;
      const verticalMatch = Normalize.verticalMatches(cap.vertical, vertical);

      if (monthMatch && verticalMatch) {
        const status = Normalize.normalizeCapacityStatus(cap.capacity_status);
        if (status) {
          capacityMap.set(cap.school_id, status);
        }
      }
    });

    return capacityMap;
  }

  // ============================================================================
  // HISTORICAL MOST CHOSEN
  // ============================================================================

  /**
   * Get historical most chosen entries
   */
  function getHistoricalMostChosen() {
    return getCachedOrFetch('historicalMostChosen', CONFIG.SHEETS.HISTORICAL_MOST_CHOSEN);
  }

  /**
   * Get historical most chosen school for hospital and vertical
   */
  function getHistoricalSchool(hospitalId, vertical) {
    const historical = getHistoricalMostChosen();

    return historical.find(h => {
      return h.hospital_id === hospitalId &&
             Normalize.verticalMatches(h.vertical, vertical);
    }) || null;
  }

  // ============================================================================
  // EXAM COSTS
  // ============================================================================

  /**
   * Get all exam costs
   */
  function getExamCosts() {
    return getCachedOrFetch('examCosts', CONFIG.SHEETS.EXAM_COSTS);
  }

  /**
   * Get exam costs for a school and vertical
   * Returns { oral: { typical, min, max }, practical: { typical, min, max } }
   */
  function getSchoolExamCosts(schoolId, vertical) {
    const costs = getExamCosts();

    const result = {
      oral: null,
      practical: null
    };

    costs.forEach(cost => {
      if (cost.school_id === schoolId && Normalize.verticalMatches(cost.vertical, vertical)) {
        const examType = Normalize.toString(cost.exam_type).toLowerCase();
        if (examType === 'oral') {
          result.oral = {
            typical: Normalize.toNumber(cost.cost_typical_eur),
            min: Normalize.toNumber(cost.cost_min_eur),
            max: Normalize.toNumber(cost.cost_max_eur),
            currency: cost.currency || 'EUR'
          };
        } else if (examType === 'practical') {
          result.practical = {
            typical: Normalize.toNumber(cost.cost_typical_eur),
            min: Normalize.toNumber(cost.cost_min_eur),
            max: Normalize.toNumber(cost.cost_max_eur),
            currency: cost.currency || 'EUR'
          };
        }
      }
    });

    return result;
  }

  // ============================================================================
  // TRAVEL COSTS (simplified schema - one row per hospital-school pair)
  // ============================================================================

  /**
   * Get all travel costs
   */
  function getTravelCosts() {
    return getCachedOrFetch('travelCosts', CONFIG.SHEETS.TRAVEL_COSTS);
  }

  /**
   * Get travel cost for hospital-school pair
   * Returns { typical } or null if not found
   */
  function getTravelCost(hospitalId, schoolId) {
    const costs = getTravelCosts();

    const match = costs.find(c =>
      c.hospital_id === hospitalId && c.school_id === schoolId
    );

    if (!match) {
      return null;
    }

    const typical = Normalize.toNumber(match.travel_cost_typical_eur);
    if (typical === null) {
      return null;
    }

    return { typical };
  }

  // ============================================================================
  // LOGGING (append-only)
  // ============================================================================

  /**
   * Append a row to RecommendationLog
   * Returns the generated log_id
   */
  function appendRecommendationLog(logEntry) {
    const ss = getSpreadsheet();
    const sheet = ss.getSheetByName(CONFIG.SHEETS.RECOMMENDATION_LOG);

    if (!sheet) {
      throw new Error('RecommendationLog sheet not found');
    }

    const logId = 'LOG-' + Date.now() + '-' + Math.random().toString(36).substr(2, 6);
    const timestamp = new Date().toISOString();

    const row = [
      logId,
      timestamp,
      logEntry.userEmail || '',
      logEntry.state || '',
      logEntry.hospitalId || '',
      logEntry.hospitalName || '',
      logEntry.vertical || '',
      logEntry.examMonth || '',
      logEntry.recommendationType || '',
      logEntry.top1SchoolId || '',
      logEntry.top2SchoolId || '',
      logEntry.top3SchoolId || '',
      logEntry.top10SchoolIds || '',
      logEntry.fixedSchoolId || '',
      logEntry.historicalSchoolId || '',
      logEntry.typicalTotalCostTop1 !== null ? logEntry.typicalTotalCostTop1 : '',
      logEntry.flagAboveReimbursementTop1 ? 'Yes' : 'No',
      logEntry.distanceStatusTop1 || '',
      logEntry.escalationReason || ''
    ];

    sheet.appendRow(row);

    return logId;
  }

  /**
   * Append a row to CoordinatorFeedback
   * Returns the generated feedback_id
   */
  function appendCoordinatorFeedback(feedbackEntry) {
    const ss = getSpreadsheet();
    const sheet = ss.getSheetByName(CONFIG.SHEETS.COORDINATOR_FEEDBACK);

    if (!sheet) {
      throw new Error('CoordinatorFeedback sheet not found');
    }

    const feedbackId = 'FB-' + Date.now() + '-' + Math.random().toString(36).substr(2, 6);
    const timestamp = new Date().toISOString();

    const row = [
      feedbackId,
      timestamp,
      feedbackEntry.userEmail || '',
      feedbackEntry.logId || '',
      feedbackEntry.chosenSchoolId || '',
      feedbackEntry.chosenRank || '',
      feedbackEntry.decision || '',
      feedbackEntry.reasonCode || '',
      feedbackEntry.comment || ''
    ];

    sheet.appendRow(row);

    return feedbackId;
  }

  // ============================================================================
  // PUBLIC API
  // ============================================================================

  return {
    // Settings
    getSettings,
    getSetting,
    updateSetting,

    // Hospitals
    getHospitals,
    getHospitalById,

    // Schools
    getSchools,
    getSchoolById,
    getActiveSchoolsForVertical,
    getUnusedSchoolsForVertical,

    // Fixed connections
    getFixedConnections,
    getFixedConnection,

    // Capacity
    getCapacityStatus,
    getSchoolCapacityStatus,
    hasNoCapacity,
    getNoCapacitySchoolIds,
    getCapacityMap,

    // Historical
    getHistoricalMostChosen,
    getHistoricalSchool,

    // Costs
    getExamCosts,
    getSchoolExamCosts,
    getTravelCosts,
    getTravelCost,

    // Logging
    appendRecommendationLog,
    appendCoordinatorFeedback
  };

})();

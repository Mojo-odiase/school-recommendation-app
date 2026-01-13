/**
 * Config Module
 * Centralized configuration and access control
 */

// ============================================================================
// STATIC CONFIGURATION
// ============================================================================

const CONFIG = {
  // Replace this with your actual spreadsheet ID after creating the sheet
  SPREADSHEET_ID: 'YOUR_SPREADSHEET_ID_HERE',

  // Sheet names - must match exactly
  SHEETS: {
    SETTINGS: 'Settings',
    HOSPITALS: 'Hospitals',
    SCHOOLS: 'Schools',
    FIXED_CONNECTIONS: 'FixedConnections',
    CAPACITY_STATUS: 'CapacityStatus',
    HISTORICAL_MOST_CHOSEN: 'HistoricalMostChosen',
    EXAM_COSTS: 'ExamCosts',
    TRAVEL_COSTS: 'TravelCosts',
    RECOMMENDATION_LOG: 'RecommendationLog',
    COORDINATOR_FEEDBACK: 'CoordinatorFeedback'
  },

  // Available verticals (courses)
  VERTICALS: ['Nurse', 'OTA/ATA'],

  // Cache duration in seconds (5 minutes)
  CACHE_DURATION_SECONDS: 300
};

// ============================================================================
// DEFAULT SETTINGS VALUES
// ============================================================================

const DEFAULTS = {
  // Scoring multipliers
  distance_multiplier: 2,
  pass_rate_multiplier: 10,
  importance_multiplier: 25,

  // Distance thresholds
  distance_threshold_km: 100,
  distance_penalty_per_km: 10,

  // Missing data handling
  missing_data_multiplier: 0.8,
  missing_exam_cost_multiplier: 0.8,
  missing_travel_multiplier: 0.9,

  // Cost thresholds
  reimbursement_threshold_eur: 900,

  // Results limits
  max_results_default: 3,
  max_results_expanded: 10,
  max_unused_schools: 5,

  // Manager emails (comma-separated)
  manager_emails: ''
};

// ============================================================================
// ACCESS CONTROL (with permission error handling)
// ============================================================================

/**
 * Get current user's email safely
 * Returns 'unknown' if permission denied
 */
function getCurrentUserEmail() {
  try {
    const email = Session.getActiveUser().getEmail();
    return email || 'unknown';
  } catch (e) {
    Logger.log('getCurrentUserEmail error: ' + e.message);
    return 'unknown';
  }
}

/**
 * Check if the current user is a manager
 * Returns true if we can't determine (fail open for usability)
 */
function isManager() {
  try {
    const userEmail = Session.getActiveUser().getEmail();

    // If we can't get email, allow access
    if (!userEmail) {
      return true;
    }

    const managerEmails = getManagerEmails();

    // If no managers defined, everyone is a manager
    if (managerEmails.length === 0) {
      return true;
    }

    return managerEmails.includes(userEmail.toLowerCase());
  } catch (e) {
    Logger.log('isManager error: ' + e.message);
    // Fail open - allow access if we can't check
    return true;
  }
}

/**
 * Get list of manager emails from settings
 */
function getManagerEmails() {
  try {
    const settings = Repositories.getSettings();
    const emailsStr = settings.manager_emails || DEFAULTS.manager_emails;

    if (!emailsStr) return [];

    return emailsStr
      .split(',')
      .map(e => e.trim().toLowerCase())
      .filter(e => e.length > 0);
  } catch (e) {
    Logger.log('Error getting manager emails: ' + e.message);
    return [];
  }
}

/**
 * Get user's role information for UI
 */
function getUserRole() {
  return {
    email: getCurrentUserEmail(),
    isManager: isManager()
  };
}

// ============================================================================
// SETTINGS HELPERS
// ============================================================================

/**
 * Get a setting value with fallback to default
 */
function getSettingWithDefault(key) {
  try {
    const settings = Repositories.getSettings();
    if (settings[key] !== undefined && settings[key] !== '') {
      return settings[key];
    }
  } catch (e) {
    Logger.log('Error getting setting ' + key + ': ' + e.message);
  }
  return DEFAULTS[key];
}

/**
 * Get all settings merged with defaults
 */
function getAllSettings() {
  const settings = {};

  // Start with defaults
  Object.keys(DEFAULTS).forEach(key => {
    settings[key] = DEFAULTS[key];
  });

  // Override with sheet values
  try {
    const sheetSettings = Repositories.getSettings();
    Object.keys(sheetSettings).forEach(key => {
      if (sheetSettings[key] !== undefined && sheetSettings[key] !== '') {
        settings[key] = sheetSettings[key];
      }
    });
  } catch (e) {
    Logger.log('Error loading sheet settings: ' + e.message);
  }

  return settings;
}

/**
 * Generate exam month options (next 12 months)
 */
function getExamMonthOptions() {
  const months = [];
  const now = new Date();

  for (let i = 0; i < 12; i++) {
    const date = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    months.push(`${year}-${month}`);
  }

  return months;
}

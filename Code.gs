/**
 * School Recommendation Web App - Main Entry Point
 */

// ============================================================================
// WEB APP ENTRY POINTS
// ============================================================================

/**
 * Serves the main HTML page
 */
function doGet(e) {
  try {
    const page = e.parameter.page || 'index';

    // Only allow manager.html for managers
    if (page === 'manager' && !isManager()) {
      return HtmlService.createHtmlOutput('Access denied. Manager permissions required.');
    }

    const template = HtmlService.createTemplateFromFile(page);
    template.userEmail = getCurrentUserEmail();
    template.isManager = isManager();
    template.webAppUrl = ScriptApp.getService().getUrl();

    return template.evaluate()
      .setTitle('School Recommendation Tool')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  } catch (error) {
    Logger.log('Error in doGet: ' + error.message);
    return HtmlService.createHtmlOutput(
      '<h1>Error loading page</h1>' +
      '<p>Error: ' + error.message + '</p>' +
      '<p>Please re-authorize the app and try again.</p>'
    );
  }
}

/**
 * Include HTML files (for modular HTML/CSS/JS)
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/**
 * Get the deployed web app URL
 */
function getWebAppUrl() {
  return ScriptApp.getService().getUrl();
}

// ============================================================================
// CLIENT-FACING API FUNCTIONS
// ============================================================================

/**
 * Get initial data needed to populate the form
 */
function getInitialData() {
  try {
    const hospitals = Repositories.getHospitals();
    const activeHospitals = hospitals.filter(h => Normalize.toBoolean(h.is_active));
    const states = [...new Set(activeHospitals.map(h => h.state))].sort();

    return {
      success: true,
      data: {
        states: states,
        verticals: CONFIG.VERTICALS,
        examMonths: getExamMonthOptions(),
        userRole: getUserRole()
      }
    };
  } catch (error) {
    Logger.log('Error in getInitialData: ' + error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Get hospitals filtered by state
 */
function getHospitalsByState(state) {
  try {
    if (!state) {
      return { success: false, error: 'State is required' };
    }

    const hospitals = Repositories.getHospitals();
    const filtered = hospitals
      .filter(h => h.state === state && Normalize.toBoolean(h.is_active))
      .map(h => ({ id: h.hospital_id, name: h.hospital_name }))
      .sort((a, b) => a.name.localeCompare(b.name));

    return { success: true, data: filtered };
  } catch (error) {
    Logger.log('Error in getHospitalsByState: ' + error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Get recommendations based on input parameters
 */
function getRecommendations(params) {
  try {
    const validation = validateRecommendationParams(params);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    const userEmail = getCurrentUserEmail();
    const result = Recommend.getRecommendations({
      ...params,
      userEmail: userEmail
    });

    return { success: true, data: result };
  } catch (error) {
    Logger.log('Error in getRecommendations: ' + error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Get unused schools near a hospital
 */
function getUnusedSchools(hospitalId, vertical, limit) {
  try {
    if (!hospitalId || !vertical) {
      return { success: false, error: 'Hospital and vertical are required' };
    }

    const result = Recommend.getUnusedSchools(hospitalId, vertical, limit);
    return { success: true, data: result };
  } catch (error) {
    Logger.log('Error in getUnusedSchools: ' + error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Submit coordinator feedback
 */
function submitFeedback(feedbackData) {
  try {
    const validation = validateFeedbackParams(feedbackData);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    const userEmail = getCurrentUserEmail();
    const result = Logging.recordFeedback({
      ...feedbackData,
      userEmail: userEmail
    });

    return { success: true, data: result };
  } catch (error) {
    Logger.log('Error in submitFeedback: ' + error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Get current settings (managers only)
 */
function getSettingsForManager() {
  try {
    if (!isManager()) {
      return { success: false, error: 'Manager access required' };
    }

    return { success: true, data: getAllSettings() };
  } catch (error) {
    Logger.log('Error in getSettingsForManager: ' + error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Update a setting value (managers only)
 */
function updateSetting(key, value) {
  try {
    if (!isManager()) {
      return { success: false, error: 'Manager access required' };
    }

    Repositories.updateSetting(key, value);
    return { success: true };
  } catch (error) {
    Logger.log('Error in updateSetting: ' + error.message);
    return { success: false, error: error.message };
  }
}

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

function validateRecommendationParams(params) {
  if (!params) {
    return { valid: false, error: 'Parameters are required' };
  }
  if (!params.state) {
    return { valid: false, error: 'State is required' };
  }
  if (!params.hospitalId) {
    return { valid: false, error: 'Hospital is required' };
  }
  if (!params.vertical) {
    return { valid: false, error: 'Vertical is required' };
  }
  if (!params.examMonth || !/^\d{4}-\d{2}$/.test(params.examMonth)) {
    return { valid: false, error: 'Exam month is required (format: YYYY-MM)' };
  }
  return { valid: true };
}

function validateFeedbackParams(params) {
  if (!params) {
    return { valid: false, error: 'Feedback data is required' };
  }
  if (!params.logId) {
    return { valid: false, error: 'Log ID is required' };
  }
  if (!params.decision) {
    return { valid: false, error: 'Decision is required' };
  }
  return { valid: true };
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Get the connected spreadsheet
 */
function getSpreadsheet() {
  return SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
}

/**
 * Clear all caches
 */
function clearAllCaches() {
  const cache = CacheService.getScriptCache();
  const cacheKeys = [
    'settings', 'hospitals', 'schools', 'fixedConnections',
    'capacityStatus', 'historicalMostChosen', 'examCosts', 'travelCosts'
  ];
  cache.removeAll(cacheKeys);
  return { success: true, message: 'All caches cleared' };
}

/**
 * Test function for debugging
 */
function testManagerPage() {
  try {
    const fakeEvent = { parameter: { page: 'manager' } };
    const output = doGet(fakeEvent);
    Logger.log('Success! Content length: ' + output.getContent().length);
    Logger.log('First 500 chars: ' + output.getContent().substring(0, 500));
  } catch (e) {
    Logger.log('Error: ' + e.message);
    Logger.log('Stack: ' + e.stack);
  }
}

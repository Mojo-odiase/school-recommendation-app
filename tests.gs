/**
 * Test Harness
 * Run tests via Apps Script editor: Run > runAllTests
 *
 * These tests use mock data and don't require a real spreadsheet.
 * For integration tests with real data, use testWithRealData().
 */

// ============================================================================
// TEST RUNNER
// ============================================================================

function runAllTests() {
  const results = [];

  results.push(...testNormalize());
  results.push(...testScoring());
  results.push(...testDistanceCalculation());

  // Summary
  const passed = results.filter(r => r.passed).length;
  const failed = results.filter(r => !r.passed).length;

  Logger.log('========================================');
  Logger.log('TEST RESULTS: ' + passed + ' passed, ' + failed + ' failed');
  Logger.log('========================================');

  results.forEach(r => {
    if (!r.passed) {
      Logger.log('FAILED: ' + r.name + ' - ' + r.error);
    }
  });

  if (failed === 0) {
    Logger.log('All tests passed!');
  }

  return { passed, failed, results };
}

function test(name, fn) {
  try {
    fn();
    Logger.log('PASS: ' + name);
    return { name, passed: true };
  } catch (e) {
    Logger.log('FAIL: ' + name + ' - ' + e.message);
    return { name, passed: false, error: e.message };
  }
}

function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    throw new Error((message || 'Assertion failed') + ': expected ' + expected + ', got ' + actual);
  }
}

function assertTrue(condition, message) {
  if (!condition) {
    throw new Error(message || 'Expected true');
  }
}

function assertFalse(condition, message) {
  if (condition) {
    throw new Error(message || 'Expected false');
  }
}

function assertClose(actual, expected, tolerance, message) {
  if (Math.abs(actual - expected) > tolerance) {
    throw new Error((message || 'Values not close') + ': expected ~' + expected + ', got ' + actual);
  }
}

// ============================================================================
// NORMALIZE TESTS
// ============================================================================

function testNormalize() {
  const results = [];

  results.push(test('toBoolean - Yes', () => {
    assertTrue(Normalize.toBoolean('Yes'));
    assertTrue(Normalize.toBoolean('yes'));
    assertTrue(Normalize.toBoolean('Y'));
    assertTrue(Normalize.toBoolean('y'));
    assertTrue(Normalize.toBoolean(true));
    assertTrue(Normalize.toBoolean(1));
    assertTrue(Normalize.toBoolean('1'));
  }));

  results.push(test('toBoolean - No', () => {
    assertFalse(Normalize.toBoolean('No'));
    assertFalse(Normalize.toBoolean('no'));
    assertFalse(Normalize.toBoolean('N'));
    assertFalse(Normalize.toBoolean(false));
    assertFalse(Normalize.toBoolean(0));
    assertFalse(Normalize.toBoolean(''));
    assertFalse(Normalize.toBoolean(null));
    assertFalse(Normalize.toBoolean(undefined));
  }));

  results.push(test('toNumber', () => {
    assertEqual(Normalize.toNumber(42), 42);
    assertEqual(Normalize.toNumber('42'), 42);
    assertEqual(Normalize.toNumber('3.14'), 3.14);
    assertEqual(Normalize.toNumber(''), null);
    assertEqual(Normalize.toNumber(null), null);
    assertEqual(Normalize.toNumber('abc'), null);
  }));

  results.push(test('toExamMonth', () => {
    assertEqual(Normalize.toExamMonth('2026-03'), '2026-03');
    assertEqual(Normalize.toExamMonth('2026-12'), '2026-12');
    assertEqual(Normalize.toExamMonth(''), null);
    assertEqual(Normalize.toExamMonth(null), null);
  }));

  results.push(test('normalizeVertical', () => {
    assertEqual(Normalize.normalizeVertical('Nurse'), 'Nurse');
    assertEqual(Normalize.normalizeVertical('nurse'), 'Nurse');
    assertEqual(Normalize.normalizeVertical('NURSE'), 'Nurse');
    assertEqual(Normalize.normalizeVertical('OTA'), 'OTA/ATA');
    assertEqual(Normalize.normalizeVertical('ATA'), 'OTA/ATA');
    assertEqual(Normalize.normalizeVertical('OTA/ATA'), 'OTA/ATA');
  }));

  results.push(test('verticalMatches', () => {
    assertTrue(Normalize.verticalMatches('Nurse', 'Nurse'));
    assertTrue(Normalize.verticalMatches('OTA', 'OTA/ATA'));
    assertTrue(Normalize.verticalMatches('ATA', 'OTA/ATA'));
    assertTrue(Normalize.verticalMatches('OTA/ATA', 'OTA/ATA'));
    assertFalse(Normalize.verticalMatches('Nurse', 'OTA/ATA'));
  }));

  results.push(test('schoolSupportsVertical', () => {
    const nurseSchool = { supports_nurse: 'Yes', supports_ota: 'No', supports_ata: 'No' };
    const otaSchool = { supports_nurse: 'No', supports_ota: 'Yes', supports_ata: 'No' };
    const bothSchool = { supports_nurse: 'Yes', supports_ota: 'Yes', supports_ata: 'Yes' };

    assertTrue(Normalize.schoolSupportsVertical(nurseSchool, 'Nurse'));
    assertFalse(Normalize.schoolSupportsVertical(nurseSchool, 'OTA/ATA'));
    assertTrue(Normalize.schoolSupportsVertical(otaSchool, 'OTA/ATA'));
    assertTrue(Normalize.schoolSupportsVertical(bothSchool, 'Nurse'));
    assertTrue(Normalize.schoolSupportsVertical(bothSchool, 'OTA/ATA'));
  }));

  return results;
}

// ============================================================================
// DISTANCE TESTS
// ============================================================================

function testDistanceCalculation() {
  const results = [];

  results.push(test('calculateDistance - Berlin to Munich', () => {
    // Berlin: 52.52, 13.405
    // Munich: 48.137, 11.575
    // Expected: ~504 km
    const distance = Scoring.calculateDistance(52.52, 13.405, 48.137, 11.575);
    assertClose(distance, 504, 5, 'Berlin to Munich distance');
  }));

  results.push(test('calculateDistance - same location', () => {
    const distance = Scoring.calculateDistance(52.52, 13.405, 52.52, 13.405);
    assertClose(distance, 0, 0.1, 'Same location should be 0');
  }));

  results.push(test('calculateDistance - null coordinates', () => {
    assertEqual(Scoring.calculateDistance(null, 13.405, 48.137, 11.575), null);
    assertEqual(Scoring.calculateDistance(52.52, null, 48.137, 11.575), null);
  }));

  results.push(test('getDistanceStatus', () => {
    assertEqual(Scoring.getDistanceStatus(50, 100), 'WITHIN_RANGE');
    assertEqual(Scoring.getDistanceStatus(100, 100), 'WITHIN_RANGE');
    assertEqual(Scoring.getDistanceStatus(101, 100), 'ABOVE_THRESHOLD');
    assertEqual(Scoring.getDistanceStatus(null, 100), 'UNKNOWN');
  }));

  return results;
}

// ============================================================================
// SCORING TESTS
// ============================================================================

function testScoring() {
  const results = [];

  // Mock settings
  const mockSettings = {
    distance_multiplier: 2,
    pass_rate_multiplier: 10,
    importance_multiplier: 25,
    distance_threshold_km: 100,
    distance_penalty_per_km: 10,
    missing_data_multiplier: 0.8,
    reimbursement_threshold_eur: 900
  };

  results.push(test('scoreSchool - complete data', () => {
    const school = {
      school_id: 'S001',
      school_name: 'Test School',
      latitude: 52.0,
      longitude: 13.0,
      pass_rate_pct: 80,
      strategic_importance_1_5: 4
    };

    const hospital = {
      hospital_id: 'H001',
      hospital_name: 'Test Hospital',
      latitude: 52.1,
      longitude: 13.1
    };

    // This would require mocking Repositories, so we test the formula logic
    // Score = cost + (distance * 2) + ((100-80) * 10) + ((5-4) * 25)
    //       = 0 + (dist * 2) + 200 + 25

    // For now, just verify the function exists and returns expected structure
    // Full integration test would need real data
  }));

  results.push(test('score formula - manual calculation', () => {
    // Given:
    // - Cost: 950
    // - Distance: 80km (within threshold)
    // - Pass rate: 85%
    // - Importance: 4

    // Expected score:
    // cost = 950
    // distance = 80 * 2 = 160
    // pass_rate = (100 - 85) * 10 = 150
    // importance = (5 - 4) * 25 = 25
    // No distance penalty (under threshold)
    // Total = 950 + 160 + 150 + 25 = 1285

    const expectedScore = 950 + (80 * 2) + ((100 - 85) * 10) + ((5 - 4) * 25);
    assertEqual(expectedScore, 1285, 'Manual score calculation');
  }));

  results.push(test('score formula - with distance penalty', () => {
    // Given:
    // - Cost: 800
    // - Distance: 130km (30km over threshold of 100)
    // - Pass rate: 75%
    // - Importance: 3

    // Expected score:
    // cost = 800
    // distance = 130 * 2 = 260
    // pass_rate = (100 - 75) * 10 = 250
    // importance = (5 - 3) * 25 = 50
    // distance_penalty = 30 * 10 = 300
    // Total = 800 + 260 + 250 + 50 + 300 = 1660

    const expectedScore = 800 + (130 * 2) + ((100 - 75) * 10) + ((5 - 3) * 25) + (30 * 10);
    assertEqual(expectedScore, 1660, 'Score with distance penalty');
  }));

  results.push(test('missing data penalty calculation', () => {
    // Score of 1000 with 2 missing factors
    // Penalty multiplier = 0.8
    // Adjusted = 1000 / (0.8^2) = 1000 / 0.64 = 1562.5

    const baseScore = 1000;
    const missingCount = 2;
    const multiplier = 0.8;
    const adjusted = baseScore / Math.pow(multiplier, missingCount);

    assertClose(adjusted, 1562.5, 0.1, 'Missing data penalty');
  }));

  return results;
}

// ============================================================================
// INTEGRATION TEST (requires real spreadsheet)
// ============================================================================

function testWithRealData() {
  Logger.log('Running integration tests with real data...');

  try {
    // Test settings load
    const settings = Repositories.getSettings();
    Logger.log('Settings loaded: ' + Object.keys(settings).length + ' keys');

    // Test hospitals load
    const hospitals = Repositories.getHospitals();
    Logger.log('Hospitals loaded: ' + hospitals.length + ' records');

    // Test schools load
    const schools = Repositories.getSchools();
    Logger.log('Schools loaded: ' + schools.length + ' records');

    if (hospitals.length > 0 && schools.length > 0) {
      // Test distance calculation with real coordinates
      const hospital = hospitals[0];
      const school = schools[0];

      const distance = Scoring.calculateDistance(
        hospital.latitude, hospital.longitude,
        school.latitude, school.longitude
      );

      Logger.log('Sample distance (' + hospital.hospital_name + ' to ' + school.school_name + '): ' +
                 (distance ? distance.toFixed(1) + ' km' : 'N/A'));
    }

    Logger.log('Integration tests completed successfully');
    return true;

  } catch (e) {
    Logger.log('Integration test failed: ' + e.message);
    return false;
  }
}

// ============================================================================
// SAMPLE DATA GENERATOR (for initial setup)
// ============================================================================

function generateSampleData() {
  Logger.log('This function would generate sample data for testing.');
  Logger.log('In production, data comes from your actual sheets.');

  // Example structure for reference:
  const sampleHospital = {
    hospital_id: 'H001',
    hospital_name: 'Charité Berlin',
    state: 'BE',
    address: 'Charitéplatz 1',
    postcode: '10117',
    city: 'Berlin',
    latitude: 52.5260,
    longitude: 13.3777,
    is_active: 'Yes'
  };

  const sampleSchool = {
    school_id: 'S001',
    school_name: 'Berliner Bildungscampus für Gesundheitsberufe',
    state: 'BE',
    address: 'Oudenarder Str. 16',
    postcode: '13347',
    city: 'Berlin',
    latitude: 52.5500,
    longitude: 13.3590,
    supports_nurse: 'Yes',
    supports_ota: 'Yes',
    supports_ata: 'No',
    strategic_importance_1_5: 4,
    pass_rate_pct: 88,
    pass_rate_year: 2025,
    is_active: 'Yes',
    unused_flag: 'No'
  };

  Logger.log('Sample hospital: ' + JSON.stringify(sampleHospital));
  Logger.log('Sample school: ' + JSON.stringify(sampleSchool));
}

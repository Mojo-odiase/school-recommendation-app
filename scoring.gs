/**
 * Scoring Module
 * Handles distance calculation, cost aggregation, and school scoring
 *
 * SCORING FORMULA:
 * score = cost + (distance × distance_multiplier)
 *       + ((100 - pass_rate) × pass_rate_multiplier)
 *       + ((5 - importance) × importance_multiplier)
 *       + soft_distance_penalty
 *
 * Lower score = better recommendation
 *
 * Missing data: score is divided by (missing_data_multiplier ^ missing_count)
 * This pushes schools with incomplete data down the ranking.
 */

const Scoring = (function() {

  // ============================================================================
  // DISTANCE CALCULATION
  // ============================================================================

  /**
   * Calculate distance between two points using Haversine formula
   * Returns distance in kilometers
   *
   * @param {number} lat1 - Latitude of point 1
   * @param {number} lon1 - Longitude of point 1
   * @param {number} lat2 - Latitude of point 2
   * @param {number} lon2 - Longitude of point 2
   * @returns {number|null} Distance in km, or null if coordinates invalid
   */
  function calculateDistance(lat1, lon1, lat2, lon2) {
    // Validate coordinates
    lat1 = Normalize.toNumber(lat1);
    lon1 = Normalize.toNumber(lon1);
    lat2 = Normalize.toNumber(lat2);
    lon2 = Normalize.toNumber(lon2);

    if (lat1 === null || lon1 === null || lat2 === null || lon2 === null) {
      return null;
    }

    const R = 6371; // Earth's radius in km
    const dLat = toRadians(lat2 - lat1);
    const dLon = toRadians(lon2 - lon1);

    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  }

  /**
   * Convert degrees to radians
   */
  function toRadians(degrees) {
    return degrees * (Math.PI / 180);
  }

  /**
   * Get distance status based on threshold
   *
   * @param {number|null} distanceKm
   * @param {number} thresholdKm
   * @returns {string} 'WITHIN_RANGE' | 'ABOVE_THRESHOLD' | 'UNKNOWN'
   */
  function getDistanceStatus(distanceKm, thresholdKm) {
    if (distanceKm === null) {
      return 'UNKNOWN';
    }
    return distanceKm <= thresholdKm ? 'WITHIN_RANGE' : 'ABOVE_THRESHOLD';
  }

  // ============================================================================
  // COST CALCULATION
  // ============================================================================

  /**
   * Calculate total typical cost for a school-hospital pair
   *
   * @param {string} schoolId
   * @param {string} hospitalId
   * @param {string} vertical
   * @returns {Object} { total, oral, practical, travel, missingParts: [] }
   */
  function calculateTotalCost(schoolId, hospitalId, vertical) {
    const examCosts = Repositories.getSchoolExamCosts(schoolId, vertical);
    const travelCost = Repositories.getTravelCost(hospitalId, schoolId);

    const result = {
      total: 0,
      oral: null,
      practical: null,
      travel: null,
      missingParts: []
    };

    // Oral cost
    if (examCosts.oral && examCosts.oral.typical !== null) {
      result.oral = examCosts.oral.typical;
      result.total += result.oral;
    } else {
      result.missingParts.push('oral');
    }

    // Practical cost
    if (examCosts.practical && examCosts.practical.typical !== null) {
      result.practical = examCosts.practical.typical;
      result.total += result.practical;
    } else {
      result.missingParts.push('practical');
    }

    // Travel cost
    if (travelCost && travelCost.typical !== null) {
      result.travel = travelCost.typical;
      result.total += result.travel;
    } else {
      result.missingParts.push('travel');
    }

    return result;
  }

  // ============================================================================
  // SCORING
  // ============================================================================

  /**
   * Calculate score for a single school
   * Lower score = better recommendation
   *
   * @param {Object} params
   * @param {Object} params.school - School object
   * @param {Object} params.hospital - Hospital object
   * @param {string} params.vertical - Vertical name
   * @param {Object} params.settings - Settings object
   * @returns {Object} Scored school with all details
   */
  function scoreSchool(params) {
    const { school, hospital, vertical, settings } = params;

    // Get settings with defaults
    const distanceMultiplier = Normalize.toNumberWithDefault(settings.distance_multiplier, DEFAULTS.distance_multiplier);
    const passRateMultiplier = Normalize.toNumberWithDefault(settings.pass_rate_multiplier, DEFAULTS.pass_rate_multiplier);
    const importanceMultiplier = Normalize.toNumberWithDefault(settings.importance_multiplier, DEFAULTS.importance_multiplier);
    const distanceThreshold = Normalize.toNumberWithDefault(settings.distance_threshold_km, DEFAULTS.distance_threshold_km);
    const distancePenaltyPerKm = Normalize.toNumberWithDefault(settings.distance_penalty_per_km, DEFAULTS.distance_penalty_per_km);
    const missingDataMultiplier = Normalize.toNumberWithDefault(settings.missing_data_multiplier, DEFAULTS.missing_data_multiplier);
    const missingExamCostMultiplier = Normalize.toNumberWithDefault(settings.missing_exam_cost_multiplier, DEFAULTS.missing_exam_cost_multiplier);
    const missingTravelMultiplier = Normalize.toNumberWithDefault(settings.missing_travel_multiplier, DEFAULTS.missing_travel_multiplier);
    const reimbursementThreshold = Normalize.toNumberWithDefault(settings.reimbursement_threshold_eur, DEFAULTS.reimbursement_threshold_eur);

    // Calculate distance
    const distanceKm = calculateDistance(
      hospital.latitude, hospital.longitude,
      school.latitude, school.longitude
    );

    const distanceStatus = getDistanceStatus(distanceKm, distanceThreshold);

    // Calculate costs
    const costs = calculateTotalCost(school.school_id, hospital.hospital_id, vertical);

    // Get school attributes
    const passRate = Normalize.toNumber(school.pass_rate_pct);
    const importance = Normalize.toNumber(school.strategic_importance_1_5);

    // Track missing data for scoring adjustment
    const missingFactors = [];

    // Build score components
    let score = 0;

    // Cost component (direct euros)
    // Always add whatever cost data we have (even if 0)
    // Missing cost parts are tracked in costs.missingParts
    score += costs.total;

    // Distance component
    if (distanceKm !== null) {
      score += distanceKm * distanceMultiplier;

      // Soft penalty for exceeding threshold
      if (distanceKm > distanceThreshold) {
        const excess = distanceKm - distanceThreshold;
        score += excess * distancePenaltyPerKm;
      }
    } else {
      missingFactors.push('distance');
    }

    // Pass rate component (inverted: higher pass rate = lower score)
    if (passRate !== null) {
      score += (100 - passRate) * passRateMultiplier;
    } else {
      missingFactors.push('pass_rate');
    }

    // Strategic importance component (inverted: higher importance = lower score)
    if (importance !== null) {
      score += (5 - importance) * importanceMultiplier;
    } else {
      missingFactors.push('importance');
    }

    // Apply missing data penalty (divide score, pushing incomplete schools down)
    // Dividing by a number < 1 increases the score (makes it worse)

    // missingFactors: distance, pass_rate, importance (0.8 each)
    if (missingFactors.length > 0 && missingDataMultiplier > 0 && missingDataMultiplier < 1) {
      score = score / Math.pow(missingDataMultiplier, missingFactors.length);
    }

    // Exam costs: oral, practical (0.8 each, so both missing = 0.64)
    const missingExamCosts = costs.missingParts.filter(p => p === 'oral' || p === 'practical').length;
    if (missingExamCosts > 0 && missingExamCostMultiplier > 0 && missingExamCostMultiplier < 1) {
      score = score / Math.pow(missingExamCostMultiplier, missingExamCosts);
    }

    // Travel cost (0.9 - smaller penalty)
    const missingTravel = costs.missingParts.includes('travel') ? 1 : 0;
    if (missingTravel > 0 && missingTravelMultiplier > 0 && missingTravelMultiplier < 1) {
      score = score / missingTravelMultiplier;
    }

    // Check reimbursement threshold
    const aboveReimbursement = costs.total > reimbursementThreshold;

    // Determine confidence level
    const allMissing = [...missingFactors, ...costs.missingParts];
    const lowConfidence = allMissing.length > 0;

    return {
      schoolId: school.school_id,
      schoolName: school.school_name,
      school: school,

      // Distance
      distanceKm: distanceKm !== null ? Math.round(distanceKm * 10) / 10 : null,
      distanceStatus: distanceStatus,

      // Costs
      costTotal: costs.total,
      costOral: costs.oral,
      costPractical: costs.practical,
      costTravel: costs.travel,

      // School attributes
      passRate: passRate,
      strategicImportance: importance,

      // Scoring
      score: Math.round(score * 100) / 100,
      missingData: allMissing,
      lowConfidence: lowConfidence,

      // Flags
      aboveReimbursement: aboveReimbursement,
      reimbursementThreshold: reimbursementThreshold
    };
  }

  /**
   * Score and rank multiple schools
   *
   * @param {Object[]} schools - Array of school objects
   * @param {Object} hospital - Hospital object
   * @param {string} vertical - Vertical name
   * @param {Object} settings - Settings object
   * @returns {Object[]} Scored and sorted schools (best first)
   */
  function scoreAndRankSchools(schools, hospital, vertical, settings) {
    const scored = schools.map(school => scoreSchool({
      school,
      hospital,
      vertical,
      settings
    }));

    // Sort by score ascending (lower = better)
    scored.sort((a, b) => a.score - b.score);

    // Add rank
    scored.forEach((s, index) => {
      s.rank = index + 1;
    });

    return scored;
  }

  /**
   * Get unused schools sorted by distance only (no scoring)
   *
   * @param {Object[]} unusedSchools - Array of unused school objects
   * @param {Object} hospital - Hospital object
   * @param {number} limit - Max results
   * @returns {Object[]} Schools sorted by distance
   */
  function sortUnusedByDistance(unusedSchools, hospital, limit) {
    const withDistance = unusedSchools.map(school => {
      const distanceKm = calculateDistance(
        hospital.latitude, hospital.longitude,
        school.latitude, school.longitude
      );

      return {
        schoolId: school.school_id,
        schoolName: school.school_name,
        school: school,
        distanceKm: distanceKm !== null ? Math.round(distanceKm * 10) / 10 : null,
        isUnused: true
      };
    });

    // Sort by distance (nulls last)
    withDistance.sort((a, b) => {
      if (a.distanceKm === null && b.distanceKm === null) return 0;
      if (a.distanceKm === null) return 1;
      if (b.distanceKm === null) return -1;
      return a.distanceKm - b.distanceKm;
    });

    return withDistance.slice(0, limit);
  }

  // ============================================================================
  // PUBLIC API
  // ============================================================================

  return {
    calculateDistance,
    getDistanceStatus,
    calculateTotalCost,
    scoreSchool,
    scoreAndRankSchools,
    sortUnusedByDistance
  };

})();

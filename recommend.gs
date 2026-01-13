/**
 * Recommend Module
 * Core decision logic for school recommendations
 *
 * DECISION HIERARCHY:
 * 1. Check for fixed connection (hospital + vertical)
 *    - If exists, in same state, and has capacity → return fixed school
 *    - If exists but wrong state or no capacity → escalate
 * 2. If no fixed connection:
 *    - Build candidate schools (active, supports vertical, SAME STATE, has capacity)
 *    - Score and rank candidates
 *    - Return top N results
 * 3. If no eligible schools in state → escalate
 *
 * CONSTRAINTS:
 * - Schools must be in the same state as the hospital (including fixed connections)
 *
 * All requests are logged to RecommendationLog.
 */

const Recommend = (function() {

  /**
   * Main entry point for getting recommendations
   *
   * @param {Object} params
   * @param {string} params.state - Selected state
   * @param {string} params.hospitalId - Hospital ID
   * @param {string} params.vertical - Vertical (Nurse or OTA/ATA)
   * @param {string} params.examMonth - Exam month (YYYY-MM)
   * @param {boolean} params.showExpanded - Show top 10 instead of top 3
   * @param {string} params.userEmail - Current user's email
   * @returns {Object} Recommendation result
   */
  function getRecommendations(params) {
    const { state, hospitalId, vertical, examMonth, showExpanded, userEmail } = params;

    // Load settings and hospital
    const settings = getAllSettings();
    const hospital = Repositories.getHospitalById(hospitalId);

    if (!hospital) {
      return createEscalationResult({
        reason: 'Hospital not found: ' + hospitalId,
        params, settings, hospital: null
      });
    }

    // Determine result limit
    const maxDefault = Normalize.toNumberWithDefault(settings.max_results_default, DEFAULTS.max_results_default);
    const maxExpanded = Normalize.toNumberWithDefault(settings.max_results_expanded, DEFAULTS.max_results_expanded);
    const limit = showExpanded ? maxExpanded : maxDefault;

    // Step 1: Check for fixed connection
    const fixedConnection = Repositories.getFixedConnection(hospitalId, vertical);

    if (fixedConnection) {
      return handleFixedConnection({
        fixedConnection,
        hospital,
        vertical,
        examMonth,
        settings,
        params
      });
    }

    // Step 2: No fixed connection - build and rank candidates
    return handleRankedRecommendations({
      hospital,
      vertical,
      examMonth,
      settings,
      limit,
      params
    });
  }

  /**
   * Handle case where a fixed connection exists
   */
  function handleFixedConnection(args) {
    const { fixedConnection, hospital, vertical, examMonth, settings, params } = args;

    const fixedSchoolId = fixedConnection.fixed_school_id;
    const fixedSchool = Repositories.getSchoolById(fixedSchoolId);

    if (!fixedSchool) {
      return createEscalationResult({
        reason: 'Fixed school not found: ' + fixedSchoolId,
        params, settings, hospital,
        fixedSchoolId
      });
    }

    // Check that fixed school is in the same state as hospital
    const hospitalState = Normalize.toString(hospital.state);
    const schoolState = Normalize.toString(fixedSchool.state);
    if (schoolState !== hospitalState) {
      return createEscalationResult({
        reason: 'Fixed school ' + fixedSchool.school_name + ' is in ' + schoolState + ', but hospital is in ' + hospitalState,
        params, settings, hospital,
        fixedSchoolId,
        fixedSchoolName: fixedSchool.school_name
      });
    }

    // Check capacity for fixed school
    const hasNoCapacity = Repositories.hasNoCapacity(fixedSchoolId, vertical, examMonth);

    if (hasNoCapacity) {
      return createEscalationResult({
        reason: 'Fixed school has no capacity for ' + examMonth,
        params, settings, hospital,
        fixedSchoolId,
        fixedSchoolName: fixedSchool.school_name
      });
    }

    // Fixed school is available - score it for display
    const scoredSchool = Scoring.scoreSchool({
      school: fixedSchool,
      hospital,
      vertical,
      settings
    });
    scoredSchool.rank = 1;
    scoredSchool.isFixed = true;
    scoredSchool.fixedReason = fixedConnection.reason || '';

    // Get historical reference
    const historical = getHistoricalReference(hospital.hospital_id, vertical);

    // Log and return
    const logId = logRecommendation({
      params,
      hospital,
      recommendationType: 'fixed',
      rankedSchools: [scoredSchool],
      fixedSchoolId,
      historical,
      settings
    });

    return {
      type: 'fixed',
      logId,
      fixedSchool: scoredSchool,
      fixedReason: fixedConnection.reason,
      historical,
      rankedSchools: [],
      escalation: null
    };
  }

  /**
   * Handle case where we need to rank eligible schools
   */
  function handleRankedRecommendations(args) {
    const { hospital, vertical, examMonth, settings, limit, params } = args;

    // Get active schools that support the vertical (excluding unused by default)
    const candidates = Repositories.getActiveSchoolsForVertical(vertical, false);

    // Get schools with no capacity for this month
    const noCapacityIds = Repositories.getNoCapacitySchoolIds(vertical, examMonth);

    // Filter: must be in same state as hospital, and have capacity
    const hospitalState = Normalize.toString(hospital.state);
    const eligible = candidates.filter(school => {
      // Must be in the same state as the hospital
      if (Normalize.toString(school.state) !== hospitalState) {
        return false;
      }
      // Must have capacity
      if (noCapacityIds.has(school.school_id)) {
        return false;
      }
      return true;
    });

    if (eligible.length === 0) {
      return createEscalationResult({
        reason: 'No eligible schools in ' + hospitalState + ' with capacity for ' + examMonth,
        params, settings, hospital
      });
    }

    // Score and rank eligible schools
    const ranked = Scoring.scoreAndRankSchools(eligible, hospital, vertical, settings);

    // Get top N
    const topResults = ranked.slice(0, limit);

    // Get historical reference
    const historical = getHistoricalReference(hospital.hospital_id, vertical);

    // Log and return
    const logId = logRecommendation({
      params,
      hospital,
      recommendationType: 'ranked',
      rankedSchools: topResults,
      fixedSchoolId: null,
      historical,
      settings
    });

    return {
      type: 'ranked',
      logId,
      fixedSchool: null,
      historical,
      rankedSchools: topResults,
      totalEligible: eligible.length,
      escalation: null
    };
  }

  /**
   * Get unused schools sorted by distance
   * Only returns schools in the same state as the hospital
   *
   * @param {string} hospitalId
   * @param {string} vertical
   * @param {number} limit - Optional, uses setting if not provided
   * @returns {Object[]} Unused schools sorted by distance
   */
  function getUnusedSchools(hospitalId, vertical, limit) {
    const settings = getAllSettings();
    const hospital = Repositories.getHospitalById(hospitalId);

    if (!hospital) {
      return [];
    }

    const maxUnused = limit || Normalize.toNumberWithDefault(
      settings.max_unused_schools,
      DEFAULTS.max_unused_schools
    );

    const unusedSchools = Repositories.getUnusedSchoolsForVertical(vertical);

    // Filter to same state as hospital
    const hospitalState = Normalize.toString(hospital.state);
    const sameStateSchools = unusedSchools.filter(school =>
      Normalize.toString(school.state) === hospitalState
    );

    return Scoring.sortUnusedByDistance(sameStateSchools, hospital, maxUnused);
  }

  /**
   * Get historical most-chosen school reference
   */
  function getHistoricalReference(hospitalId, vertical) {
    const historicalEntry = Repositories.getHistoricalSchool(hospitalId, vertical);

    if (!historicalEntry) {
      return null;
    }

    const school = Repositories.getSchoolById(historicalEntry.school_id);

    return {
      schoolId: historicalEntry.school_id,
      schoolName: school ? school.school_name : 'Unknown',
      count: historicalEntry.most_chosen_count_12m,
      periodStart: historicalEntry.period_start,
      periodEnd: historicalEntry.period_end
    };
  }

  /**
   * Create an escalation result
   */
  function createEscalationResult(args) {
    const { reason, params, settings, hospital, fixedSchoolId, fixedSchoolName } = args;

    // Get historical even for escalations
    const historical = hospital
      ? getHistoricalReference(hospital.hospital_id, params.vertical)
      : null;

    // Log the escalation
    const logId = logRecommendation({
      params,
      hospital,
      recommendationType: 'escalation',
      rankedSchools: [],
      fixedSchoolId: fixedSchoolId || null,
      historical,
      escalationReason: reason,
      settings
    });

    return {
      type: 'escalation',
      logId,
      fixedSchool: null,
      historical,
      rankedSchools: [],
      escalation: {
        reason,
        fixedSchoolId,
        fixedSchoolName
      }
    };
  }

  /**
   * Log recommendation to RecommendationLog
   */
  function logRecommendation(args) {
    const {
      params,
      hospital,
      recommendationType,
      rankedSchools,
      fixedSchoolId,
      historical,
      escalationReason,
      settings
    } = args;

    const reimbursementThreshold = Normalize.toNumberWithDefault(
      settings.reimbursement_threshold_eur,
      DEFAULTS.reimbursement_threshold_eur
    );

    // Extract top school info
    const top1 = rankedSchools[0] || null;
    const top2 = rankedSchools[1] || null;
    const top3 = rankedSchools[2] || null;

    // Build top 10 IDs list
    const top10Ids = rankedSchools.slice(0, 10).map(s => s.schoolId).join(', ');

    const logEntry = {
      userEmail: params.userEmail,
      state: params.state,
      hospitalId: params.hospitalId,
      hospitalName: hospital ? hospital.hospital_name : '',
      vertical: params.vertical,
      examMonth: params.examMonth,
      recommendationType,
      top1SchoolId: top1 ? top1.schoolId : '',
      top2SchoolId: top2 ? top2.schoolId : '',
      top3SchoolId: top3 ? top3.schoolId : '',
      top10SchoolIds: top10Ids,
      fixedSchoolId: fixedSchoolId || '',
      historicalSchoolId: historical ? historical.schoolId : '',
      typicalTotalCostTop1: top1 ? top1.costTotal : null,
      flagAboveReimbursementTop1: top1 ? top1.costTotal > reimbursementThreshold : false,
      distanceStatusTop1: top1 ? top1.distanceStatus : '',
      escalationReason: escalationReason || ''
    };

    return Repositories.appendRecommendationLog(logEntry);
  }

  // ============================================================================
  // PUBLIC API
  // ============================================================================

  return {
    getRecommendations,
    getUnusedSchools
  };

})();

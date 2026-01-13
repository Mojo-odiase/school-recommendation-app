/**
 * Logging Module
 * Handles coordinator feedback recording
 *
 * Note: RecommendationLog appends are handled in recommend.gs via Repositories.
 * This module focuses on the feedback flow after recommendations are shown.
 */

const Logging = (function() {

  /**
   * Reason codes for feedback
   * These are displayed in the UI dropdown
   */
  const REASON_CODES = [
    { code: 'cost_acceptable', label: 'Cost acceptable' },
    { code: 'best_distance', label: 'Best distance option' },
    { code: 'preferred_relationship', label: 'Existing relationship with school' },
    { code: 'good_pass_rate', label: 'Good pass rate' },
    { code: 'strategic_choice', label: 'Strategic importance' },
    { code: 'only_option', label: 'Only available option' },
    { code: 'cost_too_high', label: 'Cost too high - escalating' },
    { code: 'no_suitable_option', label: 'No suitable option - escalating' },
    { code: 'other', label: 'Other (see comment)' }
  ];

  /**
   * Decision types for feedback
   */
  const DECISIONS = [
    { code: 'selected', label: 'Selected a school' },
    { code: 'escalated', label: 'Escalated to team lead' },
    { code: 'deferred', label: 'Deferred decision' }
  ];

  /**
   * Record coordinator feedback
   *
   * @param {Object} feedbackData
   * @param {string} feedbackData.logId - Reference to RecommendationLog entry
   * @param {string} feedbackData.chosenSchoolId - Selected school ID (if any)
   * @param {number} feedbackData.chosenRank - Rank of chosen school (1, 2, 3, etc.)
   * @param {string} feedbackData.decision - Decision type (selected, escalated, deferred)
   * @param {string} feedbackData.reasonCode - Reason code from REASON_CODES
   * @param {string} feedbackData.comment - Free text comment
   * @param {string} feedbackData.userEmail - User's email
   * @returns {Object} { feedbackId }
   */
  function recordFeedback(feedbackData) {
    // Validate decision
    const validDecisions = DECISIONS.map(d => d.code);
    if (!validDecisions.includes(feedbackData.decision)) {
      throw new Error('Invalid decision: ' + feedbackData.decision);
    }

    // Validate reason code if provided
    if (feedbackData.reasonCode) {
      const validReasons = REASON_CODES.map(r => r.code);
      if (!validReasons.includes(feedbackData.reasonCode)) {
        throw new Error('Invalid reason code: ' + feedbackData.reasonCode);
      }
    }

    const feedbackId = Repositories.appendCoordinatorFeedback({
      logId: feedbackData.logId,
      chosenSchoolId: feedbackData.chosenSchoolId || '',
      chosenRank: feedbackData.chosenRank || '',
      decision: feedbackData.decision,
      reasonCode: feedbackData.reasonCode || '',
      comment: feedbackData.comment || '',
      userEmail: feedbackData.userEmail
    });

    return { feedbackId };
  }

  /**
   * Get available reason codes for UI
   */
  function getReasonCodes() {
    return REASON_CODES;
  }

  /**
   * Get available decisions for UI
   */
  function getDecisions() {
    return DECISIONS;
  }

  // ============================================================================
  // PUBLIC API
  // ============================================================================

  return {
    recordFeedback,
    getReasonCodes,
    getDecisions,
    REASON_CODES,
    DECISIONS
  };

})();

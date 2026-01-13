# School Recommendation Tool

An internal web application that helps coordinators select the best examination school for hospital staff based on cost, distance, pass rates, and strategic importance.

---

## What This Tool Does

When a hospital needs to send staff to take nursing or OTA/ATA exams, coordinators use this tool to find the best school. The tool:

1. **Shows the best options** - Ranks schools by total cost, distance, pass rate, and strategic importance
2. **Handles fixed assignments** - Some hospitals have pre-assigned schools; the tool respects these
3. **Flags issues** - Warns when costs exceed reimbursement thresholds or when schools have no capacity
4. **Tracks decisions** - Logs every recommendation and allows coordinators to record their final choice

### Who Uses It

| Role | What they can do |
|------|------------------|
| **Coordinators** | Search for schools, view recommendations, record outcomes |
| **Managers** | All of the above, plus adjust scoring weights |
| **Admins** | Edit source data directly in the spreadsheet |

---

## How It Works

### Finding Schools

1. Select your **State**, **Hospital**, **Vertical** (Nurse or OTA/ATA), and **Exam Month**
2. Click **Get Recommendations**
3. View ranked results with cost, distance, and quality indicators

### Understanding Results

Each school shows:
- **Total Cost** - Oral + Practical exam fees + Travel costs
- **Distance** - Kilometers from hospital to school
- **Pass Rate** - Historical exam success rate
- **Strategic Importance** - Internal rating (1-5)
- **Score** - Combined ranking (lower = better)

Badges indicate:
- 🟢 **In Range** - Within distance threshold
- 🟠 **Far** - Beyond threshold (extra penalty applied)
- 🔴 **Above €900** - Exceeds reimbursement limit
- 🟡 **Low Confidence** - Missing some data

### Recording Outcomes

After viewing recommendations, record what you decided:
1. Select the chosen school (or "Escalate" / "Defer")
2. Choose a reason
3. Add optional comments
4. Submit

This creates an audit trail for reporting and continuous improvement.

---

## Scoring Explained

Schools are ranked by score (lower = better). The formula:

```
Score = Total Cost
      + (Distance × 2)
      + ((100 - Pass Rate) × 10)
      + ((5 - Importance) × 25)
      + Distance Penalty (if over 100km)
```

**Example:**
- School A: €900 cost, 50km away, 85% pass rate, importance 4
- Score = 900 + 100 + 150 + 25 = **1175**

Schools with missing data get a penalty (score is increased), pushing them down the list but not excluding them.

Managers can adjust all multipliers in Settings.

---

## Data Sources

All data lives in a single Google Sheet with these tabs:

| Tab | Purpose |
|-----|---------|
| Settings | Scoring weights, thresholds, manager emails |
| Hospitals | Hospital master data with coordinates |
| Schools | School master data with capabilities |
| FixedConnections | Pre-assigned hospital-school pairs |
| CapacityStatus | Which schools have no capacity for which months |
| HistoricalMostChosen | Reference: most popular choices per hospital |
| ExamCosts | Oral and practical exam fees per school |
| TravelCosts | Travel costs per hospital-school pair |
| RecommendationLog | Audit log of all recommendations (auto-filled) |
| CoordinatorFeedback | Recorded outcomes (auto-filled) |

---

## For Managers: Adjusting Settings

Access Settings via the link in the top-right corner (managers only).

| Setting | What it controls |
|---------|-----------------|
| distance_multiplier | How much distance affects score (default: 2) |
| pass_rate_multiplier | How much pass rate affects score (default: 10) |
| importance_multiplier | How much strategic importance affects score (default: 25) |
| distance_threshold_km | When extra distance penalty kicks in (default: 100) |
| distance_penalty_per_km | Extra penalty per km over threshold (default: 10) |
| missing_data_multiplier | Penalty for missing distance/pass rate/importance (default: 0.8) |
| missing_exam_cost_multiplier | Penalty per missing exam cost - oral/practical (default: 0.8) |
| missing_travel_multiplier | Penalty for missing travel cost - smaller penalty (default: 0.9) |
| reimbursement_threshold_eur | Cost flagging threshold (default: 900) |
| manager_emails | Who has manager access (comma-separated) |

Changes take effect immediately for all users.

---

# Technical Documentation

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Google Apps Script                       │
├─────────────────────────────────────────────────────────────┤
│  Code.gs          Entry point, client API, validation       │
│  config.gs        Constants, defaults, access control        │
│  normalize.gs     Value normalization (Yes/No, verticals)   │
│  repositories.gs  Data access layer with caching            │
│  scoring.gs       Distance calc, cost calc, scoring         │
│  recommend.gs     Decision logic (fixed → ranked → escalate)│
│  logging.gs       Feedback recording                         │
│  tests.gs         Test harness                               │
├─────────────────────────────────────────────────────────────┤
│  index.html       Main UI                                    │
│  manager.html     Settings UI (managers only)                │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
                    Google Spreadsheet
                    (10 tabs as listed above)
```

## Deployment

### Prerequisites
- Google Workspace account with Apps Script access
- A Google Sheet with the required tabs and headers

### Steps

1. **Create the Sheet**
   - Create a new Google Sheet
   - Add all 10 tabs with headers as specified in the schema section below
   - Copy the Sheet ID from the URL

2. **Create the Apps Script Project**
   - Go to [script.google.com](https://script.google.com)
   - Create a new project
   - Copy all `.gs` files and `.html` files into the project

3. **Configure**
   - In `config.gs`, replace `YOUR_SPREADSHEET_ID_HERE` with your Sheet ID
   - Add manager emails to the Settings tab

4. **Deploy**
   - Click Deploy > New deployment
   - Type: Web app
   - Execute as: User accessing the web app
   - Who has access: Anyone within [your domain]
   - Click Deploy and authorize

5. **Test**
   - Open the web app URL
   - Run `runAllTests()` from the script editor to verify logic

## Sheet Schema

### Settings
```
key | value | notes
```

### Hospitals
```
hospital_id | hospital_name | state | address | postcode | city | latitude | longitude | is_active
```

### Schools
```
school_id | school_name | state | address | postcode | city | latitude | longitude | supports_nurse | supports_ota | supports_ata | strategic_importance_1_5 | pass_rate_pct | pass_rate_year | is_active | unused_flag | notes | source_doc_link
```

### FixedConnections
```
hospital_id | vertical | fixed_school_id | is_active | reason | last_reviewed_date | source_doc_link
```

### CapacityStatus
```
school_id | vertical | exam_month | capacity_status | last_updated | notes
```
**capacity_status values:** high, medium, low, blocked
- `high` - Good availability
- `medium` - Some slots available
- `low` - Limited slots remaining
- `blocked` - No capacity (school will be excluded from recommendations)

### HistoricalMostChosen
```
hospital_id | vertical | school_id | most_chosen_count_12m | period_start | period_end | last_updated
```

### ExamCosts
```
school_id | vertical | exam_type | cost_min_eur | cost_typical_eur | cost_max_eur | currency | last_updated | source | notes
```

### TravelCosts
```
hospital_id | school_id | travel_cost_typical_eur | last_updated | notes
```

### RecommendationLog (auto-populated)
```
log_id | timestamp | user_email | state | hospital_id | hospital_name | vertical | exam_month | recommendation_type | top1_school_id | top2_school_id | top3_school_id | top10_school_ids | fixed_school_id | historical_school_id | typical_total_cost_top1 | flag_above_reimbursement_top1 | distance_status_top1 | escalation_reason
```

### CoordinatorFeedback (auto-populated)
```
feedback_id | timestamp | user_email | log_id | chosen_school_id | chosen_rank | decision | reason_code | comment
```

## Caching

Data is cached for 5 minutes to improve performance. Cache is shared across users.

To force refresh: Run `clearAllCaches()` from the script editor.

## Testing

Run from script editor:
- `runAllTests()` - Unit tests (no sheet required)
- `testWithRealData()` - Integration test (requires configured sheet)

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "Sheet not found" error | Check sheet names match exactly (case-sensitive) |
| No hospitals showing | Verify `is_active` column has "Yes" values |
| Scores seem wrong | Check Settings tab has correct multiplier values |
| Manager page not accessible | Verify email is in `manager_emails` setting |
| Data seems stale | Run `clearAllCaches()` from script editor |

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | Initial | Initial release |

---

*Built for internal use. Questions? Contact your system administrator.*

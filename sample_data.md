# Sample Data Template

Copy each section into the corresponding Google Sheet tab. Headers are in the first row.

---

## Settings

| key | value | notes |
|-----|-------|-------|
| distance_multiplier | 2 | Points per km |
| pass_rate_multiplier | 10 | Points per % below 100 |
| importance_multiplier | 25 | Points per level below 5 |
| distance_threshold_km | 100 | Soft penalty starts here |
| distance_penalty_per_km | 10 | Extra points per km over threshold |
| missing_data_multiplier | 0.8 | Penalty per missing factor |
| reimbursement_threshold_eur | 900 | Flag costs above this |
| max_results_default | 3 | Default results shown |
| max_results_expanded | 10 | Expanded results shown |
| max_unused_schools | 5 | Unused schools to show |
| manager_emails | manager@yourcompany.de | Comma-separated list |

---

## Hospitals

| hospital_id | hospital_name | state | address | postcode | city | latitude | longitude | is_active |
|-------------|---------------|-------|---------|----------|------|----------|-----------|-----------|
| H001 | Charité Universitätsmedizin Berlin | BE | Charitéplatz 1 | 10117 | Berlin | 52.5260 | 13.3777 | Yes |
| H002 | Universitätsklinikum Hamburg-Eppendorf | HH | Martinistraße 52 | 20246 | Hamburg | 53.5897 | 9.9764 | Yes |
| H003 | Klinikum der Universität München | BY | Marchioninistraße 15 | 81377 | München | 48.1103 | 11.4683 | Yes |
| H004 | Universitätsklinikum Frankfurt | HE | Theodor-Stern-Kai 7 | 60596 | Frankfurt am Main | 50.0936 | 8.6631 | Yes |
| H005 | Universitätsklinikum Köln | NW | Kerpener Str. 62 | 50937 | Köln | 50.9244 | 6.9178 | Yes |
| H006 | Universitätsklinikum Dresden | SN | Fetscherstraße 74 | 01307 | Dresden | 51.0525 | 13.7840 | Yes |
| H007 | Medizinische Hochschule Hannover | NI | Carl-Neuberg-Straße 1 | 30625 | Hannover | 52.3838 | 9.8050 | Yes |
| H008 | Universitätsklinikum Freiburg | BW | Hugstetter Straße 55 | 79106 | Freiburg | 48.0000 | 7.8500 | Yes |

---

## Schools

| school_id | school_name | state | address | postcode | city | latitude | longitude | supports_nurse | supports_ota | supports_ata | strategic_importance_1_5 | pass_rate_pct | pass_rate_year | is_active | unused_flag | notes | source_doc_link |
|-----------|-------------|-------|---------|----------|------|----------|-----------|----------------|--------------|--------------|--------------------------|---------------|----------------|-----------|-------------|-------|-----------------|
| S001 | Berliner Bildungscampus für Gesundheitsberufe | BE | Oudenarder Str. 16 | 13347 | Berlin | 52.5500 | 13.3590 | Yes | Yes | Yes | 5 | 92 | 2025 | Yes | No | Top school in Berlin | |
| S002 | Wannsee-Schule Berlin | BE | Zum Heckeshorn 36 | 14109 | Berlin | 52.4283 | 13.1631 | Yes | No | No | 3 | 85 | 2025 | Yes | No | | |
| S003 | Asklepios Bildungszentrum Hamburg | HH | Eiffestraße 585 | 20537 | Hamburg | 53.5511 | 10.0517 | Yes | Yes | Yes | 4 | 88 | 2025 | Yes | No | | |
| S004 | UKE Akademie für Bildung und Karriere | HH | Martinistraße 52 | 20246 | Hamburg | 53.5897 | 9.9764 | Yes | Yes | No | 5 | 91 | 2025 | Yes | No | Part of UKE | |
| S005 | Berufsfachschule für Pflege München | BY | Lindwurmstraße 185 | 80337 | München | 48.1262 | 11.5512 | Yes | Yes | Yes | 4 | 87 | 2025 | Yes | No | | |
| S006 | Klinikum rechts der Isar Pflegeschule | BY | Ismaninger Str. 22 | 81675 | München | 48.1378 | 11.5992 | Yes | No | No | 4 | 89 | 2025 | Yes | No | | |
| S007 | Universitätsklinikum Frankfurt Bildungszentrum | HE | Theodor-Stern-Kai 7 | 60596 | Frankfurt | 50.0936 | 8.6631 | Yes | Yes | Yes | 4 | 86 | 2025 | Yes | No | | |
| S008 | Pflegeschule Köln | NW | Schönhauser Str. 64 | 50968 | Köln | 50.9119 | 6.9628 | Yes | Yes | No | 3 | 82 | 2025 | Yes | No | | |
| S009 | Bildungszentrum für Gesundheitsberufe Dresden | SN | Fetscherstraße 74 | 01307 | Dresden | 51.0525 | 13.7840 | Yes | Yes | Yes | 4 | 90 | 2025 | Yes | No | | |
| S010 | Pflegeschule Hannover | NI | Podbielskistraße 380 | 30659 | Hannover | 52.4050 | 9.8130 | Yes | Yes | Yes | 3 | 84 | 2025 | Yes | No | | |
| S011 | Bildungszentrum Freiburg | BW | Lehener Str. 88 | 79106 | Freiburg | 48.0050 | 7.8300 | Yes | Yes | No | 4 | 88 | 2025 | Yes | No | | |
| S012 | Neue Pflegeschule Leipzig | SN | Prager Str. 40 | 04103 | Leipzig | 51.3333 | 12.3833 | Yes | No | No | 2 | 78 | 2024 | Yes | Yes | Limited data available | |
| S013 | Pflegeakademie Düsseldorf | NW | Graf-Adolf-Str. 100 | 40210 | Düsseldorf | 51.2167 | 6.7833 | Yes | Yes | Yes | 3 | 81 | 2025 | Yes | Yes | New partnership | |
| S014 | Gesundheitsakademie Stuttgart | BW | Kriegsbergstr. 60 | 70174 | Stuttgart | 48.7833 | 9.1833 | Yes | Yes | Yes | 4 | 86 | 2025 | Yes | No | | |

---

## FixedConnections

| hospital_id | vertical | fixed_school_id | is_active | reason | last_reviewed_date | source_doc_link |
|-------------|----------|-----------------|-----------|--------|-------------------|-----------------|
| H001 | Nurse | S001 | Yes | Long-term partnership agreement | 2025-06-01 | |
| H002 | Nurse | S004 | Yes | Same institution | 2025-06-01 | |
| H003 | OTA/ATA | S005 | Yes | Preferred regional partner | 2025-03-15 | |

---

## CapacityStatus

| school_id | vertical | exam_month | no_capacity_flag | last_updated | notes |
|-----------|----------|------------|------------------|--------------|-------|
| S001 | Nurse | 2026-03 | Yes | 2026-01-05 | Fully booked |
| S001 | OTA/ATA | 2026-03 | No | 2026-01-05 | |
| S003 | Nurse | 2026-02 | Yes | 2026-01-02 | |
| S005 | Nurse | 2026-04 | Yes | 2026-01-08 | Spring session full |
| S007 | OTA/ATA | 2026-03 | Yes | 2026-01-03 | |

---

## HistoricalMostChosen

| hospital_id | vertical | school_id | most_chosen_count_12m | period_start | period_end | last_updated |
|-------------|----------|-----------|----------------------|--------------|------------|--------------|
| H001 | Nurse | S001 | 24 | 2025-01-01 | 2025-12-31 | 2026-01-01 |
| H001 | OTA/ATA | S001 | 8 | 2025-01-01 | 2025-12-31 | 2026-01-01 |
| H002 | Nurse | S004 | 18 | 2025-01-01 | 2025-12-31 | 2026-01-01 |
| H003 | Nurse | S005 | 15 | 2025-01-01 | 2025-12-31 | 2026-01-01 |
| H003 | OTA/ATA | S006 | 6 | 2025-01-01 | 2025-12-31 | 2026-01-01 |
| H004 | Nurse | S007 | 12 | 2025-01-01 | 2025-12-31 | 2026-01-01 |
| H005 | Nurse | S008 | 14 | 2025-01-01 | 2025-12-31 | 2026-01-01 |
| H006 | Nurse | S009 | 16 | 2025-01-01 | 2025-12-31 | 2026-01-01 |
| H007 | Nurse | S010 | 11 | 2025-01-01 | 2025-12-31 | 2026-01-01 |
| H008 | Nurse | S011 | 13 | 2025-01-01 | 2025-12-31 | 2026-01-01 |

---

## ExamCosts

| school_id | vertical | exam_type | cost_min_eur | cost_typical_eur | cost_max_eur | currency | last_updated | source | notes |
|-----------|----------|-----------|--------------|------------------|--------------|----------|--------------|--------|-------|
| S001 | Nurse | oral | 180 | 200 | 220 | EUR | 2025-09-01 | Invoice | |
| S001 | Nurse | practical | 350 | 380 | 420 | EUR | 2025-09-01 | Invoice | |
| S001 | OTA/ATA | oral | 200 | 220 | 250 | EUR | 2025-09-01 | Invoice | |
| S001 | OTA/ATA | practical | 400 | 450 | 500 | EUR | 2025-09-01 | Invoice | |
| S002 | Nurse | oral | 150 | 170 | 190 | EUR | 2025-08-15 | Invoice | |
| S002 | Nurse | practical | 300 | 340 | 380 | EUR | 2025-08-15 | Invoice | |
| S003 | Nurse | oral | 160 | 180 | 200 | EUR | 2025-10-01 | Invoice | |
| S003 | Nurse | practical | 320 | 360 | 400 | EUR | 2025-10-01 | Invoice | |
| S003 | OTA/ATA | oral | 180 | 200 | 230 | EUR | 2025-10-01 | Invoice | |
| S003 | OTA/ATA | practical | 380 | 420 | 480 | EUR | 2025-10-01 | Invoice | |
| S004 | Nurse | oral | 170 | 190 | 210 | EUR | 2025-07-20 | Invoice | |
| S004 | Nurse | practical | 340 | 370 | 410 | EUR | 2025-07-20 | Invoice | |
| S004 | OTA/ATA | oral | 190 | 210 | 240 | EUR | 2025-07-20 | Invoice | |
| S004 | OTA/ATA | practical | 390 | 430 | 490 | EUR | 2025-07-20 | Invoice | |
| S005 | Nurse | oral | 190 | 210 | 240 | EUR | 2025-09-15 | Invoice | |
| S005 | Nurse | practical | 360 | 400 | 450 | EUR | 2025-09-15 | Invoice | |
| S005 | OTA/ATA | oral | 210 | 240 | 270 | EUR | 2025-09-15 | Invoice | |
| S005 | OTA/ATA | practical | 420 | 470 | 520 | EUR | 2025-09-15 | Invoice | |
| S006 | Nurse | oral | 180 | 200 | 230 | EUR | 2025-08-01 | Invoice | |
| S006 | Nurse | practical | 350 | 390 | 440 | EUR | 2025-08-01 | Invoice | |
| S007 | Nurse | oral | 170 | 190 | 210 | EUR | 2025-11-01 | Invoice | |
| S007 | Nurse | practical | 330 | 370 | 410 | EUR | 2025-11-01 | Invoice | |
| S007 | OTA/ATA | oral | 185 | 205 | 235 | EUR | 2025-11-01 | Invoice | |
| S007 | OTA/ATA | practical | 370 | 410 | 460 | EUR | 2025-11-01 | Invoice | |
| S008 | Nurse | oral | 140 | 160 | 180 | EUR | 2025-06-15 | Invoice | Lower cost region |
| S008 | Nurse | practical | 280 | 320 | 360 | EUR | 2025-06-15 | Invoice | |
| S008 | OTA/ATA | oral | 160 | 180 | 200 | EUR | 2025-06-15 | Invoice | |
| S008 | OTA/ATA | practical | 320 | 360 | 400 | EUR | 2025-06-15 | Invoice | |
| S009 | Nurse | oral | 150 | 170 | 190 | EUR | 2025-10-20 | Invoice | |
| S009 | Nurse | practical | 300 | 340 | 380 | EUR | 2025-10-20 | Invoice | |
| S009 | OTA/ATA | oral | 170 | 190 | 220 | EUR | 2025-10-20 | Invoice | |
| S009 | OTA/ATA | practical | 340 | 380 | 430 | EUR | 2025-10-20 | Invoice | |
| S010 | Nurse | oral | 160 | 175 | 195 | EUR | 2025-09-01 | Invoice | |
| S010 | Nurse | practical | 310 | 350 | 390 | EUR | 2025-09-01 | Invoice | |
| S010 | OTA/ATA | oral | 175 | 195 | 220 | EUR | 2025-09-01 | Invoice | |
| S010 | OTA/ATA | practical | 350 | 390 | 440 | EUR | 2025-09-01 | Invoice | |
| S011 | Nurse | oral | 175 | 195 | 220 | EUR | 2025-08-10 | Invoice | |
| S011 | Nurse | practical | 340 | 380 | 430 | EUR | 2025-08-10 | Invoice | |
| S011 | OTA/ATA | oral | 195 | 215 | 250 | EUR | 2025-08-10 | Invoice | |
| S011 | OTA/ATA | practical | 380 | 420 | 480 | EUR | 2025-08-10 | Invoice | |
| S014 | Nurse | oral | 185 | 205 | 230 | EUR | 2025-07-01 | Invoice | |
| S014 | Nurse | practical | 350 | 390 | 440 | EUR | 2025-07-01 | Invoice | |
| S014 | OTA/ATA | oral | 200 | 225 | 260 | EUR | 2025-07-01 | Invoice | |
| S014 | OTA/ATA | practical | 400 | 450 | 510 | EUR | 2025-07-01 | Invoice | |

---

## TravelCosts

| hospital_id | school_id | travel_cost_typical_eur | last_updated | notes |
|-------------|-----------|------------------------|--------------|-------|
| H001 | S001 | 25 | 2025-06-01 | Local, public transport |
| H001 | S002 | 45 | 2025-06-01 | Outer Berlin |
| H001 | S009 | 180 | 2025-06-01 | Berlin to Dresden |
| H002 | S003 | 30 | 2025-06-01 | Within Hamburg |
| H002 | S004 | 15 | 2025-06-01 | Same campus |
| H002 | S010 | 120 | 2025-06-01 | Hamburg to Hannover |
| H003 | S005 | 35 | 2025-06-01 | Within Munich |
| H003 | S006 | 25 | 2025-06-01 | Within Munich |
| H003 | S014 | 160 | 2025-06-01 | Munich to Stuttgart |
| H004 | S007 | 20 | 2025-06-01 | Same campus area |
| H004 | S008 | 140 | 2025-06-01 | Frankfurt to Köln |
| H005 | S008 | 25 | 2025-06-01 | Within Köln |
| H005 | S013 | 55 | 2025-06-01 | Köln to Düsseldorf |
| H005 | S007 | 150 | 2025-06-01 | Köln to Frankfurt |
| H006 | S009 | 20 | 2025-06-01 | Same campus |
| H006 | S012 | 95 | 2025-06-01 | Dresden to Leipzig |
| H006 | S001 | 175 | 2025-06-01 | Dresden to Berlin |
| H007 | S010 | 25 | 2025-06-01 | Within Hannover |
| H007 | S003 | 130 | 2025-06-01 | Hannover to Hamburg |
| H008 | S011 | 20 | 2025-06-01 | Within Freiburg |
| H008 | S014 | 170 | 2025-06-01 | Freiburg to Stuttgart |
| H008 | S005 | 280 | 2025-06-01 | Freiburg to Munich |

---

## RecommendationLog

*This tab is auto-populated by the application. Just create it with headers:*

| log_id | timestamp | user_email | state | hospital_id | hospital_name | vertical | exam_month | recommendation_type | top1_school_id | top2_school_id | top3_school_id | top10_school_ids | fixed_school_id | historical_school_id | typical_total_cost_top1 | flag_above_reimbursement_top1 | distance_status_top1 | escalation_reason |
|--------|-----------|------------|-------|-------------|---------------|----------|------------|---------------------|----------------|----------------|----------------|------------------|-----------------|---------------------|------------------------|------------------------------|---------------------|-------------------|

---

## CoordinatorFeedback

*This tab is auto-populated by the application. Just create it with headers:*

| feedback_id | timestamp | user_email | log_id | chosen_school_id | chosen_rank | decision | reason_code | comment |
|-------------|-----------|------------|--------|------------------|-------------|----------|-------------|---------|

---

## Quick Setup Checklist

1. [ ] Create new Google Sheet
2. [ ] Add 10 tabs with exact names: Settings, Hospitals, Schools, FixedConnections, CapacityStatus, HistoricalMostChosen, ExamCosts, TravelCosts, RecommendationLog, CoordinatorFeedback
3. [ ] Copy headers and sample data from each section above
4. [ ] Update `manager_emails` in Settings with your email
5. [ ] Copy Sheet ID from URL (the long string between /d/ and /edit)
6. [ ] Paste Sheet ID into config.gs

## Test Scenarios

After setup, try these tests:

1. **Fixed Connection Test**
   - Select: BE → Charité Berlin → Nurse → 2026-02
   - Expected: Shows S001 as fixed school

2. **No Capacity Escalation**
   - Select: BE → Charité Berlin → Nurse → 2026-03
   - Expected: Escalation (S001 has no capacity for March)

3. **Ranked Results**
   - Select: NW → Universitätsklinikum Köln → Nurse → 2026-02
   - Expected: Ranked list with S008 likely at top (local, low cost)

4. **Show Unused Schools**
   - After any search, click "Show Unused Schools"
   - Expected: S012 and S013 appear (marked as unused)

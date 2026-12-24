# LOVA Phase 1 — Database Specialty Catalog Audit

**Date:** 2026-12-24  
**Source:** Read-only query against the connected LOVA Supabase project.  
**Production changes:** None.

## Verified database state

The `public.lova_specializations` table contains **27 rows**. **24 are active** and **3 are inactive**. This differs from the 24 source specialties in the master PDF and from the 24 frontend entries.

Inactive rows:
- `ui-ux` — تصميم واجهات وتجربة المستخدم
- `web-development` — إنشاء المواقع وتطبيقات الويب
- `mobile-apps` — تطوير تطبيقات الهواتف

The table contains duplicate `sort_order` values:
- 21: `arts-drawing` and `film-production`
- 22: `education` and `game-development`
- 23: `business-marketing` and `transport-automotive`

These ties mean the database does not define a deterministic unique order for all 27 rows. No rows were updated.

## Confirmed specialty rows by slug

| sort_order | slug | Arabic label | Active |
|---:|---|---|---|
| 1 | architecture | العمارة والتصميم المعماري | yes |
| 2 | interior-design | التصميم الداخلي والديكور | yes |
| 3 | civil-structural | الهندسة المدنية والإنشائية | yes |
| 4 | landscape | تنسيق الحدائق والمناظر الطبيعية | yes |
| 5 | graphic-design | التصميم الجرافيكي | yes |
| 6 | brand-identity | الشعارات والهوية البصرية | yes |
| 7 | ui-ux | تصميم واجهات وتجربة المستخدم | no |
| 8 | software-development | البرمجة وتطوير البرمجيات | yes |
| 9 | web-development | إنشاء المواقع وتطبيقات الويب | no |
| 10 | mobile-apps | تطوير تطبيقات الهواتف | no |
| 11 | agriculture | الزراعة والعلوم الزراعية | yes |
| 12 | health-sciences | العلوم الصحية والطبية | yes |
| 13 | natural-sciences | العلوم الطبيعية والمخبرية | yes |
| 14 | mechanical-engineering | الهندسة الميكانيكية | yes |
| 15 | electrical-electronics | الهندسة الكهربائية والإلكترونية | yes |
| 16 | industrial-engineering | الهندسة الصناعية | yes |
| 17 | environment-energy | البيئة والطاقة المتجددة | yes |
| 18 | product-design | التصميم الصناعي وتصميم المنتجات | yes |
| 19 | fashion-design | الأزياء وتصميم الملابس | yes |
| 20 | photography | التصوير الفوتوغرافي | yes |
| 21 | arts-drawing | الفنون والرسم | yes |
| 21 | film-production | السينما والإنتاج المرئي | yes |
| 22 | education | التعليم والتصميم التعليمي | yes |
| 22 | game-development | تطوير الألعاب | yes |
| 23 | business-marketing | إدارة الأعمال والتسويق | yes |
| 23 | transport-automotive | النقل والسيارات | yes |
| 24 | geography-urban-planning | الجغرافيا والتخطيط الحضري | yes |

## Reconciliation findings against the master PDF

The database includes direct or near matches for many source specialties, but the following source specialties do not have a dedicated database row under an unambiguous exact slug:
- 3D STUDIO — الاستوديو ثلاثي الأبعاد
- AI LAB — مختبر الذكاء الاصطناعي
- CYBER — الأمن السيبراني
- E-COMMERCE — التجارة الإلكترونية
- CONTENT — صناعة المحتوى

Some source specialties are represented only by broader or adjacent rows. For example, BUSINESS and MARKETING share one `business-marketing` row; APP STUDIO may relate to `mobile-apps`; VIDEO STUDIO relates to `film-production`; AUTOMOTIVE relates to `transport-automotive`. These relationships need an explicit owner-approved mapping rather than automatic renaming.

The database currently includes additional rows not listed as standalone specialties in the master PDF, including agriculture, health sciences, natural sciences, industrial engineering, environment/energy, product design, brand identity, and arts/drawing. Do not delete these automatically: determine whether each should become a sub-specialty, tool grouping, hidden legacy row, or be removed only after dependent projects and tools are migrated.

## Decisions and next safe steps

1. Preserve all 27 rows and their IDs.
2. Keep the 24 master-PDF specialty names and order as the canonical public taxonomy, subject to owner approval.
3. Build explicit mapping records from source specialty code to database slug and frontend ID.
4. Resolve the 3 inactive rows and 6 duplicate order values in a reviewed migration.
5. Check foreign keys and project/tool references before changing any slug, active flag, or sort order.
6. Do not expose inactive specialties merely to make the count match.
7. Test project creation, tool filtering, old-project loading, and owner-console operations after any future catalog migration.

**Conclusion:** The current database is not yet a clean canonical 24-specialty catalog. It has 27 rows, 24 active, 3 inactive, and three duplicated order positions. The audit is read-only; no production catalog data has been changed.

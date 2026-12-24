# LOVA Phase 1 — Source Catalog Reconciliation

**Date:** 2026-12-24  
**Source of truth:** `Notes_261220_023048.PDF` (69 pages), Library file supplied for LOVA.  
**Repository source branch:** `lova-development`  
**Status:** Reconciliation findings documented; catalog changes intentionally not applied.

## 1. Verified source structure

The source PDF explicitly defines 24 ordered specialties beginning on page 9 and lists their targeted programs/technologies in the following pages. The existing `docs/LOVA-MASTER-REFERENCE.md` catalog index records **207 specialty-level program/technology entries**. These are per-specialty list entries, so the same product can occur in more than one specialty. The source also has shared cross-specialty program groups; those are not additional specialties.

The previously repeated figure **181** is not supported by the source index currently in the repository. Do not silently force the data to 181. Keep the 207 per-specialty entry count separate from counts of distinct products, LOVA-native work modes, and verified operational engines.

## 2. Source specialty order — exact names

1. ARCHITECT — الهندسة المعمارية
2. INTERIOR — التصميم الداخلي
3. LANDSCAPE — تنسيق المواقع والحدائق
4. CIVIL — الهندسة المدنية
5. MECHANICAL — الهندسة الميكانيكية
6. ELECTRICAL — الهندسة الكهربائية والإلكترونية
7. AUTOMOTIVE — هندسة السيارات
8. 3D STUDIO — الاستوديو ثلاثي الأبعاد
9. GAME STUDIO — تطوير الألعاب
10. GRAPHIC — التصميم الغرافيكي
11. UI/UX — تصميم تجربة المستخدم وواجهات الاستخدام
12. WEB STUDIO — تطوير المواقع
13. APP STUDIO — تطوير التطبيقات
14. SOFTWARE — هندسة البرمجيات
15. AI LAB — مختبر الذكاء الاصطناعي
16. CYBER — الأمن السيبراني
17. VIDEO STUDIO — استوديو الفيديو
18. PHOTO STUDIO — استوديو التصوير
19. MARKETING — التسويق
20. E-COMMERCE — التجارة الإلكترونية
21. BUSINESS — إدارة الأعمال
22. EDUCATION — التعليم
23. CONTENT — صناعة المحتوى
24. FASHION — تصميم الأزياء

## 3. Current frontend catalog — observed in `specialties.js`

The frontend also has 24 specialty entries, but the list is not the same as the source PDF:

1. الهندسة المعمارية
2. التصميم الداخلي
3. تنسيق المواقع والحدائق
4. الهندسة المدنية والإنشائية
5. التصميم الغرافيكي
6. الشعارات والهوية البصرية
7. البرمجة
8. تطوير الويب والتطبيقات
9. الطب والعلوم الصحية
10. العلوم الطبيعية
11. الهندسة الميكانيكية
12. الهندسة الكهربائية والإلكترونية
13. الهندسة الصناعية
14. البيئة والطاقة
15. تصميم المنتجات
16. تصميم الأثاث
17. تصميم الأزياء
18. التصوير الفوتوغرافي
19. الإنتاج السينمائي والمرئي
20. التعليم
21. الأعمال والتسويق
22. الجغرافيا والتخطيط العمراني
23. الفنون والرسم
24. المساحة ونظم المعلومات الجغرافية

The current UI therefore has the same number of entries (24) but material naming and taxonomy drift. Examples include:
- Source specialties not represented under their exact source names: AUTOMOTIVE, 3D STUDIO, GAME STUDIO, UI/UX, AI LAB, CYBER, E-COMMERCE, CONTENT.
- Current UI specialties not present as standalone rows in the source list: الشعارات والهوية البصرية، الطب والعلوم الصحية، العلوم الطبيعية، الهندسة الصناعية، البيئة والطاقة، تصميم المنتجات، تصميم الأثاث، الجغرافيا والتخطيط العمراني، الفنون والرسم، المساحة ونظم المعلومات الجغرافية.
- Some may be valid sub-workspaces or tools, but should not be treated as direct replacements for source specialties without an explicit mapping.

## 4. Program counts are different concepts

The current source index reports 207 program/technology entries across the 24 source specialty lists. The frontend `specialties.js` currently contains 83 `programInfo` metadata records (counted from the current file). These 83 are LOVA catalog/work-mode metadata records, not 83 verified full engines.

The current README also documents 60 internal work paths. These are not the same as either source program entries or programInfo records.

The Supabase catalog counts from the baseline audit are another separate dataset:
- 27 `lova_specializations` rows.
- 179 `lova_specialty_tools` rows.
- 5 `lova_tools` rows.

Do not merge or compare these counts without a canonical mapping and explicit count semantics.

## 5. Safe reconciliation plan

1. Preserve the current frontend catalog and database rows until a reviewed mapping is prepared.
2. Build a canonical mapping table with: source specialty number/code/name, current UI id/name, database slug/name, relationship type (EXACT / ALIAS / SUBSPECIALTY / MISSING / EXTRA), and owner decision.
3. Reconcile every source program entry with current database tool rows and LOVA-native programInfo entries.
4. Keep third-party software references distinct from LOVA-native engines and from live integrations.
5. Preserve source order and exact names in the catalog UI once the mapping is approved.
6. Only then prepare a database migration and UI changes in a feature branch; do not bulk-delete or rename existing records.
7. Test specialty selection, program selection, workspace loading, persistence, and import/export for each changed mapping.

## 6. Implementation decision

No specialty or program names were changed in this audit. The current 24-entry frontend list and database remain intact while the canonical mapping is prepared. This avoids destructive or misleading catalog changes based on a count mismatch.

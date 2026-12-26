# LOVA Engine Group 18 — Mechanical design calculations
- Shaft: solid circular shaft axial/bending/torsional nominal stress, supplied concentration factors, von Mises yield screening and modified-Goodman fatigue utilization using corrected material strengths.
- Spur gears: module/tooth geometry, ratio, center distance, pitch/base diameters, tooth forces and Lewis nominal bending approximation.
- Bearings: equivalent dynamic load from user-selected catalogue X/Y factors and ISO 281 basic L10 life.
- Tolerance stack: signed linear worst-case bounds and symmetric RSS estimate for independent centered tolerances.
Validation: scripts/check-engine-group-18.js covers analytical reference values and invalid inputs.
Assumptions: simplified Lewis factor at 20 degrees; gear dynamic/contact-fatigue factors excluded. Bearing X/Y factors must match the selected bearing catalogue and load ratio. Fatigue requires corrected endurance strength and actual notch factors. RSS assumes independent symmetric tolerances. Not a code certification.
# LOVA Engine Group 29 — Building climate and occupant comfort
1. Solar position: solar declination, equation of time, solar time, altitude and azimuth from day-of-year and site coordinates.
2. Daylight screening: simplified average daylight-factor estimate and interior illuminance from exterior diffuse illuminance.
3. Ventilation: ACH/person outdoor-air sizing plus sensible and latent ventilation loads from supplied humidity ratios.
4. Thermal comfort: steady-state Fanger PMV/PPD estimate using air/radiant temperature, air speed, humidity, metabolic rate and clothing.

Validation: `node scripts/check-engine-group-29.js`.
All results are engineering estimates. Daylight factor is a screening approximation, solar position omits atmospheric refraction and terrain shading, ventilation rates must be checked against applicable local requirements, and PMV/PPD requires ISO 7730 applicability checks and representative occupant/environment inputs.
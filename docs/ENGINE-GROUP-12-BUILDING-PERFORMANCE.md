# LOVA Engine Group 12 — Building performance, electrical power and cost
This group adds four reusable internal engines:
- Acoustics: Sabine/Eyring reverberation, equivalent absorption area, free-field level, distance decay and approximate mass-law transmission loss.
- Lighting: lumen method, fixture count sizing, point-source illuminance and uniformity ratios.
- Power systems: single/three-phase power, power-factor correction, approximate cable voltage drop and transformer efficiency.
- Cost estimation: quantity takeoff, itemized estimates, indirects, contingency, escalation and earned-value indicators.

All calculations use SI inputs unless field names specify otherwise. Methods expose assumptions in returned results where important. These are calculation modules, not code-compliant design approvals; project-specific standards, safety factors, installation conditions and professional review remain necessary. Reference tests are in `scripts/check-engine-group-12.js`.

# LOVA Engine Group 27 — Fire protection and water supply
- Fire demand: area-density sprinkler demand plus hose allowance and duration volume.
- Sprinkler hydraulics: serial-path Hazen-Williams losses, elevation and terminal pressure; metric K-factor sprinkler discharge.
- Fire pump: operating point from supplied quadratic pump and system curves with hydraulic and input power estimates.
- Fire-water tank: demand-duration storage with usable fraction, reserve and optional refill.
Validation: `node scripts/check-engine-group-27.js`.
Inputs such as hazard density, design area, hose allowance, duration, pipe roughness, pump curve and reserve must come from the applicable project brief, local fire code, hydraulic calculations and equipment data. The serial pipe model omits fittings and branched-network interactions; pump curves are simplified quadratic fits. Verify against the governing fire standard, manufacturer data and competent fire-protection design review before construction or life-safety use.
# LOVA Engine Group 21 — Structural loads and dynamics
- Seismic equivalent lateral force: code-style seismic coefficient bounds and vertical floor-force distribution using supplied spectra/system factors and floor weights/heights.
- Wind pressure: SI velocity pressure, net external/internal pressure and resultant force from user-supplied exposure/topographic/directionality/pressure coefficients.
- Response spectrum: linear interpolation of a supplied Sa(T) spectrum and conversion to pseudo-spectral velocity/displacement.
- Structural dynamics: linear SDOF base-excitation response using Newmark-beta average acceleration with a supplied ground-acceleration time history.
Validation: `node scripts/check-engine-group-21.js`.
All code coefficients, load combinations, site parameters, exposure factors, damping and records are supplied inputs. The tools do not select local code values automatically; verify code edition, site conditions, torsion, irregularity, P-delta, combinations and peer review before design use.
# LOVA Engine Group 14 — Structural analysis and preliminary design
- Beam analysis: linear Euler–Bernoulli stiffness assembly for a continuous 1D beam chain, nodal actions, uniform element loads, restraints, displacements and reactions.
- Reinforced concrete: singly reinforced rectangular flexural resistance using a Whitney compression block and strain-based phi transition.
- Steel members: axial tension yield and elastic Euler buckling capacity using a supplied effective-length factor.
- Foundations: rectangular footing contact pressure under uniaxial eccentricity and elastic immediate-settlement estimate.

Inputs are SI units as named. These are transparent preliminary calculation models, not full structural design codes or construction approvals. The beam model omits shear deformation and nonlinear/material effects; RC, steel and foundation models omit multiple code checks, detailing, local instability, settlement interaction and site-specific geotechnical behavior. Confirm the governing code, combinations, load factors, resistance factors and detailing before design use. Tests: `scripts/check-engine-group-14.js`.

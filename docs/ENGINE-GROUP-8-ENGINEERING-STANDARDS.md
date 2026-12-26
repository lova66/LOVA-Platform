# LOVA Engine Group 8 — Engineering and Numerical Foundations

## Scope
This group introduces four bounded native engines: SI quantities and dimensional checks; pivoted dense linear-system solving; constant-strain triangular (CST) 2D linear static FEM; and steady single-pipe hydraulics.

## Normative and technical references
- BIPM, *The International System of Units (SI Brochure)*, 9th edition, version 4.01 (June 2026): https://www.bipm.org/en/publications/si-brochure
- ISO 80000-1:2022, *Quantities and units — Part 1: General*: https://www.iso.org/standard/76921.html
- Numerical solution uses Gaussian elimination with partial pivoting and residual reporting; this is a numerical method implementation, not a claim of compliance with a separate certification standard.
- FEM formulation is the constant-strain triangular continuum element for isotropic, homogeneous, small-displacement, linear-elastic plane stress/plane strain.
- Pipe hydraulics uses Darcy–Weisbach head loss, Colebrook–White turbulent friction factor, and Churchill all-regime estimate in the transition band.

## Engineering controls
- SI input convention is explicit: FEM coordinates in m, loads in N, modulus in Pa, thickness in m; pipe flow uses m³/s, m, kg/m³, Pa·s and Pa.
- Unit conversion checks dimensions; Celsius is treated as an absolute temperature with an offset to kelvin. Multiplication/division returns dimensions rather than guessing a display unit.
- Numerical solver uses scaled pivot tolerance and reports residual metrics; near-singular systems may be rejected rather than returning unstable results.
- FEM rejects degenerate triangles and singular unconstrained systems; the result is not a building-code design or a substitute for validated commercial/general-purpose FEA.
- Pipe model assumes steady, incompressible, Newtonian flow in a full circular pipe with constant properties. It is not a pipe-network solver or CFD.
- Transition flow is inherently uncertain; the Churchill correlation is an engineering estimate and the regime is flagged.

## Validation
Run `node scripts/check-engine-group-8.js`. Tests cover unit dimensional compatibility, temperature conversion, pivoting and singularity rejection, FEM reaction equilibrium, laminar friction and turbulent pipe loss.

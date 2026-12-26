# LOVA Engine Group 19 — Manufacturing processes
- Machining process calculator: spindle speed, feed, material-removal rate, estimated cutting power/torque and Taylor tool-life estimate using user-supplied material constants.
- 2D CNC linear toolpath: validates XY points and Z safety relationship, calculates path length/time and emits a simple metric absolute linear G-code program.
- Sheet-metal development: bend allowance, outside setback, bend deduction and flat blank length from supplied K-factor and leg dimensions.
- Fillet-weld sizing: effective throat/area, average shear, capacity, utilization and safety factor from supplied allowable stress and efficiency.
Validation: `node scripts/check-engine-group-19.js`.
Assumptions: calculations are simplified planning/screening models. CNC output is generic 2D linear motion and is not machine-ready until reviewed and adapted to the machine/controller, tooling, work offsets, fixtures and safety procedures. Cutting constants, Taylor constants, K-factor, weld allowable stress and efficiency are supplied inputs and must be selected for actual materials/processes and applicable standards. No process or structural certification is implied.
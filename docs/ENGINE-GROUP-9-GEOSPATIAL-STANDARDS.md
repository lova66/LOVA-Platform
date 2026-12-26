# LOVA Engine Group 9 — Geospatial and Survey Foundations

## Included engines
- WGS 84 geodetic/ECEF/local ENU conversion and Vincenty inverse geodesic.
- Weighted least-squares parameter adjustment for overdetermined survey observation systems.
- Inverse-distance-weighted terrain interpolation, regular grid sampling and cell-based cut/fill comparison.
- Horizontal road alignment from tangent and circular-arc segments with station-to-coordinate evaluation.

## Reference frames and conventions
- Geodetic coordinates: WGS 84 latitude/longitude in decimal degrees, ellipsoidal height in metres.
- ECEF: metres, geocentric Cartesian axes.
- ENU: local east/north/up metres at the supplied WGS 84 origin.
- Survey adjustment: generic linear observation model A x ≈ l; weights are positive relative weights (not automatically variances).
- Terrain: user-provided planar X/Y and elevation Z in consistent linear units. IDW is an interpolation method, not a TIN implementation.
- Road alignment: local engineering grid, azimuth measured clockwise from positive north in radians; segment lengths/radii in one consistent linear unit; positive deflection turns clockwise under the coordinate convention.

## Technical references
- NGA, *Department of Defense World Geodetic System 1984: Its Definition and Relationships with Local Geodetic Systems*, WGS 84 reference system.
- EPSG Guidance Note 7-2, coordinate conversions and transformations.
- Ghilani, *Adjustment Computations: Spatial Data Analysis*, weighted least-squares survey adjustment principles.
- FHWA, *Geometric Design* technical guidance for horizontal alignment concepts. This engine is not a road-design code checker.

## Numerical and scope limits
- Vincenty inverse can fail near antipodal points; the engine explicitly throws instead of silently returning an inaccurate distance.
- ECEF inverse uses iterative latitude recovery; ENU is a local tangent frame, not a national grid projection.
- Weighted least squares rejects rank-deficient normal matrices. Covariance propagation, robust estimators, datum constraints and full network adjustment are not implemented.
- IDW is sensitive to point distribution and power; it is not constrained Delaunay/TIN terrain modelling. Earthwork comparison uses cell-centre constant depth, not a regulatory/prismoidal quantity method.
- Road alignment supports tangent and circular arc segments only; no clothoid transitions, superelevation, sight-distance checks, drainage design or code compliance.
- No certification or professional design compliance is claimed.

## Validation
Run `node scripts/check-engine-group-9.js`. The tests cover WGS 84 equatorial coordinates, ECEF round-trip, ENU scale, known equatorial geodesic distance, least-squares solution and rank rejection, IDW exact-point behavior, earthwork volume arithmetic, alignment stationing and invalid geometry.

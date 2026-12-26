# LOVA Engine Group 15 — Data preparation and machine-learning foundations

- **Dataset core:** schema validation, deterministic train/test split, numeric mean imputation, and population-standardization with explicit constant-column rejection.
- **ML metrics:** confusion matrix, per-class precision/recall/F1, macro averages, accuracy, and regression MAE/MSE/RMSE/R².
- **Regression core:** multiple linear least-squares fit using re-orthogonalized modified Gram–Schmidt QR; rejects underdetermined and rank-deficient designs.
- **Optimization core:** gradient-based minimization with Armijo backtracking, convergence tolerance, bounded iterations and explicit termination reason.

Validation: `scripts/check-engine-group-15.js`. Tests cover deterministic splits, imputation, standardization, classification metrics, regression metrics, known linear coefficients, rank deficiency, and a convex quadratic optimization reference.

Scope: these are deterministic numerical foundations, not a trained model zoo or a substitute for data governance, leakage prevention, hyperparameter search, statistical inference, model deployment, or domain-specific validation. Always split before fitting preprocessing statistics in production workflows; this group exposes primitives rather than an automatic leakage-safe pipeline.

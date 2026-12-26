# Kepler v2 · paired study

**Question.** When can distance from past controls improve acquisition? See [design](DESIGN.md), [evaluation freeze](FREEZE.md), the [seed list](deps/seeds.json) and [per-stratum results](experiments/report.json). These are simulations. Parameters are independent draws from the specified ranges under a deterministic pseudo-random generator. There are 20 systems per family/noise cell, 300 total and 1,800 policy runs. The test completed in 51.42 s on a software-only Linux workspace (9 visible cores, about 9.7 GiB visible, cgroup quota unavailable), with no errors or timeouts. This measures the experiment harness, including starting 20 sequential Node processes. Results below average across all systems including abstentions.

| Policy | NRMSE at 5 ↓ | Exact repeat | Decline | False confidence |
|---|---:|---:|---:|---:|
| Random | .05300 | 16.67% | 16% | 5.67% |
| Grid | .06462 | 0% | 16% | 5.33% |
| Coverage | .06805 | 0.67% | 20% | 4% |
| Without distance | .07192 | 67.75% | 18.33% | 5.33% |
| Disagreement | .08098 | 79.25% | 18.33% | 5.33% |
| Repeat | .08828 | 100% | 19.33% | 6% |

**Observed.** Coverage minus disagreement was −.01292 [−.01578, −.01022]. Coverage minus grid was +.00343 [.00150, .00551], and minus random +.01505 [.01134, .01891]. Intervals resample paired systems within strata. No universal advantage. Fixed initial conditions, a short horizon, a discrete library and a heavy penalty for misses on out-of-library trajectories constrain generalization.

**Ablation.** Holding the residual weights and scaling fixed, adding distance reduced average error by .00387 [ .00199, .00587 ]. The pure disagreement comparison changes weights too. Coverage almost eliminated repeated actions. Its near releases had mean error reduction −.00369 versus +.00406 for other decisions. Only 0.75% of later coverage actions were near repeats. This observational comparison is susceptible to selection effects. One hypothesis is that diversity improves parameter separation until larger excursions expose unmodelled nonlinear terms. This experiment does not identify that mechanism.

**Limits.** The coefficient lattice approximates continuous true coefficients. The 80 identifiable, noiseless, in-library coverage cases had 100% support recovery, mean coefficient L2 error .05778. The denominator is conditional and can change by policy. The linear baseline on coverage observations had mean error .23016. See report.json for every policy, stratum, CPU totals and refusal rules. Forecast error at an untried starting point is the defined primary outcome. This study does not test longer time horizons. The 32-member ensemble gives relative scores without calibrated probabilities. The solver's maximum absolute displacement error on one analytic damped trajectory was 1.97e-9. The largest discrepancy from doubling integration substeps across the five test families and all controls was 5.03e-8. These are numerical checks over finite cases.

**Rejection record.** First protocol v1 used an LCG. The first random action covered just three of 14 choices with 300 consecutive seeds. That comparison is invalid. Its report and failed histogram are retained in experiments/prior. The corrected v2 generator mixes a 32-bit counter, uses disjoint seeds and the same policy parameters. All five histograms pass the predeclared gross imbalance checks. tests/random.mjs also checks that the old generator fails. The development pilot is excluded from the evaluation. Frozen scientific files and deterministic outcome digests are separate. Runtime counters are excluded from the latter. Browser tests compare the live final forecast error, chosen coefficients and abstention for all three examples against the saved runs. The examples are the first seed satisfying each displayed outcome, chosen for illustration after evaluation.

**Reproducibility.** The model selector only minimizes observed displacement error. The acquisition module imports numerical functions alone. Inference sees allowed actions and immutable observations. Training loss is recomputed for all candidates. The evaluator alone generates holdout targets after acquisition. The boundary is a code interface and is not hardened against untrusted code. The worker uses the same equations with no external requests.

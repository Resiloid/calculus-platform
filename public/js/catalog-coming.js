'use strict';
/**
 * Coming-soon syllabus placeholders. Not playable. Merged by catalog.js.
 */
(function (root, factory) {
  const pack = factory();
  if (typeof module === 'object' && module.exports) module.exports = pack;
  else root.CatalogComing = pack;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const DESC = 'Coming — listed on the syllabus. This craft is not yet written.';

  function leaf(gameId, topic, id, icon, label) {
    return { id: id, icon: icon, label: label, desc: DESC, gameId: gameId, topic: topic, coming: true };
  }

  function grid(prefix, section, region, items, cols, x0, y0, dx, dy) {
    return items.map(function (it, i) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      return {
        id: prefix + it.nid,
        name: it.name,
        conceptId: it.id,
        region: region,
        section: section,
        coming: true,
        x: x0 + col * dx,
        y: y0 + row * dy,
        requires: i === 0 ? [] : [prefix + items[i - 1].nid],
      };
    });
  }

  function game(id, name, icon, blurb) {
    return { id: id, name: name, icon: icon, page: '/coming.html?area=' + id, blurb: blurb, coming: true };
  }

  function building(id, name, icon, blurb, x, y) {
    return {
      id: id,
      name: name,
      icon: icon,
      blurb: blurb,
      href: '/coming.html?area=' + id,
      areaId: id,
      coming: true,
      lockHint: 'Still in dusk — this craft is listed on the syllabus, not yet written.',
      x: x,
      y: y,
    };
  }

  function area(id, name, blurb, mapClass, nodes) {
    return { id: id, name: name, blurb: blurb, mapClass: mapClass, nodes: nodes };
  }

  const GAMES = [
    game('arg-court', 'The Argument Court', '⚔️', 'Parked logic beyond the silk court: equivalence, arrows, and valid quarrels.'),
    game('fence', 'The Fence', '🚧', 'Inequalities as fences: linear, quadratic, fractions, absolute value, intervals, the number line.'),
    game('polykeep', 'The Polynomial Keep', '🏰', 'Power forms, degree, roots, the factor theorem, division, graphs, multiplicity.'),
    game('growth', 'The Growth House', '🌱', 'Exponential and logarithmic functions, e, laws, equations, growth and decay.'),
    game('ledger', 'The Ledger', '📒', 'WU finance: percents, interest, present and future value, annuities, loans.'),
    game('slope', 'The Slope', '📉', 'Differential calculus from limits through sketching and optimization.'),
    game('chance', 'Chance Fair', '🎲', 'Probability: spaces, events, trees, Bayes, counting, expected value.'),
    game('bernoulli', 'The Bernoulli Tent', '🎪', 'Binomial distribution: n, p, exactly k, tails, mean and variance.'),
    game('sequence', 'The Sequence Walk', '⋯', 'TU sequences and series: arithmetic, geometric, sums, sigma.'),
    game('circle', 'The Circle Court', '⭕', 'TU trigonometry: radians, sine, cosine, tangent, the unit circle.'),
    game('integral', 'The Integral Bridge', '∫', 'TU integrals: antiderivatives, definite integrals, area, the fundamental theorem.'),
    game('higher', 'The Higher Court', '📜', 'TU higher exam: limits of sequences and functions, continuity, differentiability, integrability.'),
  ];

  const CONCEPTS = []
    .concat([
      leaf('arg-court', '1.Logic', 'log-equiv', '≡', 'Equivalence Stall'),
      leaf('arg-court', '1.Logic', 'log-tautology', '🔔', 'Tautology Bell'),
      leaf('arg-court', '1.Logic', 'log-demorgan', '🕸️', "De Morgan's Nets"),
      leaf('arg-court', '1.Logic', 'log-dneg', '¬¬', 'Double Negation'),
      leaf('arg-court', '1.Logic', 'log-impelim', '→', 'Arrow Cut'),
      leaf('arg-court', '1.Logic', 'log-contra', '↩', 'Contrapositive Gate'),
      leaf('arg-court', '1.Logic', 'log-valid', '⚔️', 'Valid Quarrel'),
      leaf('arg-court', '1.Logic', 'log-mp', 'MP', 'Modus Ponens'),
      leaf('arg-court', '1.Logic', 'log-mt', 'MT', 'Modus Tollens'),
      leaf('arg-court', '1.Logic', 'log-fallacy', '🕳️', 'Fallacy Pit'),
    ])
    .concat([
      leaf('algebra', '3.Algebra', 'alg-expr', '🔤', 'Letter Board'),
      leaf('algebra', '3.Algebra', 'alg-like', '🧩', 'Like Terms Bench'),
      leaf('algebra', '3.Algebra', 'alg-dist', '📦', 'Distributive Table'),
      leaf('algebra', '3.Algebra', 'alg-factor', '🪓', 'Common Factor'),
      leaf('algebra', '3.Algebra', 'alg-explaws', '📐', 'Exponent Laws Board'),
      leaf('algebra', '3.Algebra', 'alg-fracexp', '√', 'Fractional Exponents'),
      leaf('algebra', '3.Algebra', 'alg-difsquares', '⊟', 'Difference of Squares'),
    ])
    .concat([
      leaf('valley', '4.Equations', 'eq-qfactor', '🪨', 'Factoring Cairn'),
      leaf('valley', '4.Equations', 'eq-complete', '□', 'Completing the Square'),
    ])
    .concat([
      leaf('fence', '6.Inequalities', 'ineq-linear', '🚧', 'Linear Fence'),
      leaf('fence', '6.Inequalities', 'ineq-quad', '⛰️', 'Quadratic Fence'),
      leaf('fence', '6.Inequalities', 'ineq-frac', '➗', 'Fractional Fence'),
      leaf('fence', '6.Inequalities', 'ineq-abs', '| |', 'Absolute Fence'),
      leaf('fence', '6.Inequalities', 'ineq-interval', '[ ]', 'Interval Marks'),
      leaf('fence', '6.Inequalities', 'ineq-nline', '⏤', 'Number-line Fence'),
    ])
    .concat([
      leaf('polykeep', '8.Polynomials', 'poly-power', 'xⁿ', 'Power Forms'),
      leaf('polykeep', '8.Polynomials', 'poly-fn', 'P', 'Polynomial Functions'),
      leaf('polykeep', '8.Polynomials', 'poly-degree', 'deg', 'Degree'),
      leaf('polykeep', '8.Polynomials', 'poly-roots', '0', 'Roots / Zeros'),
      leaf('polykeep', '8.Polynomials', 'poly-factor-th', 'F', 'Factor Theorem'),
      leaf('polykeep', '8.Polynomials', 'poly-div', '÷', 'Polynomial Division'),
      leaf('polykeep', '8.Polynomials', 'poly-graph', '📈', 'Graph Behaviour'),
      leaf('polykeep', '8.Polynomials', 'poly-multi', 'm', 'Multiplicity of Roots'),
    ])
    .concat([
      leaf('growth', '9.ExpLog', 'exp-fn', 'aˣ', 'Exponential Functions'),
      leaf('growth', '9.ExpLog', 'exp-rules', 'aⁿ', 'Exponent Rules'),
      leaf('growth', '9.ExpLog', 'exp-natural', 'eˣ', 'Natural Exponential'),
      leaf('growth', '9.ExpLog', 'exp-e', 'e', 'Number e'),
      leaf('growth', '9.ExpLog', 'log-fn', 'log', 'Logarithms'),
      leaf('growth', '9.ExpLog', 'log-laws', 'lg', 'Logarithm Laws'),
      leaf('growth', '9.ExpLog', 'log-ln', 'ln', 'Natural Logarithm'),
      leaf('growth', '9.ExpLog', 'exp-eq', 'aˣ=b', 'Exponential Equations'),
      leaf('growth', '9.ExpLog', 'log-eq', 'log=k', 'Logarithmic Equations'),
      leaf('growth', '9.ExpLog', 'exp-growth', '🌱', 'Growth and Decay'),
      leaf('growth', '9.ExpLog', 'exp-compound', '📈', 'Compound Growth'),
    ])
    .concat([
      leaf('ledger', '10.Finance', 'fin-pct', '%', 'Percent Calculations'),
      leaf('ledger', '10.Finance', 'fin-simple', '🪙', 'Simple Interest'),
      leaf('ledger', '10.Finance', 'fin-compound', '🏦', 'Compound Interest'),
      leaf('ledger', '10.Finance', 'fin-pv', 'PV', 'Present Value'),
      leaf('ledger', '10.Finance', 'fin-fv', 'FV', 'Future Value'),
      leaf('ledger', '10.Finance', 'fin-rate', 'i', 'Interest Rates'),
      leaf('ledger', '10.Finance', 'fin-eff', 'eff', 'Effective vs Nominal'),
      leaf('ledger', '10.Finance', 'fin-annuity', '📅', 'Annuities'),
      leaf('ledger', '10.Finance', 'fin-pay', '💸', 'Regular Payments'),
      leaf('ledger', '10.Finance', 'fin-loan', '🏠', 'Loans'),
      leaf('ledger', '10.Finance', 'fin-amort', '📊', 'Amortisation'),
      leaf('ledger', '10.Finance', 'fin-model', '📉', 'Growth / Decay Models'),
    ])
    .concat([
      leaf('slope', '11.DiffCalc', 'calc-limits', 'lim', 'Limits'),
      leaf('slope', '11.DiffCalc', 'calc-deriv', "f'", 'Derivative'),
      leaf('slope', '11.DiffCalc', 'calc-geom', '⊿', 'Geometric Interpretation'),
      leaf('slope', '11.DiffCalc', 'calc-rate', 'Δ', 'Rate of Change'),
      leaf('slope', '11.DiffCalc', 'calc-rules', 'd/dx', 'Differentiation Rules'),
      leaf('slope', '11.DiffCalc', 'calc-product', 'uv', 'Product Rule'),
      leaf('slope', '11.DiffCalc', 'calc-quot', 'u/v', 'Quotient Rule'),
      leaf('slope', '11.DiffCalc', 'calc-chain', '∘', 'Chain Rule'),
      leaf('slope', '11.DiffCalc', 'calc-poly', 'xⁿ', 'Derivatives of Polynomials'),
      leaf('slope', '11.DiffCalc', 'calc-exp', 'eˣ', 'Derivatives of Exponential'),
      leaf('slope', '11.DiffCalc', 'calc-log', 'ln', 'Derivatives of Logarithmic'),
      leaf('slope', '11.DiffCalc', 'calc-trig', 'sin', 'Basic Trigonometric Derivatives'),
      leaf('slope', '11.DiffCalc', 'calc-second', "f''", 'Second Derivative'),
      leaf('slope', '11.DiffCalc', 'calc-inc', '↗', 'Increasing / Decreasing'),
      leaf('slope', '11.DiffCalc', 'calc-local', 'min', 'Local Extrema'),
      leaf('slope', '11.DiffCalc', 'calc-global', 'MAX', 'Global Extrema'),
      leaf('slope', '11.DiffCalc', 'calc-inflect', '∿', 'Inflection Points'),
      leaf('slope', '11.DiffCalc', 'calc-concav', '∪', 'Concavity'),
      leaf('slope', '11.DiffCalc', 'calc-tangent', 'tang', 'Tangents'),
      leaf('slope', '11.DiffCalc', 'calc-sketch', '✏️', 'Curve Sketching'),
      leaf('slope', '11.DiffCalc', 'calc-opt', 'opt', 'Optimization'),
    ])
    .concat([
      leaf('chance', '12.Probability', 'prob-space', 'Ω', 'Sample Spaces'),
      leaf('chance', '12.Probability', 'prob-event', 'A', 'Events'),
      leaf('chance', '12.Probability', 'prob-prob', 'P', 'Probability'),
      leaf('chance', '12.Probability', 'prob-comp', 'Aᶜ', 'Complement (probability)'),
      leaf('chance', '12.Probability', 'prob-add', '+', 'Addition Rule'),
      leaf('chance', '12.Probability', 'prob-mul', '×', 'Multiplication Rule'),
      leaf('chance', '12.Probability', 'prob-cond', '|', 'Conditional Probability'),
      leaf('chance', '12.Probability', 'prob-indep', '⊥', 'Independence'),
      leaf('chance', '12.Probability', 'prob-tree', '🌳', 'Tree Diagrams'),
      leaf('chance', '12.Probability', 'prob-table', '▦', 'Contingency Tables'),
      leaf('chance', '12.Probability', 'prob-bayes', 'B', "Bayes' Theorem"),
      leaf('chance', '12.Probability', 'prob-count', 'n', 'Counting'),
      leaf('chance', '12.Probability', 'prob-perm', 'Pₙ', 'Permutations'),
      leaf('chance', '12.Probability', 'prob-comb', 'Cₙ', 'Combinations'),
      leaf('chance', '12.Probability', 'prob-ev', 'E', 'Expected Value'),
    ])
    .concat([
      leaf('bernoulli', '13.Binomial', 'bin-bernoulli', '🪙', 'Bernoulli Trials'),
      leaf('bernoulli', '13.Binomial', 'bin-model', 'B', 'Binomial Model'),
      leaf('bernoulli', '13.Binomial', 'bin-cond', '✓', 'Conditions for Binomial'),
      leaf('bernoulli', '13.Binomial', 'bin-np', 'np', 'n and p'),
      leaf('bernoulli', '13.Binomial', 'bin-coeff', 'C', 'Binomial Coefficients'),
      leaf('bernoulli', '13.Binomial', 'bin-exact', '=k', 'Exactly k'),
      leaf('bernoulli', '13.Binomial', 'bin-least', '≥k', 'At Least k'),
      leaf('bernoulli', '13.Binomial', 'bin-most', '≤k', 'At Most k'),
      leaf('bernoulli', '13.Binomial', 'bin-more', '>k', 'More / Less than k'),
      leaf('bernoulli', '13.Binomial', 'bin-ev', 'μ', 'Expected Value (binomial)'),
      leaf('bernoulli', '13.Binomial', 'bin-var', 'σ²', 'Variance'),
      leaf('bernoulli', '13.Binomial', 'bin-sd', 'σ', 'Standard Deviation'),
      leaf('bernoulli', '13.Binomial', 'bin-cum', 'F', 'Cumulative Probabilities'),
      leaf('bernoulli', '13.Binomial', 'bin-fit', '?', 'Recognising Binomial Models'),
    ])
    .concat([
      leaf('sequence', '14.Sequences', 'seq-arith', 'aₙ', 'Arithmetic Sequences'),
      leaf('sequence', '14.Sequences', 'seq-geom', 'arⁿ', 'Geometric Sequences'),
      leaf('sequence', '14.Sequences', 'seq-term', 'uₙ', 'General Term'),
      leaf('sequence', '14.Sequences', 'seq-recur', 'uₙ₊₁', 'Recurrence Relations'),
      leaf('sequence', '14.Sequences', 'seq-finite', 'Σ', 'Finite Sums'),
      leaf('sequence', '14.Sequences', 'seq-arithsum', 'Sₙ', 'Arithmetic Series'),
      leaf('sequence', '14.Sequences', 'seq-geomsum', 'Gₙ', 'Geometric Series'),
      leaf('sequence', '14.Sequences', 'seq-sigma', '∑', 'Sigma Notation'),
      leaf('sequence', '14.Sequences', 'seq-apps', '📜', 'Applications of Sequences'),
    ])
    .concat([
      leaf('circle', '15.Trig', 'trig-radian', 'rad', 'Angles and Radians'),
      leaf('circle', '15.Trig', 'trig-sin', 'sin', 'Sine'),
      leaf('circle', '15.Trig', 'trig-cos', 'cos', 'Cosine'),
      leaf('circle', '15.Trig', 'trig-tan', 'tan', 'Tangent'),
      leaf('circle', '15.Trig', 'trig-unit', '○', 'Unit Circle'),
      leaf('circle', '15.Trig', 'trig-id', 'id', 'Basic Identities'),
      leaf('circle', '15.Trig', 'trig-eq', 'θ', 'Trigonometric Equations'),
      leaf('circle', '15.Trig', 'trig-graph', '∿', 'Graphs of Trigonometric Functions'),
      leaf('circle', '15.Trig', 'trig-apps', '📐', 'Basic Applications'),
    ])
    .concat([
      leaf('colormath', '16.Vectors', 'vec-scale', 'k·', 'Scalar Stretch'),
      leaf('colormath', '16.Vectors', 'vec-len', '|v|', 'Length / Magnitude'),
      leaf('colormath', '16.Vectors', 'vec-dot', '·', 'Scalar Product'),
      leaf('colormath', '16.Vectors', 'vec-ortho', '⊥', 'Parallel / Perpendicular'),
      leaf('colormath', '16.Vectors', 'vec-coord', '(x,y)', 'Coordinates'),
      leaf('colormath', '16.Vectors', 'vec-line', 'ℓ', 'Equations of Lines'),
      leaf('colormath', '16.Vectors', 'vec-dist', 'd', 'Distance Between Points'),
      leaf('colormath', '16.Vectors', 'vec-plane', 'π', 'Planes'),
      leaf('colormath', '16.Vectors', 'vec-3d', '3D', 'Basic 3D Geometry'),
    ])
    .concat([
      leaf('integral', '17.Integrals', 'int-anti', 'F', 'Antiderivatives'),
      leaf('integral', '17.Integrals', 'int-indef', '∫', 'Indefinite Integrals'),
      leaf('integral', '17.Integrals', 'int-rules', '∫xⁿ', 'Basic Integration Rules'),
      leaf('integral', '17.Integrals', 'int-def', '∫ₐᵇ', 'Definite Integrals'),
      leaf('integral', '17.Integrals', 'int-ftc', 'FTC', 'Fundamental Theorem'),
      leaf('integral', '17.Integrals', 'int-area', '▭', 'Area Under a Curve'),
      leaf('integral', '17.Integrals', 'int-between', '∩', 'Area Between Curves'),
      leaf('integral', '17.Integrals', 'int-apps', '📜', 'Applications of Integration'),
    ])
    .concat([
      leaf('higher', '18.Advanced', 'adv-seqlim', 'lim aₙ', 'Limits of Sequences'),
      leaf('higher', '18.Advanced', 'adv-fnlim', 'lim f', 'Limits of Functions'),
      leaf('higher', '18.Advanced', 'adv-cont', 'C⁰', 'Continuity'),
      leaf('higher', '18.Advanced', 'adv-diff', 'C¹', 'Differentiability'),
      leaf('higher', '18.Advanced', 'adv-intg', '∫able', 'Integrability'),
      leaf('higher', '18.Advanced', 'adv-rigor', 'ε', 'More Rigorous Calculus'),
    ]);

  const extraNodes = {
    guild: [
      { id: 'gld-expr', conceptId: 'alg-expr', name: 'Letter Board', section: 'algebra', region: 'Later algebra. Letters stand for numbers.', x: 78, y: 70, requires: ['gld-spoils'], coming: true },
      { id: 'gld-like', conceptId: 'alg-like', name: 'Like Terms Bench', section: 'algebra', region: 'Collect like terms. No expanding yet.', x: 86, y: 58, requires: ['gld-expr'], coming: true },
      { id: 'gld-dist', conceptId: 'alg-dist', name: 'Distributive Table', section: 'algebra', region: 'a(b+c) = ab+ac. One factor over a sum.', x: 82, y: 42, requires: ['gld-like'], coming: true },
      { id: 'gld-factor', conceptId: 'alg-factor', name: 'Common Factor', section: 'algebra', region: 'Pull out a common factor: 6x+9 = 3(2x+3).', x: 70, y: 28, requires: ['gld-dist'], coming: true },
      { id: 'gld-explaws', conceptId: 'alg-explaws', name: 'Exponent Laws Board', section: 'algebra', region: 'aᵐaⁿ, (aᵐ)ⁿ, (ab)ⁿ, aᵐ/aⁿ. Not the crate nest.', x: 88, y: 22, requires: ['gld-factor'], coming: true },
      { id: 'gld-fracexp', conceptId: 'alg-fracexp', name: 'Fractional Exponents', section: 'algebra', region: 'a^{1/n} is the n-th root.', x: 92, y: 38, requires: ['gld-explaws'], coming: true },
      { id: 'gld-difsquares', conceptId: 'alg-difsquares', name: 'Difference of Squares', section: 'algebra', region: 'Recognise a²−b² = (a−b)(a+b).', x: 90, y: 54, requires: ['gld-fracexp'], coming: true },
    ],
    valley: [
      { id: 'val-qfactor', conceptId: 'eq-qfactor', name: 'Factoring Cairn', section: 'valley', region: 'Past the riddler. Factor a quadratic into (x−p)(x−q).', x: 92, y: 36, requires: ['val-riddle'], coming: true },
      { id: 'val-complete', conceptId: 'eq-complete', name: 'Completing the Square', section: 'valley', region: 'Rewrite ax²+bx+c as a completed square, then isolate x.', x: 92, y: 50, requires: ['val-qfactor'], coming: true },
    ],
    chromatica: [
      { id: 'chroma-scale', conceptId: 'vec-scale', name: 'Scalar Stretch', region: 'Past Matrix Peak. Stretch a color by a scalar.', x: 88, y: 38, requires: ['matrix-peak'], coming: true },
      { id: 'chroma-len', conceptId: 'vec-len', name: 'Length / Magnitude', region: 'How long a color-vector is.', x: 78, y: 52, requires: ['chroma-scale'], coming: true },
      { id: 'chroma-dot', conceptId: 'vec-dot', name: 'Scalar Product', region: 'The dot of two colors.', x: 68, y: 64, requires: ['chroma-len'], coming: true },
      { id: 'chroma-ortho', conceptId: 'vec-ortho', name: 'Parallel / Perpendicular', region: 'When two color-roads run together or across.', x: 56, y: 74, requires: ['chroma-dot'], coming: true },
      { id: 'chroma-coord', conceptId: 'vec-coord', name: 'Coordinates', region: 'Name a point by its channels.', x: 44, y: 82, requires: ['chroma-ortho'], coming: true },
      { id: 'chroma-line', conceptId: 'vec-line', name: 'Equations of Lines', region: 'A line as a point plus a direction.', x: 32, y: 88, requires: ['chroma-coord'], coming: true },
      { id: 'chroma-dist', conceptId: 'vec-dist', name: 'Distance Between Points', region: 'How far two lattice colors sit.', x: 20, y: 80, requires: ['chroma-line'], coming: true },
      { id: 'chroma-plane', conceptId: 'vec-plane', name: 'Planes', region: 'A flat of three channels.', x: 12, y: 68, requires: ['chroma-dist'], coming: true },
      { id: 'chroma-3d', conceptId: 'vec-3d', name: 'Basic 3D Geometry', region: 'Lines and planes in three dimensions.', x: 8, y: 54, requires: ['chroma-plane'], coming: true },
    ],
  };

  const ARG_ITEMS = [
    { id: 'log-equiv', nid: 'equiv', name: 'Equivalence Stall' },
    { id: 'log-tautology', nid: 'tautology', name: 'Tautology Bell' },
    { id: 'log-demorgan', nid: 'demorgan', name: "De Morgan's Nets" },
    { id: 'log-dneg', nid: 'dneg', name: 'Double Negation' },
    { id: 'log-impelim', nid: 'impelim', name: 'Arrow Cut' },
    { id: 'log-contra', nid: 'contra', name: 'Contrapositive Gate' },
    { id: 'log-valid', nid: 'valid', name: 'Valid Quarrel' },
    { id: 'log-mp', nid: 'mp', name: 'Modus Ponens' },
    { id: 'log-mt', nid: 'mt', name: 'Modus Tollens' },
    { id: 'log-fallacy', nid: 'fallacy', name: 'Fallacy Pit' },
  ];
  const FENCE_ITEMS = [
    { id: 'ineq-linear', nid: 'linear', name: 'Linear Fence' },
    { id: 'ineq-quad', nid: 'quad', name: 'Quadratic Fence' },
    { id: 'ineq-frac', nid: 'frac', name: 'Fractional Fence' },
    { id: 'ineq-abs', nid: 'abs', name: 'Absolute Fence' },
    { id: 'ineq-interval', nid: 'interval', name: 'Interval Marks' },
    { id: 'ineq-nline', nid: 'nline', name: 'Number-line Fence' },
  ];
  const POLY_ITEMS = [
    { id: 'poly-power', nid: 'power', name: 'Power Forms' },
    { id: 'poly-fn', nid: 'fn', name: 'Polynomial Functions' },
    { id: 'poly-degree', nid: 'degree', name: 'Degree' },
    { id: 'poly-roots', nid: 'roots', name: 'Roots / Zeros' },
    { id: 'poly-factor-th', nid: 'factor', name: 'Factor Theorem' },
    { id: 'poly-div', nid: 'div', name: 'Polynomial Division' },
    { id: 'poly-graph', nid: 'graph', name: 'Graph Behaviour' },
    { id: 'poly-multi', nid: 'multi', name: 'Multiplicity of Roots' },
  ];
  const GROWTH_ITEMS = [
    { id: 'exp-fn', nid: 'fn', name: 'Exponential Functions' },
    { id: 'exp-rules', nid: 'rules', name: 'Exponent Rules' },
    { id: 'exp-natural', nid: 'natural', name: 'Natural Exponential' },
    { id: 'exp-e', nid: 'e', name: 'Number e' },
    { id: 'log-fn', nid: 'log', name: 'Logarithms' },
    { id: 'log-laws', nid: 'laws', name: 'Logarithm Laws' },
    { id: 'log-ln', nid: 'ln', name: 'Natural Logarithm' },
    { id: 'exp-eq', nid: 'expeq', name: 'Exponential Equations' },
    { id: 'log-eq', nid: 'logeq', name: 'Logarithmic Equations' },
    { id: 'exp-growth', nid: 'growth', name: 'Growth and Decay' },
    { id: 'exp-compound', nid: 'compound', name: 'Compound Growth' },
  ];
  const LEDGER_ITEMS = [
    { id: 'fin-pct', nid: 'pct', name: 'Percent Calculations' },
    { id: 'fin-simple', nid: 'simple', name: 'Simple Interest' },
    { id: 'fin-compound', nid: 'compound', name: 'Compound Interest' },
    { id: 'fin-pv', nid: 'pv', name: 'Present Value' },
    { id: 'fin-fv', nid: 'fv', name: 'Future Value' },
    { id: 'fin-rate', nid: 'rate', name: 'Interest Rates' },
    { id: 'fin-eff', nid: 'eff', name: 'Effective vs Nominal' },
    { id: 'fin-annuity', nid: 'annuity', name: 'Annuities' },
    { id: 'fin-pay', nid: 'pay', name: 'Regular Payments' },
    { id: 'fin-loan', nid: 'loan', name: 'Loans' },
    { id: 'fin-amort', nid: 'amort', name: 'Amortisation' },
    { id: 'fin-model', nid: 'model', name: 'Growth / Decay Models' },
  ];
  const SLOPE_ITEMS = [
    { id: 'calc-limits', nid: 'limits', name: 'Limits' },
    { id: 'calc-deriv', nid: 'deriv', name: 'Derivative' },
    { id: 'calc-geom', nid: 'geom', name: 'Geometric Interpretation' },
    { id: 'calc-rate', nid: 'rate', name: 'Rate of Change' },
    { id: 'calc-rules', nid: 'rules', name: 'Differentiation Rules' },
    { id: 'calc-product', nid: 'product', name: 'Product Rule' },
    { id: 'calc-quot', nid: 'quot', name: 'Quotient Rule' },
    { id: 'calc-chain', nid: 'chain', name: 'Chain Rule' },
    { id: 'calc-poly', nid: 'poly', name: 'Derivatives of Polynomials' },
    { id: 'calc-exp', nid: 'exp', name: 'Derivatives of Exponential' },
    { id: 'calc-log', nid: 'log', name: 'Derivatives of Logarithmic' },
    { id: 'calc-trig', nid: 'trig', name: 'Basic Trigonometric Derivatives' },
    { id: 'calc-second', nid: 'second', name: 'Second Derivative' },
    { id: 'calc-inc', nid: 'inc', name: 'Increasing / Decreasing' },
    { id: 'calc-local', nid: 'local', name: 'Local Extrema' },
    { id: 'calc-global', nid: 'global', name: 'Global Extrema' },
    { id: 'calc-inflect', nid: 'inflect', name: 'Inflection Points' },
    { id: 'calc-concav', nid: 'concav', name: 'Concavity' },
    { id: 'calc-tangent', nid: 'tangent', name: 'Tangents' },
    { id: 'calc-sketch', nid: 'sketch', name: 'Curve Sketching' },
    { id: 'calc-opt', nid: 'opt', name: 'Optimization' },
  ];
  const CHANCE_ITEMS = [
    { id: 'prob-space', nid: 'space', name: 'Sample Spaces' },
    { id: 'prob-event', nid: 'event', name: 'Events' },
    { id: 'prob-prob', nid: 'prob', name: 'Probability' },
    { id: 'prob-comp', nid: 'comp', name: 'Complement' },
    { id: 'prob-add', nid: 'add', name: 'Addition Rule' },
    { id: 'prob-mul', nid: 'mul', name: 'Multiplication Rule' },
    { id: 'prob-cond', nid: 'cond', name: 'Conditional Probability' },
    { id: 'prob-indep', nid: 'indep', name: 'Independence' },
    { id: 'prob-tree', nid: 'tree', name: 'Tree Diagrams' },
    { id: 'prob-table', nid: 'table', name: 'Contingency Tables' },
    { id: 'prob-bayes', nid: 'bayes', name: "Bayes' Theorem" },
    { id: 'prob-count', nid: 'count', name: 'Counting' },
    { id: 'prob-perm', nid: 'perm', name: 'Permutations' },
    { id: 'prob-comb', nid: 'comb', name: 'Combinations' },
    { id: 'prob-ev', nid: 'ev', name: 'Expected Value' },
  ];
  const BERN_ITEMS = [
    { id: 'bin-bernoulli', nid: 'bernoulli', name: 'Bernoulli Trials' },
    { id: 'bin-model', nid: 'model', name: 'Binomial Model' },
    { id: 'bin-cond', nid: 'cond', name: 'Conditions for Binomial' },
    { id: 'bin-np', nid: 'np', name: 'n and p' },
    { id: 'bin-coeff', nid: 'coeff', name: 'Binomial Coefficients' },
    { id: 'bin-exact', nid: 'exact', name: 'Exactly k' },
    { id: 'bin-least', nid: 'least', name: 'At Least k' },
    { id: 'bin-most', nid: 'most', name: 'At Most k' },
    { id: 'bin-more', nid: 'more', name: 'More / Less than k' },
    { id: 'bin-ev', nid: 'ev', name: 'Expected Value (binomial)' },
    { id: 'bin-var', nid: 'var', name: 'Variance' },
    { id: 'bin-sd', nid: 'sd', name: 'Standard Deviation' },
    { id: 'bin-cum', nid: 'cum', name: 'Cumulative Probabilities' },
    { id: 'bin-fit', nid: 'fit', name: 'Recognising Binomial Models' },
  ];
  const SEQ_ITEMS = [
    { id: 'seq-arith', nid: 'arith', name: 'Arithmetic Sequences' },
    { id: 'seq-geom', nid: 'geom', name: 'Geometric Sequences' },
    { id: 'seq-term', nid: 'term', name: 'General Term' },
    { id: 'seq-recur', nid: 'recur', name: 'Recurrence Relations' },
    { id: 'seq-finite', nid: 'finite', name: 'Finite Sums' },
    { id: 'seq-arithsum', nid: 'arithsum', name: 'Arithmetic Series' },
    { id: 'seq-geomsum', nid: 'geomsum', name: 'Geometric Series' },
    { id: 'seq-sigma', nid: 'sigma', name: 'Sigma Notation' },
    { id: 'seq-apps', nid: 'apps', name: 'Applications of Sequences' },
  ];
  const CIRCLE_ITEMS = [
    { id: 'trig-radian', nid: 'radian', name: 'Angles and Radians' },
    { id: 'trig-sin', nid: 'sin', name: 'Sine' },
    { id: 'trig-cos', nid: 'cos', name: 'Cosine' },
    { id: 'trig-tan', nid: 'tan', name: 'Tangent' },
    { id: 'trig-unit', nid: 'unit', name: 'Unit Circle' },
    { id: 'trig-id', nid: 'id', name: 'Basic Identities' },
    { id: 'trig-eq', nid: 'eq', name: 'Trigonometric Equations' },
    { id: 'trig-graph', nid: 'graph', name: 'Graphs of Trigonometric Functions' },
    { id: 'trig-apps', nid: 'apps', name: 'Basic Applications' },
  ];
  const INT_ITEMS = [
    { id: 'int-anti', nid: 'anti', name: 'Antiderivatives' },
    { id: 'int-indef', nid: 'indef', name: 'Indefinite Integrals' },
    { id: 'int-rules', nid: 'rules', name: 'Basic Integration Rules' },
    { id: 'int-def', nid: 'def', name: 'Definite Integrals' },
    { id: 'int-ftc', nid: 'ftc', name: 'Fundamental Theorem' },
    { id: 'int-area', nid: 'area', name: 'Area Under a Curve' },
    { id: 'int-between', nid: 'between', name: 'Area Between Curves' },
    { id: 'int-apps', nid: 'apps', name: 'Applications of Integration' },
  ];
  const HIGH_ITEMS = [
    { id: 'adv-seqlim', nid: 'seqlim', name: 'Limits of Sequences' },
    { id: 'adv-fnlim', nid: 'fnlim', name: 'Limits of Functions' },
    { id: 'adv-cont', nid: 'cont', name: 'Continuity' },
    { id: 'adv-diff', nid: 'diff', name: 'Differentiability' },
    { id: 'adv-intg', nid: 'intg', name: 'Integrability' },
    { id: 'adv-rigor', nid: 'rigor', name: 'More Rigorous Calculus' },
  ];

  const areas = {
    'arg-court': area('arg-court', 'The Argument Court', 'Parked logic past the silk trapdoor. Equivalence, tautologies, De Morgan, arrows, and valid quarrels. Not yet written.', 'coming-ground', grid('arg-', 'logic', 'The Argument Court.', ARG_ITEMS, 2, 28, 12, 36, 8)),
    fence: area('fence', 'The Fence', 'Inequalities as fences on the hillside. Linear first, then quadratic, fractions, absolute value, intervals, the number line.', 'coming-ground', grid('fnc-', 'ineq', 'The Fence.', FENCE_ITEMS, 2, 28, 16, 36, 12)),
    polykeep: area('polykeep', 'The Polynomial Keep', 'A keep of powers: forms, degree, roots, the factor theorem, division, graph behaviour, multiplicity.', 'coming-ground', grid('pk-', 'poly', 'The Polynomial Keep.', POLY_ITEMS, 2, 28, 12, 36, 10)),
    growth: area('growth', 'The Growth House', 'Exponential and logarithmic functions, e, laws, equations, growth, compound growth.', 'coming-ground', grid('gh-', 'explog', 'The Growth House.', GROWTH_ITEMS, 2, 24, 8, 40, 8)),
    ledger: area('ledger', 'The Ledger', 'WU finance. Percents, simple and compound interest, present and future value, rates, annuities, loans.', 'coming-ground', grid('led-', 'finance', 'The Ledger.', LEDGER_ITEMS, 2, 24, 8, 40, 7.5)),
    slope: area('slope', 'The Slope', 'Differential calculus from an intuitive limit through rules, sketching, and optimization.', 'coming-tall', grid('slp-', 'calc', 'The Slope.', SLOPE_ITEMS, 3, 18, 6, 28, 8)),
    chance: area('chance', 'Chance Fair', 'Probability on the fairground: spaces, events, trees, Bayes, counting, expected value.', 'coming-ground', grid('ch-', 'prob', 'Chance Fair.', CHANCE_ITEMS, 3, 18, 8, 28, 10)),
    bernoulli: area('bernoulli', 'The Bernoulli Tent', 'The binomial tent: trials, n and p, exactly k, tails, mean, variance, recognising the model.', 'coming-ground', grid('bern-', 'binom', 'The Bernoulli Tent.', BERN_ITEMS, 2, 24, 8, 40, 6.5)),
    sequence: area('sequence', 'The Sequence Walk', 'TU sequences and series: arithmetic, geometric, the general term, recurrences, sums, sigma.', 'coming-ground', grid('seq-', 'seq', 'The Sequence Walk.', SEQ_ITEMS, 2, 28, 12, 36, 9)),
    circle: area('circle', 'The Circle Court', 'TU trigonometry: radians, sine, cosine, tangent, the unit circle, identities, graphs.', 'coming-ground', grid('cir-', 'trig', 'The Circle Court.', CIRCLE_ITEMS, 2, 28, 12, 36, 9)),
    integral: area('integral', 'The Integral Bridge', 'TU integrals: antiderivatives, rules, definite integrals, area, the fundamental theorem.', 'coming-ground', grid('int-', 'int', 'The Integral Bridge.', INT_ITEMS, 2, 28, 12, 36, 10)),
    higher: area('higher', 'The Higher Court', 'TU higher exam: limits of sequences and functions, continuity, differentiability, integrability, rigor.', 'coming-ground', grid('hi-', 'adv', 'The Higher Court.', HIGH_ITEMS, 2, 28, 16, 36, 12)),
  };

  const buildings = [
    building('arg-court', 'The Argument Court', '⚔️', 'Parked logic past the silk court. Equivalence, tautologies, De Morgan, arrows, valid quarrels. Listed, not yet written.', 42, 36),
    building('sequence', 'The Sequence Walk', '⋯', 'TU sequences and series. Listed, not yet written.', 36, 8),
    building('fence', 'The Fence', '🚧', 'Inequalities. Listed, not yet written.', 54, 8),
    building('polykeep', 'The Polynomial Keep', '🏰', 'Powers and polynomial functions. Listed, not yet written.', 72, 8),
    building('growth', 'The Growth House', '🌱', 'Exponential and logarithmic functions. Listed, not yet written.', 90, 14),
    building('ledger', 'The Ledger', '📒', 'WU financial mathematics. Listed, not yet written.', 94, 48),
    building('slope', 'The Slope', '📉', 'Differential calculus. Listed, not yet written.', 92, 70),
    building('chance', 'Chance Fair', '🎲', 'Probability. Listed, not yet written.', 70, 90),
    building('bernoulli', 'The Bernoulli Tent', '🎪', 'Binomial distribution. Listed, not yet written.', 48, 92),
    building('circle', 'The Circle Court', '⭕', 'TU trigonometry. Listed, not yet written.', 8, 64),
    building('integral', 'The Integral Bridge', '∫', 'TU integral calculus. Listed, not yet written.', 8, 18),
    building('higher', 'The Higher Court', '📜', 'TU higher exam. Listed, not yet written.', 8, 6),
  ];

  return {
    GAMES: GAMES,
    CONCEPTS: CONCEPTS,
    buildings: buildings,
    areas: areas,
    extraNodes: extraNodes,
  };
});

# Game creation checklist

Use this file **every time** a new game (or a new Journey region) is designed.

Target exams: **WU Wien** (especially financial math) and **TU Wien** (vectors, trig, sequences/series, integral calculus, more rigorous calculus).

---

## A. Every game must pass this gate

Copy this block into the design notes for the game and tick it before implementation.

- [x] **Syllabus IDs** listed (e.g. `3.exponent-laws`, `11.chain-rule`) — Mutation Lab: `3.binomial-formulas` (`bin-expand`). Delivery Portals: `3.sci-note` (`sci-note`). Alchemical Wing: `3.neg-exp` (`pow-neg`). Arcane Packaging: `3.roots` (`pow-roots`). Mysterious Crates: `3.powers` (`pow-crates`). Port: `3.order-ops`. Hall: `3.fractions` / `3.decimals`; `3.percentages`. Misty Approach: `4.linear` (`eq-linear`). Misty Thicket: `4.linear` isolate x (`eq-ops`). Split Gorge: `4.eq-fractions` (`eq-frac`). Ascent through the Fog: `4.eq-powers` / `4.eq-roots` (`eq-powroot`). Vieta's Pitfalls 1–2: `4.quadratic` / Vieta (`eq-vieta-1`, `eq-vieta-2`). Discrimmed Root Valley 1–2: `4.quadratic-formula` / `4.discriminant` (`eq-disc-1`, `eq-disc-2`). Summit of Knowledge: mix Vieta + discriminant (`eq-summit`). Riddler Beyond the Mists: word problems → linear or quadratic (`eq-words`). Pitch Black Cave: `5.graphical` (`sys-graph`). Elimination Vault: `5.elimination` (`sys-elim`). Substitution Crypt: `5.substitution` (`sys-sub`). Twin Seals: `5.two-var` (`sys-2var`). Deepest Depths: mix elimination or substitution (`sys-deep`). Mapwright’s Tower: `7.notation` (`fn-notation`), `7.eval` (`fn-eval`), `7.domain` (`fn-domain`), `7.codomain` (`fn-codomain`), `7.range` (`fn-range`), `7.linear` (`fn-linear`), `7.quad` (`fn-quad`), `7.graphs` (`fn-graph`), `7.transform` (`fn-transform`), `7.intersect` (`fn-intersect`), `7.inverse` (`fn-inverse`)
- [x] **One primary concept** per playable level / Journey node — each member of one bracket multiplies each member of the other: (a\pm b)^2, (a+b)(a-b), then na+nb trait templates, then polynomials of up to four members. Misty Approach: find x in ax+b=y by seating one of six numbers. Misty Thicket: apply the same +\ -\ \times\div to both faces until the sign reads x=k. Split Gorge: isolate x in linear equations that contain fractions, by typing the same +\ -\ \times\div onto both faces. Ascent: isolate x by raising, rooting, expanding, or packing both faces, including binomial powers (ax+b)^n. Pitfalls 1: seat a, b, c into Vieta. Pitfalls 2: compute x1, x2 and discard non-roots. Root Valley 1: seat a, b, c into D and the root writing. Root Valley 2: compute D, x1, x2 and discard non-viable roots. Summit: four signs, each mixing Vieta and the discriminant. Riddler: turn a word problem into a linear or quadratic equation in the mind field, then isolate x. Pitch Black Cave: walk to the intersection of two lines (graph of a 2-var linear system). Elimination Vault: add or subtract the two writings so one unknown cancels, isolate, substitute, walk to the shaft. Substitution Crypt: rearrange one writing (how many x per y), seat that into the other, walk to the shaft. Twin Seals: seat the (x, y) pair that satisfies both linear writings. Deepest Depths: six hard maps; each is either elimination or substitution, then walk to the shaft. Mapwright’s Tower: each floor seats one function fact (the notation, the value, the domain, B, the image, m or f(0), the bowl or vertex, a graph point, the shift, the crossing x, or f⁻¹)
- [x] **Journey**: a named region on the map, unlocked semi-linearly — Mutation Lab (wizard’s hut; opens after Mysterious Crates). Misty Valley (north of the market; always open; Misty Approach is the first sign; Misty Thicket opens after Approach; Split Gorge opens after Thicket; Ascent through the Fog opens after Gorge; after Ascent the path splits — Vieta's Pitfalls 1 then 2, and Discrimmed Root Valley 1 then 2; both forks open after Ascent; the roads meet at Summit of Knowledge after both second stops; completing the Summit opens the mistwalker’s hoard; beyond the hoard sits Riddler Beyond the Mists). Twilight Catacombs (dusk stair behind the hoard; opens when the Summit is completed / hoard claimed; Pitch Black Cave first, then Elimination Vault, then Substitution Crypt, then Twin Seals, then Deepest Depths; completing the Depths opens the Treasure in the Dark). Mapwright’s Tower (east of the hall; opens when the Summit is completed / hoard claimed; eleven floors, one function leaf each)
- [x] **Practice**: the same level appears in the free-play list
- [x] **Shared leaderboard**: Journey and Practice both `POST /api/scores` with the same `level_id`
- [x] **Avatar**: player character from `public/js/avatar.js` is used as the user in the scene. Completing the Summit awards four fog-glow weapons (sword, staff, bow, axe) for character creation. Completing Deepest Depths awards four shadow garments (tunic, mail, robe, vest)
- [x] **Win condition** is a checkable mathematical result (not only a story beat) — all products of the two brackets are formed; like terms combine to the expansion. Approach: the seated x satisfies ax+b=y. Thicket: the walked operations leave an equivalent equation that is x=k. Gorge: the typed operations leave an equivalent equation that is x=k (k may be a fraction). Ascent: typed +\ -\ \times\div ^ √ / expand / pack leave an equivalent equation that is x=k (principal root). Pitfalls 1: a, b, c sit in Vieta's writings. Pitfalls 2: seated pair is the true roots (or ∅). Root Valley 1: a, b, c sit in D and the quadratic formula. Root Valley 2: seated D, x1, x2 match the sign (or D and ∅). Summit: each of four signs seats both a Vieta fact and a discriminant fact. Riddler: the mind-field equation is algebraically the story’s equation; then both faces isolate to x=k, the story’s count. Pitch Black Cave: the avatar steps on the integer intersection of both lines. Elimination Vault: the avatar steps on the integer pair found by eliminating one unknown. Substitution Crypt: the avatar steps on the integer pair found by rearranging one writing and substituting into the other. Twin Seals: the seated (x, y) satisfies both linear equations. Deepest Depths: the avatar steps on the integer pair found by either eliminating or substituting, as that map requires. Mapwright’s Tower: the seated chip is the true function writing, value, set, slope, bowl, point, shift, crossing, or inverse
- [x] **Easy / Hard** (or equivalent): Beasts vs Traits vs Counts vs Final (polynomials up to 4 members; player multiplies and picks the mix; a vat creature hatches). Misty Approach: Approach vs Deep mist vs Endless. Misty Thicket: Thicket vs Deep bramble vs Endless. Split Gorge: Gorge vs Deep cleft vs Endless (6 signs; calculator +\ -\ \times\div a value; Endless scores isolations, 3 false steps end the run, 15 awards Gorge Keeper). Ascent: Ascent vs High ridge vs Endless (6 signs; powers and roots on both faces, binomial wrap/pack; Endless 3 false steps, 15 = Ascent Keeper). Vieta's Pitfalls 1–2 and Discrimmed Root Valley 1–2: story 6 + Endless (3 misses, 15 = keeper) on each stop. Summit of Knowledge: Summit 4 mixed signs + Endless (3 misses, 15 = Summit Keeper). Riddler Beyond the Mists: Riddles 6 (linear + quadratic) + Endless (3 misses, 15 = Riddle Keeper). Pitch Black Cave: Cave 6 (both lines → marked crossing → one line → writings only) / Deeper dark 6 (no graph) / Endless (step budget = Manhattan to the shaft; spend it and the chamber resets; 15 = Cave Keeper). Elimination Vault: Vault 6 / Deeper vault 6 / Endless (same step budget; 15 = Vault Keeper). Substitution Crypt: Crypt 6 / Deep labyrinth 6 / Endless (same step budget; 15 = Crypt Keeper). Twin Seals: Twin Seals 6 / Deep crypt 6 / Endless (3 misses, 15 = Seals Keeper). Deepest Depths: Depths 6 mixed elim-or-sub / Abyss 6 / Endless (step budget; 15 = Depths Keeper); completing a 6 opens the Treasure in the Dark (four shadow garments). Mapwright’s Tower: each floor Story 6 / Hard 6 / Endless (3 misses, 15 = that floor’s Keeper)
- [x] **Scores + stars** written to `game_results`; achievements can key off this `level_id`
- [x] **Catalog**: entry added to `public/js/catalog.js` (`CONCEPTS` + Journey `nodes`)

---

---



## B. Topic coverage

Tick a leaf when a **shipped** game (or ColorMath level) teaches it.  
Write the game / `level_id` in parentheses when ticked.  
Coming placeholders name the listed game / `level_id` in italics and stay **unticked** until the craft is written.

### 1. Logic

- [x] Statements and truth values *(The Market Crier* `log-statements` *— Classic 10 / Duel 30 / Rush 60s)*
- [x] Logical connectives: ¬, ∧, ∨, →, ↔ *(Quest Board Kerfuffle* `log-connectives` *— Classic 20 / Rush 60s)*
- [x] Order of operations (logic) *(Quest Board Kerfuffle 2* `log-order` *— Classic 20 / Rush 60s / Survival)*
- [x] Truth tables *(Spider Kingdom* `log-truthtable` *— Classic 20 / Disputes / Rush 60s / Survival)*
- [ ] Logical equivalence *(coming: Equivalence Stall* `log-equiv` *— The Argument Court)*
- [ ] Tautologies and contradictions *(coming: Tautology Bell* `log-tautology` *— The Argument Court)*
- [ ] De Morgan's laws *(coming: De Morgan's Nets* `log-demorgan` *— The Argument Court)*
- [ ] Double negation *(coming: Double Negation* `log-dneg` *— The Argument Court)*
- [ ] Implication elimination *(coming: Arrow Cut* `log-impelim` *— The Argument Court)*
- [ ] Contrapositive *(coming: Contrapositive Gate* `log-contra` *— The Argument Court)*
- [ ] Valid and invalid arguments *(coming: Valid Quarrel* `log-valid` *— The Argument Court)*
- [ ] Modus Ponens *(coming: Modus Ponens* `log-mp` *— The Argument Court)*
- [ ] Modus Tollens *(coming: Modus Tollens* `log-mt` *— The Argument Court)*
- [ ] Logical fallacies *(coming: Fallacy Pit* `log-fallacy` *— The Argument Court)*



### 2. Sets

- [x] Set notation *(The Roster* `set-notation` *— Classic 12 / Rush 60s)*
- [x] Number sets: ℕ, ℤ, ℚ, ℝ *(Coi-nado* `set-numbers` *— Story 60s / Hard 60s / Survival)*
- [x] Union *(Property Dispute* `set-ops` *— Normal 1–2 claims / Hard up to 6)*
- [x] Intersection *(Property Dispute* `set-ops`*)*
- [x] Difference *(Property Dispute* `set-ops`*)*
- [x] Complement *(Property Dispute* `set-ops`*)*
- [x] Cartesian product *(Property Dispute* `set-ops`*)*
- [x] Power set *(Property Dispute* `set-ops`*)*
- [x] Venn diagrams *(Property Dispute* `set-ops`*)*
- [x] Set identities *(Property Dispute* `set-ops`*)*



### 3. Elementary algebra

- [x] Fractions — write, simplify, and compute +\ -\ \times\ \div with a/b; mixed ↔ improper *(Ration Distribution* `frac-dec` *— Fractions 6 / Decimals 6)*
- [x] Decimals — place value, round, four operations; convert ↔ fraction *(Ration Distribution* `frac-dec`*)*
- [x] Percentages — n of a quantity; increase/decrease; fraction ↔ decimal ↔ percent *(Quest Spoils* `pct-share` *— Contracts 6 / Vault 6 / Time crunch)*
- [x] Order of operations (algebra) — brackets, then powers/roots, then \times\div, then + *(The Port* `alg-order` */* `alg-order-rush` */* `alg-order-2` *— Shipment Orders 10 with brackets and powers / Rush Hour floating clicks / Orders 2 typed totals up to 7 ops)*
- [x] Powers — a^n as repeated multiply; evaluate a^0, a^1; not the exponent laws yet *(Mysterious Crates* `pow-crates` *— Apprentice 6 / Adept 6; a^n as nested emptying)*
- [x] Roots — \sqrt{\ },\ \sqrt[n]{\ } as inverse of powers; simplify e.g. \sqrt{12}=2\sqrt{3} *(Arcane Packaging* `pow-roots` *— Apprentice 6 / Adept 6; packing as the inverse nest. Simplifying \sqrt{12} is later.)*
- [x] Scientific notation — a\times 10^n with 1\le a<10; convert; multiply/divide *(Delivery Portals* `sci-note` *— Dock 4 / Warp 6; shrink by 10^x into a matching color-and-size gate. Multiply/divide of two sci-notation numbers is later.)*
- [ ] Algebraic expressions — letters stand for numbers; write and evaluate an expression *(coming: Letter Board* `alg-expr` *— Adventuring Hall)*
- [ ] Collecting like terms — 3x+2+5x-1\to 8x+1 (no expanding yet) *(coming: Like Terms Bench* `alg-like` *— Adventuring Hall)*
- [ ] Distributive law — a(b+c)=ab+ac; expand a single factor over a sum *(coming: Distributive Table* `alg-dist` *— Adventuring Hall)*
- [ ] Factoring — reverse of distribute: pull out a common factor, 6x+9=3(2x+3) *(coming: Common Factor* `alg-factor` *— Adventuring Hall)*
- [ ] Exponent laws — a^ma^n=a^{m+n}, (a^m)^n=a^{mn}, (ab)^n=a^nb^n, a^m/a^n=a^{m-n} (non-negative integers) *(coming: Exponent Laws Board* `alg-explaws` *— Adventuring Hall)*
- [x] Negative exponents — a^{-n}=1/a^n *(Alchemical Wing* `pow-neg` *— Apprentice 6 / Adept 6; shrink spell past a^0 into a fraction box)*
- [ ] Fractional exponents — a^{1/n}=\sqrt[n]{a}, a^{m/n}=\sqrt[n]{a^m} *(coming: Fractional Exponents* `alg-fracexp` *— Adventuring Hall)*
- [x] Binomial formulas — expand (a\pm b)^2 and (a+b)(a-b) as named identities *(Mutation Lab* `bin-expand` *— Beasts 6 / Traits 6 / Counts 6 / Final 6)*
- [ ] Difference of squares — recognise and factor a^2-b^2=(a-b)(a+b) *(coming: Difference of Squares* `alg-difsquares` *— Adventuring Hall)*
- [x] Polynomial expansion / factorisation — multiply two polynomials; factor trinomials beyond a common factor *(Mutation Lab Final* `bin-expand` *— multiply two brackets of up to 4 members; factoring trinomials is later)*



### 4. Equations

- [x] Linear equations *(Misty Approach* `eq-linear` *— Approach 6 / Deep mist 6 / Endless 3 lives, 15 = Approach Keeper; seat x in ax+b=y from six stones. Misty Thicket* `eq-ops` *— Thicket 6 / Deep bramble 6 / Endless 3 lives, 15 = Thicket Keeper; four operation-paths, same change on both faces, until x=k. Split Gorge continues the isolate craft with fractions.)*
- [x] Equations with fractions *(Split Gorge* `eq-frac` *— Gorge 6 / Deep cleft 6 / Endless 3 lives, 15 = Gorge Keeper; every sign holds a fraction, later x/n+a/b=c; calculator applies +\ -\ \times\div a typed value to both faces)*
- [x] Equations with powers *(Ascent through the Fog `eq-powroot` — Ascent 6 / High ridge 6 / Endless 3 lives, 15 = Ascent Keeper; raise both faces, including \((ax+b)^n\); expand and pack spilled squares)*
- [x] Equations involving roots *(Ascent through the Fog `eq-powroot` — principal nth root on both faces; roots over a binomial; pack \(\sqrt{4x^2+4x+1}\) back to \(2x+1\))*
- [x] Quadratic equations *(Vieta's Pitfalls 1 `eq-vieta-1` — Pitfalls 6 / Endless 3 lives, 15 = Pitfalls Keeper; seat a, b, c into \(x_1+x_2=-b/a\) and \(x_1\cdot x_2=c/a\). Vieta's Pitfalls 2 `eq-vieta-2` — Deep pits 6 / Endless, 15 = Pair Keeper; compute \(x_1,x_2\), discard non-roots, sometimes seat \(\emptyset\). Summit of Knowledge `eq-summit` — Summit 4 / Endless; mix Vieta and the discriminant on each sign)*
- [ ] Factoring (quadratics) *(coming: Factoring Cairn* `eq-qfactor` *— Misty Valley, after the Riddler)*
- [ ] Completing the square *(coming: Completing the Square* `eq-complete` *— Misty Valley, after Factoring Cairn)*
- [x] Quadratic formula *(Discrimmed Root Valley 1 `eq-disc-1` — Root Valley 6 / Endless 3 lives, 15 = Delta Keeper; seat a, b, c into \(D=b^2-4ac\) and \(x=(-b\pm\sqrt{D})/(2a)\). Discrimmed Root Valley 2 `eq-disc-2` — Deep valley 6 / Endless, 15 = Valley Keeper; compute D, \(x_1\), \(x_2\); discard non-viable roots. Summit of Knowledge `eq-summit` mixes the formula with Vieta.)*
- [x] Discriminant *(Discrimmed Root Valley 1–2 `eq-disc-1` / `eq-disc-2` — D decides two roots, a double root, or no real pair. Summit mixes D with Vieta’s sum and product, including \(D<0\) → \(\emptyset\).)*
- [x] Word problems *(Riddler Beyond the Mists `eq-words` — Riddles 6 / Endless 3 lives, 15 = Riddle Keeper; drag text quantities into the mind field to build a linear or quadratic equation, then isolate x)*



### 5. Systems of equations

- [x] Two-variable linear systems *(Twin Seals* `sys-2var` *— Twin Seals 6 / Deep crypt 6 / Endless 3 lives, 15 = Seals Keeper; seat the (x, y) that satisfies both writings)*
- [x] Substitution *(Substitution Crypt* `sys-sub` *— Crypt 6 / Deep labyrinth 6 / Endless step budget, 15 = Crypt Keeper; blank labyrinth maps; rearrange how many x per y, seat that into the other writing, walk to the shaft. Deepest Depths `sys-deep` mixes this with elimination.)*
- [x] Elimination *(Elimination Vault* `sys-elim` *— Vault 6 / Deeper vault 6 / Endless step budget, 15 = Vault Keeper; blank parchment; drag one writing onto the other, pick + or − so a letter cancels, isolate, substitute, walk to the shaft. Deepest Depths `sys-deep` mixes this with substitution.)*
- [x] Graphical interpretation *(Pitch Black Cave* `sys-graph` *— Cave 6 / Deeper dark 6 / Endless step budget, 15 = Cave Keeper; walk the coordinate plane in candle-light to the intersection of two lines)*
- [ ] Three-variable systems — useful for TU *(coming: Triple Crypt* `sys-3var` *— Twilight Catacombs, after Deepest Depths)*



### 6. Inequalities

- [ ] Linear inequalities *(coming: Linear Fence* `ineq-linear` *— The Fence)*
- [ ] Quadratic inequalities *(coming: Quadratic Fence* `ineq-quad` *— The Fence)*
- [ ] Inequalities involving fractions *(coming: Fractional Fence* `ineq-frac` *— The Fence)*
- [ ] Absolute-value inequalities *(coming: Absolute Fence* `ineq-abs` *— The Fence)*
- [ ] Interval notation *(coming: Interval Marks* `ineq-interval` *— The Fence)*
- [ ] Number-line representation *(coming: Number-line Fence* `ineq-nline` *— The Fence)*



### 7. Functions

- [x] Function notation *(Naming the Arrow* `fn-notation` *— Naming 6 / True names 6 / Endless 3 misses, 15 = Notation Keeper; seat f(x)=…)*
- [x] Domain *(Allowed In* `fn-domain` *— domain of bars and roots; ℝ for linear)*
- [x] Codomain *(Declared Out* `fn-codomain` *— B in f: A → B, even if some of B is never hit)*
- [x] Range / image *(What Lands* `fn-range` *— the image, not the declared B)*
- [x] Evaluating functions *(The Plug* `fn-eval` *— seat f(a))*
- [x] Linear functions *(Straight Arrows* `fn-linear` *— slope m or intercept f(0) for f(x)=mx+k)*
- [x] Quadratic functions *(Bent Arrows* `fn-quad` *— opens up/down; vertex x = −b/(2a))*
- [x] Graphs *(The Drawn Map* `fn-graph` *— seat a lattice point on y=f(x))*
- [x] Transformations *(Shift and Stretch* `fn-transform` *— f(x−h)+k: right by h, up by k)*
- [x] Intersections *(Where They Meet* `fn-intersect` *— seat x where f(x)=g(x))*
- [x] Inverse functions — basic *(The Return Arrow* `fn-inverse` *— seat f⁻¹(x) for a linear rule)*



### 8. Powers and polynomial functions

- [ ] Power functions *(coming: Power Forms* `poly-power` *— The Polynomial Keep)*
- [ ] Polynomial functions *(coming: Polynomial Functions* `poly-fn` *— The Polynomial Keep)*
- [ ] Degree *(coming: Degree* `poly-degree` *— The Polynomial Keep)*
- [ ] Roots / zeros *(coming: Roots / Zeros* `poly-roots` *— The Polynomial Keep)*
- [ ] Factor theorem — basic *(coming: Factor Theorem* `poly-factor-th` *— The Polynomial Keep)*
- [ ] Polynomial division — basic *(coming: Polynomial Division* `poly-div` *— The Polynomial Keep)*
- [ ] Graph behaviour *(coming: Graph Behaviour* `poly-graph` *— The Polynomial Keep)*
- [ ] Multiplicity of roots *(coming: Multiplicity of Roots* `poly-multi` *— The Polynomial Keep)*



### 9. Exponential and logarithmic functions

- [ ] Exponential functions *(coming: Exponential Functions* `exp-fn` *— The Growth House)*
- [ ] Exponent rules *(coming: Exponent Rules* `exp-rules` *— The Growth House)*
- [ ] Natural exponential function *(coming: Natural Exponential* `exp-natural` *— The Growth House)*
- [ ] *e* *(coming: Number e* `exp-e` *— The Growth House)*
- [ ] Logarithms *(coming: Logarithms* `log-fn` *— The Growth House)*
- [ ] Logarithm laws *(coming: Logarithm Laws* `log-laws` *— The Growth House)*
- [ ] Natural logarithm *(coming: Natural Logarithm* `log-ln` *— The Growth House)*
- [ ] Exponential equations *(coming: Exponential Equations* `exp-eq` *— The Growth House)*
- [ ] Logarithmic equations *(coming: Logarithmic Equations* `log-eq` *— The Growth House)*
- [ ] Growth and decay *(coming: Growth and Decay* `exp-growth` *— The Growth House)*
- [ ] Compound growth *(coming: Compound Growth* `exp-compound` *— The Growth House)*



### 10. Financial mathematics *(explicitly required by WU)*

- [ ] Percent calculations *(coming: Percent Calculations* `fin-pct` *— The Ledger)*
- [ ] Simple interest *(coming: Simple Interest* `fin-simple` *— The Ledger)*
- [ ] Compound interest *(coming: Compound Interest* `fin-compound` *— The Ledger)*
- [ ] Present value *(coming: Present Value* `fin-pv` *— The Ledger)*
- [ ] Future value *(coming: Future Value* `fin-fv` *— The Ledger)*
- [ ] Interest rates *(coming: Interest Rates* `fin-rate` *— The Ledger)*
- [ ] Effective vs. nominal interest rates — basic *(coming: Effective vs Nominal* `fin-eff` *— The Ledger)*
- [ ] Annuities *(coming: Annuities* `fin-annuity` *— The Ledger)*
- [ ] Regular payments *(coming: Regular Payments* `fin-pay` *— The Ledger)*
- [ ] Loans *(coming: Loans* `fin-loan` *— The Ledger)*
- [ ] Amortisation — basic *(coming: Amortisation* `fin-amort` *— The Ledger)*
- [ ] Growth / decay models *(coming: Growth / Decay Models* `fin-model` *— The Ledger)*



### 11. Differential calculus

- [ ] Limits — intuitive / basic (how close you get) *(coming: Limits* `calc-limits` *— The Slope)*
- [ ] Derivative *(coming: Derivative* `calc-deriv` *— The Slope)*
- [ ] Geometric interpretation *(coming: Geometric Interpretation* `calc-geom` *— The Slope)*
- [ ] Rate of change *(coming: Rate of Change* `calc-rate` *— The Slope)*
- [ ] Differentiation rules *(coming: Differentiation Rules* `calc-rules` *— The Slope)*
- [ ] Product rule *(coming: Product Rule* `calc-product` *— The Slope)*
- [ ] Quotient rule *(coming: Quotient Rule* `calc-quot` *— The Slope)*
- [ ] Chain rule *(coming: Chain Rule* `calc-chain` *— The Slope)*
- [ ] Derivatives of polynomial functions *(coming: Derivatives of Polynomials* `calc-poly` *— The Slope)*
- [ ] Derivatives of exponential functions *(coming: Derivatives of Exponential* `calc-exp` *— The Slope)*
- [ ] Derivatives of logarithmic functions *(coming: Derivatives of Logarithmic* `calc-log` *— The Slope)*
- [ ] Basic trigonometric derivatives *(coming: Basic Trigonometric Derivatives* `calc-trig` *— The Slope)*
- [ ] Second derivative *(coming: Second Derivative* `calc-second` *— The Slope)*
- [ ] Increasing / decreasing functions *(coming: Increasing / Decreasing* `calc-inc` *— The Slope)*
- [ ] Local extrema *(coming: Local Extrema* `calc-local` *— The Slope)*
- [ ] Global extrema *(coming: Global Extrema* `calc-global` *— The Slope)*
- [ ] Inflection points *(coming: Inflection Points* `calc-inflect` *— The Slope)*
- [ ] Concavity *(coming: Concavity* `calc-concav` *— The Slope)*
- [ ] Tangents *(coming: Tangents* `calc-tangent` *— The Slope)*
- [ ] Curve sketching *(coming: Curve Sketching* `calc-sketch` *— The Slope)*
- [ ] Optimization / extreme-value problems *(coming: Optimization* `calc-opt` *— The Slope)*



### 12. Probability

- [ ] Sample spaces *(coming: Sample Spaces* `prob-space` *— Chance Fair)*
- [ ] Events *(coming: Events* `prob-event` *— Chance Fair)*
- [ ] Probability *(coming: Probability* `prob-prob` *— Chance Fair)*
- [ ] Complement (probability) *(coming: Complement (probability)* `prob-comp` *— Chance Fair)*
- [ ] Addition rule *(coming: Addition Rule* `prob-add` *— Chance Fair)*
- [ ] Multiplication rule *(coming: Multiplication Rule* `prob-mul` *— Chance Fair)*
- [ ] Conditional probability *(coming: Conditional Probability* `prob-cond` *— Chance Fair)*
- [ ] Independence *(coming: Independence* `prob-indep` *— Chance Fair)*
- [ ] Tree diagrams *(coming: Tree Diagrams* `prob-tree` *— Chance Fair)*
- [ ] Contingency tables *(coming: Contingency Tables* `prob-table` *— Chance Fair)*
- [ ] Bayes' theorem *(coming: Bayes' Theorem* `prob-bayes` *— Chance Fair)*
- [ ] Counting *(coming: Counting* `prob-count` *— Chance Fair)*
- [ ] Permutations *(coming: Permutations* `prob-perm` *— Chance Fair)*
- [ ] Combinations *(coming: Combinations* `prob-comb` *— Chance Fair)*
- [ ] Expected value *(coming: Expected Value* `prob-ev` *— Chance Fair)*



### 13. Binomial distribution

- [ ] Bernoulli trials *(coming: Bernoulli Trials* `bin-bernoulli` *— The Bernoulli Tent)*
- [ ] Binomial model *(coming: Binomial Model* `bin-model` *— The Bernoulli Tent)*
- [ ] Conditions for binomial distribution *(coming: Conditions for Binomial* `bin-cond` *— The Bernoulli Tent)*
- [ ] *n* and *p* *(coming: n and p* `bin-np` *— The Bernoulli Tent)*
- [ ] Binomial coefficients *(coming: Binomial Coefficients* `bin-coeff` *— The Bernoulli Tent)*
- [ ] Exactly *k* *(coming: Exactly k* `bin-exact` *— The Bernoulli Tent)*
- [ ] At least *k* *(coming: At Least k* `bin-least` *— The Bernoulli Tent)*
- [ ] At most *k* *(coming: At Most k* `bin-most` *— The Bernoulli Tent)*
- [ ] More / less than *k* *(coming: More / Less than k* `bin-more` *— The Bernoulli Tent)*
- [ ] Expected value (binomial) *(coming: Expected Value (binomial)* `bin-ev` *— The Bernoulli Tent)*
- [ ] Variance *(coming: Variance* `bin-var` *— The Bernoulli Tent)*
- [ ] Standard deviation *(coming: Standard Deviation* `bin-sd` *— The Bernoulli Tent)*
- [ ] Cumulative probabilities *(coming: Cumulative Probabilities* `bin-cum` *— The Bernoulli Tent)*
- [ ] Recognising appropriate / inappropriate binomial models *(coming: Recognising Binomial Models* `bin-fit` *— The Bernoulli Tent)*



### 14. Sequences and series *(especially if TU Wien is a target)*

- [ ] Arithmetic sequences *(coming: Arithmetic Sequences* `seq-arith` *— The Sequence Walk)*
- [ ] Geometric sequences *(coming: Geometric Sequences* `seq-geom` *— The Sequence Walk)*
- [ ] General term *(coming: General Term* `seq-term` *— The Sequence Walk)*
- [ ] Recurrence relations — basic *(coming: Recurrence Relations* `seq-recur` *— The Sequence Walk)*
- [ ] Finite sums *(coming: Finite Sums* `seq-finite` *— The Sequence Walk)*
- [ ] Arithmetic series *(coming: Arithmetic Series* `seq-arithsum` *— The Sequence Walk)*
- [ ] Geometric series *(coming: Geometric Series* `seq-geomsum` *— The Sequence Walk)*
- [ ] Sigma notation *(coming: Sigma Notation* `seq-sigma` *— The Sequence Walk)*
- [ ] Applications of sequences *(coming: Applications of Sequences* `seq-apps` *— The Sequence Walk)*

TU official qualifying syllabus includes finite sequences and series, plus differential/integral calculus and probability/statistics.

### 15. Trigonometry *(TU: Mathematics 2 — trigonometry and angular functions)*

- [ ] Angles and radians *(coming: Angles and Radians* `trig-radian` *— The Circle Court)*
- [ ] Sine *(coming: Sine* `trig-sin` *— The Circle Court)*
- [ ] Cosine *(coming: Cosine* `trig-cos` *— The Circle Court)*
- [ ] Tangent *(coming: Tangent* `trig-tan` *— The Circle Court)*
- [ ] Unit circle *(coming: Unit Circle* `trig-unit` *— The Circle Court)*
- [ ] Basic identities *(coming: Basic Identities* `trig-id` *— The Circle Court)*
- [ ] Trigonometric equations *(coming: Trigonometric Equations* `trig-eq` *— The Circle Court)*
- [ ] Graphs of trigonometric functions *(coming: Graphs of Trigonometric Functions* `trig-graph` *— The Circle Court)*
- [ ] Basic applications *(coming: Basic Applications* `trig-apps` *— The Circle Court)*



### 16. Vectors and analytic geometry *(major TU gap if missing)*

TU lists vectors and vector analytic geometry (lines, planes, circle, sphere).

- [x] Vectors *(ColorMath — RGB 3-tuples)*
- [x] Vector addition / subtraction *(ColorMath* `vec-add`*,* `vec-sub`*)*
- [ ] Scalar multiplication *(coming: Scalar Stretch* `vec-scale` *— Chromatica, after Matrix Peak)*
- [ ] Length / magnitude *(coming: Length / Magnitude* `vec-len` *— Chromatica)*
- [ ] Scalar product *(coming: Scalar Product* `vec-dot` *— Chromatica)*
- [ ] Parallel / perpendicular vectors *(coming: Parallel / Perpendicular* `vec-ortho` *— Chromatica)*
- [ ] Coordinates *(coming: Coordinates* `vec-coord` *— Chromatica)*
- [ ] Equations of lines *(coming: Equations of Lines* `vec-line` *— Chromatica)*
- [ ] Distance between points *(coming: Distance Between Points* `vec-dist` *— Chromatica)*
- [ ] Planes *(coming: Planes* `vec-plane` *— Chromatica)*
- [ ] Basic 3D geometry *(coming: Basic 3D Geometry* `vec-3d` *— Chromatica)*

Related ColorMath extras (not on this leaf list, still useful): matrix addition/subtraction, matrix × vector, matrix × matrix (`mat-add`, `mat-sub`, `mat-vec`, `mat-mul`).

### 17. Integral calculus *(TU: do not stop at derivatives)*

TU explicitly includes basic differential **and** integral calculus.

- [ ] Antiderivatives *(coming: Antiderivatives* `int-anti` *— The Integral Bridge)*
- [ ] Indefinite integrals *(coming: Indefinite Integrals* `int-indef` *— The Integral Bridge)*
- [ ] Basic integration rules *(coming: Basic Integration Rules* `int-rules` *— The Integral Bridge)*
- [ ] Definite integrals *(coming: Definite Integrals* `int-def` *— The Integral Bridge)*
- [ ] Fundamental theorem of calculus — basic *(coming: Fundamental Theorem* `int-ftc` *— The Integral Bridge)*
- [ ] Area under a curve *(coming: Area Under a Curve* `int-area` *— The Integral Bridge)*
- [ ] Area between curves *(coming: Area Between Curves* `int-between` *— The Integral Bridge)*
- [ ] Applications of integration *(coming: Applications of Integration* `int-apps` *— The Integral Bridge)*



### 18. More advanced calculus — TU *(higher-level qualifying exam)*

- [ ] Limits of sequences *(coming: Limits of Sequences* `adv-seqlim` *— The Higher Court)*
- [ ] Limits of functions *(coming: Limits of Functions* `adv-fnlim` *— The Higher Court)*
- [ ] Continuity *(coming: Continuity* `adv-cont` *— The Higher Court)*
- [ ] Differentiability *(coming: Differentiability* `adv-diff` *— The Higher Court)*
- [ ] Integrability *(coming: Integrability* `adv-intg` *— The Higher Court)*
- [ ] More rigorous understanding of calculus *(coming: More Rigorous Calculus* `adv-rigor` *— The Higher Court)*

---



## C. Priority notes


| Priority        | Why                            | Topics                                                                          |
| --------------- | ------------------------------ | ------------------------------------------------------------------------------- |
| WU must-have    | Explicitly required            | **10 Financial mathematics**                                                    |
| TU must-have    | Official syllabus              | **14 Sequences/series**, **15 Trig**, **16 Vectors/geometry**, **17 Integrals** |
| TU higher exam  | Qualifying Mathematics 2 depth | **18** plus more rigorous **11**                                                |
| Already started | Calc'Ulus Market + Chromatica  | **1 Logic** (four stalls shipped; remainder at The Argument Court); **16** vector add/sub (remainder past Matrix Peak) |



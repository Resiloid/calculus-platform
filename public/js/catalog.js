'use strict';
/**
 * Course catalog — content graph for Journey + Practice.
 * Works in the browser (window.Catalog) and in Node (module.exports).
 */
(function (root, factory) {
  let coming = { CONCEPTS: [], GAMES: [], buildings: [], areas: {}, extraNodes: {} };
  if (typeof require === 'function') {
    try { coming = require('./catalog-coming'); } catch (e) { /* optional */ }
  } else if (root.CatalogComing) {
    coming = root.CatalogComing;
  }
  const Catalog = factory(coming);
  if (typeof module === 'object' && module.exports) module.exports = Catalog;
  else root.Catalog = Catalog;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Coming) {
  Coming = Coming || { CONCEPTS: [], GAMES: [], buildings: [], areas: {}, extraNodes: {} };

  const GAMES = [
    {
      id: 'logic',
      name: 'Market Logic',
      icon: '⚖️',
      page: '/crier.html',
      blurb: 'Buy truth by the stall. Statements, connectives, rank, and the silk court under the trapdoor.',
    },
    {
      id: 'sets',
      name: 'The Bins',
      icon: '{ }',
      page: '/roster.html',
      blurb: 'East of the criers, bin-keepers chalk what belongs together. Sets, number lines, and packings.',
    },
    {
      id: 'port',
      name: 'The Port',
      icon: '⚓',
      page: '/ship.html',
      blurb: 'South docks of the square. Shipment Orders opens Rush Hour. Orders 2 opens when both Shipment Orders and Mysterious Crates are cleared.',
    },
    {
      id: 'wizard',
      name: 'Mysterious Crates',
      icon: '✨',
      page: '/crates.html',
      blurb: 'A wizard’s hut on the Port docks. Empty a crate to grow a power; pack loot back for the root; shrink a poured vial in the Alchemical Wing for negative exponents; hatch beasts in Mutation Lab by multiplying every member of one bracket by every member of the other; calm Delivery Portals with scientific notation.',
    },
    {
      id: 'algebra',
      name: 'Adventuring Hall',
      icon: '🗺️',
      page: '/guild.html',
      blurb: 'The village algebra hub. Equal shares at the fruit table, then percent cuts of the quest chest. Later boards (letters, like terms, distribute, factor, exponent laws) are listed in dusk.',
    },
    {
      id: 'valley',
      name: 'Misty Valley',
      icon: '🌫️',
      page: '/valley.html',
      blurb: 'North of the market, a mist trail. The Approach seats x. The Thicket isolates x with four forks. The Split Gorge isolates x in fraction signs. Ascent through the Fog raises and roots both faces. After the ridge the path splits: Vieta’s Pitfalls and Discrimmed Root Valley — both forks must be walked. They meet at the Summit of Knowledge, then the mistwalker’s hoard. Beyond the hoard waits the Riddler, then Factoring Cairn and Completing the Square (coming). Opening the hoard also unseals the Twilight Catacombs.',
    },
    {
      id: 'catacombs',
      name: 'Twilight Catacombs',
      icon: '🕯️',
      page: '/catacombs.html',
      blurb: 'A dusk stair behind the mistwalker’s hoard. Pitch Black Cave first: two lines on parchment, a shaft at their crossing. Then the Elimination Vault, then the Substitution Crypt, then Twin Seals. Deepest Depths mixes elimination or substitution; completing it opens the Treasure in the Dark. Triple Crypt (three-variable systems) is listed beyond, still in dusk.',
    },
    {
      id: 'tower',
      name: 'Mapwright’s Tower',
      icon: '↦',
      page: '/tower.html',
      blurb: 'A climb of named arrows east of the hall. Each floor is one function craft: notation, plug, domain, codomain, range, lines, bowls, graphs, shifts, crossings, then the return arrow.',
    },
    {
      id: 'colormath',
      name: 'ColorMath',
      icon: '🎨',
      page: '/game.html',
      blurb: 'Numbers 0–255 are RGB channels. Vectors are colors; matrices are three colored rows. Scalar product, lines, and planes are listed past Matrix Peak, still in dusk.',
    },
  ];

  const LOGIC_CONCEPTS = [
    { id: 'log-statements',  icon: '📢', label: 'The Market Crier',    desc: 'Help the crier judge market cries: true, false, or not a statement at all.', page: '/crier.html', scoreModes: [{ id: 'classic', label: 'Classic' }, { id: 'competitive', label: 'Duel' }, { id: 'rush', label: 'Rush' }] },
    { id: 'log-connectives', icon: '🕸️', label: 'Quest Board Kerfuffle', desc: 'Arachneed cannot read the notices. Translate them into ¬, ∧, ∨, →, and ↔.', page: '/kerfuffle.html', scoreModes: [{ id: 'classic', label: 'Classic' }, { id: 'rush', label: 'Rush' }] },
    { id: 'log-order',       icon: '🔢', label: 'Quest Board Kerfuffle 2', desc: 'Teach Arachneed the order of his words: ¬, then ∧, then ∨, then → and ↔. Same rank needs parentheses.', page: '/kerfuffle2.html', scoreModes: [{ id: 'classic', label: 'Classic' }, { id: 'rush', label: 'Rush' }, { id: 'survival', label: 'Survival' }] },
    { id: 'log-truthtable',  icon: '🕷️', label: 'Spider Kingdom', desc: 'Below the market, silk-folk argue in glyphs. Read their truth tables.', page: '/silk.html', scoreModes: [{ id: 'classic', label: 'Classic' }, { id: 'disputes', label: 'Disputes' }, { id: 'rush', label: 'Rush' }, { id: 'survival', label: 'Survival' }] },
  ].map(c => Object.assign({ gameId: 'logic', topic: '1.Logic' }, c));

  const SET_CONCEPTS = [
    { id: 'set-notation', icon: '{ }', label: 'The Roster', desc: 'Read the chalk: roster braces, ∈, and when two writings name the same set.', page: '/roster.html', scoreModes: [{ id: 'classic', label: 'Classic' }, { id: 'rush', label: 'Rush' }] },
    { id: 'set-numbers',  icon: 'ℕ',  label: 'Coi-nado', desc: 'Catch falling coins in nested pockets: ℕ ⊂ ℤ ⊂ ℚ ⊂ ℝ.', page: '/coinado.html', scoreModes: [{ id: 'story', label: 'Story' }, { id: 'hard', label: 'Hard' }, { id: 'survival', label: 'Survival' }] },
    { id: 'set-ops',      icon: '◎',  label: 'Property Dispute', desc: 'Encircle holdings on the square: ∪, ∩, ∖, ∁, ×, 𝒫, Venn regions, and identities.', page: '/dispute.html', scoreModes: [{ id: 'normal', label: 'Normal' }, { id: 'hard', label: 'Hard' }] },
  ].map(c => Object.assign({ gameId: 'sets', topic: '2.Sets' }, c));

  const PORT_CONCEPTS = [
    { id: 'alg-order',      icon: '📦', label: 'Shipment Orders',     desc: 'Fulfill ten slips. Drag a pile onto the next operation. × and ^ take a bare number, not another pile. Brackets, then powers, then ×÷, then +−.', page: '/ship.html', scoreModes: [{ id: 'classic', label: 'Orders' }] },
    { id: 'alg-order-rush', icon: '⏱️', label: 'Shipment Rush Hour',  desc: 'Slips drift for one minute. Tap each operation in rank. Combos multiply the points; more slips appear as you score.', page: '/ship.html', scoreModes: [{ id: 'rush', label: 'Rush Hour' }] },
    { id: 'alg-order-2',    icon: '⚓', label: 'Shipment Orders 2',   desc: 'Ten heavier slips, up to seven operations. Write how many items leave the dock.', page: '/ship.html', scoreModes: [{ id: 'classic', label: 'Orders' }] },
  ].map(c => Object.assign({ gameId: 'port', topic: '3.Algebra' }, c));

  const POWER_CONCEPTS = [
    { id: 'pow-crates', icon: '✨', label: 'Mysterious Crates', desc: 'Pick a crate numbered 2–10. Empty it and it becomes that many crates. Look inside when the nest matches the wizard’s treasure — that count is a power.', page: '/crates.html', scoreModes: [{ id: 'normal', label: 'Apprentice' }, { id: 'hard', label: 'Adept' }] },
    { id: 'pow-roots', icon: '📦', label: 'Arcane Packaging', desc: 'An order of loot sits at the top. Pick a crate and pack downward. Each layer is a partial power; the lid that reaches one crate is the root.', page: '/pack.html', scoreModes: [{ id: 'normal', label: 'Apprentice' }, { id: 'hard', label: 'Adept' }] },
    { id: 'pow-neg', icon: '🧪', label: 'Alchemical Wing', desc: 'A giant vial is poured to n^X. Pick a shrinking spell and divide until the potion matches the box marked n^{-Y}, then seat the vial.', page: '/alchemy.html', scoreModes: [{ id: 'normal', label: 'Apprentice' }, { id: 'hard', label: 'Adept' }] },
    { id: 'sci-note', icon: '🌀', label: 'Delivery Portals', desc: 'Colored parcels are the wrong size for their gates. Shrink by 10^x until the leading digits match, then drag each parcel through the portal of the same color and size.', page: '/portals.html', scoreModes: [{ id: 'normal', label: 'Dock' }, { id: 'hard', label: 'Warp' }] },
    { id: 'bin-expand', icon: '🧬', label: 'Mutation Lab', desc: 'Help the wizard’s colleague hatch magical beasts. Drag each member of one bracket onto each member of the other. Squares grow bigger; mixed traits blend. Traits and Counts sequence coefficients; Final expands polynomials of up to four members and hatches a vat creature from the mix.', page: '/mutate.html', scoreModes: [{ id: 'normal', label: 'Beasts' }, { id: 'hard', label: 'Traits' }, { id: 'expert', label: 'Counts' }, { id: 'final', label: 'Final' }] },
  ].map(c => Object.assign({ gameId: 'wizard', topic: '3.Algebra' }, c));

  const ALGEBRA_CONCEPTS = [
    { id: 'frac-dec', icon: '🍎', label: 'Ration Distribution', desc: 'Cut fruit and share so every traveller holds the same amount. Fractions on the knife; decimals when the clerk insists.', page: '/ration.html', scoreModes: [{ id: 'normal', label: 'Fractions' }, { id: 'hard', label: 'Decimals' }] },
  ].map(c => Object.assign({ gameId: 'algebra', topic: '3.Algebra' }, c));

  const PERCENT_CONCEPTS = [
    { id: 'pct-share', icon: '🪙', label: 'Quest Spoils', desc: 'Pay each adventurer their contract percent of the loot. Gold splits by number; sacks slice like fruit; swords do not.', page: '/loot.html', scoreModes: [{ id: 'normal', label: 'Contracts' }, { id: 'hard', label: 'Vault' }, { id: 'rush', label: 'Time crunch' }] },
  ].map(c => Object.assign({ gameId: 'algebra', topic: '3.Algebra' }, c));

  const EQUATION_CONCEPTS = [
    { id: 'eq-linear', icon: '🌫️', label: 'Misty Approach', desc: 'A wanderer marks the mouth of the valley. Every sign is ax + b = y. Pick x from six stones so both faces match. Endless keeps the fog moving: three misses end the run.', page: '/mist.html', scoreModes: [{ id: 'story', label: 'Approach' }, { id: 'hard', label: 'Deep mist' }, { id: 'endless', label: 'Endless' }] },
    { id: 'eq-ops', icon: '🌿', label: 'Misty Thicket', desc: 'Four forks from every clearing. Each path writes the same + − × ÷ on both faces. Walk until the sign reads x = a number. Endless scores isolations; three bramble walks end the run.', page: '/thicket.html', scoreModes: [{ id: 'story', label: 'Thicket' }, { id: 'hard', label: 'Deep bramble' }, { id: 'endless', label: 'Endless' }] },
    { id: 'eq-frac', icon: '⛰️', label: 'The Split Gorge', desc: 'Every slab holds a fraction. Type + − × ÷ and a value (2, 5/9, x/3) onto both faces until the sign reads x = a number. Endless scores isolations; three false steps end the run.', page: '/gorge.html', scoreModes: [{ id: 'story', label: 'Gorge' }, { id: 'hard', label: 'Deep cleft' }, { id: 'endless', label: 'Endless' }] },
    { id: 'eq-powroot', icon: '☁️', label: 'Ascent through the Fog', desc: 'Raise or root both faces. A power can cover a whole pack (2x+2)², and a spilled square 4x²+4x+1 packs back. Endless scores isolations; three false steps end the run.', page: '/ascent.html', scoreModes: [{ id: 'story', label: 'Ascent' }, { id: 'hard', label: 'High ridge' }, { id: 'endless', label: 'Endless' }] },
    { id: 'eq-vieta-1', icon: '∑', label: "Vieta's Pitfalls 1", desc: 'Every sign is ax² + bx + c = 0. Drag a, b, and c into Vieta’s writings: x₁+x₂ = −b/a and x₁·x₂ = c/a. Endless: three false seats end the run.', page: '/vieta.html', scoreModes: [{ id: 'story', label: 'Pitfalls' }, { id: 'endless', label: 'Endless' }] },
    { id: 'eq-vieta-2', icon: '∑', label: "Vieta's Pitfalls 2", desc: 'Compute x₁ and x₂ yourself. Seat the true pair; discard values that cannot be roots. Sometimes there is no real pair — seat ∅. Endless: three false seats end the run.', page: '/vieta2.html', scoreModes: [{ id: 'story', label: 'Deep pits' }, { id: 'endless', label: 'Endless' }] },
    { id: 'eq-disc-1', icon: 'Δ', label: 'Discrimmed Root Valley 1', desc: 'Drag a, b, and c into D = b² − 4ac and x = (−b ± √D)/(2a). Endless: three false seats end the run.', page: '/disc.html', scoreModes: [{ id: 'story', label: 'Root Valley' }, { id: 'endless', label: 'Endless' }] },
    { id: 'eq-disc-2', icon: 'Δ', label: 'Discrimmed Root Valley 2', desc: 'Compute D, then x₁ and x₂. Seat the true values. Discard numbers that cannot be roots. When D is negative, seat D and ∅. Endless: three false seats end the run.', page: '/disc2.html', scoreModes: [{ id: 'story', label: 'Deep valley' }, { id: 'endless', label: 'Endless' }] },
    { id: 'eq-summit', icon: '🏔️', label: 'Summit of Knowledge', desc: 'Four signs mix Vieta and the discriminant. Fill writings, compute sum, product, D, and roots, and seat ∅ when D is negative. Completing the summit opens the mistwalker’s hoard. Endless: three false seats end the run.', page: '/summit.html', scoreModes: [{ id: 'story', label: 'Summit' }, { id: 'endless', label: 'Endless' }] },
    { id: 'eq-words', icon: '🎭', label: 'Riddler Beyond the Mists', desc: 'Past the hoard a voice asks in fog. Drag counts from the text into the mind field — “21 apples” becomes 21. Seat the operations until the writing is the story’s equation, then isolate x. Linear and quadratic. Endless: three misses end the run.', page: '/riddle.html', scoreModes: [{ id: 'story', label: 'Riddles' }, { id: 'endless', label: 'Endless' }] },
  ].map(c => Object.assign({ gameId: 'valley', topic: '4.Equations' }, c));

  const SYSTEM_CONCEPTS = [
    { id: 'sys-graph', icon: '🕯️', label: 'Pitch Black Cave', desc: 'The catacombs are pitch dark. A candle lights a patch of ground. Parchment shows two linear writings as lines — walk to their crossing, a shaft to the next map. Six maps: both lines, then the crossing marked, then one line, then writings alone. Endless: only the steps to the shaft; spend them and the chamber resets.', page: '/cave.html', scoreModes: [{ id: 'story', label: 'Pitch Black Cave' }, { id: 'hard', label: 'Deeper dark' }, { id: 'endless', label: 'Endless' }] },
    { id: 'sys-elim', icon: '⚖️', label: 'Elimination Vault', desc: 'Blank parchments. Drag one writing onto the other, pick + or − so a letter cancels, isolate, substitute, walk to the shaft. Endless: only the steps to the hole; spend them and the chamber resets.', page: '/elim.html', scoreModes: [{ id: 'story', label: 'Elimination Vault' }, { id: 'hard', label: 'Deeper vault' }, { id: 'endless', label: 'Endless' }] },
    { id: 'sys-sub', icon: '🌀', label: 'Substitution Crypt', desc: 'A labyrinth of blank maps. Rearrange one writing to see how many x per y, seat that into the other, then walk to the shaft. Six denser systems. Endless: only the steps to the hole; spend them and the chamber resets.', page: '/sub.html', scoreModes: [{ id: 'story', label: 'Substitution Crypt' }, { id: 'hard', label: 'Deep labyrinth' }, { id: 'endless', label: 'Endless' }] },
    { id: 'sys-2var', icon: '🗝️', label: 'Twin Seals', desc: 'Each chamber has two linear writings in x and y. Seat the pair that satisfies both. Endless: three false keys end the run.', page: '/seals.html', scoreModes: [{ id: 'story', label: 'Twin Seals' }, { id: 'hard', label: 'Deep crypt' }, { id: 'endless', label: 'Endless' }] },
    { id: 'sys-deep', icon: '🕳️', label: 'Deepest Depths', desc: 'Six hard maps. Each parchment is either elimination or substitution — never both. Cancel a letter, or rearrange how many x per y, then walk to the shaft. Completing a six opens the Treasure in the Dark. Endless: only the steps to the hole; spend them and the chamber resets.', page: '/deep.html', scoreModes: [{ id: 'story', label: 'Deepest Depths' }, { id: 'hard', label: 'The Abyss' }, { id: 'endless', label: 'Endless' }] },
    { id: 'sys-3var', icon: '🔺', label: 'Triple Crypt', desc: 'Three unknowns, three writings. Coming.', coming: true },
  ].map(c => Object.assign({ gameId: 'catacombs', topic: '5.Systems' }, c));

  const COLORMATH_CONCEPTS = [
    { id: 'vec-add', gameId: 'colormath', label: 'Vector Addition',    icon: '➕', desc: 'Add two color vectors component-wise. Each channel R, G, B is added independently and clamped to 255.' },
    { id: 'vec-sub', gameId: 'colormath', label: 'Vector Subtraction', icon: '➖', desc: 'Subtract one color vector from another. Negative results clamp to 0.' },
    { id: 'mat-add', gameId: 'colormath', label: 'Matrix Addition',    icon: '🟦', desc: 'Add two 3×3 matrices row by row — each row is a color, added component-wise.' },
    { id: 'mat-sub', gameId: 'colormath', label: 'Matrix Subtraction', icon: '🟥', desc: 'Subtract two 3×3 matrices row by row.' },
    { id: 'mat-vec', gameId: 'colormath', label: 'Matrix × Vector',    icon: '🔀', desc: 'Multiply a 3×3 matrix by a color vector. Each result channel is the dot-product of the matching row with the vector.' },
    { id: 'mat-mul', gameId: 'colormath', label: 'Matrix × Matrix',    icon: '⚡', desc: 'Full 3×3 matrix multiplication. Row colors meet column colors to produce each result cell.' },
  ];

  const FUNCTION_CONCEPTS = [
    { id: 'fn-notation', icon: '↦', label: 'Naming the Arrow', desc: 'Seat the writing f(x) = … that names the Mapwright’s rule. Not a bare pile, and not “f = …”. Endless: three misses end the climb.', page: '/fn.html', scoreModes: [{ id: 'story', label: 'Naming' }, { id: 'hard', label: 'True names' }, { id: 'endless', label: 'Endless' }] },
    { id: 'fn-eval', icon: '🔌', label: 'The Plug', desc: 'Given f and an in-arrow a, seat f(a). Substitute, then simplify. Endless: three misses end the climb.', page: '/fn.html', scoreModes: [{ id: 'story', label: 'The Plug' }, { id: 'hard', label: 'Deep plug' }, { id: 'endless', label: 'Endless' }] },
    { id: 'fn-domain', icon: '📥', label: 'Allowed In', desc: 'The domain is every in-arrow the rule will take. Bars and roots refuse some x. Seat the domain.', page: '/fn.html', scoreModes: [{ id: 'story', label: 'Allowed In' }, { id: 'hard', label: 'Narrow gates' }, { id: 'endless', label: 'Endless' }] },
    { id: 'fn-codomain', icon: '📤', label: 'Declared Out', desc: 'In f: A → B, B is declared — the codomain — even if some of B never lands. Seat B.', page: '/fn.html', scoreModes: [{ id: 'story', label: 'Declared Out' }, { id: 'hard', label: 'Wide landings' }, { id: 'endless', label: 'Endless' }] },
    { id: 'fn-range', icon: '🎯', label: 'What Lands', desc: 'The range is the image: out-arrows that actually land. Seat that set, not the declared B.', page: '/fn.html', scoreModes: [{ id: 'story', label: 'What Lands' }, { id: 'hard', label: 'True image' }, { id: 'endless', label: 'Endless' }] },
    { id: 'fn-linear', icon: '📏', label: 'Straight Arrows', desc: 'A linear mapping is f(x) = mx + k. Seat the slope m, or f(0).', page: '/fn.html', scoreModes: [{ id: 'story', label: 'Straight Arrows' }, { id: 'hard', label: 'Steep lines' }, { id: 'endless', label: 'Endless' }] },
    { id: 'fn-quad', icon: '🌙', label: 'Bent Arrows', desc: 'A quadratic is f(x) = ax² + bx + c. Seat how the bowl opens, or the vertex in-arrow −b/(2a).', page: '/fn.html', scoreModes: [{ id: 'story', label: 'Bent Arrows' }, { id: 'hard', label: 'Deep bowls' }, { id: 'endless', label: 'Endless' }] },
    { id: 'fn-graph', icon: '📈', label: 'The Drawn Map', desc: 'The parchment is y = f(x). Seat a lattice point that lies on the graph.', page: '/fn.html', scoreModes: [{ id: 'story', label: 'The Drawn Map' }, { id: 'hard', label: 'Sparse lattice' }, { id: 'endless', label: 'Endless' }] },
    { id: 'fn-transform', icon: '↔️', label: 'Shift and Stretch', desc: 'f(x − h) + k slides the graph: right by h when h is positive, up by k when k is positive. Seat the shift.', page: '/fn.html', scoreModes: [{ id: 'story', label: 'Shift and Stretch' }, { id: 'hard', label: 'Cross shifts' }, { id: 'endless', label: 'Endless' }] },
    { id: 'fn-intersect', icon: '✖️', label: 'Where They Meet', desc: 'Two mappings meet where f(x) = g(x). Seat that in-arrow x.', page: '/fn.html', scoreModes: [{ id: 'story', label: 'Where They Meet' }, { id: 'hard', label: 'Steep crossings' }, { id: 'endless', label: 'Endless' }] },
    { id: 'fn-inverse', icon: '↩️', label: 'The Return Arrow', desc: 'The inverse undoes f. Swap the names, isolate, seat f⁻¹(x).', page: '/fn.html', scoreModes: [{ id: 'story', label: 'The Return Arrow' }, { id: 'hard', label: 'Steep undoing' }, { id: 'endless', label: 'Endless' }] },
  ].map(c => Object.assign({ gameId: 'tower', topic: '7.Functions' }, c));

  const CONCEPTS = LOGIC_CONCEPTS.concat(SET_CONCEPTS).concat(PORT_CONCEPTS).concat(POWER_CONCEPTS).concat(ALGEBRA_CONCEPTS).concat(PERCENT_CONCEPTS).concat(EQUATION_CONCEPTS).concat(SYSTEM_CONCEPTS).concat(FUNCTION_CONCEPTS).concat(COLORMATH_CONCEPTS).concat(Coming.CONCEPTS || []);

  function chain(nodes) {
    return nodes.map((n, i) => Object.assign({}, n, {
      requires: i === 0 ? [] : [nodes[i - 1].id],
    }));
  }

  const MARKET_LOGIC = chain([
    { id: 'mkt-statements',  conceptId: 'log-statements',  name: 'The Market Crier', section: 'logic', region: 'He shouts the prices. You decide which cries are true.', x: 10, y: 48 },
    { id: 'mkt-connectives', conceptId: 'log-connectives', name: 'Quest Board Kerfuffle', section: 'logic', region: 'Arachneed wants the quests. He cannot read the board.', x: 22, y: 22 },
    { id: 'mkt-order',       conceptId: 'log-order',       name: 'Quest Board Kerfuffle 2', section: 'logic', region: 'The notices stack. Arachneed must do the words in rank order. A trapdoor beside this stall leads below.', x: 34, y: 46 },
  ]);

  const MARKET_SETS = chain([
    { id: 'mkt-set-notation', conceptId: 'set-notation', name: 'The Roster',        section: 'sets', region: 'The bin-keeper chalks braces on the crate. You judge the writing.', x: 60, y: 24 },
    { id: 'mkt-set-numbers',  conceptId: 'set-numbers',  name: 'Coi-nado',          section: 'sets', region: 'A pachinko of coins. ℕ sits inside ℤ inside ℚ inside ℝ — catch each value in a pocket that contains it.', x: 76, y: 44 },
    { id: 'mkt-set-ops',      conceptId: 'set-ops',      name: 'Property Dispute',  section: 'sets', region: 'A clerk’s ledger and a square of goods. Circle each holding the writings name.', x: 90, y: 18 },
  ]);

  const MARKET_PORT = [
    { id: 'mkt-ship',      conceptId: 'alg-order',      name: 'Shipment Orders',    section: 'port', region: 'The south dock. Ten slips. × and ^ take a bare count, not another pile. Brackets and powers included. Clears the way to Rush Hour, and with the hut, to Orders 2.', x: 22, y: 78, requires: [] },
    { id: 'mkt-ship-rush', conceptId: 'alg-order-rush', name: 'Rush Hour',          section: 'port', region: 'A separate tide. Opens when Shipment Orders is cleared. Slips drift on the water; tap operations in rank.', x: 36, y: 90, requires: ['mkt-ship'] },
    { id: 'mkt-crates',    conceptId: 'pow-crates',     name: 'Mysterious Crates',  section: 'port', region: 'A wizard’s hut on the dock. Empty numbered crates; the nest is a power. Together with Shipment Orders, this hut opens Orders 2. The packing table, the Alchemical Wing, and Mutation Lab all open after this hut. Delivery Portals open after crates, packing, and the wing.', x: 50, y: 56, requires: [] },
    { id: 'mkt-pack',      conceptId: 'pow-roots',      name: 'Arcane Packaging',   section: 'port', region: 'The packing table beside the hut. Orders of loot sit at the top. Pack downward into numbered crates — roots are the nest read backwards.', x: 38, y: 70, requires: ['mkt-crates'] },
    { id: 'mkt-alchemy',   conceptId: 'pow-neg',        name: 'Alchemical Wing',    section: 'port', region: 'A side room of the hut. Pour, shrink, and seat. Opens after Mysterious Crates.', x: 88, y: 72, requires: ['mkt-crates'] },
    { id: 'mkt-mutate',    conceptId: 'bin-expand',     name: 'Mutation Lab',       section: 'port', region: 'The scientist’s bench in the hut. Each member of one bracket times each member of the other. Opens after Mysterious Crates.', x: 66, y: 48, requires: ['mkt-crates'] },
    { id: 'mkt-portals',   conceptId: 'sci-note',       name: 'Delivery Portals',   section: 'port', region: 'The dock gates are the wrong size. Opens after the hut, the packing table, and the Alchemical Wing.', x: 74, y: 82, requires: ['mkt-crates', 'mkt-pack', 'mkt-alchemy'] },
    { id: 'mkt-ship-2',    conceptId: 'alg-order-2',    name: 'Orders 2',            section: 'port', region: 'Heavier manifests, up to seven operations. Write the total items shipped. Packed until both Shipment Orders and Mysterious Crates are cleared.', x: 64, y: 90, requires: ['mkt-ship', 'mkt-crates'] },
  ];

  const MARKET_STALLS = MARKET_LOGIC.concat(MARKET_SETS).concat(MARKET_PORT).concat([
    {
      id: 'mkt-truthtable',
      conceptId: 'log-truthtable',
      name: 'The Trapdoor',
      section: 'logic',
      region: 'A side path from Kerfuffle 2. Down into the Spider Kingdom — optional, not on the square’s main line.',
      x: 46, y: 28,
      requires: ['mkt-order'],
      side: true,
      sideOf: 'mkt-order',
    },
  ]);

  const CHROMATICA_NODES = [
    { id: 'rgb-meadow',     conceptId: 'vec-add', name: 'RGB Meadow',     region: 'The low grasslands where colors first mix.',           x: 10, y: 72, requires: [] },
    { id: 'shadow-vale',    conceptId: 'vec-sub', name: 'Shadow Vale',    region: 'A dim valley where hues are taken away.',             x: 26, y: 38, requires: ['rgb-meadow'] },
    { id: 'tile-fields',    conceptId: 'mat-add', name: 'Tile Fields',    region: 'Three striped plots laid row upon row.',              x: 44, y: 68, requires: ['shadow-vale'] },
    { id: 'crimson-quarry', conceptId: 'mat-sub', name: 'Crimson Quarry', region: 'Stone layers peeled back, stripe by stripe.',         x: 58, y: 28, requires: ['tile-fields'] },
    { id: 'prism-gate',     conceptId: 'mat-vec', name: 'Prism Gate',     region: 'A single traveler meets the three-row gate.',         x: 74, y: 58, requires: ['crimson-quarry'] },
    { id: 'matrix-peak',    conceptId: 'mat-mul', name: 'Matrix Peak',    region: 'The summit: rows meet columns in full.',              x: 90, y: 22, requires: ['prism-gate'] },
  ].concat((Coming.extraNodes && Coming.extraNodes.chromatica) || []);

  const MISTY_VALLEY = chain([
    { id: 'val-approach', conceptId: 'eq-linear', name: 'Misty Approach', section: 'valley', region: 'A lone wanderer waits where the market trail thins. Six stones, one x. Every sign is ax + b = y.', x: 14, y: 88 },
    { id: 'val-thicket', conceptId: 'eq-ops', name: 'Misty Thicket', section: 'valley', region: 'The brambles open after the Approach. Four forks, one change on both faces, until x stands alone.', x: 26, y: 74 },
    { id: 'val-gorge', conceptId: 'eq-frac', name: 'The Split Gorge', section: 'valley', region: 'The path breaks after the Thicket. Every slab holds a fraction. Type the change onto both faces.', x: 38, y: 62 },
    { id: 'val-ascent', conceptId: 'eq-powroot', name: 'Ascent through the Fog', section: 'valley', region: 'The ridge after the Gorge. Raise, root, pack, or peel until x stands alone. Past here the trail splits — both forks must be walked.', x: 50, y: 50 },
  ]).concat([
    { id: 'val-vieta-1', conceptId: 'eq-vieta-1', name: "Vieta's Pitfalls 1", section: 'valley', region: 'The left fork after Ascent. Drag a, b, and c from the sign into Vieta’s two writings.', x: 32, y: 38, requires: ['val-ascent'], fork: 'vieta' },
    { id: 'val-vieta-2', conceptId: 'eq-vieta-2', name: "Vieta's Pitfalls 2", section: 'valley', region: 'Deeper pits. Compute x₁ and x₂. Discard values that cannot be roots. Sometimes seat ∅.', x: 18, y: 26, requires: ['val-vieta-1'], fork: 'vieta' },
    { id: 'val-disc-1', conceptId: 'eq-disc-1', name: 'Discrimmed Root Valley 1', section: 'valley', region: 'The right fork after Ascent. Drag a, b, and c into D and the quadratic root writing.', x: 64, y: 40, requires: ['val-ascent'], fork: 'disc' },
    { id: 'val-disc-2', conceptId: 'eq-disc-2', name: 'Discrimmed Root Valley 2', section: 'valley', region: 'Deeper valley. Compute D, then x₁ and x₂. Discard non-roots. When D is negative, seat ∅.', x: 70, y: 28, requires: ['val-disc-1'], fork: 'disc' },
    { id: 'val-summit', conceptId: 'eq-summit', name: 'Summit of Knowledge', section: 'valley', region: 'Both forks meet here. Four signs mix Vieta and the discriminant. Completing them opens the mistwalker’s hoard.', x: 50, y: 12, requires: ['val-vieta-2', 'val-disc-2'] },
    { id: 'val-riddle', conceptId: 'eq-words', name: 'Riddler Beyond the Mists', section: 'valley', region: 'Past the hoard. A hooded asker speaks riddles. Build the equation in the mind field, then isolate x.', x: 84, y: 22, requires: ['val-summit'] },
  ]).concat((Coming.extraNodes && Coming.extraNodes.valley) || []);

  const TWILIGHT_CATACOMBS = [
    { id: 'cat-graph', conceptId: 'sys-graph', name: 'Pitch Black Cave', section: 'catacombs', region: 'The mouth of the catacombs. Pitch dark. A candle, a parchment of two lines, a shaft at their crossing.', x: 18, y: 22, requires: [] },
    { id: 'cat-elim', conceptId: 'sys-elim', name: 'Elimination Vault', section: 'catacombs', region: 'Deeper dark. Blank maps. Drag one writing onto the other, + or − until a letter cancels, then substitute and walk.', x: 38, y: 38, requires: ['cat-graph'] },
    { id: 'cat-sub', conceptId: 'sys-sub', name: 'Substitution Crypt', section: 'catacombs', region: 'A labyrinth of blank maps. Rearrange how many x per y, seat that into the other writing, walk to the shaft.', x: 58, y: 32, requires: ['cat-elim'] },
    { id: 'cat-seals', conceptId: 'sys-2var', name: 'Twin Seals', section: 'catacombs', region: 'Past the labyrinth. Two linear writings. Seat the pair (x, y) that opens both doors.', x: 72, y: 52, requires: ['cat-sub'] },
    { id: 'cat-deep', conceptId: 'sys-deep', name: 'Deepest Depths', section: 'catacombs', region: 'The lowest maps. Six hard writings. Each is either elimination or substitution. Completing them opens the Treasure in the Dark.', x: 82, y: 68, requires: ['cat-seals'] },
    { id: 'cat-triple', conceptId: 'sys-3var', name: 'Triple Crypt', section: 'catacombs', region: 'Three unknowns. Three writings. Useful for TU.', x: 90, y: 86, requires: ['cat-deep'], coming: true },
  ];

  const GUILD_HALL = chain([
    { id: 'acd-ration', conceptId: 'frac-dec', name: 'Ration Distribution', section: 'algebra', region: 'The mess table: one fruit, many travellers. Cut so each holds the same share.', x: 22, y: 62 },
    { id: 'gld-spoils', conceptId: 'pct-share', name: 'Quest Spoils', section: 'algebra', region: 'The contract board. Pay each adventurer their percent of the chest.', x: 58, y: 46 },
  ]).concat((Coming.extraNodes && Coming.extraNodes.guild) || []);

  const MAPWRIGHT_TOWER = chain([
    { id: 'twr-notation', conceptId: 'fn-notation', name: 'Naming the Arrow', section: 'tower', region: 'The ground floor. Name the rule as f(x) = …', x: 50, y: 90 },
    { id: 'twr-eval', conceptId: 'fn-eval', name: 'The Plug', section: 'tower', region: 'Seat f(a). Plug the in-arrow into the rule.', x: 38, y: 80 },
    { id: 'twr-domain', conceptId: 'fn-domain', name: 'Allowed In', section: 'tower', region: 'Which in-arrows the mapping will take.', x: 62, y: 72 },
    { id: 'twr-codomain', conceptId: 'fn-codomain', name: 'Declared Out', section: 'tower', region: 'B in f: A → B is declared, even if some of B never lands.', x: 32, y: 62 },
    { id: 'twr-range', conceptId: 'fn-range', name: 'What Lands', section: 'tower', region: 'The image: out-arrows that actually land.', x: 68, y: 54 },
    { id: 'twr-linear', conceptId: 'fn-linear', name: 'Straight Arrows', section: 'tower', region: 'f(x) = mx + k. Slope and intercept.', x: 42, y: 46 },
    { id: 'twr-quad', conceptId: 'fn-quad', name: 'Bent Arrows', section: 'tower', region: 'ax² + bx + c. The bowl and the vertex.', x: 64, y: 38 },
    { id: 'twr-graph', conceptId: 'fn-graph', name: 'The Drawn Map', section: 'tower', region: 'Points (x, f(x)) on the parchment.', x: 48, y: 30 },
    { id: 'twr-transform', conceptId: 'fn-transform', name: 'Shift and Stretch', section: 'tower', region: 'f(x − h) + k slides the drawing.', x: 66, y: 22 },
    { id: 'twr-intersect', conceptId: 'fn-intersect', name: 'Where They Meet', section: 'tower', region: 'f(x) = g(x) is the crossing in-arrow.', x: 44, y: 14 },
    { id: 'twr-inverse', conceptId: 'fn-inverse', name: 'The Return Arrow', section: 'tower', region: 'Undo f. Seat f⁻¹(x).', x: 52, y: 6 },
  ]);

  const JOURNEY = {
    id: 'calculus-village',
    name: "Calc'Ulus",
    blurb: 'A hillside town where every craft is a piece of mathematics. You arrive at the square. The Market and the Adventuring Hall are open. A mist trail leaves the north of the market toward Misty Valley. Opening the mistwalker’s hoard unseals the Twilight Catacombs and the Mapwright’s Tower. Chromatica waits beyond the walls. Dashed dusk pins mark syllabus crafts not yet written.',
    buildings: [
      {
        id: 'market',
        name: 'The Market',
        icon: '🏪',
        blurb: 'Logic on the west stalls. The Bins on the east. The Port on the south docks. A mist trail leaves the north of the square for Misty Valley. Shipment Orders opens Rush Hour. Orders 2 needs both Shipment Orders and Mysterious Crates.',
        href: '/market.html',
        areaId: 'market',
        x: 28, y: 52,
      },
      {
        id: 'valley',
        name: 'Misty Valley',
        icon: '🌫️',
        blurb: 'North of the market. Approach, Thicket, Gorge, then Ascent. After the ridge the trail splits: Vieta’s Pitfalls and Discrimmed Root Valley — both forks must be walked. They meet at the Summit of Knowledge, then the hoard, then the Riddler. Factoring Cairn and Completing the Square sit beyond the riddler, still in fog. Opening the hoard also unseals the Twilight Catacombs and the Mapwright’s Tower.',
        href: '/valley.html',
        areaId: 'valley',
        x: 16, y: 22,
      },
      {
        id: 'catacombs',
        name: 'Twilight Catacombs',
        icon: '🕯️',
        blurb: 'A dusk stair behind the mistwalker’s hoard. Pitch Black Cave first: two lines on parchment, a shaft at their crossing. Then the Elimination Vault, then the Substitution Crypt, then Twin Seals. Deepest Depths mixes elimination or substitution; completing it opens the Treasure in the Dark. Triple Crypt sits beyond, still in dusk.',
        href: '/catacombs.html',
        areaId: 'catacombs',
        requiresNode: 'val-summit',
        lockHint: 'The catacombs open when the mistwalker’s hoard is claimed — complete the Summit of Knowledge.',
        x: 6, y: 38,
      },
      {
        id: 'tower',
        name: 'Mapwright’s Tower',
        icon: '↦',
        blurb: 'A climb of named arrows east of the hall. Opens with the mistwalker’s hoard. Notation, plug, domain, codomain, range, then lines, bowls, graphs, shifts, crossings, and the inverse.',
        href: '/tower.html',
        areaId: 'tower',
        requiresNode: 'val-summit',
        lockHint: 'The tower opens when the mistwalker’s hoard is claimed — complete the Summit of Knowledge.',
        x: 88, y: 28,
      },
      {
        id: 'web',
        name: 'Spider Kingdom',
        icon: '🕷️',
        blurb: 'An underground silk court. Glyphs, four voices, every true-false pairing. Optional side path from the market.',
        href: '/silk.html?level=log-truthtable&mode=journey&node=mkt-truthtable',
        areaId: null,
        requiresNode: 'mkt-order',
        x: 14, y: 78,
      },
      {
        id: 'guild',
        name: 'Adventuring Hall',
        icon: '🗺️',
        blurb: 'The algebra hub. Equal shares at the mess table, then percent cuts of the quest chest. Later boards (letters, like terms, distribute, factor, exponent laws) are listed in dusk.',
        href: '/guild.html',
        areaId: 'guild',
        x: 72, y: 44,
      },
      {
        id: 'color-gate',
        name: 'Chromatica Gate',
        icon: '🎨',
        blurb: 'The old color road beyond the walls — vectors and matrices. Scalar product, lines, and planes are listed past Matrix Peak, still in dusk.',
        href: '/trail.html',
        areaId: 'chromatica',
        x: 50, y: 80,
      },
    ],
    areas: {
      market: {
        id: 'market',
        name: 'The Market',
        blurb: 'Three wings of the square. Logic starts at the Crier. The Bins start at the Roster. On the Port, Shipment Orders opens Rush Hour. Mysterious Crates opens the packing table, the Alchemical Wing, and Mutation Lab. Delivery Portals open after crates, packing, and the wing. Orders 2 opens only after both Shipment Orders and Mysterious Crates. A trapdoor beside Kerfuffle 2 drops to the Spider Kingdom. A mist trail leaves the north of the square for Misty Valley.',
        mapClass: 'market-ground',
        nodes: MARKET_STALLS,
      },
      guild: {
        id: 'guild',
        name: 'Adventuring Hall',
        blurb: 'Boots by the door. The mess table teaches equal shares; the contract board teaches percents. Later algebra boards (letters through difference of squares) are listed in dusk.',
        mapClass: 'guild-ground',
        nodes: GUILD_HALL,
      },
      valley: {
        id: 'valley',
        name: 'Misty Valley',
        blurb: 'A fog road north of the market. Approach seats x. Thicket isolates x with four forks. The Split Gorge uses fractions. Ascent raises and roots both faces. After the ridge the path splits: Vieta’s Pitfalls and Discrimmed Root Valley — both forks must be walked. The roads meet at the Summit of Knowledge, then the hoard, then the Riddler Beyond the Mists. Factoring Cairn and Completing the Square sit beyond, still in fog. Opening the hoard unseals the Twilight Catacombs and the Mapwright’s Tower.',
        mapClass: 'valley-ground',
        nodes: MISTY_VALLEY,
      },
      catacombs: {
        id: 'catacombs',
        name: 'Twilight Catacombs',
        blurb: 'A dusk stair behind the mistwalker’s hoard. Pitch Black Cave: two linear writings as lines, a shaft at their crossing. Then the Elimination Vault, then the Substitution Crypt, then Twin Seals. Deepest Depths mixes elimination or substitution. Completing the Depths opens the Treasure in the Dark. Triple Crypt (three unknowns) is listed beyond, still in dusk.',
        mapClass: 'catacombs-ground',
        nodes: TWILIGHT_CATACOMBS,
      },
      tower: {
        id: 'tower',
        name: 'Mapwright’s Tower',
        blurb: 'Eleven floors of mappings. Name the rule, plug an in-arrow, gate the domain, declare the codomain, read the image, walk lines and bowls, plot the graph, shift it, find a crossing, then undo the arrow.',
        mapClass: 'tower-ground',
        nodes: MAPWRIGHT_TOWER,
      },
      chromatica: {
        id: 'chromatica',
        name: 'The Chromatica Trail',
        blurb: 'A winding path through color-lands. Each region teaches one idea. Past Matrix Peak the trail lists scalar product, lines, and planes, still in dusk.',
        mapClass: 'overworld',
        nodes: CHROMATICA_NODES,
      },
    },
  };

  JOURNEY.buildings = JOURNEY.buildings.concat(Coming.buildings || []);
  Object.keys(Coming.areas || {}).forEach(function (key) {
    JOURNEY.areas[key] = Coming.areas[key];
  });
  const ALL_GAMES = GAMES.concat(Coming.GAMES || []);

  function conceptById(id) {
    return CONCEPTS.find(c => c.id === id) || null;
  }

  function gameById(id) {
    return ALL_GAMES.find(g => g.id === id) || null;
  }

  function allNodes() {
    const out = [];
    Object.keys(JOURNEY.areas).forEach(k => {
      JOURNEY.areas[k].nodes.forEach(n => out.push(n));
    });
    return out;
  }

  function nodeById(id) {
    return allNodes().find(n => n.id === id) || null;
  }

  function conceptsForGame(gameId) {
    return CONCEPTS.filter(c => c.gameId === gameId);
  }

  function playableConcepts(gameId) {
    return CONCEPTS.filter(c => c.gameId === gameId && !c.coming && (c.page || (gameById(c.gameId) && gameById(c.gameId).page)));
  }

  function playUrl(conceptId, mode, nodeId) {
    const c = conceptById(conceptId);
    const g = c ? gameById(c.gameId) : null;
    const page = (c && c.page) || (g && g.page) || '/game.html';
    const q = new URLSearchParams({ level: conceptId, mode: mode || 'practice' });
    if (nodeId) q.set('node', nodeId);
    return page + '?' + q.toString();
  }

  return {
    GAMES: ALL_GAMES,
    CONCEPTS: CONCEPTS,
    JOURNEY: JOURNEY,
    conceptById: conceptById,
    gameById: gameById,
    nodeById: nodeById,
    allNodes: allNodes,
    conceptsForGame: conceptsForGame,
    playableConcepts: playableConcepts,
    playUrl: playUrl,
  };
});

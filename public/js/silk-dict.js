'use strict';
/**
 * Archnological dictionary — laws of logical equivalence.
 * Formulas are glyph tokens (star / moon / web), never letter-names.
 */
(function (root, factory) {
  const Dict = factory();
  if (typeof module === 'object' && module.exports) module.exports = Dict;
  else root.SilkDict = Dict;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {

  const A = 'star';
  const B = 'moon';
  const C = 'web';

  const LAWS = [
    {
      id: 'identity',
      name: 'Identity',
      lines: [
        [A, 'and', 'T', 'equiv', A],
        [A, 'or', 'F', 'equiv', A],
      ],
      gloss: 'True silk does not change an AND. False silk does not change an OR.',
    },
    {
      id: 'domination',
      name: 'Domination',
      lines: [
        [A, 'or', 'T', 'equiv', 'T'],
        [A, 'and', 'F', 'equiv', 'F'],
      ],
      gloss: 'True swallows an OR. False kills an AND.',
    },
    {
      id: 'idempotent',
      name: 'Idempotent',
      lines: [
        [A, 'or', A, 'equiv', A],
        [A, 'and', A, 'equiv', A],
      ],
      gloss: 'The same symbol twice is still once.',
    },
    {
      id: 'dneg',
      name: 'Double negation',
      lines: [
        ['not', 'lparen', 'not', A, 'rparen', 'equiv', A],
      ],
      gloss: 'Two flips restore the thread.',
    },
    {
      id: 'commute',
      name: 'Commutative',
      lines: [
        [A, 'or', B, 'equiv', B, 'or', A],
        [A, 'and', B, 'equiv', B, 'and', A],
      ],
      gloss: 'AND and OR do not care who stands left.',
    },
    {
      id: 'assoc',
      name: 'Associative',
      lines: [
        ['lparen', A, 'or', B, 'rparen', 'or', C, 'equiv', A, 'or', 'lparen', B, 'or', C, 'rparen'],
        ['lparen', A, 'and', B, 'rparen', 'and', C, 'equiv', A, 'and', 'lparen', B, 'and', C, 'rparen'],
      ],
      gloss: 'You may regroup a chain of the same word.',
    },
    {
      id: 'distrib',
      name: 'Distributive',
      lines: [
        [A, 'or', 'lparen', B, 'and', C, 'rparen', 'equiv', 'lparen', A, 'or', B, 'rparen', 'and', 'lparen', A, 'or', C, 'rparen'],
        [A, 'and', 'lparen', B, 'or', C, 'rparen', 'equiv', 'lparen', A, 'and', B, 'rparen', 'or', 'lparen', A, 'and', C, 'rparen'],
      ],
      gloss: 'A word in front of a pair fans out over both.',
    },
    {
      id: 'demorgan',
      name: "De Morgan's",
      lines: [
        ['not', 'lparen', A, 'and', B, 'rparen', 'equiv', 'not', A, 'or', 'not', B],
        ['not', 'lparen', A, 'or', B, 'rparen', 'equiv', 'not', A, 'and', 'not', B],
      ],
      gloss: 'Flip a both into an either of flips — and the reverse.',
    },
    {
      id: 'absorb',
      name: 'Absorption',
      lines: [
        [A, 'or', 'lparen', A, 'and', B, 'rparen', 'equiv', A],
        [A, 'and', 'lparen', A, 'or', B, 'rparen', 'equiv', A],
      ],
      gloss: 'A tighter copy of the same symbol is already eaten.',
    },
    {
      id: 'negation',
      name: 'Negation',
      lines: [
        [A, 'or', 'not', A, 'equiv', 'T'],
        [A, 'and', 'not', A, 'equiv', 'F'],
      ],
      gloss: 'A symbol or its flip is always true. A symbol and its flip is never.',
    },
  ];

  return { LAWS: LAWS, ATOMS: [A, B, C] };
});

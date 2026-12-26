/*
 * arabic-text-fixer core - repairs Arabic text that was extracted or copied
 * in visual order, or that carries Arabic presentation forms.
 * No dependencies. Runs in the browser and in Node (for tests).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ArabicFix = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var PRESENTATION = /[\uFB50-\uFDFF\uFE70-\uFEFF]/;
  var ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  var TATWEEL = /\u0640/g;
  var DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;

  // A run that reads left to right and must keep its internal order when the
  // surrounding Arabic is flipped back: Latin words, ASCII digits and
  // Arabic-Indic digits, plus the punctuation that sits inside them.
  var LTR_CHAR = 'A-Za-z0-9\\u0660-\\u0669\\u06F0-\\u06F9';
  var LTR_INNER = LTR_CHAR + " .,:;!?%$#@&*+\\-/'\"_()\\[\\]";
  var LTR_RUN = new RegExp('[' + LTR_CHAR + '](?:[' + LTR_INNER + ']*[' + LTR_CHAR + '])?', 'g');

  var ARABIC_INDIC = '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669';
  var EXTENDED_INDIC = '\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9';

  function hasPresentationForms(text) {
    return PRESENTATION.test(text);
  }

  function hasArabic(text) {
    return ARABIC.test(text);
  }

  /**
   * Turn Arabic presentation forms (the shaped glyphs a PDF stores) back into
   * ordinary letters. NFKC does the mapping, including ligatures like lam-alef.
   */
  function normalizeForms(text) {
    return text.normalize ? text.normalize('NFKC') : text;
  }

  /**
   * Reverse one line from visual order to logical order.
   *
   * The whole line is flipped, then every left-to-right run (Latin words,
   * digits, the punctuation inside them) is flipped back, so numbers and
   * English survive the reversal intact.
   */
  function reverseLine(line) {
    var flipped = Array.from(line).reverse().join('');
    return flipped.replace(LTR_RUN, function (run) {
      return Array.from(run).reverse().join('');
    });
  }

  function reverseText(text) {
    return text.split('\n').map(reverseLine).join('\n');
  }

  function digitsToAscii(text) {
    return Array.from(text).map(function (ch) {
      var a = ARABIC_INDIC.indexOf(ch);
      if (a !== -1) return String(a);
      var e = EXTENDED_INDIC.indexOf(ch);
      if (e !== -1) return String(e);
      return ch;
    }).join('');
  }

  function digitsToArabicIndic(text) {
    return text.replace(/[0-9]/g, function (d) {
      return ARABIC_INDIC.charAt(Number(d));
    });
  }

  function stripTatweel(text) {
    return text.replace(TATWEEL, '');
  }

  function stripDiacritics(text) {
    return text.replace(DIACRITICS, '');
  }

  /**
   * Count how often the Arabic definite article "ال" sits at the start of a
   * word, and how often its mirrored form "لا" sits at the end. In visual-order
   * text the article has been flipped to the end of the word, which is the
   * cheapest reliable signal that a line was extracted backwards.
   */
  function articleCounts(text) {
    var words = String(text).split(/[^\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]+/);
    var starts = 0;
    var ends = 0;
    for (var i = 0; i < words.length; i++) {
      var word = words[i];
      if (!word) continue;
      if (word.slice(0, 2) === 'ال') starts++;
      if (word.length > 2 && word.slice(-2) === 'لا') ends++;
    }
    return { starts: starts, ends: ends };
  }

  /**
   * Decide whether the text looks like visual-order Arabic.
   * Presentation forms are a strong signal. Without them, a line where several
   * words end in the flipped article is almost certainly backwards.
   */
  function looksReversed(text) {
    if (hasPresentationForms(text)) return true;
    var counts = articleCounts(text);
    return counts.ends >= 2 && counts.ends > counts.starts;
  }

  /**
   * Run the whole repair.
   *
   * options:
   *   order:     'auto' | 'on' | 'off'   (default 'auto')
   *   digits:    'keep' | 'ascii' | 'arabic' (default 'keep')
   *   tatweel:   true to remove tatweel (default true)
   *   diacritics:true to remove diacritics (default false)
   */
  function fix(text, options) {
    var opts = options || {};
    var order = opts.order || 'auto';
    var out = String(text == null ? '' : text);

    var hadForms = hasPresentationForms(out);
    var reverse = order === 'on' || (order === 'auto' && looksReversed(out));

    // Reverse before normalizing: a lam-alef ligature is one glyph in visual
    // order, so it has to move as one unit and only then be split into letters.
    if (reverse && hasArabic(out)) out = reverseText(out);
    if (opts.forms !== false) out = normalizeForms(out);

    var digits = opts.digits || 'keep';
    if (digits === 'ascii') out = digitsToAscii(out);
    else if (digits === 'arabic') out = digitsToArabicIndic(out);

    if (opts.tatweel !== false) out = stripTatweel(out);
    if (opts.diacritics === true) out = stripDiacritics(out);

    return out;
  }

  return {
    hasPresentationForms: hasPresentationForms,
    hasArabic: hasArabic,
    normalizeForms: normalizeForms,
    reverseLine: reverseLine,
    reverseText: reverseText,
    digitsToAscii: digitsToAscii,
    digitsToArabicIndic: digitsToArabicIndic,
    stripTatweel: stripTatweel,
    stripDiacritics: stripDiacritics,
    articleCounts: articleCounts,
    looksReversed: looksReversed,
    fix: fix
  };
});

/*
 * Tests for the arabic-text-fixer core. No dependencies.
 * Run: node test/fix.test.js
 */
'use strict';

var fix = require('../assets/fix.js');
var failures = 0;
var checks = 0;

function check(name, actual, expected) {
  checks++;
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    failures++;
    console.error('FAIL ' + name + '\n  expected: ' + JSON.stringify(expected) + '\n  actual:   ' + JSON.stringify(actual));
  }
}

function checkTrue(name, condition) {
  checks++;
  if (!condition) {
    failures++;
    console.error('FAIL ' + name);
  }
}

// --- detection ------------------------------------------------------------
check('presentation forms are detected', fix.hasPresentationForms('\uFEFB\uFE91'), true);
check('plain Arabic is not presentation forms', fix.hasPresentationForms('السلام'), false);
check('Arabic detection covers plain letters', fix.hasArabic('السلام'), true);
check('Arabic detection covers presentation forms', fix.hasArabic('\uFEFB'), true);
check('Latin text is not Arabic', fix.hasArabic('hello 2026'), false);

// --- presentation forms ---------------------------------------------------
check('shaped glyphs become letters', fix.normalizeForms('ﺍﻟﺴﻼﻡ'), 'السلام');
check('lam-alef ligature splits', fix.normalizeForms('\uFEFB'), 'لا');
check('a shaped sentence reads normally', fix.normalizeForms('ﺍﻟﺴﻼﻡ ﻋﻠﻴﻜﻢ'), 'السلام عليكم');

// --- visual to logical order ---------------------------------------------
check('plain Arabic line is flipped', fix.reverseText('مكيلع مالسلا'), 'السلام عليكم');
check('digits keep their order', fix.reverseText('زهاج 2026 ريرقت'), 'تقرير 2026 جاهز');
check('Arabic-Indic digits keep their order', fix.reverseText('هينج ١٥٠ رعس'), 'سعر ١٥٠ جنيه');
check('a Latin word keeps its order', fix.reverseText('hello مالسلا'), 'السلام hello');
check('a decimal number keeps its order', fix.reverseText('ةبتكملا نم 2.5 رادصإلا'), 'الإصدار 2.5 من المكتبة');
check(
  'a mixed line with a dash and a year',
  fix.reverseText('سكنورتاكيملا مسق - ٢٠٢٦ يئاهنلا عورشملا ريرقت'),
  'تقرير المشروع النهائي ٢٠٢٦ - قسم الميكاترونكس'
);
check('several Latin words keep their order', fix.reverseText('hello world from Cairo'), 'hello world from Cairo');
check('every line is flipped on its own', fix.reverseText('مكيلع مالسلا\nهينج ١٥٠ رعس'), 'السلام عليكم\nسعر ١٥٠ جنيه');
check('an empty line survives', fix.reverseText(''), '');

// Reversing twice returns the original, for every shape of line.
var roundTrips = [
  'السلام عليكم',
  'تقرير 2026 جاهز',
  'السلام hello',
  'الإصدار 2.5 من المكتبة',
  'تقرير المشروع النهائي ٢٠٢٦ - قسم الميكاترونكس',
  'hello world from Cairo',
  'سعر 150 جنيه'
];
roundTrips.forEach(function (line) {
  check('double reversal returns: ' + line, fix.reverseText(fix.reverseText(line)), line);
});

// --- digits ---------------------------------------------------------------
check('Arabic-Indic digits become ASCII', fix.digitsToAscii('عام ٢٠٢٦'), 'عام 2026');
check('extended Arabic-Indic digits become ASCII', fix.digitsToAscii('۱۹۹۹'), '1999');
check('ASCII digits become Arabic-Indic', fix.digitsToArabicIndic('2026'), '٢٠٢٦');
check('digit conversion leaves letters alone', fix.digitsToAscii('سعر 150 جنيه'), 'سعر 150 جنيه');

// --- cleanup --------------------------------------------------------------
check('tatweel is removed', fix.stripTatweel('مـــرحبا'), 'مرحبا');
check('diacritics are removed', fix.stripDiacritics('مَرْحَبًا'), 'مرحبا');
check('diacritics removal keeps the letters', fix.stripDiacritics('الْحَمْدُ لِلَّهِ'), 'الحمد لله');

// --- the full repair ------------------------------------------------------
check('auto fixes shaped visual text', fix.fix('ﻢﻜﻴﻠﻋ ﻡﻼﺴﻟﺍ'), 'السلام عليكم');
check('auto leaves clean text alone', fix.fix('السلام عليكم'), 'السلام عليكم');
check('order off only normalizes the glyphs', fix.fix('ﺍﻟﺴﻼﻡ ﻋﻠﻴﻜﻢ', { order: 'off' }), 'السلام عليكم');
check('order on flips base-letter visual text', fix.fix('زهاج 2026 ريرقت', { order: 'on' }), 'تقرير 2026 جاهز');
check('order auto leaves base-letter visual text alone', fix.fix('زهاج 2026 ريرقت'), 'زهاج 2026 ريرقت');
check('digits option converts after the repair', fix.fix('عام ٢٠٢٦', { digits: 'ascii' }), 'عام 2026');
check('diacritics option strips marks', fix.fix('مَرْحَبًا', { diacritics: true }), 'مرحبا');
check('tatweel is stripped by default', fix.fix('مـــرحبا'), 'مرحبا');
check('tatweel can be kept', fix.fix('مـــرحبا', { tatweel: false }), 'مـــرحبا');
check('empty input stays empty', fix.fix(''), '');
check('null input becomes empty', fix.fix(null), '');

var sample = fix.fix('ﻢﻜﻴﻠﻋ ﻡﻼﺴﻟﺍ');
check('repairing twice changes nothing', fix.fix(sample), sample);


// --- order detection ------------------------------------------------------
check('the article count reads logical text', fix.articleCounts('الإصدار من المكتبة'), { starts: 2, ends: 0 });
check('the article count reads visual text', fix.articleCounts('ةبتكملا نم رادصإلا'), { starts: 0, ends: 2 });
check('logical text is not called reversed', fix.looksReversed('تقرير المشروع النهائي'), false);
check('visual text with articles is called reversed', fix.looksReversed('يئاهنلا عورشملا ريرقت'), true);
check('a lone mirrored article does not trigger', fix.looksReversed('لا شيء هنا'), false);
check('auto reverses base-letter visual text', fix.fix('يئاهنلا عورشملا ريرقت'), 'تقرير المشروع النهائي');
check('auto keeps base-letter logical text', fix.fix('تقرير المشروع النهائي'), 'تقرير المشروع النهائي');

if (failures) {
  console.error('\n' + failures + ' of ' + checks + ' checks failed');
  process.exit(1);
}
console.log('all ' + checks + ' checks passed');

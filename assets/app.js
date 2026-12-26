/* arabic-text-fixer - UI logic. Depends on assets/fix.js (ArabicFix). */
(function () {
  'use strict';

  var I18N = {
    ar: {
      appName: 'مصلّح النص العربي',
      pitch: 'النص العربي اللي بيطلع من PDF أو من برنامج قديم بيطلع معكوس، أو بحروف متقطعة، أو بأرقام غريبة. الصقه هنا وارجع صح في ثانية.',
      orderLabel: 'الترتيب',
      orderAuto: 'تلقائي',
      orderOn: 'اعكسه',
      orderOff: 'سيبه زي ما هو',
      digitsLabel: 'الأرقام',
      digitsKeep: 'سيبها',
      digitsAscii: 'إنجليزي 0-9',
      digitsArabic: 'عربي ٠-٩',
      tatweelLabel: 'شيل التطويل ـ',
      diacriticsLabel: 'شيل التشكيل',
      sample: 'مثال',
      clear: 'امسح',
      inputLabel: 'النص المكسور',
      outputLabel: 'بعد الإصلاح',
      copy: 'انسخ',
      copied: 'اتنسخ',
      inputPlaceholder: 'الصق النص هنا',
      outputPlaceholder: 'النتيجة تظهر هنا',
      footer: 'كل حاجة بتحصل على جهازك. مفيش نص بيترفع لأي سيرفر.',
      chars: '{n} حرف',
      statusReversedForms: 'الحروف كانت مشكّلة من PDF وترتيبها معكوس. اتحوّلت واتعكست.',
      statusReversed: 'الترتيب كان معكوس. اتعكس تلقائي.',
      statusForms: 'الحروف المشكّلة اتحوّلت لحروف عادية.',
      statusClean: 'النص مش محتاج عكس ترتيب.',
      statusForced: 'بيتعكس الترتيب بالإجبار.',
      statusOff: 'الترتيب مسيبه زي ما هو.',
      empty: 'لسه مفيش نص.'
    },
    en: {
      appName: 'Arabic Text Fixer',
      pitch: 'Arabic text pulled out of a PDF or an old program often comes out reversed, with disconnected letters, or with odd digits. Paste it here and get it back in a second.',
      orderLabel: 'Order',
      orderAuto: 'Auto',
      orderOn: 'Reverse',
      orderOff: 'Leave it',
      digitsLabel: 'Digits',
      digitsKeep: 'Keep',
      digitsAscii: 'Latin 0-9',
      digitsArabic: 'Arabic ٠-٩',
      tatweelLabel: 'Remove tatweel ـ',
      diacriticsLabel: 'Remove diacritics',
      sample: 'Sample',
      clear: 'Clear',
      inputLabel: 'Broken text',
      outputLabel: 'Fixed text',
      copy: 'Copy',
      copied: 'Copied',
      inputPlaceholder: 'Paste the text here',
      outputPlaceholder: 'The result appears here',
      footer: 'Everything runs on your device. No text is uploaded anywhere.',
      chars: '{n} chars',
      statusReversedForms: 'The text used shaped PDF glyphs and a reversed order. Both were fixed.',
      statusReversed: 'The order was reversed. Flipped back automatically.',
      statusForms: 'Shaped glyphs were turned back into letters.',
      statusClean: 'The order did not need flipping.',
      statusForced: 'Reversing the order as asked.',
      statusOff: 'Leaving the order as it is.',
      empty: 'Nothing pasted yet.'
    }
  };

  // A sample in the two shapes this tool exists for: shaped glyphs in visual
  // order on the first line, plain letters in visual order on the second.
  var SAMPLE_SHAPED = 'ﻢﻜﻴﻠﻋ ﻡﻼﺴﻟﺍ';
  var SAMPLE_PLAIN_LOGICAL = 'تقرير المشروع النهائي جاهز للنشر ٢٠٢٦';

  var state = { lang: 'ar', lastFixed: '' };
  var el = {};

  function $(id) { return document.getElementById(id); }

  function t(key) {
    var dict = I18N[state.lang] || I18N.ar;
    return dict[key] !== undefined ? dict[key] : key;
  }

  function setLanguage(lang) {
    state.lang = lang;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    $('langBtn').textContent = lang === 'ar' ? 'EN' : 'ع';
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var key = nodes[i].getAttribute('data-i18n');
      if (I18N[lang][key] !== undefined) nodes[i].textContent = I18N[lang][key];
    }
    el.input.placeholder = t('inputPlaceholder');
    el.output.placeholder = t('outputPlaceholder');
    try { localStorage.setItem('atf.lang', lang); } catch (err) { /* storage can be blocked */ }
    render();
  }

  function options() {
    return {
      order: el.order.value,
      digits: el.digits.value,
      tatweel: el.tatweel.checked,
      diacritics: el.diacritics.checked
    };
  }

  function statusFor(source) {
    if (!source.trim()) return { text: t('empty'), warn: true };
    var hadForms = ArabicFix.hasPresentationForms(source);
    var reversed = ArabicFix.looksReversed(source);
    if (el.order.value === 'on') return { text: t('statusForced'), warn: false };
    if (el.order.value === 'off') {
      return { text: hadForms ? t('statusForms') : t('statusOff'), warn: false };
    }
    if (hadForms && reversed) return { text: t('statusReversedForms'), warn: false };
    if (reversed) return { text: t('statusReversed'), warn: false };
    if (hadForms) return { text: t('statusForms'), warn: false };
    return { text: t('statusClean'), warn: true };
  }

  function countLabel(text) {
    return t('chars').replace('{n}', text.length);
  }

  function render() {
    var source = el.input.value;
    var fixed = ArabicFix.fix(source, options());
    state.lastFixed = fixed;
    el.output.value = fixed;
    el.inputCount.textContent = countLabel(source);
    el.outputCount.textContent = countLabel(fixed);
    var status = statusFor(source);
    el.status.textContent = status.text;
    el.status.className = 'status' + (status.warn ? ' warn' : '');
  }

  function loadSample() {
    el.input.value = SAMPLE_SHAPED + '\n' + ArabicFix.reverseText(SAMPLE_PLAIN_LOGICAL);
    el.order.value = 'auto';
    render();
  }

  function copyOutput() {
    if (!state.lastFixed) return;
    var done = function () {
      el.copyBtn.textContent = t('copied');
      setTimeout(function () { el.copyBtn.textContent = t('copy'); }, 1400);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(state.lastFixed).then(done, fallback);
    } else {
      fallback();
    }
    function fallback() {
      el.output.removeAttribute('readonly');
      el.output.select();
      try { document.execCommand('copy'); done(); } catch (err) { /* ignore */ }
      el.output.setAttribute('readonly', 'readonly');
    }
  }

  function init() {
    el.input = $('input');
    el.output = $('output');
    el.order = $('order');
    el.digits = $('digits');
    el.tatweel = $('tatweel');
    el.diacritics = $('diacritics');
    el.status = $('status');
    el.inputCount = $('inputCount');
    el.outputCount = $('outputCount');
    el.copyBtn = $('copyBtn');

    [el.order, el.digits, el.tatweel, el.diacritics].forEach(function (control) {
      control.addEventListener('change', render);
      control.addEventListener('input', render);
    });
    el.input.addEventListener('input', render);
    $('sampleBtn').addEventListener('click', loadSample);
    $('clearBtn').addEventListener('click', function () {
      el.input.value = '';
      el.input.focus();
      render();
    });
    el.copyBtn.addEventListener('click', copyOutput);
    $('langBtn').addEventListener('click', function () {
      setLanguage(state.lang === 'ar' ? 'en' : 'ar');
    });

    var stored = null;
    try { stored = localStorage.getItem('atf.lang'); } catch (err) { /* ignore */ }
    var params = new URLSearchParams(window.location.search);
    var urlLang = params.get('lang');
    if (urlLang === 'ar' || urlLang === 'en') stored = urlLang;

    setLanguage(stored === 'en' ? 'en' : 'ar');
    loadSample();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

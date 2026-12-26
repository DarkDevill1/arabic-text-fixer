# Arabic Text Fixer

Repair Arabic text that comes out of PDFs, Photoshop and old Windows programs: reversed order, disconnected letters, and digits in the wrong system. Paste the broken text, get the correct text back, copy it. Runs offline in the browser, no upload, no dependencies.

![Arabic Text Fixer](screenshots/app-en.png)

Live: https://darkdevill1.github.io/arabic-text-fixer/

## The problem it solves

Copy a paragraph out of an Arabic PDF and you often get one of these:

- the letters are in visual order, so the sentence reads backwards;
- the text is stored as shaped glyphs, so every letter is a standalone shape and nothing joins;
- numbers are reversed, or in Arabic-Indic digits when you need Latin ones.

Every fixer that handles this is either a paid plugin, a website with ads, or a command-line script you have to install. This is one page that does all of it in the browser, in one paste.

## Before and after

| Broken | Fixed |
| --- | --- |
| ﻢﻜﻴﻠﻋ ﻡﻼﺴﻟﺍ | السلام عليكم |
| يئاهنلا عورشملا ريرقت | تقرير المشروع النهائي |
| ةبتكملا نم 2.5 رادصإلا | الإصدار 2.5 من المكتبة |
| سكنورتاكيملا مسق - ٢٠٢٦ يئاهنلا عورشملا ريرقت | تقرير المشروع النهائي ٢٠٢٦ - قسم الميكاترونكس |

All four are fixed by the automatic mode, with nothing to configure. The same page with the digits set to Latin turns عام ٢٠٢٦ into عام 2026, and the diacritics switch removes the marks from a fully vocalized text.

A short fragment, such as a single word or a two-word line, carries no signal the tool can detect on its own, so it stays as it is until you set the order switch to Reverse.

## What it fixes

- **Shaped glyphs.** Arabic presentation forms (the standalone and joined shapes a PDF stores) are turned back into ordinary letters, including the lam-alef ligature.
- **Reversed order.** Visual-order lines are flipped back to logical order, line by line, with numbers and English words kept in their own order.
- **Digits.** Arabic-Indic and extended Arabic-Indic digits can be converted to Latin, or Latin to Arabic-Indic.
- **Cleanup.** Tatweel (the elongation character) is removed by default, and diacritics on request.

## How it works

1. If the text looks reversed, each line is flipped character by character.
2. Every left-to-right run inside the line (Latin words, digits, and the punctuation inside them) is flipped back, so nothing that reads left to right comes out backwards.
3. Presentation forms are normalized to base letters with Unicode NFKC. Reversing happens before this step, because a lam-alef ligature is a single glyph in visual order and has to move as one unit before it splits into two letters.
4. Digit conversion, tatweel and diacritic removal run last.

Detection is deliberately conservative. Presentation forms are a certain signal of PDF text. Base letters in visual order have no marker, so the tool counts how often the Arabic definite article ال sits at the start of a word against how often its mirrored form لا sits at the end; several mirrored ones means the line is backwards. When the guess is wrong, the order switch overrides it and the result updates as you type.

## Run it

Open `index.html`. That is the whole install.

With a local server, if you prefer:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Tests

```bash
node test/fix.test.js
```

50 checks covering glyph normalization, lam-alef, reversal of plain and mixed lines, numbers and Latin words surviving the flip, double reversal returning the original, digit conversion in both directions, tatweel and diacritic removal, the order-detection heuristic, and the full pipeline including idempotence.

## Limits

- It repairs text you already have. It does not extract text from a PDF; use your reader's text selection or a text extractor first, then paste here.
- Lines are handled one by one. If a paragraph's lines are also in the wrong order, the line order is left as it is.
- The detection heuristic needs a few words to work with. A short broken fragment such as a single word may need the Reverse switch by hand.
- Reversal is character based with left-to-right runs preserved. A single line that mixes both directions heavily can still need a manual touch-up.
- Arabic presentation forms are normalized with NFKC, which also normalizes other compatibility characters in the same text.

## Project structure

```
index.html            interface
assets/style.css      styling
assets/fix.js         repair core (browser and Node)
assets/app.js         interface wiring
assets/favicon.svg    icon
test/fix.test.js      tests for the core
screenshots/          interface screenshots
```

The interface is Arabic by default with an English toggle, remembered between visits. Add `?lang=en` or `?lang=ar` to the URL to force one.

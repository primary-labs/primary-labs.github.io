/* Primary Labs · Sentence Builder: the control icons.
   Drawn like the other labs' icons (DESIGN.md: no emoji on controls), in currentColor. */
(function (root) {
  'use strict';
  var SN = (root.SN = root.SN || {});

  var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">';
  var BELL = 'M12 3.5a1.5 1.5 0 0 1 1.5 1.5v.6A6 6 0 0 1 18 11.5v3.2l1.6 2.3a.6.6 0 0 1-.5 1H4.9a.6.6 0 0 1-.5-1L6 14.7v-3.2a6 6 0 0 1 4.5-5.9V5A1.5 1.5 0 0 1 12 3.5z';
  var CLAPPER = '<path d="M9.8 20a2.3 2.3 0 0 0 4.4 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
  var icons = {
    speaker: ICON + '<path d="M3.5 9h4l5-4.5v15l-5-4.5h-4z" fill="currentColor"/>' +
      '<path d="M16 8.5a5 5 0 0 1 0 7M18.6 5.8a9 9 0 0 1 0 12.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    bell: ICON + '<path d="' + BELL + '" fill="currentColor"/>' + CLAPPER + '</svg>',
    // Off: an outline bell with a slash, so it reads differently from the solid "on" bell.
    bellOff: ICON + '<path d="' + BELL + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' + CLAPPER +
      '<path d="M4 3.5l16 17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    next: ICON + '<path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    again: ICON + '<path d="M19 12a7 7 0 1 1-2.05-4.95" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M17.5 3.5v4h-4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    check: ICON + '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    // An open book, for the Stories button.
    book: ICON + '<path d="M12 6.5C10 5 7 4.6 3.5 5v13c3.5-.4 6.5.1 8.5 1.5 2-1.4 5-1.9 8.5-1.5V5C17 4.6 14 5 12 6.5zM12 6.5v13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  SN.icons = icons;
})(typeof window !== 'undefined' ? window : this);

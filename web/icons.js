const paths = {
  home: "M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z",
  learn: "M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1ZM12 6v14",
  tech: "m12 3 9 5-9 5-9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5",
  mentor:
    "m12 2 2.1 6.9L21 11l-6.9 2.1L12 20l-2.1-6.9L3 11l6.9-2.1ZM20 16v5m-2.5-2.5h5",
  user: "M12 13a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm-8 8a8 8 0 0 1 16 0",
  timer:
    "M12 8v5l3 2M9 2h6m-3 0v3m6 1 2-2M12 22a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17Z",
  notes: "M5 3h13a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H5Zm3 0v18m3-13h5m-5 4h5",
  list: "m2 6 2 2 3-4m3 3h11M2 13l2 2 3-4m3 3h11M3 20h4m3 0h11",
  music:
    "M8 18V6l12-3v13M8 18a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0Zm12-2a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0Z",
  search: "M17 17l5 5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z",
  bell: "M3 17h18l-3-4V9a6 6 0 1 0-12 0v4Zm7 3q2 3 4 0",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  right: "m9 5 7 7-7 7",
  down: "m6 9 6 6 6-6",
  clock: "M12 6v6l4 2m6-2a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z",
  flame:
    "M13 2c1 6 5 6 5 11 2-1 2-3 2-3 4 8-3 13-8 12C3 22 1 15 5 10c0 4 3 4 3 4-2-6 4-8 5-12Z",
  code: "m7 7-5 5 5 5m10-10 5 5-5 5m-3-14-4 18",
  check: "m4 12 5 5L21 5",
  cal: "M4 5h16v16H4Zm0 5h16M8 2v6m8-6v6",
  play: "m7 4 13 8-13 8Z",
  pause: "M8 4v16m8-16v16",
  reset: "M3 10a9 9 0 1 1 1 8m-1-14v6h6",
  more: "M5 12h.1m6.9 0h.1m6.9 0h.1",
  chart: "M3 3v18h18M7 16v-4m5 4V8m5 8V5",
  target: "M21 12a9 9 0 1 1-9-9m5 9a5 5 0 1 1-5-5m0 5 8-8m-1-2v4h4",
  cpu: "M6 6h12v12H6Zm3-4v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4",
  terminal: "m5 7 5 5-5 5m8 0h6",
  globe:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2q-9 10 0 20 9-10 0-20Z",
  grid: "M3 3h7v7H3Zm11 0h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z",
  book: "M5 3h14v18H6q-3-1-1-4h14M5 3v15",
  bookmark: "M6 3h12v18l-6-4-6 4Z",
  bolt: "m14 2-11 12h8l-1 8 11-13h-8Z",
  menu: "M3 6h18M3 12h18M3 18h18",
  plus: "M12 4v16M4 12h16",
  close: "m5 5 14 14m0-14L5 19",
  headphones: "M3 17v-5a9 9 0 0 1 18 0v5M3 14h4v7H3Zm14 0h4v7h-4Z",
  flag: "M5 22V3q4-3 8 0t7 0v10q-3 3-7 0t-8 0",
  layers: "m12 3 9 6-9 6-9-6Zm-9 11 9 6 9-6",
  branch:
    "M6 19V5m0 10q12 1 12-9M9 4a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm12 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
  settings: "M3 6h18M3 12h18M3 18h18M8 3v6m8 0v6m-6 0v6",
  download: "M12 2v13m-5-5 5 5 5-5M4 16v5h16v-5",
  send: "m2 3 20 9-20 9 4-9Zm4 9h16",
  ext: "M13 3h8v8m0-8L10 14M9 5H3v16h16v-6",
  folder: "M3 5h7l2 3h9v12H3Z",
  trophy: "M7 3h10v6q0 6-5 6t-5-6ZM7 5H3q0 7 5 7m9-7h4q0 7-5 7m-4 3v6m-5 0h10",
};
function icon(name, size = 18) {
  return (
    '<svg aria-hidden="true" width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    (paths[name] || paths.book) +
    '"/></svg>'
  );
}
const brand =
  '<svg aria-hidden="true" width="31" height="31" viewBox="0 0 32 32" fill="currentColor"><path d="M1 24V8l5-4 15 20-4 5L6 14v7zM13 8l4-5 10 14v-7l5-4v18l-5 4z"/></svg>';

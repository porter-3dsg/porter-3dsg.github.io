const paths: Record<string, string> = {
  globe: '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M2.5 12h19"/>',
  paper: '<path d="M13 3H5v18h14V9zM13 3v6h6M8.5 13h7M8.5 17h5"/>',
  arxiv: '<path d="m5 4 14 16M5 20 19 4M7 2l12 14M5 8l12 14"/>',
  github: '<path stroke="none" fill="currentColor" d="M12 .8a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.55l-.02-2.14c-3.2.69-3.88-1.35-3.88-1.35-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.02 1.76 2.69 1.25 3.35.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.7 0-1.25.45-2.29 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a10.9 10.9 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.58.23 2.75.12 3.04.74.8 1.18 1.84 1.18 3.09 0 4.43-2.7 5.4-5.27 5.69.42.36.79 1.06.79 2.14l-.02 3.14c0 .3.21.66.8.55A11.5 11.5 0 0 0 12 .8Z"/>',
  quote: '<path fill="currentColor" stroke="none" d="M3 19v-6c0-4.2 2-7.2 7-8.4v3.1C7.6 8.6 7 10 7 11.8h3V19zm11 0v-6c0-4.2 2-7.2 7-8.4v3.1c-2.4.9-3 2.3-3 4.1h3V19z"/>',
  book: '<path d="M12 6C9 4 5 4 2 4.5V19c3.4-.7 6.8-.6 10 1 3.2-1.6 6.6-1.7 10-1V4.5C19 4 15 4 12 6v14"/>',
  gallery: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.6"/><path d="m3 17 4-4 3 3 6-6 5 5"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M7.5 10V7a4.5 4.5 0 1 1 9 0v3M12 14v3"/>',
  reset: '<path d="M3 4v6h6M3 10a9 9 0 1 1 1.2 7"/>',
  expand: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  shrink: '<path d="M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  orbit: '<path d="M17 5a10 5.5 0 1 0 5 4.7M17 1.7V6h-4.3" transform="translate(0 2)"/><circle cx="12" cy="12" r="2"/>',
  play: '<path fill="currentColor" stroke="none" d="M6 4.4a1.5 1.5 0 0 1 2.3-1.3l12 7.6a1.5 1.5 0 0 1 0 2.6l-12 7.6A1.5 1.5 0 0 1 6 19.6Z"/>',
  video: '<circle cx="12" cy="12" r="10"/><path fill="currentColor" stroke="none" d="M9.5 7.5v9l7-4.5z"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="4"/>',
  up: '<path d="M12 20V4m-7 7 7-7 7 7"/>',
  down: '<path d="M12 4v16m7-7-7 7-7-7"/>',
  right: '<path d="M3 12h18m-7-7 7 7-7 7"/>',
  keep: '<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10"/>',
  layers: '<path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
  support: '<circle cx="5" cy="17" r="3"/><circle cx="19" cy="17" r="3"/><circle cx="12" cy="5" r="3"/><path d="M6.5 14.5 10.5 7.5M13.5 7.5 17.5 14.5M8 17h8"/>',
  switch: '<path d="M2 7h18l-4-4m6 14H4l4 4"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16a2 2 0 0 1-1-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 1"/>',
}

export function icon(name: string) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + paths[name] + '</svg>'
}

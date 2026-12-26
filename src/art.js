const paths = {
  sun: 'M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0',
  journal: 'M6 3h12a2 2 0 0 1 2 2v15H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm-2 15a2 2 0 0 1 2-2h14M9 7h6m-6 4h4',
  trends: 'M4 20v-6m6 6V9m6 11V4m5 16v-9',
  shield: 'M12 2q4 3 8 3v6q0 7-8 11-8-4-8-11V5q4 0 8-3Zm-3.5 9.5 2.5 2.5 4.5-5',
  settings:
    'M9.6 3.8 10.1 2h3.8l.5 1.8 2.2 1.3 1.9-.5 2 3.3-1.4 1.4v4.6l1.4 1.5-2 3.4-1.9-.5-2.2 1.3-.5 2.4h-3.8l-.5-2.4-2.2-1.3-1.9.5-2-3.4 1.4-1.5V9.3L3.5 7.9l2-3.3 1.9.5 2.2-1.3ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
  calendar:
    'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2Zm2-3v5m10-5v5M3 10h18m-14 4h.3m4.5 0h.3m4.5 0h.3M7 17.4h.3m4.5 0h.3',
  glass: 'M5 3h14l-2 18H7L5 3Zm1 7c5-3 7 3 12 0',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5m0-9v.4',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  close: 'M6 6l12 12M6 18 18 6',
  left: 'm15 6-6 6 6 6',
  right: 'm9 6 6 6-6 6',
  down: 'm6 9 6 6 6-6',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  drop: 'M12 2c-2.4 4.3-7.5 8.6-7.5 12.5a7.5 7.5 0 0 0 15 0C19.5 10.6 14.4 6.3 12 2ZM8 14.5q0 2.5 2.5 3.4',
  leaf: 'M6 18C-2 4 14 7 21 3c0 11-3 19-15 15ZM3 21l12-11',
  bulb: 'M9 18c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9H9Zm1 3h4m-2-4v-6m-2-2 2 2 2-2',
  check: 'm4 12 5 5L20 6',
  pause: 'M8 5v14m8-14v14',
  play: 'M7 4v16l12-8L7 4Z',
  edit: 'M4 20l5-1L21 7l-4-4L5 15l-1 5Zm10-14 4 4',
  trash: 'M3 6h18m-12 0V3h6v3M5 6l1.2 13q.2 2 2 2h7.6q1.8 0 2-2L19 6M10 10v7m4-7v7',
  phone: 'M4 3h4l2.2 5.2L7.8 11a14 14 0 0 0 5.2 5.2l2.8-2.4L21 16v4q0 2-3 1.6A19 19 0 0 1 2.4 6Q2 3 4 3Z',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2Zm6 4v3',
  external: 'M14 4h6v6m0-6-9 9m-1-8H6q-2 0-2 2v11q0 2 2 2h11q2 0 2-2v-4',
  alert: 'M10.3 4a2 2 0 0 1 3.4 0l8 14a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3l8-14ZM12 10v4m0 3v.1',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  upload: 'M12 15V3m-5 5 5-5 5 5M4 16v4h16v-4',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
}
export function icon(name, size = 21) {
  return `<svg width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${name === 'pause' ? 3 : 1.85}" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`
}

export function waterGlass(count) {
  const height = Math.min(87, 47 + count * 6)
  return `<svg class="water-art" viewBox="0 0 176 172" aria-hidden="true">
    <defs>
      <linearGradient id="glass" x2="1" y2=".1">
        <stop stop-color="#b5def2"/><stop offset=".14" stop-color="#faffff"/><stop offset=".35" stop-color="#e2f6ff"/><stop offset=".73" stop-color="#e1f4ff"/><stop offset=".91" stop-color="#a7dafb"/><stop offset="1" stop-color="#eafaff"/>
      </linearGradient>
      <linearGradient id="water" x2=".2" y2="1">
        <stop stop-color="#70d4fd"/><stop offset=".52" stop-color="#47baf2"/><stop offset="1" stop-color="#218cdb"/>
      </linearGradient>
      <clipPath id="cup"><path d="M43 32h94l-12 105c-1 13-68 13-70 0Z"/></clipPath>
    </defs>
    <ellipse cx="92" cy="151" rx="56" ry="8" fill="#b8dff6" opacity=".58"/>
    <path d="M39 29h102l-12 114c-2 15-76 15-78 0Z" fill="url(#glass)" stroke="#92c8e3" stroke-width="1.6"/>
    <ellipse cx="90" cy="29" rx="51" ry="11" fill="#eafaff" stroke="#90c8e6" stroke-width="2"/>
    <ellipse cx="90" cy="30" rx="47" ry="8" fill="#d2edfb" stroke="white" stroke-width="2"/>
    <g clip-path="url(#cup)">
      <g transform="translate(0 ${142 - height})">
        <path class="swell" fill="#90dbfb" d="M-65 0q25 -15 50 0t50 0t50 0t50 0t50 0t50 0v112h-300Z"/>
        <path class="swell front" fill="url(#water)" d="M-65 6q25 15 50 0t50 0t50 0t50 0t50 0t50 0v112h-300Z"/>
        <g fill="#e1faff"><circle class="bubble" cx="81" cy="36" r="3"/><circle class="bubble" cx="98" cy="28" r="1.6"/><circle class="bubble" cx="104" cy="42" r="3.3"/></g>
      </g>
    </g>
    <g stroke="white" stroke-linecap="round" fill="none"><path d="M53 49l8 68" stroke-width="5" opacity=".8"/><path d="M126 54l-9 76" stroke-width="3" opacity=".53"/><path d="M62 145q25 7 55 0" stroke-width="2"/></g>
    <path d="M24 37q1 10 9 11-8 1-9 11-1-10-9-11 8-1 9-11Zm126 51q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9ZM145 4q0 6 6 7-6 1-6 7-1-6-6-7 5-1 6-7Z" fill="#78bdea"/>
  </svg>`
}

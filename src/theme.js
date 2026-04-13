// frontend/src/theme.js
//  ─────────────────────────────
export const T = {
  gold:    '#B8860B',
  goldL:   '#C9A84C',
  black:   '#111111',
  gray:    '#6B6B6B',
  lgray:   '#AAAAAA',
  border:  '#E8E8E8',
  bg:      '#FFFFFF',
  bg2:     '#FAFAF8',
  cream:   '#F5F0E8',
  red:     '#C0392B',
  green:   '#27AE60',
  orange:  '#E67E22',
  cod_pending: '#8888FF',

  serif:   "'Cormorant Garamond', serif",
  sans:    "'Jost', sans-serif",
};

// inject fonts + global resets once
if (!document.getElementById('aura-global')) {
  const st = document.createElement('style');
  st.id = 'aura-global';
  st.innerHTML = `
    @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,300;1,400&family=Jost:wght@300;400;500;600&display=swap');
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: #fff; font-family: 'Jost', sans-serif; color: #111; }
    @keyframes spin      { to { transform: rotate(360deg); } }
    @keyframes fadeUp    { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
    @keyframes expandIn  { from{width:0;opacity:0} to{width:200px;opacity:1} }
    @keyframes orbitSlow { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
    @keyframes pulseG    { 0%,100%{opacity:.4} 50%{opacity:.9} }
    @keyframes shimmer   { 0%{background-position:-400px 0} 100%{background-position:400px 0} }
    a { text-decoration: none; color: inherit; }
    button { font-family: 'Jost', sans-serif; cursor: pointer; }
  `;
  document.head.appendChild(st);
}

import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link }           from 'react-router-dom';
import { useAuth }                     from '../context/AuthContext';
import { useCart }                     from '../context/CartContext';
import API                             from '../api/axios';
import { T }                           from '../theme';
import CartIcon                        from '../components/CartIcon';
import LogoutBtn                       from '../components/LogoutBtn';

export default function Landing() {
  const { user }  = useAuth();
  const navigate  = useNavigate();
  const searchRef = useRef(null);

  const [items,      setItems]      = useState([]);
  const [filtered,   setFiltered]   = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [search,     setSearch]     = useState('');
  const [category,   setCategory]   = useState('all');
  const [occasion,   setOccasion]   = useState('all');
  const [activeItem, setActiveItem] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    API.get('/api/jewellery/')
      .then(res => { setItems(res.data.items); setFiltered(res.data.items); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let r = [...items];
    if (category !== 'all') r = r.filter(i => i.category === category);
    if (occasion !== 'all') r = r.filter(i => i.occasion === occasion);
    if (search.trim()) {
      const q = search.toLowerCase();
      r = r.filter(i =>
        i.name?.toLowerCase().includes(q)     ||
        i.color?.toLowerCase().includes(q)    ||
        i.material?.toLowerCase().includes(q) ||
        i.style?.toLowerCase().includes(q)    ||
        i.occasion?.toLowerCase().includes(q)
      );
    }
    setFiltered(r);
  }, [search, category, occasion, items]);

  useEffect(() => {
    const h = e => {
      if (searchRef.current && !searchRef.current.contains(e.target))
        setSearchOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const toggleSearch = () => {
    setSearchOpen(p => {
      if (!p) setTimeout(() => searchRef.current?.querySelector('input')?.focus(), 80);
      return !p;
    });
  };

  const handleAI = () => {
    if (!user) { navigate('/login', { state: { message: 'Sign in to use AI Try-On' } }); return; }
    navigate('/ai-tryon');
  };

  const imgUrl = (item) => {
    if (!item) return null;
    if (item.image_url) return item.image_url;
    if (!item.image_path) return null;
    return `http://localhost:8000/${item.image_path.replace(/\\/g, '/')}`;
  };

  return (
    <div style={{ backgroundColor: T.bg, minHeight: '100vh', color: T.black, fontFamily: T.sans }}>

      {/* announcement bar */}
      <div style={s.annoBar}>✦ &nbsp;AI Virtual Try-On with best purchase &nbsp; ✦</div>

      {/* ── NAV ── */}
      <nav style={s.nav}>

        {/* ── LEFT: AURA logo image ── */}
        <div style={s.navLeft}>
          <div
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            style={{ cursor: 'pointer', display: 'flex', alignItems: 'center' }}
          >
            <img
              src="/aura-logo.png"
               alt="AURA"
              style={{
                height:    52,
                width:     'auto',
                objectFit: 'contain',
                // make the cream background of the logo transparent-looking
                // by mixing with page background
                mixBlendMode: 'multiply',
                opacity: 0.88,
              }}
            />
          </div>
        </div>

        {/* ── CENTER: empty — no AURA text ── */}
        <div style={s.navCenter} />

        {/* ── RIGHT: search + user actions ── */}
        <div style={s.navRight}>
          {user && <CartIcon color={T.black} />}

          <div ref={searchRef} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {searchOpen && (
              <input
                style={s.searchInput}
                autoFocus
                type="text"
                placeholder="Search..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Escape') { setSearchOpen(false); setSearch(''); }
                  if (e.key === 'Enter' && search.trim())
                    document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
                }}
              />
            )}
            <button style={s.searchBtn} onClick={toggleSearch}>
              {searchOpen
                ? <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                : <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              }
            </button>
          </div>

          <div style={{ width: 1, height: 14, background: T.border }} />

          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontFamily: T.serif, fontSize: 13, fontStyle: 'italic', color: T.gray }}>
                {user.name.split(' ')[0]}
              </span>
              <button style={s.dashBtn}
                onClick={() => navigate(user.role === 'admin' ? '/admin' : '/dashboard')}>
                {user.role === 'admin' ? 'Admin' : 'Dashboard'}
              </button>
              <LogoutBtn />
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <Link to="/login" style={{ ...s.navLink, fontSize: 12 }}
                onMouseEnter={e => e.target.style.color = T.black}
                onMouseLeave={e => e.target.style.color = T.lgray}>
                Sign In
              </Link>
              <Link to="/register" style={s.joinBtn}>Register</Link>
            </div>
          )}
        </div>
      </nav>

      {/* ── HERO ── */}
      <section style={s.hero}>
        <div style={s.heroLeft}>
          <span style={s.eyebrow}>Jewellery · Nepal</span>
          <h1 style={s.heroTitle}>
            Jewellery that<br />
            <em style={{ color: T.gold, fontStyle: 'italic' }}>speaks for you</em>
          </h1>
          <p style={s.heroSub}>Curated necklaces & earrings for you.</p>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <a href="#collection" style={s.btnBlack}>Shop Collection</a>
            

            {/* ── AI Try-On button highlighted in gold ── */}
            <button style={s.btnAI} onClick={handleAI}>✦ AI Try-On</button>
          </div>
        </div>

        {/* ── AI Circle — highlighted as main feature ── */}
        <div
          style={s.aiCircle}
          onClick={handleAI}
          onMouseEnter={e => {
            e.currentTarget.style.transform = 'scale(1.05)';
            e.currentTarget.style.boxShadow = `0 20px 80px rgba(201,168,76,0.35)`;
          }}
          onMouseLeave={e => {
            e.currentTarget.style.transform = 'scale(1)';
            e.currentTarget.style.boxShadow = `0 8px 48px rgba(201,168,76,0.18)`;
          }}
        >
          {/* outer glow ring */}
          <div style={s.glowRing} />
          {/* orbit ring */}
          <div style={s.orbitRing}><div style={s.orbitDot} /></div>
          {/* mid ring */}
          <div style={s.midRing} />
          {/* inner content */}
          <div style={s.innerCircle}>
            {/* sparkle top */}
            <span style={{ color: T.gold, fontSize: 28, animation: 'pulseG 2.5s ease infinite' }}>✦</span>
            <p style={{
              fontFamily: T.serif,
              fontSize:   20,
              fontStyle:  'italic',
              color:      T.black,
              textAlign:  'center',
              lineHeight: 1.5,
              marginBottom: 6,
            }}>
              "See it on you<br />before it's yours"
            </p>
            {/* AI Try-On highlighted badge */}
            <div style={s.aiBadge}>
              ✦ AI Try-On
            </div>
            <span style={{ fontSize: 10, letterSpacing: 3, textTransform: 'uppercase', color: T.gold, marginTop: 4 }}>
              tap to try now →
            </span>
          </div>
        </div>
      </section>

      {/* ── MID BANNER ── */}
      <div style={s.midBanner}>
        <div style={s.midBannerInner}>
          {['Free AI Styling', 'Curated Collection', 'Secure eSewa Payment', 'Handpicked Pieces'].map((t, i) => (
            <div key={i} style={s.midTag}>
              <span style={{ color: T.gold, marginRight: 8 }}>✦</span>
              <span>{t}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── COLLECTION ── */}
      <section id="collection" style={s.section}>
        <div style={s.sectionHead}>
          <span style={s.eyebrow}>Our Collection</span>
          <h2 style={s.sectionTitle}>Curated Jewellery</h2>
          <p style={s.sectionSub}>Handpicked pieces for every moment</p>
        </div>

        {/* filters */}
        <div style={s.filterWrap}>
          <div style={s.filterRow}>
            {['all', 'necklaces', 'earrings'].map(c => (
              <button key={c}
                style={category === c ? s.filterOn : s.filterOff}
                onClick={() => setCategory(c)}>
                {c === 'all' ? 'All' : c.charAt(0).toUpperCase() + c.slice(1)}
              </button>
            ))}
          </div>
          <div style={s.filterRow}>
            {['all', 'wedding', 'party', 'casual', 'festival'].map(o => (
              <button key={o}
                style={occasion === o ? s.filterOn : s.filterOff}
                onClick={() => setOccasion(o)}>
                {o === 'all' ? 'All Occasions' : o.charAt(0).toUpperCase() + o.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div style={s.metaRow}>
          <span style={{ fontSize: 11, color: T.lgray, letterSpacing: 2, textTransform: 'uppercase' }}>
            {loading ? 'Loading...' : `${filtered.length} pieces`}
          </span>
          {search && (
            <button style={{ background: 'none', border: 'none', color: T.gold, fontSize: 12, cursor: 'pointer' }}
              onClick={() => setSearch('')}>
              Clear "{search}" ✕
            </button>
          )}
        </div>

        {loading ? (
          <div style={s.grid}>
            {[...Array(8)].map((_, i) => <div key={i} style={s.skel} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px 0' }}>
            <p style={{ fontFamily: T.serif, fontSize: 22, color: T.lgray }}>No pieces found.</p>
            <button style={{ ...s.filterOff, marginTop: 20 }}
              onClick={() => { setSearch(''); setCategory('all'); setOccasion('all'); }}>
              Clear filters
            </button>
          </div>
        ) : (
          <div style={s.grid}>
            {filtered.map(item => (
              <Card
                key={item.id}
                item={item}
                imgUrl={imgUrl}
                onView={setActiveItem}
                user={user}
                navigate={navigate}
              />
            ))}
          </div>
        )}
      </section>

      {/* ── AI SECTION ── */}
      <section id="ai-section" style={s.aiSection}>
        <div style={s.aiInner}>
          <div style={{ flex: 1 }}>
            <span style={s.eyebrow}>Virtual Try-On</span>
            <h2 style={{ fontFamily: T.serif, fontSize: 48, fontWeight: 400, color: T.black, lineHeight: 1.15, margin: '16px 0 20px' }}>
              Your photo.<br /><em style={{ color: T.gold }}>Your jewellery.</em>
            </h2>
            <p style={{ fontSize: 15, color: T.gray, lineHeight: 1.9, maxWidth: 400, marginBottom: 36 }}>
              Upload your photo in an outfit — our AI finds the pieces
              made for you, and shows you wearing them.
            </p>
            <button style={s.btnAI} onClick={handleAI}>Try it now ✦</button>
            {!user && (
              <p style={{ color: T.lgray, fontSize: 11, marginTop: 14, letterSpacing: 1 }}>
                An account required · <Link to="/register" style={{ color: T.gold }}>Sign up</Link>
              </p>
            )}
          </div>
          <div style={{ position: 'relative', width: 160, height: 160, flexShrink: 0 }}>
            <div style={{
              position: 'absolute', inset: 16, borderRadius: '50%',
              background: `linear-gradient(135deg, ${T.gold}22, ${T.gold}08)`,
              border: `1px solid ${T.gold}44`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: `0 4px 24px rgba(201,168,76,0.15)`,
            }}>
              <span style={{ color: T.gold, fontSize: 28 }}>✦</span>
            </div>
            <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: `1px solid ${T.gold}33` }} />
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer style={s.footer}>
        {/* logo in footer too */}
        <img
          src="/aura-logo.png"
          alt="AURA"
          style={{
            height: 48, width: 'auto', objectFit: 'contain',
            mixBlendMode: 'multiply', opacity: 0.75,
            marginBottom: 16, display: 'block', margin: '0 auto 16px',
          }}
        />
        <p style={{ fontSize: 11, color: T.lgray, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 24 }}>
            Virtual Try-On · Nepal
        </p>
        <div style={{ width: 40, height: 1, background: T.border, margin: '0 auto 20px' }} />
        <p style={{ fontSize: 11, color: T.lgray }}>© 2026 Aura Jewellery. All rights reserved.</p>
      </footer>

      {activeItem && (
        <Modal
          item={activeItem}
          imgUrl={imgUrl}
          onClose={() => setActiveItem(null)}
          user={user}
          navigate={navigate}
        />
      )}

      <style>{`
        @keyframes spin       { to { transform: rotate(360deg); } }
        @keyframes shimmer    { 0%{background-position:-400px 0} 100%{background-position:400px 0} }
        @keyframes orbitSlow  { to { transform: rotate(360deg); } }
        @keyframes pulseG     {
          0%,100% { opacity: 1;   transform: scale(1);    }
          50%     { opacity: 0.6; transform: scale(1.15); }
        }
        @keyframes glowPulse  {
          0%,100% { box-shadow: 0 0 0 0 rgba(201,168,76,0.0);  }
          50%     { box-shadow: 0 0 40px 12px rgba(201,168,76,0.18); }
        }
      `}</style>
    </div>
  );
}

// ── Card ──────────────────────────────────────────
function Card({ item, imgUrl, onView, user, navigate }) {
  const { addToCart } = useCart();
  const [err,    setErr]    = useState(false);
  const [adding, setAdding] = useState(false);
  const [added,  setAdded]  = useState(false);
  const url = imgUrl(item);

  const handleAddToCart = async (e) => {
    e.stopPropagation();
    if (!user) { navigate('/login'); return; }
    if (item.is_sold || adding) return;
    setAdding(true);
    const result = await addToCart(item.id);
    if (result.success) {
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    } else {
      alert(result.message);
    }
    setAdding(false);
  };

  return (
    <div
      style={cs.card}
      onMouseEnter={e => e.currentTarget.style.boxShadow = '0 8px 32px rgba(0,0,0,0.1)'}
      onMouseLeave={e => e.currentTarget.style.boxShadow = 'none'}
      onClick={() => onView(item)}
    >
      <div style={cs.imgWrap}>
        {url && !err
          ? <img src={url} alt={item.name} style={cs.img}
              onMouseEnter={e => e.target.style.transform = 'scale(1.05)'}
              onMouseLeave={e => e.target.style.transform = 'scale(1)'}
              onError={() => setErr(true)} />
          : <div style={cs.fall}>✦</div>
        }
        <div style={item.is_sold ? cs.badgeSold : cs.badgeAvail}>
          {item.is_sold ? 'Out of Stock' : 'Available'}
        </div>
      </div>
      <div style={cs.info}>
        <p style={cs.cat}>{item.category} · {item.style}</p>
        <h3 style={cs.name}>{item.name}</h3>
        <div style={cs.bottom}>
          <span style={cs.price}>Rs. {item.price?.toLocaleString()}</span>
          {item.is_sold ? (
            <span style={cs.soldBtn}>Sold Out</span>
          ) : (
            <button
              style={{
                ...cs.cartBtn,
                background: added ? '#52A882' : 'transparent',
                color:      added ? '#fff'    : T.gray,
                border:     added ? '1px solid #52A882' : `1px solid ${T.border}`,
              }}
              disabled={adding}
              onClick={handleAddToCart}
              title={user ? 'Add to Cart' : 'Sign in to add to cart'}
            >
              {added ? '✓' : adding ? '...' : (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="1.8">
                  <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <path d="M16 10a4 4 0 01-8 0" />
                </svg>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Modal ─────────────────────────────────────────
function Modal({ item, imgUrl, onClose, user, navigate }) {
  const { addToCart } = useCart();
  const [err,    setErr]    = useState(false);
  const [adding, setAdding] = useState(false);
  const [added,  setAdded]  = useState(false);
  const url = imgUrl(item);

  const handleAddToCart = async () => {
    if (!user) { onClose(); navigate('/login'); return; }
    if (item.is_sold || adding) return;
    setAdding(true);
    const result = await addToCart(item.id);
    if (result.success) {
      setAdded(true);
      setTimeout(() => setAdded(false), 2500);
    } else {
      alert(result.message);
    }
    setAdding(false);
  };

  return (
    <div style={ms.overlay} onClick={onClose}>
      <div style={ms.modal} onClick={e => e.stopPropagation()}>
        <button style={ms.close} onClick={onClose}>✕</button>
        <div style={ms.grid}>
          <div style={ms.imgBox}>
            {url && !err
              ? <img src={url} alt={item.name} style={ms.img} onError={() => setErr(true)} />
              : <div style={{ color: T.goldL, fontSize: 56, opacity: .2, display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%' }}>✦</div>
            }
          </div>
          <div style={ms.details}>
            <p style={{ fontSize: 9, letterSpacing: 3, color: T.lgray, textTransform: 'uppercase', marginBottom: 10 }}>
              {item.category} · {item.style}
            </p>
            <h2 style={{ fontFamily: T.serif, fontSize: 26, color: T.black, lineHeight: 1.3, marginBottom: 20 }}>
              {item.name}
            </h2>
            <div style={{ height: 1, background: T.border, marginBottom: 24 }} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 20px', marginBottom: 24 }}>
              {[['Material', item.material], ['Color', item.color], ['Occasion', item.occasion],
                ['Weight', item.weight_type], ['Type', item.type], ['Style', item.style]]
                .filter(([, v]) => v).map(([l, v]) => (
                  <div key={l} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <span style={{ fontSize: 9, letterSpacing: 2, color: T.lgray, textTransform: 'uppercase' }}>{l}</span>
                    <span style={{ fontSize: 13, color: T.gray, textTransform: 'capitalize' }}>{v}</span>
                  </div>
                ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 0', borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}`, marginBottom: 24 }}>
              <span style={{ fontFamily: T.serif, fontSize: 28, color: T.black }}>
                Rs. {item.price?.toLocaleString()}
              </span>
              <span style={{ fontSize: 11, letterSpacing: 1, color: item.is_sold ? T.lgray : T.green }}>
                {item.is_sold ? '● Out of Stock' : '● Available'}
              </span>
            </div>
            {!item.is_sold && (
              <button
                style={{
                  ...ms.cartBtn,
                  background: added ? '#52A882' : T.black,
                  opacity: adding ? 0.6 : 1,
                }}
                disabled={adding}
                onClick={handleAddToCart}
              >
                {added ? '✓ Added to Cart'
                  : adding ? 'Adding...'
                  : user ? '+ Add to Cart' : '🔒 Sign In to Add'}
              </button>
            )}
            {!user && (
              <p style={{ textAlign: 'center', fontSize: 11, color: T.lgray, marginTop: 12 }}>
                <Link to="/register" style={{ color: T.gold }}>Create an account</Link> to purchase
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Styles ────────────────────────────────────────
const s = {
  annoBar:     { background: T.black, color: T.cream, textAlign: 'center', padding: '10px', fontSize: 11, letterSpacing: 3, textTransform: 'uppercase' },

  // ✅ nav: 3 column — logo left, empty center, actions right
  nav:         { display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', padding: '12px 48px', borderBottom: `1px solid ${T.border}`, position: 'sticky', top: 0, background: 'rgba(255,255,255,0.97)', backdropFilter: 'blur(12px)', zIndex: 100 },
  navLeft:     { display: 'flex', alignItems: 'center' },
  navCenter:   { display: 'flex', justifyContent: 'center' },
  navRight:    { display: 'flex', alignItems: 'center', gap: 14, justifyContent: 'flex-end' },

  navLink:     { color: T.lgray, fontSize: 12, letterSpacing: 2, textTransform: 'uppercase', textDecoration: 'none', transition: 'color .2s', background: 'none', border: 'none', cursor: 'pointer' },
  searchInput: { background: 'transparent', border: 'none', borderBottom: `1px solid ${T.black}`, color: T.black, fontSize: 13, padding: '4px 8px', outline: 'none', fontFamily: T.serif, width: 180 },
  searchBtn:   { background: 'transparent', border: 'none', color: T.gray, cursor: 'pointer', display: 'flex', alignItems: 'center', padding: 2 },
  dashBtn:     { background: 'transparent', border: `1px solid ${T.black}`, color: T.black, padding: '6px 16px', fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', cursor: 'pointer' },
  joinBtn:     { background: T.black, color: '#fff', fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', textDecoration: 'none', padding: '8px 18px', fontWeight: 500, display: 'inline-block' },

  hero:        { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '100px 80px 80px', gap: 60, minHeight: '86vh' },
  heroLeft:    { flex: 1, maxWidth: 520 },
  eyebrow:     { fontSize: 10, letterSpacing: 4, textTransform: 'uppercase', color: T.lgray, marginBottom: 24, display: 'block' },
  heroTitle:   { fontFamily: T.serif, fontSize: 72, fontWeight: 400, lineHeight: 1.05, marginBottom: 24, color: T.black },
  heroSub:     { fontSize: 15, color: T.gray, lineHeight: 1.85, marginBottom: 44, maxWidth: 400 },
  btnBlack:    { background: T.black, color: '#fff', border: 'none', padding: '14px 32px', fontSize: 11, letterSpacing: 3, textTransform: 'uppercase', cursor: 'pointer', textDecoration: 'none', display: 'inline-block', fontWeight: 500 },

  // ✅ AI button — gold highlighted, replaces plain outline
  btnAI: {
    background:   `linear-gradient(135deg, ${T.gold}, #E8C96E)`,
    color:        T.black,
    border:       'none',
    padding:      '14px 32px',
    fontSize:     11,
    letterSpacing: 3,
    textTransform: 'uppercase',
    cursor:       'pointer',
    fontWeight:   700,
    boxShadow:    `0 4px 20px rgba(201,168,76,0.35)`,
    transition:   'all 0.2s ease',
  },

  // ✅ AI Circle — now has gold glow and stands out as hero feature
  aiCircle: {
    position:     'relative',
    width:        340,
    height:       340,
    flexShrink:   0,
    cursor:       'pointer',
    transition:   'transform .4s ease, box-shadow .4s ease',
    borderRadius: '50%',
    boxShadow:    `0 8px 48px rgba(201,168,76,0.18)`,
    animation:    'glowPulse 3s ease infinite',
  },

  // ✅ new outer glow ring
  glowRing: {
    position:     'absolute',
    inset:        -24,
    borderRadius: '50%',
    border:       `1px solid rgba(201,168,76,0.25)`,
    animation:    'orbitSlow 30s linear infinite',
  },

  orbitRing:   { position: 'absolute', inset: -12, borderRadius: '50%', border: `1px solid rgba(184,134,11,0.20)`, animation: 'orbitSlow 18s linear infinite' },
  orbitDot:    { position: 'absolute', top: 0, left: '50%', transform: 'translate(-50%,-50%)', width: 6, height: 6, borderRadius: '50%', background: T.gold, opacity: .7 },
  midRing:     { position: 'absolute', inset: 0, borderRadius: '50%', border: `1px solid rgba(201,168,76,0.30)` },

  // ✅ inner circle — gold gradient background instead of plain bg2
  innerCircle: {
    position:        'absolute',
    inset:           16,
    borderRadius:    '50%',
    background:      `linear-gradient(145deg, #FFFDF5, ${T.bg2})`,
    border:          `1.5px solid ${T.gold}55`,
    display:         'flex',
    flexDirection:   'column',
    alignItems:      'center',
    justifyContent:  'center',
    gap:             10,
    padding:         28,
    boxShadow:       `inset 0 2px 16px rgba(201,168,76,0.10), 0 8px 48px rgba(0,0,0,0.06)`,
  },

  // ✅ AI badge inside circle — replaces plain "Try it on →"
  aiBadge: {
    background:   `linear-gradient(135deg, ${T.gold}, #E8C96E)`,
    color:        T.black,
    fontSize:     10,
    letterSpacing: 2,
    fontWeight:   700,
    textTransform: 'uppercase',
    padding:      '6px 16px',
    borderRadius: 2,
    boxShadow:    `0 2px 12px rgba(201,168,76,0.35)`,
  },

  midBanner:      { borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}`, background: T.bg2, padding: '20px 80px' },
  midBannerInner: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', maxWidth: 900, margin: '0 auto' },
  midTag:         { display: 'flex', alignItems: 'center', fontSize: 12, letterSpacing: 2, textTransform: 'uppercase', color: T.gray },

  section:     { padding: '80px 80px 100px' },
  sectionHead: { textAlign: 'center', marginBottom: 52 },
  sectionTitle:{ fontFamily: T.serif, fontSize: 42, fontWeight: 400, color: T.black, marginBottom: 10 },
  sectionSub:  { fontSize: 13, color: T.lgray, letterSpacing: 2, textTransform: 'uppercase' },

  filterWrap:  { display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 44, alignItems: 'center' },
  filterRow:   { display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' },
  filterOn:    { background: T.black, border: `1px solid ${T.black}`, color: '#fff', padding: '7px 20px', fontSize: 11, letterSpacing: 1, textTransform: 'uppercase', cursor: 'pointer' },
  filterOff:   { background: 'transparent', border: `1px solid ${T.border}`, color: T.gray, padding: '7px 20px', fontSize: 11, letterSpacing: 1, textTransform: 'uppercase', cursor: 'pointer' },

  metaRow:     { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 },
  grid:        { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: 24 },
  skel:        { height: 380, background: `linear-gradient(90deg,${T.bg2} 25%,#efefef 50%,${T.bg2} 75%)`, backgroundSize: '400px 100%', animation: 'shimmer 1.5s infinite' },

  aiSection:   { padding: '100px 80px', background: T.bg2, borderTop: `1px solid ${T.border}` },
  aiInner:     { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 60, maxWidth: 860, margin: '0 auto' },
  footer:      { borderTop: `1px solid ${T.border}`, padding: '60px 80px', textAlign: 'center', background: T.bg },
};

const cs = {
  card:      { background: T.bg, border: `1px solid ${T.border}`, overflow: 'hidden', cursor: 'pointer', transition: 'box-shadow .3s ease', display: 'flex', flexDirection: 'column' },
  imgWrap:   { height: 260, background: T.bg2, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative' },
  img:       { width: '100%', height: '100%', objectFit: 'contain', padding: 16, transition: 'transform .5s ease' },
  fall:      { color: T.goldL, fontSize: 40, opacity: .2, display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%' },
  badgeAvail:{ position: 'absolute', top: 10, left: 10, background: 'rgba(39,174,96,0.1)', border: '1px solid rgba(39,174,96,0.3)', color: T.green, fontSize: 9, letterSpacing: 2, padding: '3px 8px', textTransform: 'uppercase' },
  badgeSold: { position: 'absolute', top: 10, left: 10, background: 'rgba(0,0,0,0.06)', border: `1px solid ${T.border}`, color: T.lgray, fontSize: 9, letterSpacing: 2, padding: '3px 8px', textTransform: 'uppercase' },
  info:      { padding: '16px 18px 20px', flex: 1, display: 'flex', flexDirection: 'column', gap: 5 },
  cat:       { fontSize: 9, letterSpacing: 2, color: T.lgray, textTransform: 'uppercase' },
  name:      { fontFamily: T.serif, fontSize: 16, color: T.black, lineHeight: 1.4, marginTop: 4 },
  bottom:    { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto', paddingTop: 14, borderTop: `1px solid ${T.border}` },
  price:     { fontFamily: T.serif, fontSize: 16, color: T.black },
  cartBtn:   { padding: '7px 10px', cursor: 'pointer', transition: 'all .2s', borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: 36, fontSize: 11 },
  soldBtn:   { background: 'transparent', border: `1px solid ${T.border}`, color: T.lgray, padding: '6px 14px', fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', cursor: 'not-allowed' },
};

const ms = {
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 },
  modal:   { background: T.bg, maxWidth: 820, width: '100%', position: 'relative', maxHeight: '92vh', overflow: 'auto' },
  close:   { position: 'absolute', top: 16, right: 16, background: 'transparent', border: `1px solid ${T.border}`, color: T.gray, width: 30, height: 30, cursor: 'pointer', fontSize: 13, zIndex: 1 },
  grid:    { display: 'grid', gridTemplateColumns: '1fr 1fr' },
  imgBox:  { height: 460, background: T.bg2, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  img:     { width: '100%', height: '100%', objectFit: 'contain', padding: 24 },
  details: { padding: '40px 32px', display: 'flex', flexDirection: 'column' },
  cartBtn: { background: T.black, color: '#fff', border: 'none', padding: '14px', fontSize: 11, letterSpacing: 3, textTransform: 'uppercase', cursor: 'pointer', width: '100%', transition: 'background .2s' },
};
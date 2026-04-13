import { useState, useRef, useCallback } from 'react';
import { useNavigate }       from 'react-router-dom';
import { useAuth }           from '../context/AuthContext';
import { useCart }           from '../context/CartContext';
import API                   from '../api/axios';

import CartIcon  from '../components/CartIcon';
import LogoutBtn from '../components/LogoutBtn';

const GOLD  = '#C9A84C';
const DARK  = '#0A0A0A';
const WHITE = '#FFFFFF';
const GRAY  = '#888888';
const LGRAY = '#CCCCCC';
const BORDER= '#E5E5E5';
const BG    = '#FAFAFA';

// ── Zoom Lens Component ───────────────────────────
function ZoomLens({ imageUrl }) {
  const containerRef = useRef(null);
  const imgRef       = useRef(null);
  const [zoom,    setZoom]    = useState(false);
  const [lensPos, setLensPos] = useState({ x: 0, y: 0 });
  const [bgPos,   setBgPos]   = useState({ x: 0, y: 0 });
  const [bgSize,  setBgSize]  = useState({ w: 0, h: 0 });

  const LENS_SIZE  = 180;   // diameter of magnifier circle in px
  const ZOOM_LEVEL = 2.2;   // 2.2× magnification

  const handleMouseMove = useCallback((e) => {
    const container = containerRef.current;
    const imgEl     = imgRef.current;
    if (!container || !imgEl) return;

    const containerRect = container.getBoundingClientRect();
    const imgRect       = imgEl.getBoundingClientRect();

    // cursor position relative to the actual rendered image element
    const mouseX = e.clientX - imgRect.left;
    const mouseY = e.clientY - imgRect.top;

    const imgW = imgRect.width;
    const imgH = imgRect.height;

    // only zoom in the top 60% of the image (face + neck + earrings zone)
    const zoneH = imgH * 0.60;

    if (mouseX < 0 || mouseX > imgW || mouseY < 0 || mouseY > zoneH) {
      setZoom(false);
      return;
    }

    setZoom(true);

    // ── lens position relative to the container div ──
    // offset by the gap between container top and image top
    const imgOffsetY = imgRect.top - containerRect.top;
    const imgOffsetX = imgRect.left - containerRect.left;

    // clamp lens so it stays inside the image bounds
    const lensX = Math.min(
      Math.max(mouseX - LENS_SIZE / 2, 0),
      imgW - LENS_SIZE
    );
    const lensY = Math.min(
      Math.max(mouseY - LENS_SIZE / 2, 0),
      zoneH - LENS_SIZE
    );

    setLensPos({
      x: lensX + imgOffsetX,
      y: lensY + imgOffsetY,
    });

    // ── background size of zoomed image inside lens ──
    const zoomed_w = imgW * ZOOM_LEVEL;
    const zoomed_h = imgH * ZOOM_LEVEL;
    setBgSize({ w: zoomed_w, h: zoomed_h });

    // ── background position so cursor area is centered ──
    // We want: the point under the cursor to appear at center of lens
    // bgX = LENS_SIZE/2 - mouseX * ZOOM_LEVEL
    // bgY = LENS_SIZE/2 - mouseY * ZOOM_LEVEL
    const bgX = LENS_SIZE / 2 - mouseX * ZOOM_LEVEL;
    const bgY = LENS_SIZE / 2 - mouseY * ZOOM_LEVEL;
    setBgPos({ x: bgX, y: bgY });

  }, []);

  const handleMouseLeave = useCallback(() => {
    setZoom(false);
  }, []);

  return (
    <div
      ref={containerRef}
      style={{ position: 'relative' }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* ── The result image ── */}
      <img
        ref={imgRef}
        src={imageUrl}
        alt="AI Styled"
        style={{
          width:      '100%',
          objectFit:  'contain',
          maxHeight:  520,
          display:    'block',
          cursor:     zoom ? 'none' : 'default',
        }}
        onError={e => { e.target.style.display = 'none'; }}
      />

      {/* ── Subtle dashed gold border marking the zoom zone ── */}
      <div
        style={{
          position:      'absolute',
          top:           0,
          left:          0,
          right:         0,
          height:        '60%',
          border:        `1px dashed ${GOLD}40`,
          pointerEvents: 'none',
        }}
      />

      {/* ── Zoom hint text inside the zone ── */}
      {!zoom && (
        <div style={{
          position:      'absolute',
          top:           8,
          right:         8,
          background:    'rgba(201,168,76,0.12)',
          border:        `1px solid ${GOLD}44`,
          color:         GOLD,
          fontSize:      9,
          letterSpacing: 1.5,
          padding:       '3px 9px',
          pointerEvents: 'none',
          textTransform: 'uppercase',
        }}>
          🔍 Hover to zoom
        </div>
      )}

      {/* ── The magnifier lens circle ── */}
      {zoom && (
        <div
          style={{
            position:           'absolute',
            top:                lensPos.y,
            left:               lensPos.x,
            width:              LENS_SIZE,
            height:             LENS_SIZE,
            borderRadius:       '50%',
            border:             `2.5px solid ${GOLD}`,
            boxShadow:          `0 6px 32px rgba(0,0,0,0.30), 0 0 0 1px rgba(255,255,255,0.4)`,
            pointerEvents:      'none',
            zIndex:             20,
            overflow:           'hidden',
            // zoomed image as background of the lens
            backgroundImage:    `url(${imageUrl})`,
            backgroundRepeat:   'no-repeat',
            backgroundSize:     `${bgSize.w}px ${bgSize.h}px`,
            backgroundPosition: `${bgPos.x}px ${bgPos.y}px`,
          }}
        />
      )}
    </div>
  );
}

export default function AITryOn() {
  const { user }  = useAuth();
  const navigate  = useNavigate();
  const fileRef   = useRef(null);

  const [file,     setFile]     = useState(null);
  const [preview,  setPreview]  = useState(null);
  const [loading,  setLoading]  = useState(false);
  const [result,   setResult]   = useState(null);
  const [error,    setError]    = useState('');
  const [paying,   setPaying]   = useState(false);
  const [tryingOn, setTryingOn] = useState(false);
  const [tryOnItem,setTryOnItem]= useState(null);
  const [currentNecklace, setCurrentNecklace] = useState(null);
  const [currentEarring,  setCurrentEarring]  = useState(null);

  const handleFile = (f) => {
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setResult(null);
    setError('');
    setCurrentNecklace(null);
    setCurrentEarring(null);
  };

  const handleSubmit = async () => {
    if (!file) { setError('Please select a photo first.'); return; }
    setLoading(true);
    setError('');
    setResult(null);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await API.post('/api/ai/recommend', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 180000,
      });
      setResult(res.data);
      setCurrentNecklace(res.data.recommended?.necklace || null);
      setCurrentEarring(res.data.recommended?.earring   || null);
    } catch (err) {
      setError(err.response?.data?.detail || 'AI analysis failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleTryOn = async (item) => {
    if (!file || tryingOn) return;
    setTryingOn(true);
    setTryOnItem(item.id);
    const category   = (item.category || '').toLowerCase();
    const isNecklace = category.includes('necklace');
    const necklaceId = isNecklace ? item.id : (currentNecklace?.id || null);
    const earringId  = isNecklace ? (currentEarring?.id || null) : item.id;
    try {
      const fd = new FormData();
      fd.append('file', file);
      if (necklaceId) fd.append('necklace_id', String(necklaceId));
      if (earringId)  fd.append('earring_id',  String(earringId));
      const res = await API.post('/api/ai/tryon-single', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000,
      });
      setResult(prev => ({ ...prev, result_image_url: res.data.result_image_url }));
      if (isNecklace) setCurrentNecklace(item);
      else            setCurrentEarring(item);
    } catch (err) {
      alert(err.response?.data?.detail || 'Try-on failed. Please try again.');
    } finally {
      setTryingOn(false);
      setTryOnItem(null);
    }
  };

  const handleBuy = async (item) => {
    if (paying) return;
    setPaying(true);
    try {
      const { data: ord } = await API.post('/api/orders/create', { jewellery_id: item.id });
      const { data: p }   = await API.get(`/api/payment/initiate/${ord.order_id}`);
      const form = document.createElement('form');
      form.method = 'POST';
      form.action = p.payment_url;
      form.style.display = 'none';
      Object.entries({
        amount: p.amount, tax_amount: p.tax_amount, total_amount: p.total_amount,
        transaction_uuid: p.transaction_uuid, product_code: p.product_code,
        product_service_charge: p.product_service_charge,
        product_delivery_charge: p.product_delivery_charge,
        success_url: p.success_url, failure_url: p.failure_url,
        signed_field_names: p.signed_field_names, signature: p.signature,
      }).forEach(([k, v]) => {
        const inp = document.createElement('input');
        inp.type = 'hidden'; inp.name = k; inp.value = v;
        form.appendChild(inp);
      });
      document.body.appendChild(form);
      form.submit();
    } catch (err) {
      setPaying(false);
      alert(err.response?.data?.detail || 'Could not initiate payment.');
    }
  };

  return (
    <div style={{ backgroundColor: WHITE, minHeight: '100vh', color: DARK, fontFamily: 'Inter, sans-serif' }}>

      <div style={{ background: DARK, color: WHITE, textAlign: 'center', padding: '10px', fontSize: 11, letterSpacing: 3, textTransform: 'uppercase' }}>
        ✦ &nbsp; Upload your photo · Get AI-styled jewellery recommendations &nbsp; ✦
      </div>

      <nav style={s.nav}>
        <div style={{ cursor: 'pointer' }} onClick={() => navigate('/')}>
          <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 22, fontWeight: 600, letterSpacing: 8, color: DARK }}>AURA</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 13, fontStyle: 'italic', color: GRAY }}>
            {user?.name?.split(' ')[0]}
          </span>
          <button style={s.navBtn} onClick={() => navigate('/')}>Collection</button>
          <button style={s.navBtn} onClick={() => navigate('/dashboard')}>Dashboard</button>
          <CartIcon color={DARK} />
          <LogoutBtn />
        </div>
      </nav>

      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '60px 48px' }}>

        <div style={{ textAlign: 'center', marginBottom: 60 }}>
          <span style={{ fontSize: 10, letterSpacing: 4, textTransform: 'uppercase', color: LGRAY, display: 'block', marginBottom: 20 }}>
            AI Technology
          </span>
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 52, fontWeight: 400, color: DARK, marginBottom: 16 }}>
            Virtual Try-On
          </h1>
          <p style={{ fontSize: 15, color: GRAY, lineHeight: 1.8, maxWidth: 500, margin: '0 auto' }}>
            Upload your photo and our AI will recommend the best jewellery for you.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48, marginBottom: 80 }}>

          {/* LEFT — Upload */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 24, fontWeight: 400, color: DARK }}>
              Your Photo
            </h2>
            <div
              style={{ ...s.dropZone, borderColor: preview ? GOLD : BORDER }}
              onClick={() => fileRef.current.click()}
              onDrop={e => { e.preventDefault(); handleFile(e.dataTransfer.files[0]); }}
              onDragOver={e => e.preventDefault()}
            >
              {preview ? (
                <img src={preview} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'contain', maxHeight: 420, padding: 8 }} />
              ) : (
                <div style={{ textAlign: 'center', padding: 40 }}>
                  <span style={{ color: GOLD, fontSize: 36, opacity: 0.4, display: 'block', marginBottom: 16 }}>✦</span>
                  <p style={{ color: GRAY, fontSize: 15, marginBottom: 8 }}>Click or drag & drop your photo here</p>
                  <p style={{ color: LGRAY, fontSize: 12, letterSpacing: 1 }}>Full body photo works best · JPG, PNG</p>
                </div>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handleFile(e.target.files[0])} />
            {preview && (
              <button style={s.changeBtn} onClick={() => fileRef.current.click()}>Change Photo</button>
            )}
            {error && (
              <div style={{ background: '#E052520A', border: '1px solid #E0525244', color: '#E05252', padding: '10px 14px', fontSize: 13 }}>
                ⚠ {error}
              </div>
            )}
            <button
              style={!file || loading ? s.analyzeOff : s.analyzeOn}
              onClick={handleSubmit}
              disabled={loading || !file}
            >
              {loading ? 'Finding your perfect jewellery...' : '✦ Analyse & Recommend'}
            </button>
          </div>

          {/* RIGHT — Result */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 24, fontWeight: 400, color: DARK }}>
              Result
            </h2>

            <div style={s.resultBox}>
              {!result && !loading && (
                <div style={{ textAlign: 'center', padding: 60 }}>
                  <span style={{ fontSize: 40, color: GOLD, opacity: 0.15, display: 'block', marginBottom: 16 }}>✦</span>
                  <p style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, color: LGRAY }}>
                    Your styled photo will appear here
                  </p>
                  <p style={{ fontSize: 12, color: LGRAY, marginTop: 8 }}>Upload a photo and click Analyse</p>
                </div>
              )}

              {loading && (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 60, gap: 20 }}>
                  <div style={{ width: 36, height: 36, border: `2px solid ${BORDER}`, borderTop: `2px solid ${GOLD}`, borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                  <p style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, color: DARK }}>Processing your image...</p>
                  <p style={{ fontSize: 12, color: LGRAY, letterSpacing: 1 }}>This may take 30–60 seconds</p>
                </div>
              )}

              {result && (
                <div style={{ position: 'relative' }}>

                  {/* trying on spinner */}
                  {tryingOn && (
                    <div style={{ position: 'absolute', inset: 0, background: 'rgba(255,255,255,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 30, flexDirection: 'column', gap: 12 }}>
                      <div style={{ width: 32, height: 32, border: `2px solid ${BORDER}`, borderTop: `2px solid ${GOLD}`, borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                      <p style={{ fontSize: 13, color: GRAY }}>Trying on...</p>
                    </div>
                  )}

                  {/* AI Styled badge */}
                  <div style={{ position: 'absolute', top: 12, left: 12, background: 'rgba(255,255,255,0.92)', border: `1px solid ${BORDER}`, color: GOLD, fontSize: 10, letterSpacing: 2, padding: '4px 12px', zIndex: 25, pointerEvents: 'none' }}>
                    ✦ AI Styled
                  </div>

                  {/* ✅ ZoomLens replaces plain img */}
                  <ZoomLens imageUrl={result.result_image_url} />

                </div>
              )}
            </div>
          </div>
        </div>

        {/* RECOMMENDATIONS */}
        {result && (
          <div style={{ borderTop: `1px solid ${BORDER}`, paddingTop: 60 }}>
            <div style={{ textAlign: 'center', marginBottom: 48 }}>
              <span style={{ fontSize: 10, letterSpacing: 4, textTransform: 'uppercase', color: LGRAY, display: 'block', marginBottom: 16 }}>
                Curated For You
              </span>
              <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 36, fontWeight: 400, color: DARK }}>
                Your Jewellery Match
              </h2>
            </div>

            {(result.recommended?.necklace || result.recommended?.earring) && (
              <>
                <h3 style={s.catTitle}>Best Match</h3>
                <div style={s.recsGrid}>
                  {result.recommended.necklace && (
                    <FullCard item={result.recommended.necklace} label="Best Necklace" onTryOn={handleTryOn} tryingOn={tryingOn} tryOnItem={tryOnItem} highlight />
                  )}
                  {result.recommended.earring && (
                    <FullCard item={result.recommended.earring} label="Best Earring" onTryOn={handleTryOn} tryingOn={tryingOn} tryOnItem={tryOnItem} highlight />
                  )}
                </div>
              </>
            )}

            {result.recommended?.similar_necklaces?.length > 0 && (
              <>
                <h3 style={{ ...s.catTitle, marginTop: 48 }}>You Might Also Like — Necklaces</h3>
                <div style={s.recsGrid}>
                  {result.recommended.similar_necklaces.map(item => (
                    <CompactCard key={item.id} item={item} onTryOn={handleTryOn} tryingOn={tryingOn} tryOnItem={tryOnItem} />
                  ))}
                </div>
              </>
            )}

            {result.recommended?.similar_earrings?.length > 0 && (
              <>
                <h3 style={{ ...s.catTitle, marginTop: 48 }}>You Might Also Like — Earrings</h3>
                <div style={s.recsGrid}>
                  {result.recommended.similar_earrings.map(item => (
                    <CompactCard key={item.id} item={item} onTryOn={handleTryOn} tryingOn={tryingOn} tryOnItem={tryOnItem} />
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <footer style={{ borderTop: `1px solid ${BORDER}`, padding: '40px 80px', textAlign: 'center', marginTop: 60 }}>
        <p style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, letterSpacing: 8, color: DARK, marginBottom: 8 }}>AURA</p>
        <p style={{ fontSize: 11, color: LGRAY }}>© 2026 Aura Jewellery. All rights reserved.</p>
      </footer>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ── Full Card ─────────────────────────────────────
function FullCard({ item, label, onTryOn, tryingOn, tryOnItem, highlight = false }) {
  const { addToCart } = useCart();
  const { user }      = useAuth();
  const navigate      = useNavigate();
  const [err,    setErr]    = useState(false);
  const [adding, setAdding] = useState(false);
  const [added,  setAdded]  = useState(false);
  const isThis = tryOnItem === item.id;

  const handleAddToCart = async (e) => {
    e.stopPropagation();
    if (!user) { navigate('/login'); return; }
    if (item.is_sold || adding) return;
    setAdding(true);
    const res = await addToCart(item.id);
    if (res.success) { setAdded(true); setTimeout(() => setAdded(false), 2000); }
    else alert(res.message);
    setAdding(false);
  };

  return (
    <div style={{ ...rc.card, ...(highlight ? rc.hi : {}) }}>
      {label && <div style={rc.label}>{label}</div>}
      <div style={rc.imgBox}>
        {item.image_url && !err
          ? <img src={item.image_url} alt={item.name} style={rc.img} onError={() => setErr(true)} />
          : <span style={{ color: GOLD, fontSize: 32, opacity: 0.2 }}>✦</span>
        }
      </div>
      <div style={rc.info}>
        <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 15, color: DARK, lineHeight: 1.4, marginBottom: 6 }}>{item.name}</h3>
        {item.material && <span style={{ ...rc.tag, marginBottom: 10, display: 'inline-block' }}>{item.material}</span>}
        <p style={{ fontSize: 10, color: item.is_sold ? '#E05252' : '#52A882', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10 }}>
          {item.is_sold ? '● Out of Stock' : '● Available'}
        </p>
        <div style={rc.bottom}>
          <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, color: DARK }}>
            Rs. {Number(item.price || 0).toLocaleString()}
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            {!item.is_sold && (
              <button style={{ ...rc.tryBtn, opacity: tryingOn ? 0.5 : 1 }} disabled={tryingOn} onClick={() => onTryOn(item)}>
                {isThis ? '...' : 'Try On'}
              </button>
            )}
            {item.is_sold ? (
              <span style={rc.soldTag}>Out of Stock</span>
            ) : (
              <button
                style={{ ...rc.cartBtn, background: added ? '#52A882' : 'transparent', color: added ? '#fff' : GRAY, border: added ? '1px solid #52A882' : `1px solid ${BORDER}` }}
                disabled={adding}
                onClick={handleAddToCart}
              >
                {added ? '✓' : adding ? '...' : (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/>
                    <line x1="3" y1="6" x2="21" y2="6"/>
                    <path d="M16 10a4 4 0 01-8 0"/>
                  </svg>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Compact Card ──────────────────────────────────
function CompactCard({ item, onTryOn, tryingOn, tryOnItem }) {
  const { addToCart } = useCart();
  const { user }      = useAuth();
  const navigate      = useNavigate();
  const [err,    setErr]    = useState(false);
  const [adding, setAdding] = useState(false);
  const [added,  setAdded]  = useState(false);
  const isThis = tryOnItem === item.id;

  const handleAddToCart = async (e) => {
    e.stopPropagation();
    if (!user) { navigate('/login'); return; }
    if (item.is_sold || adding) return;
    setAdding(true);
    const res = await addToCart(item.id);
    if (res.success) { setAdded(true); setTimeout(() => setAdded(false), 2000); }
    else alert(res.message);
    setAdding(false);
  };

  return (
    <div style={rc.card}>
      <div style={rc.imgBox}>
        {item.image_url && !err
          ? <img src={item.image_url} alt={item.name} style={rc.img} onError={() => setErr(true)} />
          : <span style={{ color: GOLD, fontSize: 32, opacity: 0.2 }}>✦</span>
        }
      </div>
      <div style={rc.info}>
        <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 15, color: DARK, lineHeight: 1.4, marginBottom: 6 }}>{item.name}</h3>
        {item.material && <span style={{ ...rc.tag, marginBottom: 10, display: 'inline-block' }}>{item.material}</span>}
        <p style={{ fontSize: 10, color: item.is_sold ? '#E05252' : '#52A882', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10 }}>
          {item.is_sold ? '● Out of Stock' : '● Available'}
        </p>
        <div style={rc.bottom}>
          <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, color: DARK }}>
            Rs. {Number(item.price || 0).toLocaleString()}
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            {!item.is_sold && (
              <button style={{ ...rc.tryBtn, opacity: tryingOn ? 0.5 : 1 }} disabled={tryingOn} onClick={() => onTryOn(item)}>
                {isThis ? '...' : 'Try On'}
              </button>
            )}
            {item.is_sold ? (
              <span style={rc.soldTag}>Out of Stock</span>
            ) : (
              <button
                style={{ ...rc.cartBtn, background: added ? '#52A882' : 'transparent', color: added ? '#fff' : GRAY, border: added ? '1px solid #52A882' : `1px solid ${BORDER}` }}
                disabled={adding}
                onClick={handleAddToCart}
              >
                {added ? '✓' : adding ? '...' : (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/>
                    <line x1="3" y1="6" x2="21" y2="6"/>
                    <path d="M16 10a4 4 0 01-8 0"/>
                  </svg>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Styles ────────────────────────────────────────
const s = {
  nav:        { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 48px', borderBottom: `1px solid ${BORDER}`, position: 'sticky', top: 0, background: 'rgba(255,255,255,0.97)', backdropFilter: 'blur(12px)', zIndex: 100 },
  navBtn:     { background: 'transparent', border: `1px solid ${BORDER}`, color: GRAY, padding: '7px 16px', fontSize: 11, letterSpacing: 1, textTransform: 'uppercase', cursor: 'pointer' },
  dropZone:   { border: '1px solid', minHeight: 360, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', overflow: 'hidden', background: BG, transition: 'border-color .2s' },
  changeBtn:  { background: 'transparent', border: `1px solid ${BORDER}`, color: GRAY, padding: '8px', fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', cursor: 'pointer' },
  analyzeOn:  { background: DARK, color: WHITE, border: 'none', padding: '16px', fontSize: 12, letterSpacing: 3, textTransform: 'uppercase', cursor: 'pointer', fontWeight: 500 },
  analyzeOff: { background: BG, color: LGRAY, border: `1px solid ${BORDER}`, padding: '16px', fontSize: 12, letterSpacing: 3, textTransform: 'uppercase', cursor: 'not-allowed' },
  resultBox:  { border: `1px solid ${BORDER}`, minHeight: 420, display: 'flex', flexDirection: 'column', background: BG, overflow: 'hidden', position: 'relative' },
  catTitle:   { fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 400, color: GRAY, marginBottom: 20, paddingBottom: 10, borderBottom: `1px solid ${BORDER}` },
  recsGrid:   { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))', gap: 20, marginBottom: 40 },
};

const rc = {
  card:    { background: WHITE, border: `1px solid ${BORDER}`, overflow: 'hidden', display: 'flex', flexDirection: 'column' },
  hi:      { border: `1px solid ${GOLD}44`, background: `${GOLD}03` },
  label:   { background: `${GOLD}0F`, borderBottom: `1px solid ${GOLD}33`, color: GOLD, fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', padding: '6px 16px', textAlign: 'center' },
  imgBox:  { height: 200, background: BG, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  img:     { width: '100%', height: '100%', objectFit: 'contain', padding: 12 },
  info:    { padding: '14px 16px', display: 'flex', flexDirection: 'column', flex: 1 },
  tag:     { background: BG, border: `1px solid ${BORDER}`, color: GRAY, fontSize: 9, padding: '3px 8px', textTransform: 'capitalize' },
  bottom:  { display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10, borderTop: `1px solid ${BORDER}`, marginTop: 'auto' },
  tryBtn:  { background: 'transparent', border: `1px solid ${GOLD}66`, color: GOLD, padding: '6px 12px', fontSize: 9, letterSpacing: 1, textTransform: 'uppercase', cursor: 'pointer' },
  cartBtn: { padding: '6px 10px', cursor: 'pointer', transition: 'all .2s', borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: 32, fontSize: 10 },
  soldTag: { fontSize: 10, color: LGRAY, border: `1px solid ${BORDER}`, padding: '4px 8px' },
};
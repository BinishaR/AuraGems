// frontend/src/pages/Checkout.jsx
import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate }    from 'react-router-dom';
import { useAuth }                     from '../context/AuthContext';
import API                             from '../api/axios';

const GOLD = '#C9A84C';
const DARK = '#0A0A0A';

export default function Checkout() {
  const { user }   = useAuth();
  const navigate   = useNavigate();
  const location   = useLocation();
  const formRef    = useRef(null);

  // item passed via navigate('/checkout', { state: { item } })
  const item = location.state?.item;

  const [step, setStep]         = useState('review');   // review | processing | redirecting
  const [order, setOrder]       = useState(null);
  const [payData, setPayData]   = useState(null);
  const [error, setError]       = useState('');
  const [imgError, setImgError] = useState(false);

  // redirect to home if no item
  useEffect(() => {
    if (!item) navigate('/', { replace: true });
  }, [item, navigate]);

  // auto-submit eSewa form once payData is ready
  useEffect(() => {
    if (payData && formRef.current) {
      setTimeout(() => formRef.current.submit(), 800);
    }
  }, [payData]);

  if (!item) return null;

  // ── resolve image URL ─────────────────────────
  const imageUrl = (i) => {
    if (!i) return null;
    if (i.image_url) return i.image_url;
    if (!i.image_path) return null;
    const norm = i.image_path.replace(/\\/g, '/');
    return `http://localhost:8000/${norm}`;
  };

  // ── Step 1: create order ──────────────────────
  const handleProceed = async () => {
    setStep('processing');
    setError('');

    try {
      // 1. create order in DB
      const orderRes = await API.post('/api/orders/create', {
        jewellery_id: item.id,
      });
      const createdOrder = orderRes.data;
      setOrder(createdOrder);

      // 2. get eSewa payment params
      const payRes = await API.get(`/api/payment/initiate/${createdOrder.order_id}`);
      setPayData(payRes.data);
      setStep('redirecting');

    } catch (err) {
      setError(err.response?.data?.detail || 'Something went wrong. Please try again.');
      setStep('review');
    }
  };

  return (
    <div style={s.page}>

      {/* ── NAVBAR ── */}
      <nav style={s.nav}>
        <div style={s.navBrand} onClick={() => navigate('/')}>
          <span style={{ color: GOLD }}>✦</span>
          <span style={s.navTitle}>AURA</span>
        </div>
        <div style={s.navRight}>
          <span style={s.navStep}>
            {step === 'review'      && '① Review Order'}
            {step === 'processing'  && '② Processing...'}
            {step === 'redirecting' && '③ Redirecting to eSewa...'}
          </span>
          <button style={s.backBtn} onClick={() => navigate(-1)}>
            ← Back
          </button>
        </div>
      </nav>

      <div style={s.container}>

        {/* ── PROGRESS BAR ── */}
        <div style={s.progressBar}>
          {['Review Order', 'eSewa Payment', 'Confirmed'].map((label, i) => {
            const stepNum   = i + 1;
            const current   = step === 'review' ? 1 : step === 'processing' ? 2 : step === 'redirecting' ? 2 : 3;
            const isActive  = stepNum === current;
            const isDone    = stepNum < current;
            return (
              <div key={label} style={s.progressStep}>
                <div style={{
                  ...s.progressDot,
                  background:   isDone ? GOLD : isActive ? GOLD : 'transparent',
                  borderColor:  isDone || isActive ? GOLD : '#2A2A2A',
                  color:        isDone || isActive ? DARK : '#555',
                }}>
                  {isDone ? '✓' : stepNum}
                </div>
                <span style={{
                  ...s.progressLabel,
                  color: isActive ? GOLD : isDone ? '#888' : '#333',
                }}>
                  {label}
                </span>
                {i < 2 && <div style={{
                  ...s.progressLine,
                  background: isDone ? GOLD : '#1A1A1A',
                }} />}
              </div>
            );
          })}
        </div>

        <div style={s.layout}>

          {/* ── LEFT: Order Summary ── */}
          <div style={s.summaryCard}>
            <h2 style={s.cardTitle}>Order Summary</h2>
            <div style={s.divider} />

            {/* product */}
            <div style={s.productRow}>
              <div style={s.productImage}>
                {imageUrl(item) && !imgError ? (
                  <img
                    src={imageUrl(item)}
                    alt={item.name}
                    style={{ width:'100%', height:'100%', objectFit:'contain', padding:8 }}
                    onError={() => setImgError(true)}
                  />
                ) : (
                  <span style={{ color: GOLD, fontSize: 32, opacity: 0.3 }}>✦</span>
                )}
              </div>
              <div style={s.productInfo}>
                <p style={s.productCategory}>{item.category} · {item.style}</p>
                <h3 style={s.productName}>{item.name}</h3>
                <p style={s.productMeta}>{item.material} · {item.occasion}</p>
              </div>
            </div>

            <div style={s.divider} />

            {/* price breakdown */}
            <div style={s.priceBreakdown}>
              <div style={s.priceRow}>
                <span style={s.priceLabel}>Item Price</span>
                <span style={s.priceValue}>NPR {item.price?.toLocaleString()}</span>
              </div>
              <div style={s.priceRow}>
                <span style={s.priceLabel}>Tax</span>
                <span style={s.priceValue}>NPR 0</span>
              </div>
              <div style={s.priceRow}>
                <span style={s.priceLabel}>Delivery</span>
                <span style={s.priceValue}>NPR 0</span>
              </div>
              <div style={s.divider} />
              <div style={s.priceRow}>
                <span style={{ ...s.priceLabel, color: '#F5F0E8', fontSize: 15 }}>Total</span>
                <span style={{ ...s.priceValue, color: GOLD, fontSize: 20, fontFamily: "'Playfair Display', serif" }}>
                  NPR {item.price?.toLocaleString()}
                </span>
              </div>
            </div>

            {/* buyer info */}
            <div style={s.divider} />
            <div style={s.buyerInfo}>
              <p style={s.buyerLabel}>Purchasing as</p>
              <p style={s.buyerName}>{user?.name}</p>
            </div>
          </div>

          {/* ── RIGHT: Payment Panel ── */}
          <div style={s.paymentCard}>

            {step === 'review' && (
              <>
                <h2 style={s.cardTitle}>Payment Method</h2>
                <div style={s.divider} />

                {/* eSewa option */}
                <div style={s.esewaOption}>
                  <div style={s.esewaLogo}>
                    <span style={s.esewaIcon}>e</span>
                    <div>
                      <p style={s.esewaName}>eSewa</p>
                      <p style={s.esewaDesc}>Nepal's #1 digital wallet</p>
                    </div>
                    <div style={s.esewaSelected}>✓</div>
                  </div>
                </div>

                {/* test credentials hint */}
                <div style={s.testBox}>
                  <p style={s.testTitle}>✦ Test Credentials</p>
                  <div style={s.testGrid}>
                    <span style={s.testLabel}>eSewa ID</span>
                    <span style={s.testValue}>9806800001</span>
                    <span style={s.testLabel}>Password</span>
                    <span style={s.testValue}>Nepal@123</span>
                    <span style={s.testLabel}>OTP</span>
                    <span style={s.testValue}>123456</span>
                  </div>
                </div>

                {error && (
                  <div style={s.errorBox}>⚠ {error}</div>
                )}

                <button style={s.payBtn} onClick={handleProceed}>
                  ✦ Pay NPR {item.price?.toLocaleString()} with eSewa
                </button>

                <p style={s.secureNote}>
                  🔒 Secured by eSewa · Test environment
                </p>
              </>
            )}

            {step === 'processing' && (
              <div style={s.processingBox}>
                <div style={s.spinner} />
                <h3 style={s.processingTitle}>Creating your order...</h3>
                <p style={s.processingDesc}>Please wait while we prepare your payment.</p>
              </div>
            )}

            {step === 'redirecting' && (
              <div style={s.processingBox}>
                <div style={{ ...s.spinner, borderTopColor: '#52A882' }} />
                <h3 style={s.processingTitle}>Redirecting to eSewa...</h3>
                <p style={s.processingDesc}>
                  You will be redirected to eSewa's secure payment page.
                </p>
                <div style={s.testBox}>
                  <p style={s.testTitle}>✦ Use these on eSewa's page</p>
                  <div style={s.testGrid}>
                    <span style={s.testLabel}>eSewa ID</span>
                    <span style={s.testValue}>9806800001</span>
                    <span style={s.testLabel}>Password</span>
                    <span style={s.testValue}>Nepal@123</span>
                    <span style={s.testLabel}>OTP</span>
                    <span style={s.testValue}>123456</span>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>

      {/* ── Hidden eSewa Form (auto-submitted) ── */}
      {payData && (
        <form
          ref={formRef}
          action={payData.payment_url}
          method="POST"
          style={{ display: 'none' }}
        >
          <input type="hidden" name="amount"                    value={payData.amount} />
          <input type="hidden" name="tax_amount"                value={payData.tax_amount} />
          <input type="hidden" name="total_amount"              value={payData.total_amount} />
          <input type="hidden" name="transaction_uuid"          value={payData.transaction_uuid} />
          <input type="hidden" name="product_code"              value={payData.product_code} />
          <input type="hidden" name="product_service_charge"    value={payData.product_service_charge} />
          <input type="hidden" name="product_delivery_charge"   value={payData.product_delivery_charge} />
          <input type="hidden" name="success_url"               value={payData.success_url} />
          <input type="hidden" name="failure_url"               value={payData.failure_url} />
          <input type="hidden" name="signed_field_names"        value={payData.signed_field_names} />
          <input type="hidden" name="signature"                 value={payData.signature} />
        </form>
      )}

    </div>
  );
}

// ── Styles ────────────────────────────────────────
const s = {
  page:            { backgroundColor: DARK, minHeight: '100vh', color: '#F5F0E8' },

  nav:             { display:'flex', alignItems:'center', justifyContent:'space-between', padding:'20px 60px', borderBottom:'1px solid #1A1A1A', position:'sticky', top:0, backgroundColor:'rgba(10,10,10,0.95)', backdropFilter:'blur(10px)', zIndex:100 },
  navBrand:        { display:'flex', alignItems:'center', gap:10, cursor:'pointer' },
  navTitle:        { fontFamily:"'Playfair Display',serif", fontSize:24, fontWeight:700, letterSpacing:8, color:GOLD },
  navRight:        { display:'flex', alignItems:'center', gap:20 },
  navStep:         { fontSize:12, letterSpacing:2, textTransform:'uppercase', color:GOLD },
  backBtn:         { background:'transparent', border:'1px solid #2A2A2A', color:'#888', padding:'8px 16px', fontSize:12, cursor:'pointer', borderRadius:2, letterSpacing:1 },

  container:       { maxWidth:1000, margin:'0 auto', padding:'60px 40px' },

  // progress
  progressBar:     { display:'flex', alignItems:'center', justifyContent:'center', marginBottom:60, gap:0 },
  progressStep:    { display:'flex', alignItems:'center', gap:12 },
  progressDot:     { width:32, height:32, borderRadius:'50%', border:'1px solid', display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, fontWeight:700, flexShrink:0 },
  progressLabel:   { fontSize:12, letterSpacing:1, textTransform:'uppercase', whiteSpace:'nowrap' },
  progressLine:    { width:80, height:1, margin:'0 12px' },

  layout:          { display:'grid', gridTemplateColumns:'1fr 1fr', gap:24 },

  // cards
  summaryCard:     { background:'#111', border:'1px solid #1A1A1A', borderRadius:2, padding:'32px' },
  paymentCard:     { background:'#111', border:'1px solid #1A1A1A', borderRadius:2, padding:'32px' },
  cardTitle:       { fontFamily:"'Playfair Display',serif", fontSize:22, color:'#F5F0E8', marginBottom:20 },
  divider:         { height:1, background:'#1A1A1A', margin:'20px 0' },

  // product
  productRow:      { display:'flex', gap:16, alignItems:'flex-start' },
  productImage:    { width:90, height:90, background:'#0D0D0D', flexShrink:0, display:'flex', alignItems:'center', justifyContent:'center', borderRadius:2 },
  productInfo:     { flex:1 },
  productCategory: { fontSize:10, letterSpacing:2, color:'#555', textTransform:'uppercase', marginBottom:6 },
  productName:     { fontFamily:"'Playfair Display',serif", fontSize:16, color:'#F5F0E8', marginBottom:6, lineHeight:1.4 },
  productMeta:     { fontSize:12, color:'#444', textTransform:'capitalize' },

  // price
  priceBreakdown:  { display:'flex', flexDirection:'column', gap:0 },
  priceRow:        { display:'flex', justifyContent:'space-between', alignItems:'center', padding:'8px 0' },
  priceLabel:      { fontSize:13, color:'#555' },
  priceValue:      { fontSize:13, color:'#CCC' },

  // buyer
  buyerInfo:       { display:'flex', flexDirection:'column', gap:4 },
  buyerLabel:      { fontSize:10, letterSpacing:2, color:'#444', textTransform:'uppercase' },
  buyerName:       { fontSize:14, color:'#888', fontFamily:"'Playfair Display',serif" },

  // eSewa
  esewaOption:     { border:`1px solid ${GOLD}`, borderRadius:2, padding:'20px', marginBottom:20, background:'rgba(201,168,76,0.04)' },
  esewaLogo:       { display:'flex', alignItems:'center', gap:16 },
  esewaIcon:       { width:44, height:44, background:'#60BB46', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center', color:'white', fontWeight:900, fontSize:20, flexShrink:0 },
  esewaName:       { fontFamily:"'Playfair Display',serif", fontSize:16, color:'#F5F0E8', marginBottom:2 },
  esewaDesc:       { fontSize:11, color:'#555', letterSpacing:1 },
  esewaSelected:   { marginLeft:'auto', color:GOLD, fontSize:18 },

  // test box
  testBox:         { background:'#0D0D0D', border:'1px solid #1A1A1A', borderRadius:2, padding:'16px 20px', marginBottom:24 },
  testTitle:       { fontSize:11, letterSpacing:2, color:GOLD, textTransform:'uppercase', marginBottom:12 },
  testGrid:        { display:'grid', gridTemplateColumns:'auto 1fr', gap:'8px 16px', alignItems:'center' },
  testLabel:       { fontSize:11, color:'#444', letterSpacing:1, textTransform:'uppercase' },
  testValue:       { fontSize:13, color:'#888', fontFamily:'monospace' },

  // error
  errorBox:        { background:'rgba(224,82,82,0.08)', border:'1px solid rgba(224,82,82,0.25)', borderRadius:2, padding:'12px 16px', fontSize:13, color:'#E05252', marginBottom:20 },

  // pay button
  payBtn:          { width:'100%', background:`linear-gradient(135deg,#A07830,${GOLD},#E8C96E)`, color:DARK, border:'none', padding:'16px', fontSize:13, letterSpacing:2, textTransform:'uppercase', fontWeight:700, cursor:'pointer', borderRadius:2, marginBottom:12 },
  secureNote:      { textAlign:'center', fontSize:11, color:'#333', letterSpacing:1 },

  // processing
  processingBox:   { display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', minHeight:300, gap:20, textAlign:'center' },
  spinner:         { width:44, height:44, border:'2px solid #1A1A1A', borderTop:`2px solid ${GOLD}`, borderRadius:'50%', animation:'spin 1s linear infinite' },
  processingTitle: { fontFamily:"'Playfair Display',serif", fontSize:22, color:'#F5F0E8' },
  processingDesc:  { fontSize:13, color:'#555', lineHeight:1.7, maxWidth:260 },
};

// inject spinner keyframe
const styleTag = document.createElement('style');
styleTag.innerHTML = `@keyframes spin { to { transform: rotate(360deg); } }`;
document.head.appendChild(styleTag);

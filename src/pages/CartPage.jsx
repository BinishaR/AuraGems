// import { useState }    from 'react';
// import { useNavigate } from 'react-router-dom';
// import { useCart }     from '../context/CartContext';
// import API             from '../api/axios';
// import CartIcon        from '../components/CartIcon';
// import LogoutBtn       from '../components/LogoutBtn';

// const C = {
//   bg:     '#FFFFFF',
//   black:  '#0A0A0A',
//   gray:   '#666666',
//   lgray:  '#AAAAAA',
//   border: '#E5E5E5',
//   bg2:    '#FAFAFA',
//   gold:   '#C9A84C',
//   red:    '#E05252',
//   green:  '#52A882',
// };

// export default function CartPage() {
//   const { cartItems, removeFromCart } = useCart();
//   const navigate = useNavigate();

//   const [paying,   setPaying]   = useState(false);
//   const [removing, setRemoving] = useState(null);

//   const availableItems = cartItems.filter(i => !i.is_sold);
//   const total = availableItems.reduce((sum, i) => sum + Number(i.price || 0), 0);

//   const handleRemove = async (jewellery_id) => {
//     setRemoving(jewellery_id);
//     await removeFromCart(jewellery_id);
//     setRemoving(null);
//   };

//   // ── Pay all available items via COD ──────────────
//   const handleCODAll = async () => {
//     if (availableItems.length === 0) return;
//     try {
//       // create a COD order for each available item one by one
//       for (const item of availableItems) {
//         await API.post('/api/orders/create', {
//           jewellery_id:   item.id,
//           payment_method: 'cod',
//         });
//         await removeFromCart(item.id);
//       }
//       alert(`${availableItems.length} order${availableItems.length > 1 ? 's' : ''} placed! Admin will confirm soon.`);
//     } catch (err) {
//       alert(err.response?.data?.detail || 'Failed to place orders. Please try again.');
//     }
//   };

//   // ── Pay first available item via eSewa ───────────
//   // eSewa requires one transaction at a time so we process the first item
//   // and the user can pay remaining items after returning
//   const handleESewaAll = async () => {
//     if (paying || availableItems.length === 0) return;
//     setPaying(true);

//     // take the first available item
//     const item = availableItems[0];

//     try {
//       const { data: ord } = await API.post('/api/orders/create', {
//         jewellery_id:   item.id,
//         payment_method: 'esewa',
//       });
//       const { data: p } = await API.get(`/api/payment/initiate/${ord.order_id}`);

//       const form    = document.createElement('form');
//       form.method   = 'POST';
//       form.action   = p.payment_url;
//       form.style.display = 'none';

//       Object.entries({
//         amount:                  p.amount,
//         tax_amount:              p.tax_amount,
//         total_amount:            p.total_amount,
//         transaction_uuid:        p.transaction_uuid,
//         product_code:            p.product_code,
//         product_service_charge:  p.product_service_charge,
//         product_delivery_charge: p.product_delivery_charge,
//         success_url:             p.success_url,
//         failure_url:             p.failure_url,
//         signed_field_names:      p.signed_field_names,
//         signature:               p.signature,
//       }).forEach(([k, v]) => {
//         const inp   = document.createElement('input');
//         inp.type    = 'hidden';
//         inp.name    = k;
//         inp.value   = v;
//         form.appendChild(inp);
//       });

//       document.body.appendChild(form);
//       form.submit();
//     } catch (err) {
//       setPaying(false);
//       alert(err.response?.data?.detail || 'Payment failed. Please try again.');
//     }
//   };

//   return (
//     <div style={{ background: C.bg, minHeight: '100vh', color: C.black, fontFamily: 'Inter, sans-serif' }}>

//       {/* NAV */}
//       <nav style={st.nav}>
//         <span style={st.logo} onClick={() => navigate('/')}>AURA</span>
//         <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
//           <CartIcon color={C.black} />
//           <button style={st.navBtn} onClick={() => navigate('/')}>Collection</button>
//           <button style={st.navBtn} onClick={() => navigate('/dashboard')}>Dashboard</button>
//           <button style={st.navBtn} onClick={() => navigate('/ai-tryon')}>AI Try-On</button>
//           <LogoutBtn />
//         </div>
//       </nav>

//       <div style={{ maxWidth: 860, margin: '0 auto', padding: '48px 32px' }}>

//         {/* HEADING */}
//         <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 36, fontWeight: 400, marginBottom: 6, color: C.black }}>
//           Your Cart
//         </h1>
//         <p style={{ color: C.lgray, fontSize: 13, marginBottom: 40 }}>
//           {cartItems.length === 0
//             ? 'Your cart is empty.'
//             : `${cartItems.length} item${cartItems.length > 1 ? 's' : ''} selected`}
//         </p>

//         {/* EMPTY STATE */}
//         {cartItems.length === 0 && (
//           <div style={{ textAlign: 'center', padding: '80px 0' }}>
//             <span style={{ fontSize: 48, color: C.gold, opacity: 0.2, display: 'block', marginBottom: 24 }}>✦</span>
//             <p style={{ fontFamily: "'Playfair Display', serif", fontSize: 22, color: C.lgray, marginBottom: 24 }}>
//               No items in cart yet
//             </p>
//             <button style={st.primaryBtn} onClick={() => navigate('/')}>
//               Browse Collection
//             </button>
//           </div>
//         )}

//         {/* CART ITEMS — no payment buttons here anymore */}
//         {cartItems.map(item => (
//           <div key={item.id} style={{ ...st.itemCard, opacity: item.is_sold ? 0.5 : 1 }}>

//             {/* IMAGE */}
//             <div style={st.itemImg}>
//               {item.image_url && (
//                 <img
//                   src={item.image_url}
//                   alt={item.name}
//                   style={{ width: '100%', height: '100%', objectFit: 'contain', padding: 8 }}
//                   onError={e => e.target.style.display = 'none'}
//                 />
//               )}
//             </div>

//             {/* INFO */}
//             <div style={{ flex: 1 }}>
//               <p style={{ fontSize: 10, letterSpacing: 2, color: C.lgray, textTransform: 'uppercase', marginBottom: 4 }}>
//                 {item.category} · {item.material}
//               </p>
//               <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, color: C.black, marginBottom: 6 }}>
//                 {item.name}
//               </h3>
//               <p style={{ fontFamily: "'Playfair Display', serif", fontSize: 20, color: C.black }}>
//                 Rs. {Number(item.price || 0).toLocaleString()}
//               </p>

//               {/* show warning if sold */}
//               {item.is_sold && (
//                 <p style={{ color: C.red, fontSize: 12, letterSpacing: 1, marginTop: 6 }}>
//                   ✕ This item has been sold — please remove it
//                 </p>
//               )}
//             </div>

//             {/* REMOVE BUTTON */}
//             <button
//               style={st.removeBtn}
//               onClick={() => handleRemove(item.id)}
//               disabled={removing === item.id}
//               title="Remove from cart"
//             >
//               {removing === item.id ? '...' : '✕'}
//             </button>
//           </div>
//         ))}

//         {/* ── TOTAL BOX WITH PAYMENT OPTIONS ── */}
//         {availableItems.length > 0 && (
//           <div style={st.totalBox}>

//             {/* total amount */}
//             <div style={{ marginBottom: 24 }}>
//               <p style={{ fontSize: 11, letterSpacing: 2, color: C.lgray, textTransform: 'uppercase', marginBottom: 6 }}>
//                 Total ({availableItems.length} available item{availableItems.length > 1 ? 's' : ''})
//               </p>
//               <p style={{ fontFamily: "'Playfair Display', serif", fontSize: 34, color: C.black, marginBottom: 0 }}>
//                 Rs. {total.toLocaleString()}
//               </p>
//               {cartItems.some(i => i.is_sold) && (
//                 <p style={{ fontSize: 11, color: C.red, marginTop: 8, lineHeight: 1.6 }}>
//                   ✕ Sold out items are excluded from total. Please remove them.
//                 </p>
//               )}
//             </div>

//             {/* divider */}
//             <div style={{ height: 1, background: C.border, marginBottom: 20 }} />

//             {/* payment method label */}
//             <p style={{ fontSize: 11, letterSpacing: 2, color: C.lgray, textTransform: 'uppercase', marginBottom: 14 }}>
//               Choose Payment Method
//             </p>

//             {/* payment buttons */}
//             <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
//               <button
//                 style={{ ...st.esewaBtn, opacity: paying ? 0.6 : 1 }}
//                 onClick={handleESewaAll}
//                 disabled={paying}
//               >
//                 {paying ? 'Redirecting...' : `Pay Rs. ${total.toLocaleString()} with eSewa`}
//               </button>
//               <button
//                 style={st.codBtn}
//                 onClick={handleCODAll}
//                 disabled={paying}
//               >
//                 Cash on Delivery
//               </button>
//             </div>

//             {/* eSewa note if multiple items */}
//             {availableItems.length > 1 && (
//               <p style={{ fontSize: 11, color: C.lgray, marginTop: 12, lineHeight: 1.7 }}>
//                 ℹ eSewa processes one item at a time. After paying for the first item,
//                 you will be returned here to pay for the remaining ones.
//               </p>
//             )}

//           </div>
//         )}

//       </div>

//       {/* FOOTER */}
//       <footer style={{ borderTop: `1px solid ${C.border}`, padding: '32px 80px', textAlign: 'center', marginTop: 60 }}>
//         <p style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, letterSpacing: 8, color: C.black, marginBottom: 6 }}>AURA</p>
//         <p style={{ fontSize: 11, color: C.lgray }}>© 2026 Aura Jewellery. All rights reserved.</p>
//       </footer>

//       <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
//     </div>
//   );
// }

// const st = {
//   nav: {
//     display: 'flex', alignItems: 'center', justifyContent: 'space-between',
//     padding: '16px 40px', borderBottom: `1px solid #E5E5E5`,
//     position: 'sticky', top: 0, background: 'rgba(255,255,255,0.97)',
//     backdropFilter: 'blur(10px)', zIndex: 100,
//   },
//   logo: {
//     fontFamily: "'Playfair Display', serif", fontSize: 22,
//     fontWeight: 600, letterSpacing: 8, cursor: 'pointer', color: '#0A0A0A',
//   },
//   navBtn: {
//     background: 'transparent', border: '1px solid #E5E5E5', color: '#666',
//     padding: '7px 16px', fontSize: 11, letterSpacing: 1,
//     textTransform: 'uppercase', cursor: 'pointer',
//   },
//   itemCard: {
//     display: 'flex', gap: 20, alignItems: 'flex-start',
//     padding: '24px 0', borderBottom: '1px solid #E5E5E5',
//   },
//   itemImg: {
//     width: 110, height: 110, background: '#FAFAFA',
//     border: '1px solid #E5E5E5', flexShrink: 0, overflow: 'hidden',
//   },
//   esewaBtn: {
//     background: '#60BB46', color: '#fff', border: 'none',
//     padding: '12px 28px', fontSize: 12, letterSpacing: 1,
//     textTransform: 'uppercase', cursor: 'pointer', borderRadius: 2,
//     fontWeight: 500,
//   },
//   codBtn: {
//     background: 'transparent', border: '1px solid #0A0A0A',
//     color: '#0A0A0A', padding: '12px 28px', fontSize: 12,
//     letterSpacing: 1, textTransform: 'uppercase', cursor: 'pointer', borderRadius: 2,
//   },
//   removeBtn: {
//     background: 'transparent', border: '1px solid #E5E5E5',
//     color: '#AAAAAA', width: 32, height: 32, cursor: 'pointer',
//     fontSize: 14, flexShrink: 0, borderRadius: 2,
//   },
//   totalBox: {
//     marginTop: 32, padding: '28px 32px', background: '#FAFAFA',
//     border: '1px solid #E5E5E5', borderRadius: 2,
//   },
//   primaryBtn: {
//     background: '#0A0A0A', color: '#fff', border: 'none',
//     padding: '14px 36px', fontSize: 12, letterSpacing: 2,
//     textTransform: 'uppercase', cursor: 'pointer',
//   },
// };

import { useState }    from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart }     from '../context/CartContext';
import API             from '../api/axios';
import CartIcon        from '../components/CartIcon';
import LogoutBtn       from '../components/LogoutBtn';

const C = {
  bg:     '#FFFFFF',
  black:  '#0A0A0A',
  gray:   '#666666',
  lgray:  '#AAAAAA',
  border: '#E5E5E5',
  bg2:    '#FAFAFA',
  gold:   '#C9A84C',
  red:    '#E05252',
  green:  '#52A882',
};

export default function CartPage() {
  const { cartItems, removeFromCart } = useCart();
  const navigate = useNavigate();

  const [paying,   setPaying]   = useState(false);
  const [removing, setRemoving] = useState(null);

  const availableItems = cartItems.filter(i => !i.is_sold);
  const total = availableItems.reduce((sum, i) => sum + Number(i.price || 0), 0);

  const handleRemove = async (jewellery_id) => {
    setRemoving(jewellery_id);
    await removeFromCart(jewellery_id);
    setRemoving(null);
  };

  // ── Pay total via COD — all items at once ─────
  const handleCODAll = async () => {
    if (availableItems.length === 0) return;
    try {
      const ids = availableItems.map(i => i.id);
      await API.post('/api/orders/create-group', {
        jewellery_ids:  ids,
        payment_method: 'cod',
      });
      // remove all available items from cart
      for (const item of availableItems) {
        await removeFromCart(item.id);
      }
      alert(`${availableItems.length} order${availableItems.length > 1 ? 's' : ''} placed! Admin will confirm soon.`);
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to place orders. Please try again.');
    }
  };

  // ── Pay total via eSewa — one transaction ─────
  const handleESewaTotal = async () => {
    if (paying || availableItems.length === 0) return;
    setPaying(true);
    try {
      const ids = availableItems.map(i => i.id);

      // create group order
      const { data: grp } = await API.post('/api/orders/create-group', {
        jewellery_ids:  ids,
        payment_method: 'esewa',
      });

      // get payment params for the total
      const { data: p } = await API.get(`/api/payment/initiate-group/${grp.group_id}`);

      // build hidden form and submit to eSewa
      const form    = document.createElement('form');
      form.method   = 'POST';
      form.action   = p.payment_url;
      form.style.display = 'none';

      Object.entries({
        amount:                  p.amount,
        tax_amount:              p.tax_amount,
        total_amount:            p.total_amount,
        transaction_uuid:        p.transaction_uuid,
        product_code:            p.product_code,
        product_service_charge:  p.product_service_charge,
        product_delivery_charge: p.product_delivery_charge,
        success_url:             p.success_url,
        failure_url:             p.failure_url,
        signed_field_names:      p.signed_field_names,
        signature:               p.signature,
      }).forEach(([k, v]) => {
        const inp = document.createElement('input');
        inp.type  = 'hidden';
        inp.name  = k;
        inp.value = v;
        form.appendChild(inp);
      });

      document.body.appendChild(form);
      form.submit(); // redirects to eSewa with total amount

    } catch (err) {
      setPaying(false);
      alert(err.response?.data?.detail || 'Payment failed. Please try again.');
    }
  };

  return (
    <div style={{ background: C.bg, minHeight: '100vh', color: C.black, fontFamily: 'Inter, sans-serif' }}>

      {/* NAV */}
      <nav style={st.nav}>
        <span style={st.logo} onClick={() => navigate('/')}>AURA</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <CartIcon color={C.black} />
          <button style={st.navBtn} onClick={() => navigate('/')}>Collection</button>
          <button style={st.navBtn} onClick={() => navigate('/dashboard')}>Dashboard</button>
          <button style={st.navBtn} onClick={() => navigate('/ai-tryon')}>AI Try-On</button>
          <LogoutBtn />
        </div>
      </nav>

      <div style={{ maxWidth: 860, margin: '0 auto', padding: '48px 32px' }}>

        {/* HEADING */}
        <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 36, fontWeight: 400, marginBottom: 6, color: C.black }}>
          Your Cart
        </h1>
        <p style={{ color: C.lgray, fontSize: 13, marginBottom: 40 }}>
          {cartItems.length === 0
            ? 'Your cart is empty.'
            : `${cartItems.length} item${cartItems.length > 1 ? 's' : ''} selected`}
        </p>

        {/* EMPTY STATE */}
        {cartItems.length === 0 && (
          <div style={{ textAlign: 'center', padding: '80px 0' }}>
            <span style={{ fontSize: 48, color: C.gold, opacity: 0.2, display: 'block', marginBottom: 24 }}>✦</span>
            <p style={{ fontFamily: "'Playfair Display', serif", fontSize: 22, color: C.lgray, marginBottom: 24 }}>
              No items in cart yet
            </p>
            <button style={st.primaryBtn} onClick={() => navigate('/')}>
              Browse Collection
            </button>
          </div>
        )}

        {/* CART ITEMS — no payment buttons per item */}
        {cartItems.map(item => (
          <div key={item.id} style={{ ...st.itemCard, opacity: item.is_sold ? 0.5 : 1 }}>

            <div style={st.itemImg}>
              {item.image_url && (
                <img
                  src={item.image_url}
                  alt={item.name}
                  style={{ width: '100%', height: '100%', objectFit: 'contain', padding: 8 }}
                  onError={e => e.target.style.display = 'none'}
                />
              )}
            </div>

            <div style={{ flex: 1 }}>
              <p style={{ fontSize: 10, letterSpacing: 2, color: C.lgray, textTransform: 'uppercase', marginBottom: 4 }}>
                {item.category} · {item.material}
              </p>
              <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, color: C.black, marginBottom: 6 }}>
                {item.name}
              </h3>
              <p style={{ fontFamily: "'Playfair Display', serif", fontSize: 20, color: C.black }}>
                Rs. {Number(item.price || 0).toLocaleString()}
              </p>
              {item.is_sold && (
                <p style={{ color: C.red, fontSize: 12, letterSpacing: 1, marginTop: 6 }}>
                  ✕ This item has been sold — please remove it
                </p>
              )}
            </div>

            <button
              style={st.removeBtn}
              onClick={() => handleRemove(item.id)}
              disabled={removing === item.id}
              title="Remove from cart"
            >
              {removing === item.id ? '...' : '✕'}
            </button>
          </div>
        ))}

        {/* ── TOTAL BOX WITH SINGLE PAYMENT ── */}
        {availableItems.length > 0 && (
          <div style={st.totalBox}>

            {/* item breakdown */}
            <div style={{ marginBottom: 20 }}>
              {availableItems.map(item => (
                <div key={item.id} style={st.breakdownRow}>
                  <span style={{ fontSize: 13, color: C.gray }}>{item.name}</span>
                  <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 13, color: C.black }}>
                    Rs. {Number(item.price || 0).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>

            {/* divider */}
            <div style={{ height: 1, background: C.border, marginBottom: 20 }} />

            {/* total */}
            <div style={st.breakdownRow}>
              <div>
                <p style={{ fontSize: 11, letterSpacing: 2, color: C.lgray, textTransform: 'uppercase', marginBottom: 4 }}>
                  Total ({availableItems.length} item{availableItems.length > 1 ? 's' : ''})
                </p>
                <p style={{ fontFamily: "'Playfair Display', serif", fontSize: 34, color: C.black }}>
                  Rs. {total.toLocaleString()}
                </p>
              </div>
              {cartItems.some(i => i.is_sold) && (
                <p style={{ fontSize: 11, color: C.red, maxWidth: 200, textAlign: 'right', lineHeight: 1.6 }}>
                  ✕ Sold out items excluded. Please remove them.
                </p>
              )}
            </div>

            {/* divider */}
            <div style={{ height: 1, background: C.border, margin: '20px 0' }} />

            {/* payment method label */}
            <p style={{ fontSize: 11, letterSpacing: 2, color: C.lgray, textTransform: 'uppercase', marginBottom: 14 }}>
              Choose Payment Method
            </p>

            {/* payment buttons — pay full total at once */}
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button
                style={{ ...st.esewaBtn, opacity: paying ? 0.6 : 1 }}
                onClick={handleESewaTotal}
                disabled={paying}
              >
                {paying
                  ? 'Redirecting to eSewa...'
                  : `Pay Rs. ${total.toLocaleString()} with eSewa`}
              </button>
              <button
                style={st.codBtn}
                onClick={handleCODAll}
                disabled={paying}
              >
                Cash on Delivery
              </button>
            </div>

          </div>
        )}

      </div>

      <footer style={{ borderTop: `1px solid ${C.border}`, padding: '32px 80px', textAlign: 'center', marginTop: 60 }}>
        <p style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, letterSpacing: 8, color: C.black, marginBottom: 6 }}>AURA</p>
        <p style={{ fontSize: 11, color: C.lgray }}>© 2026 Aura Jewellery. All rights reserved.</p>
      </footer>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

const st = {
  nav: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '16px 40px', borderBottom: `1px solid #E5E5E5`,
    position: 'sticky', top: 0, background: 'rgba(255,255,255,0.97)',
    backdropFilter: 'blur(10px)', zIndex: 100,
  },
  logo: {
    fontFamily: "'Playfair Display', serif", fontSize: 22,
    fontWeight: 600, letterSpacing: 8, cursor: 'pointer', color: '#0A0A0A',
  },
  navBtn: {
    background: 'transparent', border: '1px solid #E5E5E5', color: '#666',
    padding: '7px 16px', fontSize: 11, letterSpacing: 1,
    textTransform: 'uppercase', cursor: 'pointer',
  },
  itemCard: {
    display: 'flex', gap: 20, alignItems: 'flex-start',
    padding: '24px 0', borderBottom: '1px solid #E5E5E5',
  },
  itemImg: {
    width: 110, height: 110, background: '#FAFAFA',
    border: '1px solid #E5E5E5', flexShrink: 0, overflow: 'hidden',
  },
  removeBtn: {
    background: 'transparent', border: '1px solid #E5E5E5',
    color: '#AAAAAA', width: 32, height: 32, cursor: 'pointer',
    fontSize: 14, flexShrink: 0, borderRadius: 2,
  },
  totalBox: {
    marginTop: 32, padding: '28px 32px', background: '#FAFAFA',
    border: '1px solid #E5E5E5', borderRadius: 2,
  },
  breakdownRow: {
    display: 'flex', justifyContent: 'space-between',
    alignItems: 'center', padding: '6px 0',
  },
  esewaBtn: {
    background: '#60BB46', color: '#fff', border: 'none',
    padding: '13px 28px', fontSize: 12, letterSpacing: 1,
    textTransform: 'uppercase', cursor: 'pointer', borderRadius: 2, fontWeight: 500,
  },
  codBtn: {
    background: 'transparent', border: '1px solid #0A0A0A',
    color: '#0A0A0A', padding: '13px 28px', fontSize: 12,
    letterSpacing: 1, textTransform: 'uppercase', cursor: 'pointer', borderRadius: 2,
  },
  primaryBtn: {
    background: '#0A0A0A', color: '#fff', border: 'none',
    padding: '14px 36px', fontSize: 12, letterSpacing: 2,
    textTransform: 'uppercase', cursor: 'pointer',
  },
};
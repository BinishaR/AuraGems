import { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth }             from '../context/AuthContext';
import API                     from '../api/axios';
import { T }                   from '../theme';
// import LogoutBtn from '../components/LogoutBtn';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate         = useNavigate();
  const location         = useLocation();

  const [orders,  setOrders]  = useState([]);
  const [stats,   setStats]   = useState({});
  const [loading, setLoading] = useState(true);
  const [banner,  setBanner]  = useState(null);

  // read payment result from URL
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    const payment = p.get('payment');
    const orderId = p.get('order_id');
    if (payment) {
      setBanner({ type: payment, orderId });
      window.history.replaceState({}, '', '/dashboard');
    }
  }, [location.search]);

  const fetchOrders = () => {
    API.get('/api/orders/my-orders')
      .then(res => {
        const o = res.data.orders || [];
        setOrders(o);
        const confirmed = o.filter(x => x.status === 'confirmed').length;
        const spent     = o.filter(x => x.status === 'confirmed').reduce((s,x) => s+(x.amount||0), 0);
        setStats({ total: o.length, confirmed, spent });
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchOrders(); }, [banner]);

  const imgUrl = (path) => {
    if (!path) return null;
    const n = path.replace(/\\/g, '/');
    return `http://localhost:8000/${n}`;
  };

  const statusColor = s => ({confirmed:T.green,pending:T.gold,payment_pending:T.orange,cancelled:T.red}[s]||T.lgray);
  const statusLabel = s => ({confirmed:'✓ Confirmed',pending:'⏳ Pending',payment_pending:'💳 Payment Pending',cancelled:'✕ Cancelled'}[s]||s);

  return (
    <div style={{backgroundColor:T.bg,minHeight:'100vh',color:T.black,fontFamily:T.sans}}>

      {/* announcement bar */}
      <div style={{background:T.black,color:T.cream,textAlign:'center',padding:'10px',fontSize:11,letterSpacing:3,textTransform:'uppercase'}}>
        ✦ &nbsp; Free AI Virtual Try-On · Explore your perfect jewellery &nbsp; ✦
      </div>

      {/* nav */}
      <nav style={s.nav}>
        <div style={s.navBrand} onClick={()=>navigate('/')}>
          <span style={{fontFamily:T.serif,fontSize:22,fontWeight:600,letterSpacing:8,color:T.black}}>AURA</span>
        </div>
        <div style={{display:'flex',alignItems:'center',gap:12}}>
          <span style={{fontFamily:T.serif,fontSize:13,fontStyle:'italic',color:T.gray}}>{user?.name?.split(' ')[0]}</span>
          <button style={s.navBtn} onClick={()=>navigate('/ai-tryon')}>AI Try-On</button>
          <button style={s.navBtn} onClick={()=>navigate('/')}>Collection</button>
          <button style={{...s.navBtn,color:T.red,borderColor:T.red}} onClick={()=>{logout();navigate('/login');}}>Sign Out</button>
             {/* <LogoutBtn /> */}
        </div>
      </nav>

      {/* payment banner */}
      {banner && (
        <div style={{...s.banner, background:banner.type==='success'?'rgba(39,174,96,0.06)':'rgba(192,57,43,0.05)', borderColor:banner.type==='success'?T.green:T.red}}>
          <div>
            {banner.type==='success' && <><p style={{...s.bannerTitle,color:T.green}}>Payment Successful!</p><p style={s.bannerDesc}>Order #{banner.orderId} confirmed.</p></>}
            {banner.type==='failed'  && <><p style={{...s.bannerTitle,color:T.red}}>Payment Failed</p><p style={s.bannerDesc}>Please try again.</p></>}
            {banner.type==='cancelled' && <><p style={{...s.bannerTitle,color:T.red}}>Payment Cancelled</p><p style={s.bannerDesc}>Your order was not placed.</p></>}
          </div>
          <button style={{background:'none',border:'none',color:T.lgray,cursor:'pointer',fontSize:16}} onClick={()=>setBanner(null)}>✕</button>
        </div>
      )}

      <div style={s.page}>

        {/* welcome */}
        <div style={s.welcomeRow}>
          <div>
            <h1 style={{fontFamily:T.serif,fontSize:40,fontWeight:400,color:T.black,marginBottom:6}}>
              Welcome back, <em style={{color:T.gold}}>{user?.name?.split(' ')[0]}</em>
            </h1>
            <p style={{fontSize:13,color:T.lgray,letterSpacing:2,textTransform:'uppercase'}}>Your jewellery dashboard</p>
          </div>
          <button style={s.aiBtn} onClick={()=>navigate('/ai-tryon')}>✦ AI Try-On</button>
        </div>

        {/* stats */}
        <div style={s.statsGrid}>
          {[
            {label:'Total Orders', value:stats.total||0},
            {label:'Confirmed',    value:stats.confirmed||0},
            {label:'Total Spent',  value:`Rs. ${(stats.spent||0).toLocaleString()}`},
          ].map((st,i) => (
            <div key={i} style={s.statCard}>
              <p style={{fontFamily:T.serif,fontSize:36,fontWeight:400,color:T.black,marginBottom:8}}>{st.value}</p>
              <p style={{fontSize:11,color:T.lgray,letterSpacing:2,textTransform:'uppercase'}}>{st.label}</p>
            </div>
          ))}
        </div>

        {/* quick actions */}
        <div style={s.actions}>
          <div style={s.actionCard} onClick={()=>navigate('/ai-tryon')}
            onMouseEnter={e=>e.currentTarget.style.borderColor=T.black}
            onMouseLeave={e=>e.currentTarget.style.borderColor=T.border}>
            <span style={{color:T.gold,fontSize:20}}>✦</span>
            <div style={{flex:1}}>
              <p style={{fontFamily:T.serif,fontSize:16,color:T.black,marginBottom:4}}>AI Virtual Try-On</p>
              <p style={{fontSize:12,color:T.gray,lineHeight:1.6}}>Upload your photo and get personalized recommendations</p>
            </div>
            <span style={{color:T.lgray}}>→</span>
          </div>
          <div style={s.actionCard} onClick={()=>navigate('/')}
            onMouseEnter={e=>e.currentTarget.style.borderColor=T.black}
            onMouseLeave={e=>e.currentTarget.style.borderColor=T.border}>
            <span style={{color:T.gold,fontSize:20}}>◈</span>
            <div style={{flex:1}}>
              <p style={{fontFamily:T.serif,fontSize:16,color:T.black,marginBottom:4}}>Browse Collection</p>
              <p style={{fontSize:12,color:T.gray,lineHeight:1.6}}>Explore our full catalogue of curated jewellery</p>
            </div>
            <span style={{color:T.lgray}}>→</span>
          </div>
        </div>

        {/* orders */}
        <div>
          <h2 style={{fontFamily:T.serif,fontSize:28,fontWeight:400,color:T.black,marginBottom:16}}>Order History</h2>
          <div style={{height:1,background:T.border,marginBottom:32}}/>

          {loading ? (
            <div style={{textAlign:'center',padding:'60px 0'}}>
              <div style={{width:32,height:32,border:`2px solid ${T.border}`,borderTop:`2px solid ${T.gold}`,borderRadius:'50%',animation:'spin 1s linear infinite',margin:'0 auto 16px'}}/>
              <p style={{color:T.lgray,fontSize:13}}>Loading your orders...</p>
            </div>
          ) : orders.length === 0 ? (
            <div style={{textAlign:'center',padding:'60px 0'}}>
              <p style={{fontFamily:T.serif,fontSize:22,color:T.lgray,marginBottom:12}}>No orders yet</p>
              <p style={{fontSize:13,color:T.lgray,marginBottom:24}}>Browse our collection or use AI Try-On to find your perfect piece.</p>
              <div style={{display:'flex',gap:12,justifyContent:'center'}}>
                <button style={s.aiBtn} onClick={()=>navigate('/ai-tryon')}>✦ AI Try-On</button>
                <button style={{...s.aiBtn,background:'transparent',color:T.black,border:`1px solid ${T.black}`}} onClick={()=>navigate('/')}>Browse</button>
              </div>
            </div>
          ) : (
            <div style={{display:'flex',flexDirection:'column',gap:1,border:`1px solid ${T.border}`}}>
              {orders.map(order => <OrderRow key={order.id} order={order} imgUrl={imgUrl} statusColor={statusColor} statusLabel={statusLabel}/>)}
            </div>
          )}
        </div>

      </div>

      {/* footer */}
      <footer style={{borderTop:`1px solid ${T.border}`,padding:'40px 80px',textAlign:'center',marginTop:80}}>
        <p style={{fontFamily:T.serif,fontSize:18,letterSpacing:8,color:T.black,marginBottom:8}}>AURA</p>
        <p style={{fontSize:11,color:T.lgray}}>© 2026 Aura Jewellery. All rights reserved.</p>
      </footer>
    </div>
  );
}

function OrderRow({ order, imgUrl, statusColor, statusLabel }) {
  const [err, setErr] = useState(false);
  const url = imgUrl(order.jewellery_image);
  const sc  = statusColor(order.status);
  return (
    <div style={{display:'flex',alignItems:'center',gap:20,padding:'20px 24px',borderBottom:`1px solid ${T.border}`,background:T.bg,transition:'background .2s'}}
      onMouseEnter={e=>e.currentTarget.style.background=T.bg2}
      onMouseLeave={e=>e.currentTarget.style.background=T.bg}>
      <div style={{width:72,height:72,background:T.bg2,border:`1px solid ${T.border}`,flexShrink:0,display:'flex',alignItems:'center',justifyContent:'center',overflow:'hidden'}}>
        {url&&!err
          ? <img src={url} alt={order.jewellery_name} style={{width:'100%',height:'100%',objectFit:'contain',padding:6}} onError={()=>setErr(true)}/>
          : <span style={{color:T.goldL,fontSize:20,opacity:.3}}>✦</span>
        }
      </div>
      <div style={{flex:1}}>
        <p style={{fontFamily:T.serif,fontSize:15,color:T.black,marginBottom:4}}>{order.jewellery_name}</p>
        <p style={{fontSize:11,color:T.lgray,textTransform:'capitalize',letterSpacing:1}}>
          {order.jewellery_material} · {order.jewellery_category}
        </p>
        <p style={{fontSize:11,color:T.lgray,marginTop:3}}>
          {new Date(order.created_at).toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'})}
        </p>
      </div>
      <div style={{textAlign:'right',flexShrink:0}}>
        <p style={{fontFamily:T.serif,fontSize:18,color:T.black,marginBottom:8}}>Rs. {order.amount?.toLocaleString()}</p>
        <span style={{fontSize:10,letterSpacing:1,padding:'3px 10px',border:`1px solid ${sc}44`,background:`${sc}11`,color:sc,textTransform:'uppercase'}}>
          {statusLabel(order.status)}
        </span>
      </div>
    </div>
  );
}

const s = {
  nav:         {display:'flex',alignItems:'center',justifyContent:'space-between',padding:'16px 48px',borderBottom:`1px solid ${T.border}`,position:'sticky',top:0,background:'rgba(255,255,255,0.97)',backdropFilter:'blur(12px)',zIndex:100},
  navBrand:    {cursor:'pointer'},
  navBtn:      {background:'transparent',border:`1px solid ${T.border}`,color:T.gray,padding:'7px 16px',fontSize:11,letterSpacing:1,textTransform:'uppercase',cursor:'pointer',transition:'all .2s'},
  banner:      {display:'flex',alignItems:'center',justifyContent:'space-between',padding:'16px 48px',borderBottom:'1px solid',gap:16},
  bannerTitle: {fontFamily:T.serif,fontSize:16,marginBottom:4},
  bannerDesc:  {fontSize:13,color:T.gray},
  page:        {maxWidth:1100,margin:'0 auto',padding:'60px 48px'},
  welcomeRow:  {display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:48},
  aiBtn:       {background:T.black,color:'#fff',border:'none',padding:'12px 28px',fontSize:11,letterSpacing:2,textTransform:'uppercase',cursor:'pointer',fontWeight:500},
  statsGrid:   {display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:1,marginBottom:48,border:`1px solid ${T.border}`},
  statCard:    {background:T.bg,padding:'28px 32px',borderRight:`1px solid ${T.border}`},
  actions:     {display:'grid',gridTemplateColumns:'1fr 1fr',gap:16,marginBottom:52},
  actionCard:  {background:T.bg,border:`1px solid ${T.border}`,padding:'24px 28px',display:'flex',alignItems:'center',gap:20,cursor:'pointer',transition:'border-color .2s'},
};

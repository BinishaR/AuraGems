// import { useState, useEffect, useRef } from 'react';
// import { useNavigate }                  from 'react-router-dom';
// import { useAuth }                      from '../context/AuthContext';
// import API                              from '../api/axios';
// import { T }                            from '../theme';

// export default function AdminDashboard() {
//   const { user, logout } = useAuth();
//   const navigate         = useNavigate();
//   const fileInputRef     = useRef(null);
//   const [activeTab, setActiveTab] = useState('overview');

//   const [stats,   setStats]   = useState(null);
//   const [orders,  setOrders]  = useState([]);
//   const [items,   setItems]   = useState([]);
//   const [users,   setUsers]   = useState([]);
//   const [sales,   setSales]   = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [toast,   setToast]   = useState('');
//   const [showForm,setShowForm]= useState(false);
//   const [editItem,setEditItem]= useState(null);
//   const [form,    setForm]    = useState(emptyForm());

//   function emptyForm() {
//     return { name:'', category:'necklaces', style:'modern', color:'', weight_type:'light', occasion:'casual', material:'', type:'long', price:'', image_path:'' };
//   }

//   useEffect(() => { fetchAll(); }, []);

//   const fetchAll = async () => {
//     setLoading(true);
//     try {
//       const [d,o,it,u,sl] = await Promise.all([
//         API.get('/api/admin/dashboard'), API.get('/api/admin/orders'),
//         API.get('/api/admin/jewellery'), API.get('/api/admin/users'), API.get('/api/admin/sales'),
//       ]);
//       setStats(d.data); setOrders(o.data.orders||[]); setItems(it.data.items||[]);
//       setUsers(u.data.users||[]); setSales(sl.data.daily_sales||[]);
//     } catch(e){ console.error(e); }
//     finally { setLoading(false); }
//   };

//   const openAdd  = () => { setEditItem(null); setForm(emptyForm()); setShowForm(true); };
//   const openEdit = (item) => {
//     setEditItem(item);
//     setForm({ name:item.name||'', category:item.category||'necklaces', style:item.style||'modern',
//       color:item.color||'', weight_type:item.weight_type||'light', occasion:item.occasion||'casual',
//       material:item.material||'', type:item.type||'long', price:item.price||'', image_path:item.image_path||'' });
//     setShowForm(true);
//   };

//   const handleFile = (e) => {
//     const file = e.target.files[0]; if (!file) return;
//     const cat  = form.category === 'earrings' ? 'earrings' : 'necklaces';
//     setForm(p => ({ ...p, image_path: `data/jewellery/${cat}/${file.name}` }));
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     const payload = { ...form, price: parseFloat(form.price) };
//     try {
//       if (editItem) await API.put(`/api/admin/jewellery/${editItem.id}`, payload);
//       else          await API.post('/api/admin/jewellery', payload);
//       setShowForm(false); fetchAll();
//       showToast(editItem ? 'Item updated successfully.' : 'Item added successfully.');
//     } catch(err) { showToast('Failed — ' + (err.response?.data?.detail||'check all fields.')); }
//   };

//   const deleteItem  = async (id) => {
//     if (!window.confirm('Delete this item? Cannot be undone.')) return;
//     try { await API.delete(`/api/admin/jewellery/${id}`); fetchAll(); showToast('Item deleted.'); }
//     catch { showToast('Failed to delete.'); }
//   };
//   const toggleSold  = async (item) => {
//     try { await API.put(`/api/admin/jewellery/${item.id}`, {is_sold:!item.is_sold}); fetchAll(); showToast(`Marked as ${!item.is_sold?'sold':'available'}.`); }
//     catch { showToast('Failed.'); }
//   };
//   const confirmOrder = async (id) => { try { await API.put(`/api/admin/orders/${id}`,{status:'confirmed'}); fetchAll(); showToast('Order confirmed.'); } catch{ showToast('Failed.'); }};
//   const cancelOrder  = async (id) => { try { await API.put(`/api/admin/orders/${id}`,{status:'cancelled'}); fetchAll(); showToast('Order cancelled.'); } catch{ showToast('Failed.'); }};
//   const showToast    = (m) => { setToast(m); setTimeout(()=>setToast(''),3500); };

//   const imgUrl = (path) => {
//     if (!path) return null;
//     const n = path.replace(/\\/g,'/');
//     return `http://localhost:8000/${n}`;
//   };

//   const maxRev = Math.max(...sales.map(s=>Number(s.revenue)||0), 1);

//   const tabs = [
//     {id:'overview',label:'Overview'}, {id:'orders',label:'Orders'},
//     {id:'jewellery',label:'Jewellery'}, {id:'users',label:'Users'}, {id:'sales',label:'Sales'},
//   ];
//   const opts = {
//     category:['necklaces','earrings'], style:['modern','traditional'],
//     weight_type:['light','medium','heavy'], occasion:['casual','party','wedding','festival','formal'],
//     type:['long','short','round','choker','drop'],
//   };

//   return (
//     <div style={{display:'flex',minHeight:'100vh',background:T.bg,color:T.black,fontFamily:T.sans}}>

//       {/* ── SIDEBAR ── */}
//       <aside style={sd.sidebar}>
//         <div style={sd.sideTop}>
//           <p style={{fontFamily:T.serif,fontSize:20,letterSpacing:6,color:T.black,marginBottom:4}}>AURA</p>
//           <p style={{fontSize:9,letterSpacing:3,color:T.lgray,textTransform:'uppercase',marginBottom:16}}>Admin Panel</p>
//           <p style={{fontFamily:T.serif,fontSize:13,fontStyle:'italic',color:T.gray}}>Hello, {user?.name}</p>
//         </div>

//         <nav style={{flex:1,padding:'8px 0'}}>
//           {tabs.map(t => (
//             <button key={t.id} style={activeTab===t.id ? sd.tabOn : sd.tabOff}
//               onClick={()=>setActiveTab(t.id)}>
//               {t.label}
//             </button>
//           ))}
//         </nav>

//         <div style={sd.sideBot}>
//           <button style={sd.sideBtn} onClick={()=>navigate('/')}>View Site</button>
//           <button style={{...sd.sideBtn,color:T.red,borderColor:`${T.red}44`}} onClick={()=>{logout();navigate('/login');}}>Sign Out</button>
//            {/* <LogoutBtn /> */}
//         </div>
//       </aside>

//       {/* ── MAIN ── */}
//       <main style={{flex:1,padding:'40px 48px',overflowY:'auto',background:T.bg2}}>

//         {toast && (
//           <div style={{position:'fixed',top:24,right:24,background:T.black,color:'#fff',padding:'12px 24px',fontSize:13,zIndex:9999,letterSpacing:1}}>
//             {toast}
//           </div>
//         )}

//         {loading ? (
//           <div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',height:'60vh',gap:16}}>
//             <div style={{width:32,height:32,border:`2px solid ${T.border}`,borderTop:`2px solid ${T.gold}`,borderRadius:'50%',animation:'spin 1s linear infinite'}}/>
//             <p style={{color:T.lgray,fontSize:13,letterSpacing:1}}>Loading...</p>
//           </div>
//         ) : (
//           <>
//             {/* OVERVIEW */}
//             {activeTab==='overview' && stats && (
//               <div>
//                 <h2 style={sd.pageTitle}>Dashboard Overview</h2>
//                 <div style={sd.statsGrid}>
//                   {[
//                     {label:'Total Items',   value:stats.total_items,     color:T.black},
//                     {label:'Available',     value:stats.available_items, color:T.green},
//                     {label:'OutofStock',          value:stats.sold_items,      color:T.red},
//                     {label:'Total Users',   value:stats.total_users,     color:T.black},
//                     {label:'Revenue',       value:`Rs.${Number(stats.total_revenue||0).toLocaleString()}`, color:T.gold},
//                     {label:'Pending',       value:stats.pending_count,   color:T.orange},
//                   ].map(st=>(
//                     <div key={st.label} style={sd.statCard}>
//                       <p style={{fontSize:10,letterSpacing:2,color:T.lgray,textTransform:'uppercase',marginBottom:12}}>{st.label}</p>
//                       <p style={{fontFamily:T.serif,fontSize:32,color:st.color}}>{st.value}</p>
//                     </div>
//                   ))}
//                 </div>
//                 {stats.pending_count>0 && (
//                   <div style={{background:`${T.orange}0D`,border:`1px solid ${T.orange}44`,padding:'20px 24px',display:'flex',gap:16,alignItems:'center',marginBottom:40}}>
//                     <span style={{color:T.orange,fontSize:20}}>⚠</span>
//                     <div>
//                       <p style={{color:T.orange,fontSize:14,fontFamily:T.serif,marginBottom:4}}>{stats.pending_count} order{stats.pending_count>1?'s':''} awaiting confirmation</p>
//                       <button style={{background:'transparent',border:`1px solid ${T.orange}`,color:T.orange,padding:'5px 14px',fontSize:11,letterSpacing:1,textTransform:'uppercase',cursor:'pointer'}} onClick={()=>setActiveTab('orders')}>Review Orders →</button>
//                     </div>
//                   </div>
//                 )}
//                 <h3 style={{fontFamily:T.serif,fontSize:20,color:T.black,marginBottom:20,fontWeight:400}}>Recent Orders</h3>
//                 <OrdersTable orders={orders.slice(0,5)} onConfirm={confirmOrder} onCancel={cancelOrder}/>
//               </div>
//             )}

//             {/* ORDERS */}
//             {activeTab==='orders' && (
//               <div>
//                 <h2 style={sd.pageTitle}>All Orders</h2>
//                 <OrdersTable orders={orders} onConfirm={confirmOrder} onCancel={cancelOrder}/>
//               </div>
//             )}

//             {/* JEWELLERY */}
//             {activeTab==='jewellery' && (
//               <div>
//                 <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:8}}>
//                   <h2 style={{...sd.pageTitle,marginBottom:0}}>Jewellery Management</h2>
//                   <button style={sd.addBtn} onClick={openAdd}>+ Add New Item</button>
//                 </div>
//                 <p style={{fontSize:11,color:T.lgray,letterSpacing:1,marginBottom:28}}>{items.length} items in database</p>

//                 <div style={sd.table}>
//                   <div style={sd.tableHead}>
//                     <span style={{flex:.4}}>#</span>
//                     <span style={{flex:.7}}>Image</span>
//                     <span style={{flex:2}}>Name</span>
//                     <span style={{flex:1}}>Category</span>
//                     <span style={{flex:.8}}>Price</span>
//                     <span style={{flex:.8}}>Status</span>
//                     <span style={{flex:2}}>Actions</span>
//                   </div>
//                   {items.map((item,idx)=>(
//                     <div key={item.id} style={{...sd.tableRow,opacity:item.is_sold?.6:1}}>
//                       <span style={{flex:.4,color:T.lgray,fontSize:12}}>{idx+1}</span>
//                       <span style={{flex:.7}}>
//                         <div style={{width:44,height:44,background:T.bg2,border:`1px solid ${T.border}`,display:'flex',alignItems:'center',justifyContent:'center',overflow:'hidden'}}>
//                           {imgUrl(item.image_path)
//                             ? <img src={imgUrl(item.image_path)} alt={item.name} style={{width:'100%',height:'100%',objectFit:'contain',filter:item.is_sold?'grayscale(70%)':'none'}} onError={e=>e.target.style.display='none'}/>
//                             : <span style={{color:T.goldL,fontSize:16,opacity:.4}}>✦</span>}
//                         </div>
//                       </span>
//                       <span style={{flex:2}}>
//                         <p style={{fontSize:13,color:T.black,marginBottom:2}}>{item.name}</p>
//                         <p style={{fontSize:11,color:T.lgray,textTransform:'capitalize'}}>{item.material} · {item.occasion}</p>
//                       </span>
//                       <span style={{flex:1,fontSize:12,color:T.gray,textTransform:'capitalize'}}>{item.category}</span>
//                       <span style={{flex:.8,fontFamily:T.serif,fontSize:14,color:T.black}}>Rs.{Number(item.price||0).toLocaleString()}</span>
//                       <span style={{flex:.8}}>
//                         <span style={{fontSize:10,letterSpacing:1,padding:'3px 8px',border:`1px solid ${item.is_sold?`${T.red}44`:`${T.green}44`}`,background:item.is_sold?`${T.red}0A`:`${T.green}0A`,color:item.is_sold?T.red:T.green}}>
//                           {item.is_sold?'Sold':'Available'}
//                         </span>
//                       </span>
//                       <span style={{flex:2,display:'flex',gap:6,flexWrap:'wrap'}}>
//                         <button style={sd.editBtn}   onClick={()=>openEdit(item)}>Edit</button>
//                         <button style={sd.actionBtn} onClick={()=>toggleSold(item)}>{item.is_sold?'Restore':'Mark Sold'}</button>
//                         <button style={sd.deleteBtn} onClick={()=>deleteItem(item.id)}>Delete</button>
//                       </span>
//                     </div>
//                   ))}
//                 </div>
//               </div>
//             )}

//             {/* USERS */}
//             {activeTab==='users' && (
//               <div>
//                 <h2 style={sd.pageTitle}>Registered Users</h2>
//                 <div style={sd.table}>
//                   <div style={sd.tableHead}>
//                     <span style={{flex:.5}}>#</span>
//                     <span style={{flex:2}}>Name</span>
//                     <span style={{flex:2.5}}>Email</span>
//                     <span style={{flex:1}}>Role</span>
//                     <span style={{flex:1.5}}>Joined</span>
//                   </div>
//                   {users.map((u,idx)=>(
//                     <div key={u.id} style={sd.tableRow}>
//                       <span style={{flex:.5,color:T.lgray,fontSize:12}}>{idx+1}</span>
//                       <span style={{flex:2,fontSize:13,color:T.black}}>{u.name}</span>
//                       <span style={{flex:2.5,fontSize:12,color:T.gray}}>{u.email}</span>
//                       <span style={{flex:1}}>
//                         <span style={{fontSize:10,letterSpacing:1,padding:'3px 8px',border:`1px solid ${u.role==='admin'?`${T.gold}44`:T.border}`,color:u.role==='admin'?T.gold:T.gray}}>
//                           {u.role}
//                         </span>
//                       </span>
//                       <span style={{flex:1.5,fontSize:12,color:T.lgray}}>{new Date(u.created_at).toLocaleDateString()}</span>
//                     </div>
//                   ))}
//                 </div>
//               </div>
//             )}

//             {/* SALES */}
//             {activeTab==='sales' && (
//               <div>
//                 <h2 style={sd.pageTitle}>Sales Analytics</h2>
//                 <div style={{background:T.bg,border:`1px solid ${T.border}`,padding:'32px',marginBottom:32}}>
//                   <h3 style={{fontFamily:T.serif,fontSize:20,fontWeight:400,color:T.black,marginBottom:24}}>Daily Revenue — Last 30 Days</h3>
//                   {sales.length===0
//                     ? <p style={{color:T.lgray,textAlign:'center',padding:40}}>No sales data yet.</p>
//                     : (
//                       <div style={{display:'flex',alignItems:'flex-end',gap:6,height:220,overflowX:'auto',paddingBottom:8}}>
//                         {[...sales].reverse().map((day,i)=>(
//                           <div key={i} style={{display:'flex',flexDirection:'column',alignItems:'center',gap:4,minWidth:44}}>
//                             <div style={{display:'flex',alignItems:'flex-end',height:180}}>
//                               <div style={{width:28,background:T.black,borderRadius:'2px 2px 0 0',height:`${Math.max(4,(Number(day.revenue)/maxRev)*180)}px`,transition:'height .3s'}}/>
//                             </div>
//                             <p style={{fontSize:9,color:T.lgray,textAlign:'center',whiteSpace:'nowrap'}}>
//                               {new Date(day.date).toLocaleDateString('en',{month:'short',day:'numeric'})}
//                             </p>
//                             <p style={{fontSize:9,color:T.lgray,textAlign:'center'}}>Rs.{Number(day.revenue||0).toLocaleString()}</p>
//                           </div>
//                         ))}
//                       </div>
//                     )
//                   }
//                 </div>
//                 <div style={sd.statsGrid}>
//                   {[
//                     {label:'Total Orders', value:orders.length,                                    color:T.black},
//                     {label:'Confirmed',    value:orders.filter(o=>o.status==='confirmed').length,   color:T.green},
//                     {label:'Pending',      value:orders.filter(o=>o.status==='pending').length,     color:T.orange},
//                     {label:'Cancelled',    value:orders.filter(o=>o.status==='cancelled').length,   color:T.red},
//                   ].map(st=>(
//                     <div key={st.label} style={sd.statCard}>
//                       <p style={{fontSize:10,letterSpacing:2,color:T.lgray,textTransform:'uppercase',marginBottom:12}}>{st.label}</p>
//                       <p style={{fontFamily:T.serif,fontSize:32,color:st.color}}>{st.value}</p>
//                     </div>
//                   ))}
//                 </div>
//               </div>
//             )}
//           </>
//         )}
//       </main>

//       {/* ── FORM MODAL ── */}
//       {showForm && (
//         <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.4)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:20}} onClick={()=>setShowForm(false)}>
//           <div style={{background:T.bg,width:'100%',maxWidth:640,maxHeight:'90vh',overflowY:'auto'}} onClick={e=>e.stopPropagation()}>
//             <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'24px 32px',borderBottom:`1px solid ${T.border}`}}>
//               <h2 style={{fontFamily:T.serif,fontSize:22,fontWeight:400,color:T.black}}>
//                 {editItem?'Edit Jewellery':'Add New Jewellery'}
//               </h2>
//               <button style={{background:'transparent',border:`1px solid ${T.border}`,color:T.gray,width:30,height:30,cursor:'pointer',fontSize:13}} onClick={()=>setShowForm(false)}>✕</button>
//             </div>
//             <form onSubmit={handleSubmit} style={{padding:32,display:'flex',flexDirection:'column',gap:20}}>
//               <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20}}>
//                 <Field label="Name *"><input style={fm.inp} name="name" value={form.name} onChange={e=>setForm({...form,[e.target.name]:e.target.value})} placeholder="e.g. Diamond Cluster Necklace" required/></Field>
//                 <Field label="Price (Rs.) *"><input style={fm.inp} name="price" type="number" value={form.price} onChange={e=>setForm({...form,[e.target.name]:e.target.value})} placeholder="e.g. 5000" min="0" required/></Field>
//               </div>
//               <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20}}>
//                 <Field label="Category *"><select style={fm.sel} name="category" value={form.category} onChange={e=>setForm({...form,[e.target.name]:e.target.value})}>{opts.category.map(o=><option key={o} value={o}>{o}</option>)}</select></Field>
//                 <Field label="Style *"><select style={fm.sel} name="style" value={form.style} onChange={e=>setForm({...form,[e.target.name]:e.target.value})}>{opts.style.map(o=><option key={o} value={o}>{o}</option>)}</select></Field>
//               </div>
//               <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20}}>
//                 <Field label="Weight *"><select style={fm.sel} name="weight_type" value={form.weight_type} onChange={e=>setForm({...form,[e.target.name]:e.target.value})}>{opts.weight_type.map(o=><option key={o} value={o}>{o}</option>)}</select></Field>
//                 <Field label="Type *"><select style={fm.sel} name="type" value={form.type} onChange={e=>setForm({...form,[e.target.name]:e.target.value})}>{opts.type.map(o=><option key={o} value={o}>{o}</option>)}</select></Field>
//               </div>
//               <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20}}>
//                 <Field label="Occasion *"><select style={fm.sel} name="occasion" value={form.occasion} onChange={e=>setForm({...form,[e.target.name]:e.target.value})}>{opts.occasion.map(o=><option key={o} value={o}>{o}</option>)}</select></Field>
//                 <Field label="Color *"><input style={fm.inp} name="color" value={form.color} onChange={e=>setForm({...form,[e.target.name]:e.target.value})} placeholder="e.g. gold, white" required/></Field>
//               </div>
//               <Field label="Material *"><input style={fm.inp} name="material" value={form.material} onChange={e=>setForm({...form,[e.target.name]:e.target.value})} placeholder="e.g. gold, diamond, kundan" required/></Field>
//               <Field label="Image File *">
//                 <input ref={fileInputRef} type="file" accept="image/*" style={{display:'none'}} onChange={handleFile}/>
//                 <div style={{display:'flex',gap:8}}>
//                   <input style={{...fm.inp,flex:1}} name="image_path" value={form.image_path} onChange={e=>setForm({...form,[e.target.name]:e.target.value})} placeholder="data/jewellery/necklaces/necklace1.png" required/>
//                   <button type="button" style={fm.browse} onClick={()=>fileInputRef.current.click()}>📁 Browse</button>
//                 </div>
//                 <p style={{fontSize:11,color:T.lgray,marginTop:4}}>File must be inside <code>data/jewellery/necklaces/</code> or <code>data/jewellery/earrings/</code></p>
//               </Field>
//               {form.image_path && (
//                 <div style={{background:T.bg2,border:`1px solid ${T.border}`,padding:16,display:'flex',flexDirection:'column',gap:10,alignItems:'center'}}>
//                   <p style={{fontSize:11,color:T.lgray,letterSpacing:1,textTransform:'uppercase'}}>Preview</p>
//                   <img src={`http://localhost:8000/${form.image_path.replace(/\\/g,'/')}`} alt="preview"
//                     style={{maxHeight:120,maxWidth:'100%',objectFit:'contain'}} onError={e=>e.target.style.display='none'}/>
//                 </div>
//               )}
//               <div style={{display:'flex',gap:12,justifyContent:'flex-end',paddingTop:20,borderTop:`1px solid ${T.border}`}}>
//                 <button type="button" style={fm.cancel} onClick={()=>setShowForm(false)}>Cancel</button>
//                 <button type="submit" style={fm.submit}>{editItem?'Save Changes':'Add Jewellery'}</button>
//               </div>
//             </form>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }

// function Field({ label, children }) {
//   return (
//     <div style={{display:'flex',flexDirection:'column',gap:8}}>
//       <label style={{fontSize:10,letterSpacing:2,color:T.gray,textTransform:'uppercase'}}>{label}</label>
//       {children}
//     </div>
//   );
// }

// function OrdersTable({ orders, onConfirm, onCancel }) {
//   if (!orders.length) return <p style={{color:T.lgray,padding:'40px 0',textAlign:'center',fontFamily:T.serif,fontSize:16}}>No orders found.</p>;
//   // const sc = {pending:T.orange,payment_pending:T.gold,confirmed:T.green,cancelled:T.red};

//    const sc = {
//     pending:         T.orange,
//     payment_pending: T.gold,
//     confirmed:       T.green,
//     cancelled:       T.red,
//     cod_pending:     '#8888FF',
//   };

//   return (
//     <div style={sd.table}>
//       <div style={sd.tableHead}>
//         <span style={{flex:.5}}>#</span>
//         <span style={{flex:2}}>Customer</span>
//         <span style={{flex:2.5}}>Item</span>
//         <span style={{flex:1}}>Amount</span>
//         <span style={{flex:1}}>Status</span>
//         <span style={{flex:1.5}}>Actions</span>
//       </div>
//       {orders.map(o=>(
//         <div key={o.id} style={sd.tableRow}>
//           <span style={{flex:.5,color:T.lgray,fontSize:12}}>{o.id}</span>
//           <span style={{flex:2}}>
//             <p style={{fontSize:13,color:T.black}}>{o.user_name}</p>
//             <p style={{fontSize:11,color:T.lgray}}>{o.user_email}</p>
//           </span>
//           <span style={{flex:2.5,fontSize:13,color:T.gray}}>{o.jewellery_name}</span>
//           <span style={{flex:1,fontFamily:T.serif,fontSize:14,color:T.black}}>Rs.{Number(o.amount).toLocaleString()}</span>
//           <span style={{flex:1}}>
//             <span style={{fontSize:10,letterSpacing:1,padding:'3px 10px',border:`1px solid ${sc[o.status]||T.lgray}44`,background:`${sc[o.status]||T.lgray}0D`,color:sc[o.status]||T.lgray,textTransform:'uppercase'}}>
//               {o.status?.replace('_',' ')}
//             </span>
//           </span>
//           <span style={{flex:1.5,display:'flex',gap:6}}>
//             {/* {(o.status==='pending'||o.status==='payment_pending') && (
//               <>
//                 <button style={sd.confirmBtn} onClick={()=>onConfirm(o.id)}>Confirm</button>
//                 <button style={sd.cancelBtn}  onClick={()=>onCancel(o.id)}>Cancel</button>
//               </>
//             )}
//             {o.status==='confirmed' && <span style={{color:T.green,fontSize:12}}>✓ Done</span>}
//             {o.status==='cancelled' && <span style={{color:T.lgray,fontSize:12}}>✗ Cancelled</span>} */}


//            {(o.status === 'pending' || o.status === 'payment_pending' || o.status === 'cod_pending') && (
//               <>
//                 <button style={sd.confirmBtn} onClick={() => onConfirm(o.id)}>Confirm</button>
//                 <button style={sd.cancelBtn}  onClick={() => onCancel(o.id)}>Cancel</button>
//               </>
//             )}
//             {o.status === 'confirmed' && <span style={{ color: T.green, fontSize: 12 }}>✓ Done</span>}
//             {o.status === 'cancelled' && <span style={{ color: T.lgray, fontSize: 12 }}>✗ Cancelled</span>}


//           </span>
//         </div>
//       ))}
//     </div>
//   );
// }

// const sd = {
//   sidebar:    {width:220,background:T.bg,borderRight:`1px solid ${T.border}`,display:'flex',flexDirection:'column',position:'sticky',top:0,height:'100vh'},
//   sideTop:    {padding:'32px 24px',borderBottom:`1px solid ${T.border}`},
//   tabOn:      {background:T.black,border:'none',color:'#fff',padding:'12px 24px',textAlign:'left',cursor:'pointer',fontSize:12,letterSpacing:1,width:'100%',display:'block'},
//   tabOff:     {background:'transparent',border:'none',color:T.gray,padding:'12px 24px',textAlign:'left',cursor:'pointer',fontSize:12,letterSpacing:1,width:'100%',display:'block',transition:'color .2s'},
//   sideBot:    {padding:'24px',display:'flex',flexDirection:'column',gap:8,borderTop:`1px solid ${T.border}`},
//   sideBtn:    {background:'transparent',border:`1px solid ${T.border}`,color:T.gray,padding:'8px',fontSize:11,letterSpacing:1,textTransform:'uppercase',cursor:'pointer'},
//   pageTitle:  {fontFamily:T.serif,fontSize:32,fontWeight:400,color:T.black,marginBottom:32},
//   statsGrid:  {display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:1,marginBottom:40,border:`1px solid ${T.border}`},
//   statCard:   {background:T.bg,padding:'24px 28px',borderRight:`1px solid ${T.border}`},
//   addBtn:     {background:T.black,color:'#fff',border:'none',padding:'12px 24px',fontSize:11,letterSpacing:2,textTransform:'uppercase',cursor:'pointer',fontWeight:500},
//   table:      {background:T.bg,border:`1px solid ${T.border}`,overflow:'hidden'},
//   tableHead:  {display:'flex',alignItems:'center',padding:'12px 20px',borderBottom:`1px solid ${T.border}`,fontSize:9,letterSpacing:2,color:T.lgray,textTransform:'uppercase',background:T.bg2},
//   tableRow:   {display:'flex',alignItems:'center',padding:'14px 20px',borderBottom:`1px solid ${T.border}`,transition:'background .15s',background:T.bg},
//   editBtn:    {background:'transparent',border:`1px solid ${T.border}`,color:T.gray,padding:'5px 12px',fontSize:10,letterSpacing:1,textTransform:'uppercase',cursor:'pointer'},
//   actionBtn:  {background:'transparent',border:`1px solid ${T.border}`,color:T.gray,padding:'5px 10px',fontSize:10,letterSpacing:1,textTransform:'uppercase',cursor:'pointer'},
//   deleteBtn:  {background:`${T.red}0A`,border:`1px solid ${T.red}44`,color:T.red,padding:'5px 10px',fontSize:10,letterSpacing:1,textTransform:'uppercase',cursor:'pointer'},
//   confirmBtn: {background:`${T.green}0A`,border:`1px solid ${T.green}44`,color:T.green,padding:'5px 12px',fontSize:10,letterSpacing:1,textTransform:'uppercase',cursor:'pointer'},
//   cancelBtn:  {background:`${T.red}0A`,border:`1px solid ${T.red}44`,color:T.red,padding:'5px 12px',fontSize:10,letterSpacing:1,textTransform:'uppercase',cursor:'pointer'},
// };

// const fm = {
//   inp:    {background:T.bg,border:`1px solid ${T.border}`,color:T.black,padding:'11px 14px',fontSize:13,fontFamily:T.sans,outline:'none',width:'100%'},
//   sel:    {background:T.bg,border:`1px solid ${T.border}`,color:T.black,padding:'11px 14px',fontSize:13,fontFamily:T.sans,outline:'none',width:'100%',cursor:'pointer'},
//   browse: {background:T.bg2,border:`1px solid ${T.border}`,color:T.gray,padding:'11px 16px',fontSize:12,cursor:'pointer',whiteSpace:'nowrap',flexShrink:0},
//   cancel: {background:'transparent',border:`1px solid ${T.border}`,color:T.gray,padding:'11px 24px',fontSize:11,letterSpacing:2,textTransform:'uppercase',cursor:'pointer'},
//   submit: {background:T.black,color:'#fff',border:'none',padding:'11px 28px',fontSize:11,letterSpacing:2,textTransform:'uppercase',cursor:'pointer',fontWeight:500},
// };

import { useState, useEffect, useRef } from 'react';
import { useNavigate }                  from 'react-router-dom';
import { useAuth }                      from '../context/AuthContext';
import API                              from '../api/axios';
import { T }                            from '../theme';

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate         = useNavigate();
  const fileInputRef     = useRef(null);
  const [activeTab, setActiveTab] = useState('overview');

  const [stats,   setStats]   = useState(null);
  const [orders,  setOrders]  = useState([]);
  const [items,   setItems]   = useState([]);
  const [users,   setUsers]   = useState([]);
  const [sales,   setSales]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast,   setToast]   = useState('');
  const [showForm,setShowForm]= useState(false);
  const [editItem,setEditItem]= useState(null);
  const [form,    setForm]    = useState(emptyForm());

  function emptyForm() {
    return { name:'', category:'necklaces', style:'modern', color:'', weight_type:'light', occasion:'casual', material:'', type:'long', price:'', image_path:'' };
  }

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [d,o,it,u,sl] = await Promise.all([
        API.get('/api/admin/dashboard'), API.get('/api/admin/orders'),
        API.get('/api/admin/jewellery'), API.get('/api/admin/users'), API.get('/api/admin/sales'),
      ]);
      setStats(d.data); setOrders(o.data.orders||[]); setItems(it.data.items||[]);
      setUsers(u.data.users||[]); setSales(sl.data.daily_sales||[]);
    } catch(e){ console.error(e); }
    finally { setLoading(false); }
  };

  const openAdd  = () => { setEditItem(null); setForm(emptyForm()); setShowForm(true); };
  const openEdit = (item) => {
    setEditItem(item);
    setForm({ name:item.name||'', category:item.category||'necklaces', style:item.style||'modern',
      color:item.color||'', weight_type:item.weight_type||'light', occasion:item.occasion||'casual',
      material:item.material||'', type:item.type||'long', price:item.price||'', image_path:item.image_path||'' });
    setShowForm(true);
  };

  const handleFile = (e) => {
    const file = e.target.files[0]; if (!file) return;
    const cat  = form.category === 'earrings' ? 'earrings' : 'necklaces';
    setForm(p => ({ ...p, image_path: `data/jewellery/${cat}/${file.name}` }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { ...form, price: parseFloat(form.price) };
    try {
      if (editItem) await API.put(`/api/admin/jewellery/${editItem.id}`, payload);
      else          await API.post('/api/admin/jewellery', payload);
      setShowForm(false); fetchAll();
      showToast(editItem ? 'Item updated successfully.' : 'Item added successfully.');
    } catch(err) { showToast('Failed — ' + (err.response?.data?.detail||'check all fields.')); }
  };

  const deleteItem  = async (id) => {
    if (!window.confirm('Delete this item? Cannot be undone.')) return;
    try { await API.delete(`/api/admin/jewellery/${id}`); fetchAll(); showToast('Item deleted.'); }
    catch { showToast('Failed to delete.'); }
  };
  const toggleSold  = async (item) => {
    try { await API.put(`/api/admin/jewellery/${item.id}`, {is_sold:!item.is_sold}); fetchAll(); showToast(`Marked as ${!item.is_sold?'sold':'available'}.`); }
    catch { showToast('Failed.'); }
  };
  const confirmOrder = async (id) => { try { await API.put(`/api/admin/orders/${id}`,{status:'confirmed'}); fetchAll(); showToast('Order confirmed.'); } catch{ showToast('Failed.'); }};
  const cancelOrder  = async (id) => { try { await API.put(`/api/admin/orders/${id}`,{status:'cancelled'}); fetchAll(); showToast('Order cancelled.'); } catch{ showToast('Failed.'); }};
  const showToast    = (m) => { setToast(m); setTimeout(()=>setToast(''),3500); };

  const imgUrl = (path) => {
    if (!path) return null;
    const n = path.replace(/\\/g,'/');
    return `http://localhost:8000/${n}`;
  };

  const tabs = [
    {id:'overview',label:'Overview'}, {id:'orders',label:'Orders'},
    {id:'jewellery',label:'Jewellery'}, {id:'users',label:'Users'}, {id:'sales',label:'Sales'},
  ];
  const opts = {
    category:['necklaces','earrings'], style:['modern','traditional'],
    weight_type:['light','medium','heavy'], occasion:['casual','party','wedding','festival','formal'],
    type:['long','short','round','choker','drop'],
  };

  return (
    <div style={{display:'flex',minHeight:'100vh',background:T.bg,color:T.black,fontFamily:T.sans}}>

      {/* ── SIDEBAR ── */}
      <aside style={sd.sidebar}>
        <div style={sd.sideTop}>
          <p style={{fontFamily:T.serif,fontSize:20,letterSpacing:6,color:T.black,marginBottom:4}}>AURA</p>
          <p style={{fontSize:9,letterSpacing:3,color:T.lgray,textTransform:'uppercase',marginBottom:16}}>Admin Panel</p>
          <p style={{fontFamily:T.serif,fontSize:13,fontStyle:'italic',color:T.gray}}>Hello, {user?.name}</p>
        </div>

        <nav style={{flex:1,padding:'8px 0'}}>
          {tabs.map(t => (
            <button key={t.id} style={activeTab===t.id ? sd.tabOn : sd.tabOff}
              onClick={()=>setActiveTab(t.id)}>
              {t.label}
            </button>
          ))}
        </nav>

        <div style={sd.sideBot}>
          <button style={sd.sideBtn} onClick={()=>navigate('/')}>View Site</button>
          <button style={{...sd.sideBtn,color:T.red,borderColor:`${T.red}44`}} onClick={()=>{logout();navigate('/login');}}>Sign Out</button>
        </div>
      </aside>

      {/* ── MAIN ── */}
      <main style={{flex:1,padding:'40px 48px',overflowY:'auto',background:T.bg2}}>

        {toast && (
          <div style={{position:'fixed',top:24,right:24,background:T.black,color:'#fff',padding:'12px 24px',fontSize:13,zIndex:9999,letterSpacing:1}}>
            {toast}
          </div>
        )}

        {loading ? (
          <div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',height:'60vh',gap:16}}>
            <div style={{width:32,height:32,border:`2px solid ${T.border}`,borderTop:`2px solid ${T.gold}`,borderRadius:'50%',animation:'spin 1s linear infinite'}}/>
            <p style={{color:T.lgray,fontSize:13,letterSpacing:1}}>Loading...</p>
          </div>
        ) : (
          <>
            {/* OVERVIEW */}
            {activeTab==='overview' && stats && (
              <div>
                <h2 style={sd.pageTitle}>Dashboard Overview</h2>
                <div style={sd.statsGrid}>
                  {[
                    {label:'Total Items',   value:stats.total_items,     color:T.black},
                    {label:'Available',     value:stats.available_items, color:T.green},
                    {label:'Out of Stock',  value:stats.sold_items,      color:T.red},
                    {label:'Total Users',   value:stats.total_users,     color:T.black},
                    {label:'Revenue',       value:`Rs.${Number(stats.total_revenue||0).toLocaleString()}`, color:T.gold},
                    {label:'Pending',       value:stats.pending_count,   color:T.orange},
                  ].map(st=>(
                    <div key={st.label} style={sd.statCard}>
                      <p style={{fontSize:10,letterSpacing:2,color:T.lgray,textTransform:'uppercase',marginBottom:12}}>{st.label}</p>
                      <p style={{fontFamily:T.serif,fontSize:32,color:st.color}}>{st.value}</p>
                    </div>
                  ))}
                </div>
                {stats.pending_count>0 && (
                  <div style={{background:`${T.orange}0D`,border:`1px solid ${T.orange}44`,padding:'20px 24px',display:'flex',gap:16,alignItems:'center',marginBottom:40}}>
                    <span style={{color:T.orange,fontSize:20}}>⚠</span>
                    <div>
                      <p style={{color:T.orange,fontSize:14,fontFamily:T.serif,marginBottom:4}}>{stats.pending_count} order{stats.pending_count>1?'s':''} awaiting confirmation</p>
                      <button style={{background:'transparent',border:`1px solid ${T.orange}`,color:T.orange,padding:'5px 14px',fontSize:11,letterSpacing:1,textTransform:'uppercase',cursor:'pointer'}} onClick={()=>setActiveTab('orders')}>Review Orders →</button>
                    </div>
                  </div>
                )}
                <h3 style={{fontFamily:T.serif,fontSize:20,color:T.black,marginBottom:20,fontWeight:400}}>Recent Orders</h3>
                <OrdersTable orders={orders.slice(0,5)} onConfirm={confirmOrder} onCancel={cancelOrder}/>
              </div>
            )}

            {/* ORDERS */}
            {activeTab==='orders' && (
              <div>
                <h2 style={sd.pageTitle}>All Orders</h2>
                <OrdersTable orders={orders} onConfirm={confirmOrder} onCancel={cancelOrder}/>
              </div>
            )}

            {/* JEWELLERY */}
            {activeTab==='jewellery' && (
              <div>
                <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:8}}>
                  <h2 style={{...sd.pageTitle,marginBottom:0}}>Jewellery Management</h2>
                  <button style={sd.addBtn} onClick={openAdd}>+ Add New Item</button>
                </div>
                <p style={{fontSize:11,color:T.lgray,letterSpacing:1,marginBottom:28}}>{items.length} items in database</p>

                <div style={sd.table}>
                  <div style={sd.tableHead}>
                    <span style={{flex:.4}}>#</span>
                    <span style={{flex:.7}}>Image</span>
                    <span style={{flex:2}}>Name</span>
                    <span style={{flex:1}}>Category</span>
                    <span style={{flex:.8}}>Price</span>
                    <span style={{flex:.8}}>Status</span>
                    <span style={{flex:2}}>Actions</span>
                  </div>
                  {items.map((item,idx)=>(
                    <div key={item.id} style={{...sd.tableRow,opacity:item.is_sold?.6:1}}>
                      <span style={{flex:.4,color:T.lgray,fontSize:12}}>{idx+1}</span>
                      <span style={{flex:.7}}>
                        <div style={{width:44,height:44,background:T.bg2,border:`1px solid ${T.border}`,display:'flex',alignItems:'center',justifyContent:'center',overflow:'hidden'}}>
                          {imgUrl(item.image_path)
                            ? <img src={imgUrl(item.image_path)} alt={item.name} style={{width:'100%',height:'100%',objectFit:'contain',filter:item.is_sold?'grayscale(70%)':'none'}} onError={e=>e.target.style.display='none'}/>
                            : <span style={{color:T.goldL,fontSize:16,opacity:.4}}>✦</span>}
                        </div>
                      </span>
                      <span style={{flex:2}}>
                        <p style={{fontSize:13,color:T.black,marginBottom:2}}>{item.name}</p>
                        <p style={{fontSize:11,color:T.lgray,textTransform:'capitalize'}}>{item.material} · {item.occasion}</p>
                      </span>
                      <span style={{flex:1,fontSize:12,color:T.gray,textTransform:'capitalize'}}>{item.category}</span>
                      <span style={{flex:.8,fontFamily:T.serif,fontSize:14,color:T.black}}>Rs.{Number(item.price||0).toLocaleString()}</span>
                      <span style={{flex:.8}}>
                        <span style={{fontSize:10,letterSpacing:1,padding:'3px 8px',border:`1px solid ${item.is_sold?`${T.red}44`:`${T.green}44`}`,background:item.is_sold?`${T.red}0A`:`${T.green}0A`,color:item.is_sold?T.red:T.green}}>
                          {item.is_sold?'Sold':'Available'}
                        </span>
                      </span>
                      <span style={{flex:2,display:'flex',gap:6,flexWrap:'wrap'}}>
                        <button style={sd.editBtn}   onClick={()=>openEdit(item)}>Edit</button>
                        <button style={sd.actionBtn} onClick={()=>toggleSold(item)}>{item.is_sold?'Restore':'Mark Sold'}</button>
                        <button style={sd.deleteBtn} onClick={()=>deleteItem(item.id)}>Delete</button>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* USERS */}
            {activeTab==='users' && (
              <div>
                <h2 style={sd.pageTitle}>Registered Users</h2>
                <div style={sd.table}>
                  <div style={sd.tableHead}>
                    <span style={{flex:.5}}>#</span>
                    <span style={{flex:2}}>Name</span>
                    <span style={{flex:2.5}}>Email</span>
                    <span style={{flex:1}}>Role</span>
                    <span style={{flex:1.5}}>Joined</span>
                  </div>
                  {users.map((u,idx)=>(
                    <div key={u.id} style={sd.tableRow}>
                      <span style={{flex:.5,color:T.lgray,fontSize:12}}>{idx+1}</span>
                      <span style={{flex:2,fontSize:13,color:T.black}}>{u.name}</span>
                      <span style={{flex:2.5,fontSize:12,color:T.gray}}>{u.email}</span>
                      <span style={{flex:1}}>
                        <span style={{fontSize:10,letterSpacing:1,padding:'3px 8px',border:`1px solid ${u.role==='admin'?`${T.gold}44`:T.border}`,color:u.role==='admin'?T.gold:T.gray}}>
                          {u.role}
                        </span>
                      </span>
                      <span style={{flex:1.5,fontSize:12,color:T.lgray}}>{new Date(u.created_at).toLocaleDateString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SALES */}
            {activeTab==='sales' && (
              <div>
                <h2 style={sd.pageTitle}>Sales Analytics</h2>
                <SalesLineChart sales={sales} />
                <div style={sd.statsGrid}>
                  {[
                    {label:'Total Orders', value:orders.length,                                    color:T.black},
                    {label:'Confirmed',    value:orders.filter(o=>o.status==='confirmed').length,   color:T.green},
                    {label:'Pending',      value:orders.filter(o=>o.status==='pending').length,     color:'#8888FF'},
                    {label:'Cancelled',    value:orders.filter(o=>o.status==='cancelled').length,   color:T.red},
                  ].map(st=>(
                    <div key={st.label} style={sd.statCard}>
                      <p style={{fontSize:10,letterSpacing:2,color:T.lgray,textTransform:'uppercase',marginBottom:12}}>{st.label}</p>
                      <p style={{fontFamily:T.serif,fontSize:32,color:st.color}}>{st.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* ── FORM MODAL ── */}
      {showForm && (
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.4)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:20}} onClick={()=>setShowForm(false)}>
          <div style={{background:T.bg,width:'100%',maxWidth:640,maxHeight:'90vh',overflowY:'auto'}} onClick={e=>e.stopPropagation()}>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'24px 32px',borderBottom:`1px solid ${T.border}`}}>
              <h2 style={{fontFamily:T.serif,fontSize:22,fontWeight:400,color:T.black}}>
                {editItem?'Edit Jewellery':'Add New Jewellery'}
              </h2>
              <button style={{background:'transparent',border:`1px solid ${T.border}`,color:T.gray,width:30,height:30,cursor:'pointer',fontSize:13}} onClick={()=>setShowForm(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit} style={{padding:32,display:'flex',flexDirection:'column',gap:20}}>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20}}>
                <Field label="Name *"><input style={fm.inp} name="name" value={form.name} onChange={e=>setForm({...form,[e.target.name]:e.target.value})} placeholder="e.g. Diamond Cluster Necklace" required/></Field>
                <Field label="Price (Rs.) *"><input style={fm.inp} name="price" type="number" value={form.price} onChange={e=>setForm({...form,[e.target.name]:e.target.value})} placeholder="e.g. 5000" min="0" required/></Field>
              </div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20}}>
                <Field label="Category *"><select style={fm.sel} name="category" value={form.category} onChange={e=>setForm({...form,[e.target.name]:e.target.value})}>{opts.category.map(o=><option key={o} value={o}>{o}</option>)}</select></Field>
                <Field label="Style *"><select style={fm.sel} name="style" value={form.style} onChange={e=>setForm({...form,[e.target.name]:e.target.value})}>{opts.style.map(o=><option key={o} value={o}>{o}</option>)}</select></Field>
              </div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20}}>
                <Field label="Weight *"><select style={fm.sel} name="weight_type" value={form.weight_type} onChange={e=>setForm({...form,[e.target.name]:e.target.value})}>{opts.weight_type.map(o=><option key={o} value={o}>{o}</option>)}</select></Field>
                <Field label="Type *"><select style={fm.sel} name="type" value={form.type} onChange={e=>setForm({...form,[e.target.name]:e.target.value})}>{opts.type.map(o=><option key={o} value={o}>{o}</option>)}</select></Field>
              </div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20}}>
                <Field label="Occasion *"><select style={fm.sel} name="occasion" value={form.occasion} onChange={e=>setForm({...form,[e.target.name]:e.target.value})}>{opts.occasion.map(o=><option key={o} value={o}>{o}</option>)}</select></Field>
                <Field label="Color *"><input style={fm.inp} name="color" value={form.color} onChange={e=>setForm({...form,[e.target.name]:e.target.value})} placeholder="e.g. gold, white" required/></Field>
              </div>
              <Field label="Material *"><input style={fm.inp} name="material" value={form.material} onChange={e=>setForm({...form,[e.target.name]:e.target.value})} placeholder="e.g. gold, diamond, kundan" required/></Field>
              <Field label="Image File *">
                <input ref={fileInputRef} type="file" accept="image/*" style={{display:'none'}} onChange={handleFile}/>
                <div style={{display:'flex',gap:8}}>
                  <input style={{...fm.inp,flex:1}} name="image_path" value={form.image_path} onChange={e=>setForm({...form,[e.target.name]:e.target.value})} placeholder="data/jewellery/necklaces/necklace1.png" required/>
                  <button type="button" style={fm.browse} onClick={()=>fileInputRef.current.click()}>📁 Browse</button>
                </div>
                <p style={{fontSize:11,color:T.lgray,marginTop:4}}>File must be inside <code>data/jewellery/necklaces/</code> or <code>data/jewellery/earrings/</code></p>
              </Field>
              {form.image_path && (
                <div style={{background:T.bg2,border:`1px solid ${T.border}`,padding:16,display:'flex',flexDirection:'column',gap:10,alignItems:'center'}}>
                  <p style={{fontSize:11,color:T.lgray,letterSpacing:1,textTransform:'uppercase'}}>Preview</p>
                  <img src={`http://localhost:8000/${form.image_path.replace(/\\/g,'/')}`} alt="preview"
                    style={{maxHeight:120,maxWidth:'100%',objectFit:'contain'}} onError={e=>e.target.style.display='none'}/>
                </div>
              )}
              <div style={{display:'flex',gap:12,justifyContent:'flex-end',paddingTop:20,borderTop:`1px solid ${T.border}`}}>
                <button type="button" style={fm.cancel} onClick={()=>setShowForm(false)}>Cancel</button>
                <button type="submit" style={fm.submit}>{editItem?'Save Changes':'Add Jewellery'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`@keyframes spin { to { transform:rotate(360deg); } }`}</style>
    </div>
  );
}

// ── Sales Line Chart — pure SVG, no library ───────
function SalesLineChart({ sales }) {
  const [tooltip, setTooltip] = useState(null);

  if (!sales || sales.length === 0) {
    return (
      <div style={{background:T.bg,border:`1px solid ${T.border}`,padding:'40px',textAlign:'center',marginBottom:32}}>
        <p style={{color:T.lgray,fontFamily:T.serif,fontSize:16}}>No sales data available yet.</p>
      </div>
    );
  }

  // show last 30 days in chronological order (oldest → newest)
  const data    = [...sales].reverse().slice(-30);
  const W       = 720;
  const H       = 260;
  const padL    = 72;
  const padR    = 24;
  const padT    = 24;
  const padB    = 52;
  const chartW  = W - padL - padR;
  const chartH  = H - padT - padB;

  const revenues = data.map(d => Number(d.revenue) || 0);
  const maxRev   = Math.max(...revenues, 1);
  const minRev   = 0;

  // convert data point to SVG coordinates
  const xOf = (i) => padL + (i / (data.length - 1 || 1)) * chartW;
  const yOf = (v) => padT + chartH - ((v - minRev) / (maxRev - minRev)) * chartH;

  // build line path
  const linePath = data.map((d, i) => {
    const x = xOf(i);
    const y = yOf(Number(d.revenue) || 0);
    return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');

  // build area fill path (close below x-axis)
  const areaPath = linePath
    + ` L ${xOf(data.length - 1).toFixed(1)} ${(padT + chartH).toFixed(1)}`
    + ` L ${xOf(0).toFixed(1)} ${(padT + chartH).toFixed(1)} Z`;

  // y-axis grid lines (5 levels)
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(t => ({
    y:     padT + chartH - t * chartH,
    value: Math.round(minRev + t * (maxRev - minRev)),
  }));

  // x-axis labels — show every 5th or every other depending on count
  const step = data.length > 20 ? 5 : data.length > 10 ? 3 : 1;

  const totalRevenue = revenues.reduce((a, b) => a + b, 0);
  const avgRevenue   = revenues.length ? Math.round(totalRevenue / revenues.length) : 0;
  const peakDay      = data[revenues.indexOf(Math.max(...revenues))];

  return (
    <div style={{background:T.bg,border:`1px solid ${T.border}`,padding:'28px 32px',marginBottom:32}}>

      {/* header row */}
      <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:24}}>
        <div>
          <h3 style={{fontFamily:T.serif,fontSize:22,fontWeight:400,color:T.black,marginBottom:4}}>
            Revenue Trend
          </h3>
          <p style={{fontSize:11,color:T.lgray,letterSpacing:1}}>
            LAST {data.length} DAYS · CONFIRMED ORDERS ONLY
          </p>
        </div>
        {/* summary pills */}
        <div style={{display:'flex',gap:12}}>
          <div style={{textAlign:'right'}}>
            <p style={{fontSize:9,letterSpacing:2,color:T.lgray,textTransform:'uppercase',marginBottom:4}}>Total Revenue</p>
            <p style={{fontFamily:T.serif,fontSize:20,color:T.black}}>Rs.{totalRevenue.toLocaleString()}</p>
          </div>
          <div style={{width:1,background:T.border}}/>
          <div style={{textAlign:'right'}}>
            <p style={{fontSize:9,letterSpacing:2,color:T.lgray,textTransform:'uppercase',marginBottom:4}}>Daily Avg</p>
            <p style={{fontFamily:T.serif,fontSize:20,color:T.black}}>Rs.{avgRevenue.toLocaleString()}</p>
          </div>
          {peakDay && (
            <>
              <div style={{width:1,background:T.border}}/>
              <div style={{textAlign:'right'}}>
                <p style={{fontSize:9,letterSpacing:2,color:T.lgray,textTransform:'uppercase',marginBottom:4}}>Peak Day</p>
                <p style={{fontFamily:T.serif,fontSize:20,color:T.gold}}>
                  Rs.{Number(peakDay.revenue).toLocaleString()}
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* SVG chart */}
      <div style={{position:'relative',overflowX:'auto'}}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          style={{width:'100%',minWidth:400,display:'block'}}
          onMouseLeave={() => setTooltip(null)}
        >
          <defs>
            {/* gradient fill under the line */}
            <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%"   stopColor="#C9A84C" stopOpacity="0.18"/>
              <stop offset="100%" stopColor="#C9A84C" stopOpacity="0.01"/>
            </linearGradient>
          </defs>

          {/* ── GRID LINES ── */}
          {yTicks.map((tick, i) => (
            <g key={i}>
              <line
                x1={padL} y1={tick.y} x2={W - padR} y2={tick.y}
                stroke="#E5E5E5" strokeWidth="1"
                strokeDasharray={i === 0 ? 'none' : '4 4'}
              />
              <text
                x={padL - 8} y={tick.y + 4}
                textAnchor="end"
                fontSize="10" fill="#AAAAAA" fontFamily="Inter, sans-serif"
              >
                {tick.value >= 1000
                  ? `${(tick.value / 1000).toFixed(tick.value % 1000 === 0 ? 0 : 1)}k`
                  : tick.value}
              </text>
            </g>
          ))}

          {/* ── X-AXIS LABELS ── */}
          {data.map((d, i) => {
            if (i % step !== 0 && i !== data.length - 1) return null;
            const label = new Date(d.date).toLocaleDateString('en', { month: 'short', day: 'numeric' });
            return (
              <text
                key={i}
                x={xOf(i)} y={padT + chartH + 20}
                textAnchor="middle"
                fontSize="10" fill="#AAAAAA" fontFamily="Inter, sans-serif"
              >
                {label}
              </text>
            );
          })}

          {/* ── AREA FILL ── */}
          <path d={areaPath} fill="url(#areaGrad)" />

          {/* ── LINE ── */}
          <path
            d={linePath}
            fill="none"
            stroke="#C9A84C"
            strokeWidth="2.2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* ── DATA POINTS + hover zones ── */}
          {data.map((d, i) => {
            const x   = xOf(i);
            const y   = yOf(Number(d.revenue) || 0);
            const rev = Number(d.revenue) || 0;
            const isPeak = rev === Math.max(...revenues);
            return (
              <g key={i}>
                {/* invisible hover zone */}
                <rect
                  x={x - 16} y={padT} width={32} height={chartH}
                  fill="transparent"
                  style={{cursor:'pointer'}}
                  onMouseEnter={() => setTooltip({ x, y, d, rev })}
                />
                {/* dot — always show for peak, show on hover for others */}
                <circle
                  cx={x} cy={y} r={isPeak ? 5 : 3.5}
                  fill={isPeak ? '#C9A84C' : '#FFFFFF'}
                  stroke="#C9A84C"
                  strokeWidth={isPeak ? 2 : 1.5}
                  style={{pointerEvents:'none'}}
                />
              </g>
            );
          })}

          {/* ── TOOLTIP ── */}
          {tooltip && (() => {
            const ttW  = 130;
            const ttH  = 48;
            const ttX  = Math.min(tooltip.x - ttW / 2, W - padR - ttW);
            const ttY  = Math.max(padT, tooltip.y - ttH - 12);
            const label = new Date(tooltip.d.date).toLocaleDateString('en', { weekday:'short', month:'short', day:'numeric' });
            return (
              <g style={{pointerEvents:'none'}}>
                {/* stem */}
                <line x1={tooltip.x} y1={padT} x2={tooltip.x} y2={padT + chartH}
                  stroke="#C9A84C" strokeWidth="1" strokeDasharray="3 3" opacity="0.5"/>
                {/* box */}
                <rect x={ttX} y={ttY} width={ttW} height={ttH} rx="2"
                  fill="#1A1A1A" opacity="0.92"/>
                {/* date */}
                <text x={ttX + ttW/2} y={ttY + 16}
                  textAnchor="middle" fontSize="10" fill="#AAAAAA"
                  fontFamily="Inter, sans-serif">
                  {label}
                </text>
                {/* revenue */}
                <text x={ttX + ttW/2} y={ttY + 34}
                  textAnchor="middle" fontSize="13" fill="#C9A84C"
                  fontFamily="Georgia, serif" fontWeight="600">
                  Rs.{tooltip.rev.toLocaleString()}
                </text>
              </g>
            );
          })()}
        </svg>
      </div>

      {/* orders count mini-chart */}
      <div style={{marginTop:24,borderTop:`1px solid ${T.border}`,paddingTop:20}}>
        <p style={{fontSize:9,letterSpacing:2,color:T.lgray,textTransform:'uppercase',marginBottom:12}}>
          Orders Per Day
        </p>
        <div style={{display:'flex',alignItems:'flex-end',gap:3,height:40}}>
          {data.map((d, i) => {
            const orders = Number(d.orders) || 0;
            const maxO   = Math.max(...data.map(x => Number(x.orders)||0), 1);
            const h      = Math.max(2, (orders / maxO) * 36);
            return (
              <div
                key={i}
                title={`${new Date(d.date).toLocaleDateString('en',{month:'short',day:'numeric'})}: ${orders} order${orders!==1?'s':''}`}
                style={{
                  flex: 1,
                  height: h,
                  background: orders > 0 ? '#1A1A1A' : T.border,
                  borderRadius: '1px 1px 0 0',
                  cursor: 'default',
                  transition: 'background .15s',
                  minWidth: 4,
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div style={{display:'flex',flexDirection:'column',gap:8}}>
      <label style={{fontSize:10,letterSpacing:2,color:T.gray,textTransform:'uppercase'}}>{label}</label>
      {children}
    </div>
  );
}

function OrdersTable({ orders, onConfirm, onCancel }) {
  if (!orders.length) return <p style={{color:T.lgray,padding:'40px 0',textAlign:'center',fontFamily:T.serif,fontSize:16}}>No orders found.</p>;

  const sc = {
    pending:         T.orange,
    payment_pending: T.gold,
    confirmed:       T.green,
    cancelled:       T.red,
    cod_pending:     '#8888FF',
  };

  return (
    <div style={sd.table}>
      <div style={sd.tableHead}>
        <span style={{flex:.5}}>#</span>
        <span style={{flex:2}}>Customer</span>
        <span style={{flex:2.5}}>Item</span>
        <span style={{flex:1}}>Amount</span>
        <span style={{flex:1}}>Status</span>
        <span style={{flex:1.5}}>Actions</span>
      </div>
      {orders.map(o=>(
        <div key={o.id} style={sd.tableRow}>
          <span style={{flex:.5,color:T.lgray,fontSize:12}}>{o.id}</span>
          <span style={{flex:2}}>
            <p style={{fontSize:13,color:T.black}}>{o.user_name}</p>
            <p style={{fontSize:11,color:T.lgray}}>{o.user_email}</p>
          </span>
          <span style={{flex:2.5,fontSize:13,color:T.gray}}>{o.jewellery_name}</span>
          <span style={{flex:1,fontFamily:T.serif,fontSize:14,color:T.black}}>Rs.{Number(o.amount).toLocaleString()}</span>
          <span style={{flex:1}}>
            <span style={{fontSize:10,letterSpacing:1,padding:'3px 10px',border:`1px solid ${sc[o.status]||T.lgray}44`,background:`${sc[o.status]||T.lgray}0D`,color:sc[o.status]||T.lgray,textTransform:'uppercase'}}>
              {o.status?.replace('_',' ')}
            </span>
          </span>
          <span style={{flex:1.5,display:'flex',gap:6}}>
            {(o.status==='pending'||o.status==='payment_pending'||o.status==='cod_pending') && (
              <>
                <button style={sd.confirmBtn} onClick={()=>onConfirm(o.id)}>Confirm</button>
                <button style={sd.cancelBtn}  onClick={()=>onCancel(o.id)}>Cancel</button>
              </>
            )}
            {o.status==='confirmed' && <span style={{color:T.green,fontSize:12}}>✓ Done</span>}
            {o.status==='cancelled' && <span style={{color:T.lgray,fontSize:12}}>✗ Cancelled</span>}
          </span>
        </div>
      ))}
    </div>
  );
}

const sd = {
  sidebar:    {width:220,background:T.bg,borderRight:`1px solid ${T.border}`,display:'flex',flexDirection:'column',position:'sticky',top:0,height:'100vh'},
  sideTop:    {padding:'32px 24px',borderBottom:`1px solid ${T.border}`},
  tabOn:      {background:T.black,border:'none',color:'#fff',padding:'12px 24px',textAlign:'left',cursor:'pointer',fontSize:12,letterSpacing:1,width:'100%',display:'block'},
  tabOff:     {background:'transparent',border:'none',color:T.gray,padding:'12px 24px',textAlign:'left',cursor:'pointer',fontSize:12,letterSpacing:1,width:'100%',display:'block',transition:'color .2s'},
  sideBot:    {padding:'24px',display:'flex',flexDirection:'column',gap:8,borderTop:`1px solid ${T.border}`},
  sideBtn:    {background:'transparent',border:`1px solid ${T.border}`,color:T.gray,padding:'8px',fontSize:11,letterSpacing:1,textTransform:'uppercase',cursor:'pointer'},
  pageTitle:  {fontFamily:T.serif,fontSize:32,fontWeight:400,color:T.black,marginBottom:32},
  statsGrid:  {display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:1,marginBottom:40,border:`1px solid ${T.border}`},
  statCard:   {background:T.bg,padding:'24px 28px',borderRight:`1px solid ${T.border}`},
  addBtn:     {background:T.black,color:'#fff',border:'none',padding:'12px 24px',fontSize:11,letterSpacing:2,textTransform:'uppercase',cursor:'pointer',fontWeight:500},
  table:      {background:T.bg,border:`1px solid ${T.border}`,overflow:'hidden'},
  tableHead:  {display:'flex',alignItems:'center',padding:'12px 20px',borderBottom:`1px solid ${T.border}`,fontSize:9,letterSpacing:2,color:T.lgray,textTransform:'uppercase',background:T.bg2},
  tableRow:   {display:'flex',alignItems:'center',padding:'14px 20px',borderBottom:`1px solid ${T.border}`,transition:'background .15s',background:T.bg},
  editBtn:    {background:'transparent',border:`1px solid ${T.border}`,color:T.gray,padding:'5px 12px',fontSize:10,letterSpacing:1,textTransform:'uppercase',cursor:'pointer'},
  actionBtn:  {background:'transparent',border:`1px solid ${T.border}`,color:T.gray,padding:'5px 10px',fontSize:10,letterSpacing:1,textTransform:'uppercase',cursor:'pointer'},
  deleteBtn:  {background:`${T.red}0A`,border:`1px solid ${T.red}44`,color:T.red,padding:'5px 10px',fontSize:10,letterSpacing:1,textTransform:'uppercase',cursor:'pointer'},
  confirmBtn: {background:`${T.green}0A`,border:`1px solid ${T.green}44`,color:T.green,padding:'5px 12px',fontSize:10,letterSpacing:1,textTransform:'uppercase',cursor:'pointer'},
  cancelBtn:  {background:`${T.red}0A`,border:`1px solid ${T.red}44`,color:T.red,padding:'5px 12px',fontSize:10,letterSpacing:1,textTransform:'uppercase',cursor:'pointer'},
};

const fm = {
  inp:    {background:T.bg,border:`1px solid ${T.border}`,color:T.black,padding:'11px 14px',fontSize:13,fontFamily:T.sans,outline:'none',width:'100%'},
  sel:    {background:T.bg,border:`1px solid ${T.border}`,color:T.black,padding:'11px 14px',fontSize:13,fontFamily:T.sans,outline:'none',width:'100%',cursor:'pointer'},
  browse: {background:T.bg2,border:`1px solid ${T.border}`,color:T.gray,padding:'11px 16px',fontSize:12,cursor:'pointer',whiteSpace:'nowrap',flexShrink:0},
  cancel: {background:'transparent',border:`1px solid ${T.border}`,color:T.gray,padding:'11px 24px',fontSize:11,letterSpacing:2,textTransform:'uppercase',cursor:'pointer'},
  submit: {background:T.black,color:'#fff',border:'none',padding:'11px 28px',fontSize:11,letterSpacing:2,textTransform:'uppercase',cursor:'pointer',fontWeight:500},
};

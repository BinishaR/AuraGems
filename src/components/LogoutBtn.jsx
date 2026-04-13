import { useAuth }     from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function LogoutBtn({ color = '#E05252' }) {
  const { logout } = useAuth();
  const navigate   = useNavigate();

  return (
    <button
      title="Sign Out"
      onClick={() => { logout(); navigate('/login'); }}
      style={{ background:'transparent', border:`1px solid ${color}44`,
               color, padding:'7px 10px', cursor:'pointer',
               display:'flex', alignItems:'center', gap:6,
               fontSize:11, letterSpacing:1, textTransform:'uppercase',
               borderRadius:2 }}
    >
      {/* logout SVG */}
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
        stroke={color} strokeWidth="2">
        <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/>
        <polyline points="16,17 21,12 16,7"/>
        <line x1="21" y1="12" x2="9" y2="12"/>
      </svg>
      Sign Out
    </button>
  );
}
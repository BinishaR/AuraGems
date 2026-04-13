import { useNavigate } from 'react-router-dom';
import { useCart }     from '../context/CartContext';

export default function CartIcon({ color = '#000000' }) {
  const { cartCount, cartBounce } = useCart();
  const navigate = useNavigate();

  return (
    <div
      onClick={() => navigate('/cart')}
      style={{
        position:       'relative',
        cursor:         'pointer',
        display:        'inline-flex',
        alignItems:     'center',
        justifyContent: 'center',
        transform:      cartBounce ? 'scale(1.35)' : 'scale(1)',
        transition:     'transform 0.3s cubic-bezier(0.36,0.07,0.19,0.97)',
      }}
      title="View Cart"
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
        stroke={color} strokeWidth="1.8">
        <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/>
        <line x1="3" y1="6" x2="21" y2="6"/>
        <path d="M16 10a4 4 0 01-8 0"/>
      </svg>

      {cartCount > 0 && (
        <span style={{
          position:       'absolute',
          top:            -8,
          right:          -8,
          background:     '#E05252',
          color:          '#fff',
          borderRadius:   '50%',
          width:          18,
          height:         18,
          fontSize:       10,
          fontWeight:     700,
          display:        'flex',
          alignItems:     'center',
          justifyContent: 'center',
          fontFamily:     'Inter, sans-serif',
        }}>
          {cartCount}
        </span>
      )}
    </div>
  );
}
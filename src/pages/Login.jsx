import { useState }       from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth }        from '../context/AuthContext';
import API                from '../api/axios';

export default function Login() {
  const { login }    = useAuth();
  const navigate     = useNavigate();
  const [form, setForm]     = useState({ email: '', password: '' });
  const [error, setError]   = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await API.post('/api/auth/login', form);
      const { access_token, user_id, name, role } = res.data;

      login({ user_id, name, role }, access_token);

      // redirect based on role — no extra login step
      navigate(role === 'admin' ? '/admin' : '/dashboard', { replace: true });

    } catch (err) {
      setError(err.response?.data?.detail || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>

      {/* left panel — decorative */}
      <div style={styles.leftPanel}>
        <div style={styles.brandMark}>✦</div>
        <h1 style={styles.brandName}>AURA</h1>
        <p style={styles.brandTagline}>AI Jewellery</p>
        <div style={styles.dividerLine} />
        <p style={styles.brandQuote}>
          Discover jewellery that complements<br />
          your unique style and beauty.
        </p>

        {/* decorative circles */}
        <div style={{...styles.circle, width:300, height:300, top:-60, right:-80, opacity:0.06}} />
        <div style={{...styles.circle, width:200, height:200, bottom:80, left:-60, opacity:0.04}} />
      </div>

      {/* right panel — form */}
      <div style={styles.rightPanel}>
        <div style={styles.formCard}>

          <div style={styles.formHeader}>
            <span style={styles.goldDot}>✦</span>
            <h2 style={styles.formTitle}>Welcome Back</h2>
            <p style={styles.formSubtitle}>Sign in to your account</p>
          </div>

          <form onSubmit={handleSubmit} style={styles.form}>

            <div style={styles.fieldGroup}>
              <label style={styles.label}>Email Address</label>
              <input
                className="input-dark"
                type="email"
                name="email"
                placeholder="your@email.com"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>

            <div style={styles.fieldGroup}>
              <label style={styles.label}>Password</label>
              <input
                className="input-dark"
                type="password"
                name="password"
                placeholder="••••••••"
                value={form.password}
                onChange={handleChange}
                required
              />
            </div>

            {error && (
              <div style={styles.errorBox}>
                <span>⚠</span> {error}
              </div>
            )}

            <button
              className="btn-gold"
              type="submit"
              disabled={loading}
              style={{ marginTop: 8 }}
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>

          </form>

          <div style={styles.formFooter}>
            <span style={styles.footerText}>New to Aura? </span>
            <Link to="/register" style={styles.goldLink}>
              Create Account
            </Link>
          </div>

        </div>
      </div>

    </div>
  );
}

const styles = {
  page: {
    display: 'flex',
    minHeight: '100vh',
    backgroundColor: '#0A0A0A',
  },
  leftPanel: {
    flex: 1,
    background: 'linear-gradient(145deg, #111111 0%, #1a1400 60%, #111111 100%)',
    borderRight: '1px solid #2A2A2A',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '60px',
    position: 'relative',
    overflow: 'hidden',
  },
  brandMark: {
    color: '#C9A84C',
    fontSize: 32,
    marginBottom: 16,
    letterSpacing: 4,
  },
  brandName: {
    fontFamily: "'Playfair Display', serif",
    fontSize: 72,
    fontWeight: 700,
    letterSpacing: 16,
    color: '#C9A84C',
    lineHeight: 1,
  },
  brandTagline: {
    fontFamily: "'Inter', sans-serif",
    fontSize: 13,
    letterSpacing: 6,
    color: '#888',
    textTransform: 'uppercase',
    marginTop: 8,
    marginBottom: 32,
  },
  dividerLine: {
    width: 60,
    height: 1,
    background: 'linear-gradient(90deg, transparent, #C9A84C, transparent)',
    marginBottom: 32,
  },
  brandQuote: {
    fontFamily: "'Playfair Display', serif",
    fontSize: 17,
    color: '#CCCCCC',
    textAlign: 'center',
    lineHeight: 1.8,
    fontStyle: 'italic',
    maxWidth: 300,
  },
  circle: {
    position: 'absolute',
    borderRadius: '50%',
    border: '1px solid #C9A84C',
  },
  rightPanel: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px',
    backgroundColor: '#0A0A0A',
  },
  formCard: {
    width: '100%',
    maxWidth: 400,
  },
  formHeader: {
    marginBottom: 36,
    textAlign: 'center',
  },
  goldDot: {
    color: '#C9A84C',
    fontSize: 20,
    display: 'block',
    marginBottom: 12,
  },
  formTitle: {
    fontFamily: "'Playfair Display', serif",
    fontSize: 32,
    fontWeight: 600,
    color: '#F5F0E8',
    marginBottom: 8,
  },
  formSubtitle: {
    fontFamily: "'Inter', sans-serif",
    fontSize: 14,
    color: '#888',
    letterSpacing: '0.5px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 20,
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  label: {
    fontFamily: "'Inter', sans-serif",
    fontSize: 12,
    fontWeight: 500,
    color: '#888',
    letterSpacing: '1px',
    textTransform: 'uppercase',
  },
  errorBox: {
    background: 'rgba(224, 82, 82, 0.12)',
    border: '1px solid rgba(224, 82, 82, 0.3)',
    borderRadius: 2,
    padding: '10px 14px',
    fontSize: 13,
    color: '#E05252',
    display: 'flex',
    gap: 8,
    alignItems: 'center',
  },
  formFooter: {
    textAlign: 'center',
    marginTop: 28,
    fontSize: 14,
  },
  footerText: {
    color: '#888',
  },
  goldLink: {
    color: '#C9A84C',
    textDecoration: 'none',
    fontWeight: 600,
    letterSpacing: '0.5px',
  },
};
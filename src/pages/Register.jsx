import { useState }          from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth }           from '../context/AuthContext';
import API                   from '../api/axios';

export default function Register() {
  const { login }   = useAuth();
  const navigate    = useNavigate();
  const [form, setForm]       = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const res = await API.post('/api/auth/register', {
        name:     form.name,
        email:    form.email,
        password: form.password,
      });

      const { access_token, user_id, name, role } = res.data;

      // ✅ auto login after register — no need to log in again
      login({ user_id, name, role }, access_token);

      // redirect straight to dashboard with greeting
      navigate('/dashboard', { replace: true });

    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>

      {/* left panel */}
      <div style={styles.leftPanel}>
        <div style={styles.brandMark}>✦</div>
        <h1 style={styles.brandName}>AURA</h1>
        <p style={styles.brandTagline}>AI Jewellery</p>
        <div style={styles.dividerLine} />

        <div style={styles.featureList}>
          {[
            { icon: '✦', text: 'AI-powered jewellery matching' },
            { icon: '✦', text: 'Virtual try-on technology' },
            { icon: '✦', text: 'Curated luxury collection' },
          ].map((f, i) => (
            <div key={i} style={styles.featureItem}>
              <span style={styles.featureIcon}>{f.icon}</span>
              <span style={styles.featureText}>{f.text}</span>
            </div>
          ))}
        </div>

        <div style={{...styles.circle, width:300, height:300, top:-60, right:-80, opacity:0.06}} />
        <div style={{...styles.circle, width:200, height:200, bottom:80, left:-60, opacity:0.04}} />
      </div>

      {/* right panel */}
      <div style={styles.rightPanel}>
        <div style={styles.formCard}>

          <div style={styles.formHeader}>
            <span style={styles.goldDot}>✦</span>
            <h2 style={styles.formTitle}>Create Account</h2>
            <p style={styles.formSubtitle}>Join Aura to discover your perfect jewellery</p>
          </div>

          <form onSubmit={handleSubmit} style={styles.form}>

            <div style={styles.fieldGroup}>
              <label style={styles.label}>Full Name</label>
              <input
                className="input-dark"
                type="text"
                name="name"
                placeholder="Your name"
                value={form.name}
                onChange={handleChange}
                required
              />
            </div>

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
                placeholder="Minimum 6 characters"
                value={form.password}
                onChange={handleChange}
                required
              />
            </div>

            <div style={styles.fieldGroup}>
              <label style={styles.label}>Confirm Password</label>
              <input
                className="input-dark"
                type="password"
                name="confirm"
                placeholder="Repeat your password"
                value={form.confirm}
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
              style={{ marginTop: 4 }}
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>

          </form>

          <div style={styles.formFooter}>
            <span style={styles.footerText}>Already have an account? </span>
            <Link to="/login" style={styles.goldLink}>Sign In</Link>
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
    marginBottom: 36,
  },
  featureList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 18,
    maxWidth: 280,
  },
  featureItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 14,
  },
  featureIcon: {
    color: '#C9A84C',
    fontSize: 10,
    flexShrink: 0,
  },
  featureText: {
    fontFamily: "'Inter', sans-serif",
    fontSize: 15,
    color: '#CCCCCC',
    letterSpacing: '0.3px',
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
    marginBottom: 32,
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
    letterSpacing: '0.3px',
    lineHeight: 1.5,
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 18,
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
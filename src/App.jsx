// import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
// import { AuthProvider, useAuth } from './context/AuthContext';
// import Login          from './pages/Login';
// import Register       from './pages/Register';
// import Landing        from './pages/Landing';
// import Dashboard      from './pages/Dashboard';
// import AdminDashboard from './pages/AdminDashboard';
// import AITryOn from './pages/AITryOn';
// // import { CartProvider } from './context/CartContext';
// // import CartPage from './pages/CartPage';





// function ProtectedRoute({ children, adminOnly = false }) {
//   const { user } = useAuth();
//   if (!user) return <Navigate to="/login" replace />;
//   if (adminOnly && user.role !== 'admin') return <Navigate to="/dashboard" replace />;
//   return children;
// }

// function PublicRoute({ children }) {
//   const { user } = useAuth();
//   if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
//   return children;
// }

// function AppRoutes() {
//   return (
//     <Routes>
//       <Route path="/"          element={<Landing />} />
//       <Route path="/login"     element={<PublicRoute><Login    /></PublicRoute>} />
//       <Route path="/register"  element={<PublicRoute><Register /></PublicRoute>} />
//       <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
//       <Route path="/admin"     element={<ProtectedRoute adminOnly><AdminDashboard /></ProtectedRoute>} />
//       <Route path="/ai-tryon" element={<ProtectedRoute><AITryOn /></ProtectedRoute>} />
//       {/* <Route path="/cart" element={<PrivateRoute><CartPage /></PrivateRoute>} /> */}

       
//     </Routes>
//   );
// }

// export default function App() {
//   return (
//     <AuthProvider>
//       <BrowserRouter>
//         <AppRoutes />
//       </BrowserRouter>
//     </AuthProvider>
//   );
// }

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider }          from './context/CartContext';
import Login          from './pages/Login';
import Register       from './pages/Register';
import Landing        from './pages/Landing';
import Dashboard      from './pages/Dashboard';
import AdminDashboard from './pages/AdminDashboard';
import AITryOn        from './pages/AITryOn';
import CartPage       from './pages/CartPage';

function ProtectedRoute({ children, adminOnly = false }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return children;
}

function PublicRoute({ children }) {
  const { user } = useAuth();
  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/"          element={<Landing />} />
      <Route path="/login"     element={<PublicRoute><Login    /></PublicRoute>} />
      <Route path="/register"  element={<PublicRoute><Register /></PublicRoute>} />
      <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/admin"     element={<ProtectedRoute adminOnly><AdminDashboard /></ProtectedRoute>} />
      <Route path="/ai-tryon"  element={<ProtectedRoute><AITryOn /></ProtectedRoute>} />
      <Route path="/cart"      element={<ProtectedRoute><CartPage /></ProtectedRoute>} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <CartProvider>
          <AppRoutes />
        </CartProvider>
      </BrowserRouter>
    </AuthProvider>
  );
}
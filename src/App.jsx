import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { NotificationProvider } from './context/NotificationContext';
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';

import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Catalog from './pages/Catalog';
import Profile from './pages/Profile';
import Mentors from './pages/Mentors';
import Messenger from './pages/Messenger';
import TaskDetails from './pages/TaskDetails';
import StudentProfile from './pages/StudentProfile';
import Dashboard from './pages/Dashboard';
import NotFound from './pages/NotFound';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminTasks from './pages/admin/AdminTasks';
import AdminCategories from './pages/admin/AdminCategories';
import AdminSupport from './pages/admin/AdminSupport';
import Support from './pages/Support';

function PrivateRoute({ children }) {
  const { currentUser } = useApp();
  const location = useLocation();
  if (!currentUser) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}

function AdminRoute({ children }) {
  const { currentUser } = useApp();
  if (!currentUser || currentUser.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function LoadingScreen() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Skeleton header */}
      <div className="h-16 bg-white/80 backdrop-blur-md border-b border-white shadow-sm">
        <div className="max-w-7xl mx-auto px-6 h-full flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 animate-pulse" />
            <div className="h-5 w-20 bg-slate-200 rounded-lg animate-pulse" />
          </div>
          <div className="flex gap-4">
            <div className="h-4 w-16 bg-slate-200 rounded-lg animate-pulse" />
            <div className="h-4 w-16 bg-slate-200 rounded-lg animate-pulse" />
          </div>
        </div>
      </div>
      {/* Skeleton content */}
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <span className="text-white font-black text-2xl animate-pulse">P</span>
          </div>
          <div className="flex items-center gap-2 text-slate-400 text-sm">
            <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-ping" />
            Загрузка ProStart...
          </div>
        </div>
      </div>
    </div>
  );
}

function AppRoutes() {
  const { loading, currentUser } = useApp();
  const location = useLocation();
  const hideFooter = location.pathname === '/messenger' || location.pathname.startsWith('/admin') || location.pathname === '/login' || location.pathname === '/register';
  const hideHeader = location.pathname === '/login' || location.pathname === '/register';

  if (loading) return <LoadingScreen />;

  return (
    <div className="min-h-screen flex flex-col">
      <ScrollToTop />
      {!hideHeader && <Header />}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={
            currentUser 
              ? <Navigate to={currentUser.role === 'admin' ? "/admin" : "/dashboard"} replace /> 
              : <Home />
          } />
          <Route path="/dashboard" element={
            <PrivateRoute>
              {currentUser?.role === 'admin' ? <Navigate to="/admin" replace /> : <Dashboard />}
            </PrivateRoute>
          } />
          <Route path="/login" element={
            currentUser 
              ? <Navigate to={currentUser.role === 'admin' ? "/admin" : "/dashboard"} replace /> 
              : <Login />
          } />
          <Route path="/register" element={
            currentUser 
              ? <Navigate to={currentUser.role === 'admin' ? "/admin" : "/dashboard"} replace /> 
              : <Register />
          } />
          
          <Route path="/catalog" element={<Catalog />} />
          <Route path="/mentors" element={<Mentors />} />
          <Route path="/task/:id" element={<TaskDetails />} />
          <Route path="/student/:id" element={<StudentProfile />} />
          
          <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
          <Route path="/messenger" element={<PrivateRoute><Messenger /></PrivateRoute>} />

          {/* Admin Routes */}
          <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
          <Route path="/admin/users" element={<AdminRoute><AdminUsers /></AdminRoute>} />
          <Route path="/admin/tasks" element={<AdminRoute><AdminTasks /></AdminRoute>} />
          <Route path="/admin/categories" element={<AdminRoute><AdminCategories /></AdminRoute>} />
          <Route path="/admin/support" element={<AdminRoute><AdminSupport /></AdminRoute>} />
          <Route path="/support" element={<PrivateRoute><Support /></PrivateRoute>} />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {!hideFooter && <Footer />}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <NotificationProvider>
        <AppProvider>
          <AppRoutes />
        </AppProvider>
      </NotificationProvider>
    </BrowserRouter>
  );
}


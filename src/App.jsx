import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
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
import NotFound from './pages/NotFound';

function PrivateRoute({ children }) {
  const { currentUser } = useApp();
  const location = useLocation();
  if (!currentUser) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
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
  const { loading } = useApp();

  if (loading) return <LoadingScreen />;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/catalog" element={<Catalog />} />
          <Route path="/mentors" element={<Mentors />} />
          <Route path="/task/:id" element={<TaskDetails />} />
          <Route path="/student/:id" element={<StudentProfile />} />
          <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
          <Route path="/messenger" element={<PrivateRoute><Messenger /></PrivateRoute>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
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

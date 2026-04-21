import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useStore } from '@/store/useStore';
import { Train, BarChart3, MessageSquare, Settings, LogOut, LineChart } from 'lucide-react';
import { motion } from 'framer-motion';

export const Navbar: React.FC = () => {
  const { user, logout } = useStore();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) return null;

  const isActive = (path: string) => location.pathname === path;

  return (
    <motion.nav 
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className="bg-white border-b shadow-sm sticky top-0 z-50"
    >
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-8">
            <Link to="/dashboard" className="flex items-center gap-2">
              <Train className="h-8 w-8 text-primary" aria-hidden />
              <span className="font-bold text-xl text-foreground">Kayseri Raylı Sistem</span>
            </Link>
            
            <div className="flex space-x-4">
              <Link to="/dashboard">
                <Button 
                  variant={isActive('/dashboard') ? "default" : "ghost"} 
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  <Train className="h-4 w-4" />
                  <span>Dashboard</span>
                </Button>
              </Link>
              <Link to="/statistics">
                <Button 
                  variant={isActive('/statistics') ? "default" : "ghost"} 
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  <BarChart3 className="h-4 w-4" />
                  <span>İstatistikler</span>
                </Button>
              </Link>
              <Link to="/forecast-evaluation">
                <Button 
                  variant={isActive('/forecast-evaluation') ? "default" : "ghost"} 
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  <LineChart className="h-4 w-4" />
                  <span>Tahmin Değerlendirme</span>
                </Button>
              </Link>
              <Link to="/survey">
                <Button 
                  variant={isActive('/survey') ? "default" : "ghost"} 
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>Anket</span>
                </Button>
              </Link>
              {user.role === 'admin' && (
                <Link to="/admin">
                  <Button 
                    variant={isActive('/admin') ? "default" : "ghost"} 
                    size="sm"
                    className="flex items-center space-x-2"
                  >
                    <Settings className="h-4 w-4" />
                    <span>Admin Panel</span>
                  </Button>
                </Link>
              )}
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <span className="text-sm text-muted-foreground">
              Hoş geldin, {user.name}
            </span>
            <Button onClick={handleLogout} variant="outline" size="sm">
              <LogOut className="h-4 w-4 mr-2" />
              Çıkış Yap
            </Button>
          </div>
        </div>
      </div>
    </motion.nav>
  );
};
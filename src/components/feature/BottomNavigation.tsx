
import { useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';

export const BottomNavigation = () => {
  const location = useLocation();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const { data: userProfile } = await supabase
          .from('users')
          .select('*')
          .eq('id', session.user.id)
          .single();
        setUser(userProfile);
      }
    } catch (error) {
      console.error('Error checking user:', error);
    }
  };

  const getDashboardPath = () => {
    if (!user) return '/profile';
    
    switch (user.role) {
      case 'client': return '/client-dashboard';
      case 'caregiver': return '/caregiver-dashboard';
      case 'admin': return '/admin';
      default: return '/profile';
    }
  };

  const navItems = [
    {
      path: '/',
      icon: 'ri-home-line',
      activeIcon: 'ri-home-fill',
      label: 'Home'
    },
    {
      path: '/explore',
      icon: 'ri-search-line',
      activeIcon: 'ri-search-fill',
      label: 'Explore'
    },
    {
      path: getDashboardPath(),
      icon: user?.role === 'admin' ? 'ri-dashboard-line' : 'ri-user-line',
      activeIcon: user?.role === 'admin' ? 'ri-dashboard-fill' : 'ri-user-fill',
      label: user?.role === 'admin' ? 'Admin' : user?.role === 'caregiver' ? 'Dashboard' : user?.role === 'client' ? 'Dashboard' : 'Profile'
    }
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 transition-colors duration-200">
      <div className="grid grid-cols-3 h-16">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center justify-center space-y-1 transition-colors duration-200 ${
                isActive 
                  ? 'text-teal-500 dark:text-teal-400' 
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <i className={`${isActive ? item.activeIcon : item.icon} text-xl`}></i>
              <span className="text-xs font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

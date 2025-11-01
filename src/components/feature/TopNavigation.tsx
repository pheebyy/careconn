
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useTheme } from '../../hooks/useTheme';

interface TopNavigationProps {
  title: string;
  showBack?: boolean;
  onBack?: () => void;
}

export const TopNavigation = ({ title, showBack = false, onBack }: TopNavigationProps) => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    checkUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        fetchUserProfile(session.user.id);
      } else {
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const checkUser = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      fetchUserProfile(session.user.id);
    }
  };

  const fetchUserProfile = async (userId: string) => {
    const { data: userProfile } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();
    setUser(userProfile);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  return (
    <nav className="fixed top-0 left-0 right-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 z-50 transition-colors duration-200">
      <div className="flex items-center justify-between px-4 h-16">
        <div className="flex items-center space-x-3">
          {showBack ? (
            <button
              onClick={onBack || (() => navigate(-1))}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
            >
              <i className="ri-arrow-left-line text-xl text-gray-600 dark:text-gray-400"></i>
            </button>
          ) : (
            <div className="w-8 h-8 flex items-center justify-center">
              <img
                src="https://readdy.ai/api/search-image?query=CareConnect%20logo%2C%20healthcare%20tree%20symbol%2C%20green%20teal%20colors%2C%20professional%20medical%20care%20branding%2C%20clean%20modern%20design%2C%20connecting%20hearts%20with%20care%20tagline&width=32&height=32&seq=logo2&orientation=squarish"
                alt="CareConnect"
                className="w-full h-full object-contain"
              />
            </div>
          )}
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h1>
        </div>

        <div className="flex items-center space-x-2">
          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
          >
            <i className={`${theme === 'dark' ? 'ri-sun-line' : 'ri-moon-line'} text-xl text-gray-600 dark:text-gray-400`}></i>
          </button>

          {/* User Avatar or Sign In */}
          {user ? (
            <div className="flex items-center space-x-2">
              <img
                src={user.avatar_url || `https://readdy.ai/api/search-image?query=Professional%20user%20avatar%2C%20friendly%20person%20portrait%2C%20clean%20background%2C%20realistic%20photography%2C%20warm%20smile%2C%20professional%20appearance&width=32&height=32&seq=user${user.id}&orientation=squarish`}
                alt={user.full_name}
                className="w-8 h-8 rounded-full object-cover object-top"
              />
              <button
                onClick={handleSignOut}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
              >
                <i className="ri-logout-box-line text-lg text-gray-600 dark:text-gray-400"></i>
              </button>
            </div>
          ) : (
            <button
              onClick={() => navigate('/profile')}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
            >
              <i className="ri-user-line text-xl text-gray-600 dark:text-gray-400"></i>
            </button>
          )}
        </div>
      </div>
    </nav>
  );
};

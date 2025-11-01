
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { TopNavigation } from '../../components/feature/TopNavigation';
import { BottomNavigation } from '../../components/feature/BottomNavigation';
import { AuthModal } from '../../components/feature/AuthModal';
import { Card } from '../../components/base/Card';
import { Button } from '../../components/base/Button';

export default function ProfilePage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [loading, setLoading] = useState(true);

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
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  const handleAuthSuccess = (userData: any) => {
    setUser(userData);
    setShowAuthModal(false);
  };

  const menuItems = [
    {
      title: 'My Bookings',
      description: 'View and manage appointments',
      icon: 'ri-calendar-line',
      action: () => navigate('/bookings'),
      requiresAuth: true
    },
    {
      title: 'Payment Methods',
      description: 'Manage billing information',
      icon: 'ri-bank-card-line',
      action: () => navigate('/payments'),
      requiresAuth: true
    },
    {
      title: 'Notifications',
      description: 'Manage your preferences',
      icon: 'ri-notification-line',
      action: () => navigate('/notifications'),
      requiresAuth: true
    },
    {
      title: 'Help & Support',
      description: 'Get assistance and answers',
      icon: 'ri-question-line',
      action: () => {
        const widget = document.querySelector('#vapi-widget-floating-button') as HTMLElement;
        if (widget) {
          widget.click();
        }
      },
      requiresAuth: false
    },
    {
      title: 'About CareConnect',
      description: 'Learn more about our platform',
      icon: 'ri-information-line',
      action: () => navigate('/about'),
      requiresAuth: false
    },
    {
      title: 'Privacy Policy',
      description: 'Review our privacy terms',
      icon: 'ri-shield-line',
      action: () => navigate('/privacy'),
      requiresAuth: false
    }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <TopNavigation title="Profile" />
        <div className="pt-16 pb-20 px-4">
          <div className="animate-pulse">
            <Card className="mb-6">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-gray-200 rounded-full"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </div>
              </div>
            </Card>
          </div>
        </div>
        <BottomNavigation />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <TopNavigation title="Profile" />
      
      <div className="pt-16 pb-20 px-4">
        {/* User Profile Section */}
        {user ? (
          <Card className="mb-6">
            <div className="flex items-center space-x-4 mb-4">
              <img
                src={user.avatar_url || `https://readdy.ai/api/search-image?query=Professional%20user%20avatar%2C%20friendly%20person%20portrait%2C%20clean%20background%2C%20realistic%20photography%2C%20warm%20smile%2C%20professional%20appearance&width=64&height=64&seq=user${user.id}&orientation=squarish`}
                alt={user.full_name}
                className="w-16 h-16 rounded-full object-cover object-top"
              />
              <div className="flex-1">
                <h2 className="text-xl font-semibold text-gray-900">{user.full_name}</h2>
                <p className="text-gray-600">{user.email}</p>
                <div className="flex items-center space-x-2 mt-1">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    user.role === 'client' ? 'bg-blue-100 text-blue-700' :
                    user.role === 'caregiver' ? 'bg-green-100 text-green-700' :
                    'bg-purple-100 text-purple-700'
                  }`}>
                    {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                  </span>
                  {user.verified && (
                    <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                      <i className="ri-check-line text-xs text-white"></i>
                    </div>
                  )}
                </div>
              </div>
              <button
                onClick={() => navigate('/edit-profile')}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100"
              >
                <i className="ri-edit-line text-gray-600"></i>
              </button>
            </div>
            
            {user.role === 'client' && (
              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-gray-100">
                <div className="text-center">
                  <p className="text-2xl font-bold text-gray-900">12</p>
                  <p className="text-sm text-gray-600">Bookings</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-gray-900">4.8</p>
                  <p className="text-sm text-gray-600">Rating</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-gray-900">8</p>
                  <p className="text-sm text-gray-600">Reviews</p>
                </div>
              </div>
            )}
          </Card>
        ) : (
          <Card className="mb-6 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="ri-user-line text-2xl text-gray-400"></i>
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Welcome to CareConnect</h2>
            <p className="text-gray-600 mb-4">Sign in to access your profile and manage your care services</p>
            <Button onClick={() => setShowAuthModal(true)}>
              Sign In / Register
            </Button>
          </Card>
        )}

        {/* Quick Actions for Authenticated Users */}
        {user && (
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-3">
              <Card onClick={() => navigate('/explore')} className="text-center p-4">
                <div className="w-12 h-12 bg-teal-500 rounded-full flex items-center justify-center mx-auto mb-2">
                  <i className="ri-search-line text-xl text-white"></i>
                </div>
                <p className="font-medium text-gray-900">Find Care</p>
              </Card>
              <Card onClick={() => navigate('/bookings')} className="text-center p-4">
                <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center mx-auto mb-2">
                  <i className="ri-calendar-line text-xl text-white"></i>
                </div>
                <p className="font-medium text-gray-900">My Bookings</p>
              </Card>
            </div>
          </div>
        )}

        {/* Menu Items */}
        <div className="space-y-2">
          {menuItems.map((item, index) => {
            const handleClick = () => {
              if (item.requiresAuth && !user) {
                setShowAuthModal(true);
              } else {
                item.action();
              }
            };

            return (
              <Card key={index} onClick={handleClick}>
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                    <i className={`${item.icon} text-gray-600`}></i>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900">{item.title}</h3>
                    <p className="text-sm text-gray-600">{item.description}</p>
                  </div>
                  <i className="ri-arrow-right-s-line text-gray-400"></i>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Sign Out Button */}
        {user && (
          <div className="mt-6">
            <Button 
              onClick={handleSignOut}
              variant="outline"
              fullWidth
              className="text-red-600 border-red-200 hover:bg-red-50"
            >
              <i className="ri-logout-box-line mr-2"></i>
              Sign Out
            </Button>
          </div>
        )}

        {/* App Info */}
        <div className="mt-8 text-center">
          <div className="w-12 h-12 mx-auto mb-3 flex items-center justify-center">
            <img 
              src="https://readdy.ai/api/search-image?query=CareConnect%20logo%2C%20healthcare%20tree%20symbol%2C%20green%20teal%20colors%2C%20professional%20medical%20care%20branding%2C%20clean%20modern%20design%2C%20connecting%20hearts%20with%20care%20tagline&width=48&height=48&seq=logo3&orientation=squarish"
              alt="CareConnect"
              className="w-full h-full object-contain"
            />
          </div>
          <h3 className="font-semibold text-gray-900 mb-1" style={{ fontFamily: '"Pacifico", serif' }}>
            CareConnect
          </h3>
          <p className="text-sm text-gray-600 mb-2">Connecting Hearts with Care</p>
          <p className="text-xs text-gray-500">Version 1.0.0</p>
        </div>
      </div>

      <BottomNavigation />
      
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}

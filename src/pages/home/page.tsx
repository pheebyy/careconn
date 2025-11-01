
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { TopNavigation } from '../../components/feature/TopNavigation';
import { BottomNavigation } from '../../components/feature/BottomNavigation';
import { AuthModal } from '../../components/feature/AuthModal';
import { Card } from '../../components/base/Card';
import { Button } from '../../components/base/Button';
import type { CaregiverProfile } from '../../lib/supabase';

export default function HomePage() {
  const navigate = useNavigate();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [featuredCaregivers, setFeaturedCaregivers] = useState<CaregiverProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkUser();
    fetchFeaturedCaregivers();
  }, []);

  const checkUser = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      const { data: userProfile } = await supabase
        .from('users')
        .select('*')
        .eq('id', session.user.id)
        .single();
      setUser(userProfile);
    }
  };

  const fetchFeaturedCaregivers = async () => {
    try {
      const { data, error } = await supabase
        .from('caregiver_profiles')
        .select(`
          *,
          users (
            id,
            full_name,
            avatar_url
          )
        `)
        .eq('verified', true)
        .eq('availability_status', 'available')
        .order('rating', { ascending: false })
        .limit(3);

      if (error) throw error;
      setFeaturedCaregivers(data || []);
    } catch (err) {
      console.error('Error fetching featured caregivers:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleBookService = () => {
    if (!user) {
      setShowAuthModal(true);
    } else {
      navigate('/explore');
    }
  };

  const handleAuthSuccess = (userData: any) => {
    setUser(userData);
    setShowAuthModal(false);
    
    // Redirect based on user role
    switch (userData.role) {
      case 'admin':
        navigate('/admin');
        break;
      case 'caregiver':
        navigate('/caregiver-dashboard');
        break;
      case 'client':
      default:
        navigate('/client-dashboard');
        break;
    }
  };

  const quickActions = [
    {
      title: 'Find Caregivers',
      description: 'Browse verified professionals',
      icon: 'ri-search-line',
      action: () => navigate('/explore'),
      color: 'bg-teal-500'
    },
    {
      title: 'Book Service',
      description: 'Schedule care sessions',
      icon: 'ri-calendar-line',
      action: handleBookService,
      color: 'bg-blue-500'
    },
    {
      title: 'Emergency Care',
      description: '24/7 urgent support',
      icon: 'ri-phone-line',
      action: () => {
        // Trigger Readdy Agent for emergency support
        const widget = document.querySelector('#vapi-widget-floating-button') as HTMLElement;
        if (widget) {
          widget.click();
        }
      },
      color: 'bg-red-500'
    },
    {
      title: 'My Account',
      description: 'Profile and settings',
      icon: 'ri-user-line',
      action: () => navigate('/profile'),
      color: 'bg-purple-500'
    }
  ];

  const services = [
    {
      title: 'Elderly Care',
      description: 'Daily living assistance and companionship',
      image: 'Professional elderly care, senior woman with caregiver, warm home environment, compassionate healthcare, daily living assistance, realistic photography, soft lighting, caring interaction'
    },
    {
      title: 'Medical Care',
      description: 'Post-surgery support and health monitoring',
      image: 'Medical care at home, healthcare professional with medical equipment, clean clinical setting, professional medical assistance, post-surgery care, realistic photography'
    },
    {
      title: 'Specialized Care',
      description: 'Dementia, pediatric, and disability support',
      image: 'Specialized healthcare services, diverse care professionals, medical specialties, professional healthcare team, specialized medical care, realistic photography'
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <TopNavigation />
      
      <div className="pt-16 pb-20">
        {/* Hero Section */}
        <div className="px-4 py-8 bg-white dark:bg-gray-800">
          <div className="text-center mb-8">
            <div className="w-20 h-20 mx-auto mb-4 flex items-center justify-center">
              <img 
                src="https://readdy.ai/api/search-image?query=CareConnect%20logo%2C%20healthcare%20tree%20symbol%2C%20green%20teal%20colors%2C%20professional%20medical%20care%20branding%2C%20clean%20modern%20design%2C%20connecting%20hearts%20with%20care%20tagline&width=80&height=80&seq=herologo&orientation=squarish"
                alt="CareConnect"
                className="w-full h-full object-contain"
              />
            </div>
            <h1 className="text-3xl font-bold mb-2 text-gray-900 dark:text-white" style={{ fontFamily: '"Pacifico", serif' }}>
              CareConnect
            </h1>
            <p className="text-teal-600 dark:text-teal-400 mb-4 font-medium">Connecting Hearts with Care</p>
            <p className="text-lg mb-8 text-gray-700 dark:text-gray-300">
              Find verified professional caregivers for personalized healthcare support
            </p>
          </div>

          {/* Hero Images */}
          <div className="grid grid-cols-2 gap-4 mb-8">
            <div className="relative overflow-hidden rounded-2xl">
              <img
                src="https://readdy.ai/api/search-image?query=Professional%20African%20American%20female%20caregiver%20helping%20elderly%20Black%20woman%20at%20home%2C%20warm%20caring%20interaction%2C%20healthcare%20assistance%2C%20compassionate%20care%2C%20realistic%20photography%2C%20soft%20natural%20lighting%2C%20home%20environment%2C%20medical%20care&width=180&height=240&seq=hero1&orientation=portrait"
                alt="Professional caregiver"
                className="w-full h-60 object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent"></div>
              <div className="absolute bottom-4 left-4 text-white">
                <h3 className="font-semibold">Elderly Care</h3>
                <p className="text-sm opacity-90">Daily assistance</p>
              </div>
            </div>
            <div className="relative overflow-hidden rounded-2xl">
              <img
                src="https://readdy.ai/api/search-image?query=Young%20Black%20male%20nurse%20providing%20medical%20care%20to%20patient%2C%20professional%20healthcare%20worker%2C%20medical%20assistance%20at%20home%2C%20caring%20interaction%2C%20realistic%20photography%2C%20clean%20medical%20environment%2C%20compassionate%20healthcare&width=180&height=240&seq=hero2&orientation=portrait"
                alt="Medical care"
                className="w-full h-60 object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent"></div>
              <div className="absolute bottom-4 left-4 text-white">
                <h3 className="font-semibold">Medical Care</h3>
                <p className="text-sm opacity-90">Health monitoring</p>
              </div>
            </div>
          </div>

          <div className="text-center">
            <Button 
              onClick={() => navigate('/explore')}
              className="bg-teal-500 hover:bg-teal-600 text-white px-8 py-3 text-lg"
            >
              Find Caregivers Now
            </Button>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="px-4 py-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-3">
            {quickActions.map((action, index) => (
              <Card 
                key={index}
                onClick={action.action}
                className="text-center p-4"
              >
                <div className={`w-12 h-12 ${action.color} rounded-full flex items-center justify-center mx-auto mb-3`}>
                  <i className={`${action.icon} text-xl text-white`}></i>
                </div>
                <h3 className="font-medium text-gray-900 dark:text-white mb-1">{action.title}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">{action.description}</p>
              </Card>
            ))}
          </div>
        </div>

        {/* Featured Caregivers */}
        <div className="px-4 py-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Featured Caregivers</h2>
            <button 
              onClick={() => navigate('/explore')}
              className="text-teal-500 dark:text-teal-400 font-medium text-sm"
            >
              View All
            </button>
          </div>
          
          {loading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, index) => (
                <Card key={index} className="animate-pulse">
                  <div className="flex space-x-4">
                    <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-xl"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
                      <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {featuredCaregivers.map((caregiver) => (
                <Card 
                  key={caregiver.id}
                  onClick={() => navigate(`/caregiver/${caregiver.id}`)}
                >
                  <div className="flex space-x-4">
                    <img
                      src={caregiver.users?.avatar_url || `https://readdy.ai/api/search-image?query=Professional%20healthcare%20caregiver%20portrait%2C%20friendly%20medical%20professional%2C%20clean%20white%20background%2C%20realistic%20photography%2C%20warm%20smile%2C%20professional%20attire%2C%20trustworthy%20appearance&width=64&height=64&seq=featured${caregiver.id}&orientation=squarish`}
                      alt={caregiver.users?.full_name || 'Caregiver'}
                      className="w-16 h-16 rounded-xl object-cover object-top"
                    />
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <h3 className="font-semibold text-gray-900 dark:text-white">
                          {caregiver.users?.full_name || 'Professional Caregiver'}
                        </h3>
                        {caregiver.verified && (
                          <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                            <i className="ri-check-line text-xs text-white"></i>
                          </div>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                        {caregiver.experience_years} years • {caregiver.specialties[0]}
                      </p>
                      <div className="flex items-center space-x-2">
                        <div className="flex items-center space-x-1">
                          <i className="ri-star-fill text-yellow-400 text-sm"></i>
                          <span className="text-sm font-medium text-gray-900 dark:text-white">
                            {caregiver.rating.toFixed(1)}
                          </span>
                        </div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          ({caregiver.total_reviews} reviews)
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-gray-900 dark:text-white">${caregiver.hourly_rate}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">per hour</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Services Overview */}
        <div className="px-4 py-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Our Services</h2>
          <div className="space-y-4">
            {services.map((service, index) => (
              <Card key={index} className="overflow-hidden">
                <div className="flex space-x-4">
                  <img
                    src={`https://readdy.ai/api/search-image?query=$%7Bservice.image%7D&width=80&height=80&seq=service${index}&orientation=squarish`}
                    alt={service.title}
                    className="w-20 h-20 rounded-xl object-cover object-top"
                  />
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-2">{service.title}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{service.description}</p>
                  </div>
                  <div className="flex items-center">
                    <i className="ri-arrow-right-line text-gray-400"></i>
                  </div>
                </div>
              </Card>
            ))}
          </div>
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

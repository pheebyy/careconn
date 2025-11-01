
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { TopNavigation } from '../../components/feature/TopNavigation';
import { BottomNavigation } from '../../components/feature/BottomNavigation';
import { Card } from '../../components/base/Card';
import { Button } from '../../components/base/Button';

interface DashboardStats {
  totalUsers: number;
  totalCaregivers: number;
  totalClients: number;
  pendingVerifications: number;
  activeAppointments: number;
  totalRevenue: number;
}

interface PendingVerification {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  experience_years: number;
  specialties: string[];
  created_at: string;
}

interface RecentActivity {
  id: string;
  type: string;
  description: string;
  timestamp: string;
  user_name: string;
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalCaregivers: 0,
    totalClients: 0,
    pendingVerifications: 0,
    activeAppointments: 0,
    totalRevenue: 0
  });
  const [pendingVerifications, setPendingVerifications] = useState<PendingVerification[]>([]);
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkUser();
    fetchDashboardData();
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
        
        if (userProfile?.role !== 'admin') {
          navigate('/');
          return;
        }
        setUser(userProfile);
      } else {
        navigate('/');
      }
    } catch (error) {
      console.error('Error checking user:', error);
      navigate('/');
    }
  };

  const fetchDashboardData = async () => {
    try {
      // Fetch user statistics
      const { data: users } = await supabase
        .from('users')
        .select('role');

      const { data: caregivers } = await supabase
        .from('caregiver_profiles')
        .select('verified');

      const { data: appointments } = await supabase
        .from('appointments')
        .select('status')
        .in('status', ['scheduled', 'in_progress']);

      if (users) {
        const totalUsers = users.length;
        const totalClients = users.filter(u => u.role === 'client').length;
        const totalCaregivers = users.filter(u => u.role === 'caregiver').length;
        const pendingVerifications = caregivers?.filter(c => !c.verified).length || 0;
        const activeAppointments = appointments?.length || 0;

        setStats({
          totalUsers,
          totalClients,
          totalCaregivers,
          pendingVerifications,
          activeAppointments,
          totalRevenue: 45280 // Mock data
        });
      }

      // Fetch pending verifications
      const { data: pendingCaregivers } = await supabase
        .from('caregiver_profiles')
        .select(`
          id,
          user_id,
          experience_years,
          specialties,
          verified,
          created_at,
          users!inner(full_name, email)
        `)
        .eq('verified', false)
        .order('created_at', { ascending: false })
        .limit(5);

      if (pendingCaregivers) {
        const formattedPending = pendingCaregivers.map(caregiver => ({
          id: caregiver.id,
          user_id: caregiver.user_id,
          full_name: caregiver.users?.full_name || 'Unknown',
          email: caregiver.users?.email || 'Unknown',
          experience_years: caregiver.experience_years,
          specialties: caregiver.specialties || [],
          created_at: caregiver.created_at
        }));
        setPendingVerifications(formattedPending);
      }

      // Mock recent activity data
      setRecentActivity([
        {
          id: '1',
          type: 'user_registration',
          description: 'New caregiver registered',
          timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
          user_name: 'Sarah Johnson'
        },
        {
          id: '2',
          type: 'appointment_completed',
          description: 'Appointment completed successfully',
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
          user_name: 'Michael Brown'
        },
        {
          id: '3',
          type: 'verification_approved',
          description: 'Caregiver verification approved',
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
          user_name: 'Emily Davis'
        }
      ]);

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVerificationAction = async (caregiverId: string, action: 'approve' | 'reject') => {
    try {
      const { error } = await supabase
        .from('caregiver_profiles')
        .update({ verified: action === 'approve' })
        .eq('id', caregiverId);

      if (!error) {
        setPendingVerifications(prev => 
          prev.filter(verification => verification.id !== caregiverId)
        );
        
        // Update stats
        setStats(prev => ({
          ...prev,
          pendingVerifications: prev.pendingVerifications - 1
        }));
      }
    } catch (error) {
      console.error('Error handling verification:', error);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInMinutes = Math.floor((now.getTime() - time.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 60) {
      return `${diffInMinutes}m ago`;
    } else if (diffInMinutes < 1440) {
      return `${Math.floor(diffInMinutes / 60)}h ago`;
    } else {
      return `${Math.floor(diffInMinutes / 1440)}d ago`;
    }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'user_registration': return 'ri-user-add-line';
      case 'appointment_completed': return 'ri-check-line';
      case 'verification_approved': return 'ri-shield-check-line';
      default: return 'ri-information-line';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <TopNavigation title="Admin Dashboard" />
        <div className="pt-16 pb-20 px-4">
          <div className="animate-pulse space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="h-24 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
              <div className="h-24 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
            </div>
            <div className="h-32 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
            <div className="h-32 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
          </div>
        </div>
        <BottomNavigation />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <TopNavigation title="Admin Dashboard" />
      
      <div className="pt-16 pb-20 px-4">
        {/* Welcome Section */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Admin Dashboard
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Monitor and manage the CareConnect platform
          </p>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <Card className="p-4 text-center bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {stats.totalUsers}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Total Users</div>
          </Card>
          <Card className="p-4 text-center bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">
              {stats.totalCaregivers}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Caregivers</div>
          </Card>
          <Card className="p-4 text-center bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
              {stats.totalClients}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Clients</div>
          </Card>
          <Card className="p-4 text-center bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
              {stats.pendingVerifications}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Pending</div>
          </Card>
        </div>

        {/* Revenue and Activity Stats */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <Card className="p-4 text-center bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <div className="text-xl font-bold text-teal-600 dark:text-teal-400">
              {formatCurrency(stats.totalRevenue)}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Total Revenue</div>
          </Card>
          <Card className="p-4 text-center bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <div className="text-xl font-bold text-indigo-600 dark:text-indigo-400">
              {stats.activeAppointments}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Active Sessions</div>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-3">
            <Card 
              onClick={() => navigate('/admin/users')} 
              className="p-4 text-center bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-750"
            >
              <div className="w-12 h-12 bg-blue-500 dark:bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-2">
                <i className="ri-group-line text-xl text-white"></i>
              </div>
              <p className="font-medium text-gray-900 dark:text-white">Manage Users</p>
            </Card>
            <Card 
              onClick={() => navigate('/admin/analytics')} 
              className="p-4 text-center bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-750"
            >
              <div className="w-12 h-12 bg-green-500 dark:bg-green-600 rounded-full flex items-center justify-center mx-auto mb-2">
                <i className="ri-bar-chart-line text-xl text-white"></i>
              </div>
              <p className="font-medium text-gray-900 dark:text-white">Analytics</p>
            </Card>
          </div>
        </div>

        {/* Pending Verifications */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Pending Verifications</h2>
            <button 
              onClick={() => navigate('/admin/verifications')}
              className="text-teal-600 dark:text-teal-400 text-sm font-medium"
            >
              View All
            </button>
          </div>
          
          {pendingVerifications.length > 0 ? (
            <div className="space-y-3">
              {pendingVerifications.map((verification) => (
                <Card key={verification.id} className="p-4 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
                  <div className="flex items-start space-x-3 mb-3">
                    <img
                      src={`https://readdy.ai/api/search-image?query=Professional%20African%20American%20healthcare%20worker%20portrait%2C%20friendly%20smile%2C%20medical%20scrubs%2C%20caring%20expression%2C%20professional%20headshot&width=48&height=48&seq=caregiver${verification.id}&orientation=squarish`}
                      alt={verification.full_name}
                      className="w-12 h-12 rounded-full object-cover object-top"
                    />
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900 dark:text-white">{verification.full_name}</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{verification.email}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-500">
                        {verification.experience_years} years experience
                      </p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {verification.specialties.slice(0, 2).map((specialty, index) => (
                          <span 
                            key={index}
                            className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs rounded-full"
                          >
                            {specialty}
                          </span>
                        ))}
                        {verification.specialties.length > 2 && (
                          <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs rounded-full">
                            +{verification.specialties.length - 2}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      onClick={() => handleVerificationAction(verification.id, 'approve')}
                      size="sm"
                      className="flex-1 bg-green-500 hover:bg-green-600 text-white"
                    >
                      Approve
                    </Button>
                    <Button
                      onClick={() => handleVerificationAction(verification.id, 'reject')}
                      size="sm"
                      variant="outline"
                      className="flex-1 border-red-200 text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/20"
                    >
                      Reject
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="p-6 text-center bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-3">
                <i className="ri-shield-check-line text-2xl text-gray-400 dark:text-gray-500"></i>
              </div>
              <p className="text-gray-600 dark:text-gray-400">No pending verifications</p>
            </Card>
          )}
        </div>

        {/* Recent Activity */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Recent Activity</h2>
          <div className="space-y-3">
            {recentActivity.map((activity) => (
              <Card key={activity.id} className="p-4 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center">
                    <i className={`${getActivityIcon(activity.type)} text-gray-600 dark:text-gray-400`}></i>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{activity.description}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{activity.user_name}</p>
                  </div>
                  <span className="text-xs text-gray-500 dark:text-gray-500">
                    {formatTimeAgo(activity.timestamp)}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>

      <BottomNavigation />
    </div>
  );
}


import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { TopNavigation } from '../../components/feature/TopNavigation';
import { BottomNavigation } from '../../components/feature/BottomNavigation';
import { Card } from '../../components/base/Card';
import { Button } from '../../components/base/Button';

interface CareRequest {
  id: string;
  service_type: string;
  status: string;
  scheduled_date: string;
  caregiver_name?: string;
  created_at: string;
}

interface Appointment {
  id: string;
  service_type: string;
  scheduled_date: string;
  duration_hours: number;
  status: string;
  caregiver_name: string;
  caregiver_avatar?: string;
}

export default function ClientDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [recentRequests, setRecentRequests] = useState<CareRequest[]>([]);
  const [upcomingAppointments, setUpcomingAppointments] = useState<Appointment[]>([]);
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
        
        if (userProfile?.role !== 'client') {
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
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;

      // Fetch recent care requests
      const { data: requests } = await supabase
        .from('care_requests')
        .select(`
          id,
          service_type,
          status,
          scheduled_date,
          created_at,
          caregiver_profiles!inner(
            users!inner(full_name)
          )
        `)
        .eq('client_id', session.user.id)
        .order('created_at', { ascending: false })
        .limit(3);

      if (requests) {
        const formattedRequests = requests.map(req => ({
          id: req.id,
          service_type: req.service_type,
          status: req.status,
          scheduled_date: req.scheduled_date,
          caregiver_name: req.caregiver_profiles?.users?.full_name,
          created_at: req.created_at
        }));
        setRecentRequests(formattedRequests);
      }

      // Fetch upcoming appointments
      const { data: appointments } = await supabase
        .from('appointments')
        .select(`
          id,
          service_type,
          scheduled_date,
          duration_hours,
          status,
          caregiver_profiles!inner(
            users!inner(full_name, avatar_url)
          )
        `)
        .eq('client_id', session.user.id)
        .gte('scheduled_date', new Date().toISOString())
        .order('scheduled_date', { ascending: true })
        .limit(3);

      if (appointments) {
        const formattedAppointments = appointments.map(apt => ({
          id: apt.id,
          service_type: apt.service_type,
          scheduled_date: apt.scheduled_date,
          duration_hours: apt.duration_hours,
          status: apt.status,
          caregiver_name: apt.caregiver_profiles?.users?.full_name || 'Unknown',
          caregiver_avatar: apt.caregiver_profiles?.users?.avatar_url
        }));
        setUpcomingAppointments(formattedAppointments);
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400';
      case 'accepted': return 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400';
      case 'completed': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400';
      case 'cancelled': return 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400';
      default: return 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <TopNavigation title="Dashboard" />
        <div className="pt-16 pb-20 px-4">
          <div className="animate-pulse space-y-4">
            <div className="h-32 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
            <div className="h-24 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
            <div className="h-24 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
          </div>
        </div>
        <BottomNavigation />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <TopNavigation title="Dashboard" />
      
      <div className="pt-16 pb-20 px-4">
        {/* Welcome Section */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Welcome back, {user?.full_name?.split(' ')[0]}!
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Manage your care services and appointments
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <Card className="text-center p-4 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <div className="text-2xl font-bold text-teal-600 dark:text-teal-400">
              {recentRequests.length}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Active Requests</div>
          </Card>
          <Card className="text-center p-4 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {upcomingAppointments.length}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Upcoming</div>
          </Card>
          <Card className="text-center p-4 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">4.8</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Rating</div>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-3">
            <Card 
              onClick={() => navigate('/explore')} 
              className="p-4 text-center bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-750"
            >
              <div className="w-12 h-12 bg-teal-500 dark:bg-teal-600 rounded-full flex items-center justify-center mx-auto mb-2">
                <i className="ri-search-line text-xl text-white"></i>
              </div>
              <p className="font-medium text-gray-900 dark:text-white">Find Caregiver</p>
            </Card>
            <Card 
              onClick={() => navigate('/emergency')} 
              className="p-4 text-center bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-750"
            >
              <div className="w-12 h-12 bg-red-500 dark:bg-red-600 rounded-full flex items-center justify-center mx-auto mb-2">
                <i className="ri-alarm-warning-line text-xl text-white"></i>
              </div>
              <p className="font-medium text-gray-900 dark:text-white">Emergency</p>
            </Card>
          </div>
        </div>

        {/* Recent Requests */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Requests</h2>
            <button 
              onClick={() => navigate('/requests')}
              className="text-teal-600 dark:text-teal-400 text-sm font-medium"
            >
              View All
            </button>
          </div>
          
          {recentRequests.length > 0 ? (
            <div className="space-y-3">
              {recentRequests.map((request) => (
                <Card key={request.id} className="p-4 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-medium text-gray-900 dark:text-white">{request.service_type}</h3>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(request.status)}`}>
                      {request.status}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                    {request.caregiver_name ? `Caregiver: ${request.caregiver_name}` : 'Searching for caregiver...'}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-500">
                    Scheduled: {formatDate(request.scheduled_date)}
                  </p>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="p-6 text-center bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-3">
                <i className="ri-file-list-line text-2xl text-gray-400 dark:text-gray-500"></i>
              </div>
              <p className="text-gray-600 dark:text-gray-400 mb-3">No recent requests</p>
              <Button onClick={() => navigate('/explore')} size="sm">
                Find a Caregiver
              </Button>
            </Card>
          )}
        </div>

        {/* Upcoming Appointments */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Upcoming Appointments</h2>
            <button 
              onClick={() => navigate('/appointments')}
              className="text-teal-600 dark:text-teal-400 text-sm font-medium"
            >
              View All
            </button>
          </div>
          
          {upcomingAppointments.length > 0 ? (
            <div className="space-y-3">
              {upcomingAppointments.map((appointment) => (
                <Card key={appointment.id} className="p-4 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
                  <div className="flex items-center space-x-3">
                    <img
                      src={appointment.caregiver_avatar || `https://readdy.ai/api/search-image?query=Professional%20African%20American%20healthcare%20worker%20portrait%2C%20friendly%20smile%2C%20medical%20scrubs%2C%20caring%20expression%2C%20professional%20headshot&width=48&height=48&seq=caregiver${appointment.id}&orientation=squarish`}
                      alt={appointment.caregiver_name}
                      className="w-12 h-12 rounded-full object-cover object-top"
                    />
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900 dark:text-white">{appointment.service_type}</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{appointment.caregiver_name}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-500">
                        {formatDate(appointment.scheduled_date)} • {appointment.duration_hours}h
                      </p>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(appointment.status)}`}>
                      {appointment.status}
                    </span>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="p-6 text-center bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-3">
                <i className="ri-calendar-line text-2xl text-gray-400 dark:text-gray-500"></i>
              </div>
              <p className="text-gray-600 dark:text-gray-400 mb-3">No upcoming appointments</p>
              <Button onClick={() => navigate('/explore')} size="sm">
                Book an Appointment
              </Button>
            </Card>
          )}
        </div>
      </div>

      <BottomNavigation />
    </div>
  );
}

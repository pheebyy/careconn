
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
  scheduled_date: string;
  duration_hours: number;
  client_name: string;
  client_avatar?: string;
  created_at: string;
  urgency_level: string;
}

interface Appointment {
  id: string;
  service_type: string;
  scheduled_date: string;
  duration_hours: number;
  status: string;
  client_name: string;
  client_avatar?: string;
}

export default function CaregiverDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [caregiverProfile, setCaregiverProfile] = useState<any>(null);
  const [pendingRequests, setPendingRequests] = useState<CareRequest[]>([]);
  const [todayAppointments, setTodayAppointments] = useState<Appointment[]>([]);
  const [availabilityStatus, setAvailabilityStatus] = useState<string>('offline');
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
        
        if (userProfile?.role !== 'caregiver') {
          navigate('/');
          return;
        }
        setUser(userProfile);

        // Fetch caregiver profile
        const { data: profile } = await supabase
          .from('caregiver_profiles')
          .select('*')
          .eq('user_id', session.user.id)
          .single();
        
        if (profile) {
          setCaregiverProfile(profile);
          setAvailabilityStatus(profile.availability_status);
        }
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

      // Fetch pending care requests
      const { data: requests } = await supabase
        .from('care_requests')
        .select(`
          id,
          service_type,
          scheduled_date,
          duration_hours,
          urgency_level,
          created_at,
          users!inner(full_name, avatar_url)
        `)
        .eq('caregiver_id', session.user.id)
        .eq('status', 'pending')
        .order('created_at', { ascending: false })
        .limit(5);

      if (requests) {
        const formattedRequests = requests.map(req => ({
          id: req.id,
          service_type: req.service_type,
          scheduled_date: req.scheduled_date,
          duration_hours: req.duration_hours,
          urgency_level: req.urgency_level,
          client_name: req.users?.full_name || 'Unknown Client',
          client_avatar: req.users?.avatar_url,
          created_at: req.created_at
        }));
        setPendingRequests(formattedRequests);
      }

      // Fetch today's appointments
      const today = new Date();
      const startOfDay = new Date(today.setHours(0, 0, 0, 0)).toISOString();
      const endOfDay = new Date(today.setHours(23, 59, 59, 999)).toISOString();

      const { data: appointments } = await supabase
        .from('appointments')
        .select(`
          id,
          service_type,
          scheduled_date,
          duration_hours,
          status,
          users!inner(full_name, avatar_url)
        `)
        .eq('caregiver_id', session.user.id)
        .gte('scheduled_date', startOfDay)
        .lte('scheduled_date', endOfDay)
        .order('scheduled_date', { ascending: true });

      if (appointments) {
        const formattedAppointments = appointments.map(apt => ({
          id: apt.id,
          service_type: apt.service_type,
          scheduled_date: apt.scheduled_date,
          duration_hours: apt.duration_hours,
          status: apt.status,
          client_name: apt.users?.full_name || 'Unknown Client',
          client_avatar: apt.users?.avatar_url
        }));
        setTodayAppointments(formattedAppointments);
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateAvailabilityStatus = async (status: string) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;

      const { error } = await supabase
        .from('caregiver_profiles')
        .update({ 
          availability_status: status,
          last_active: new Date().toISOString()
        })
        .eq('user_id', session.user.id);

      if (!error) {
        setAvailabilityStatus(status);
      }
    } catch (error) {
      console.error('Error updating availability:', error);
    }
  };

  const handleRequestAction = async (requestId: string, action: 'accept' | 'decline') => {
    try {
      const { error } = await supabase
        .from('care_requests')
        .update({ status: action === 'accept' ? 'accepted' : 'declined' })
        .eq('id', requestId);

      if (!error) {
        // Remove from pending requests
        setPendingRequests(prev => prev.filter(req => req.id !== requestId));
        
        if (action === 'accept') {
          // Create appointment
          const request = pendingRequests.find(req => req.id === requestId);
          if (request) {
            await supabase
              .from('appointments')
              .insert({
                care_request_id: requestId,
                client_id: request.client_name, // This should be client_id from the request
                caregiver_id: user.id,
                service_type: request.service_type,
                scheduled_date: request.scheduled_date,
                duration_hours: request.duration_hours,
                status: 'scheduled'
              });
          }
        }
      }
    } catch (error) {
      console.error('Error handling request:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400';
      case 'in_progress': return 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400';
      case 'completed': return 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300';
      case 'cancelled': return 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400';
      default: return 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300';
    }
  };

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'high': return 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400';
      case 'medium': return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400';
      case 'low': return 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400';
      default: return 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300';
    }
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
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
            Welcome, {user?.full_name?.split(' ')[0]}!
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Manage your care services and clients
          </p>
        </div>

        {/* Availability Status */}
        <Card className="mb-6 p-4 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium text-gray-900 dark:text-white mb-1">Availability Status</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Set your current availability for new requests
              </p>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => updateAvailabilityStatus('online')}
                className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                  availabilityStatus === 'online'
                    ? 'bg-green-500 text-white'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                }`}
              >
                Online
              </button>
              <button
                onClick={() => updateAvailabilityStatus('busy')}
                className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                  availabilityStatus === 'busy'
                    ? 'bg-yellow-500 text-white'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                }`}
              >
                Busy
              </button>
              <button
                onClick={() => updateAvailabilityStatus('offline')}
                className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                  availabilityStatus === 'offline'
                    ? 'bg-gray-500 text-white'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                }`}
              >
                Offline
              </button>
            </div>
          </div>
        </Card>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <Card className="text-center p-4 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
              {pendingRequests.length}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Pending</div>
          </Card>
          <Card className="text-center p-4 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {todayAppointments.length}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Today</div>
          </Card>
          <Card className="text-center p-4 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">
              {caregiverProfile?.rating?.toFixed(1) || '0.0'}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Rating</div>
          </Card>
        </div>

        {/* Pending Requests */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Pending Requests</h2>
            <button 
              onClick={() => navigate('/requests')}
              className="text-teal-600 dark:text-teal-400 text-sm font-medium"
            >
              View All
            </button>
          </div>
          
          {pendingRequests.length > 0 ? (
            <div className="space-y-3">
              {pendingRequests.map((request) => (
                <Card key={request.id} className="p-4 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
                  <div className="flex items-start space-x-3 mb-3">
                    <img
                      src={request.client_avatar || `https://readdy.ai/api/search-image?query=Professional%20African%20American%20client%20portrait%2C%20friendly%20smile%2C%20casual%20clothing%2C%20warm%20expression%2C%20realistic%20headshot&width=48&height=48&seq=client${request.id}&orientation=squarish`}
                      alt={request.client_name}
                      className="w-12 h-12 rounded-full object-cover object-top"
                    />
                    <div className="flex-1">
                      <div className="flex justify-between items-start mb-1">
                        <h3 className="font-medium text-gray-900 dark:text-white">{request.service_type}</h3>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getUrgencyColor(request.urgency_level)}`}>
                          {request.urgency_level} priority
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">{request.client_name}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-500">
                        {formatTime(request.scheduled_date)} • {request.duration_hours}h
                      </p>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      onClick={() => handleRequestAction(request.id, 'accept')}
                      size="sm"
                      className="flex-1 bg-green-500 hover:bg-green-600 text-white"
                    >
                      Accept
                    </Button>
                    <Button
                      onClick={() => handleRequestAction(request.id, 'decline')}
                      size="sm"
                      variant="outline"
                      className="flex-1 border-red-200 text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/20"
                    >
                      Decline
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="p-6 text-center bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-3">
                <i className="ri-notification-line text-2xl text-gray-400 dark:text-gray-500"></i>
              </div>
              <p className="text-gray-600 dark:text-gray-400">No pending requests</p>
            </Card>
          )}
        </div>

        {/* Today's Appointments */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Today's Schedule</h2>
            <button 
              onClick={() => navigate('/schedule')}
              className="text-teal-600 dark:text-teal-400 text-sm font-medium"
            >
              View Calendar
            </button>
          </div>
          
          {todayAppointments.length > 0 ? (
            <div className="space-y-3">
              {todayAppointments.map((appointment) => (
                <Card key={appointment.id} className="p-4 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
                  <div className="flex items-center space-x-3">
                    <img
                      src={appointment.client_avatar || `https://readdy.ai/api/search-image?query=Professional%20African%20American%20client%20portrait%2C%20friendly%20smile%2C%20casual%20clothing%2C%20warm%20expression%2C%20realistic%20headshot&width=48&height=48&seq=client${appointment.id}&orientation=squarish`}
                      alt={appointment.client_name}
                      className="w-12 h-12 rounded-full object-cover object-top"
                    />
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900 dark:text-white">{appointment.service_type}</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{appointment.client_name}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-500">
                        {formatTime(appointment.scheduled_date)} • {appointment.duration_hours}h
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
              <p className="text-gray-600 dark:text-gray-400">No appointments today</p>
            </Card>
          )}
        </div>
      </div>

      <BottomNavigation />
    </div>
  );
}

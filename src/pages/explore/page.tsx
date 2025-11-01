
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { TopNavigation } from '../../components/feature/TopNavigation';
import { BottomNavigation } from '../../components/feature/BottomNavigation';
import { Card } from '../../components/base/Card';
import { Input } from '../../components/base/Input';
import type { CaregiverProfile } from '../../lib/supabase';

export default function ExplorePage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('');
  const [caregivers, setCaregivers] = useState<CaregiverProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const specialties = [
    'All',
    'Elderly Care',
    'Medical Care',
    'Companionship',
    'Physical Therapy',
    'Dementia Care',
    'Pediatric Care',
    'Post-Surgery Care',
    'Disability Support'
  ];

  useEffect(() => {
    fetchCaregivers();
  }, []);

  const fetchCaregivers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('caregiver_profiles')
        .select(`
          *,
          users (
            id,
            email,
            full_name,
            avatar_url
          )
        `)
        .eq('verified', true)
        .order('rating', { ascending: false });

      if (error) throw error;

      setCaregivers(data || []);
    } catch (err: any) {
      setError('Failed to load caregivers. Please try again.');
      console.error('Error fetching caregivers:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredCaregivers = caregivers.filter(caregiver => {
    const userName = caregiver.users?.full_name || '';
    const matchesSearch = userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         caregiver.specialties.some(specialty => 
                           specialty.toLowerCase().includes(searchQuery.toLowerCase())
                         ) ||
                         (caregiver.location && caregiver.location.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesSpecialty = selectedSpecialty === '' || selectedSpecialty === 'All' ||
                            caregiver.specialties.includes(selectedSpecialty);
    return matchesSearch && matchesSpecialty;
  });

  const getAvailabilityStatus = (status: string, updatedAt: string) => {
    const lastUpdate = new Date(updatedAt);
    const now = new Date();
    const hoursSinceUpdate = (now.getTime() - lastUpdate.getTime()) / (1000 * 60 * 60);
    
    // Consider offline if no activity in last 24 hours
    if (hoursSinceUpdate > 24) {
      return { status: 'offline', color: 'bg-gray-100 text-gray-600' };
    }
    
    switch (status) {
      case 'available':
        return { status: 'Available', color: 'bg-green-100 text-green-700' };
      case 'busy':
        return { status: 'Busy', color: 'bg-yellow-100 text-yellow-700' };
      default:
        return { status: 'Offline', color: 'bg-gray-100 text-gray-600' };
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <TopNavigation title="Find Caregivers" />
        <div className="pt-16 pb-20 px-4">
          <div className="mt-6 space-y-4">
            {[...Array(5)].map((_, index) => (
              <Card key={index} className="animate-pulse">
                <div className="flex space-x-4">
                  <div className="w-20 h-20 bg-gray-200 rounded-xl"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
        <BottomNavigation />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <TopNavigation title="Find Caregivers" />
        <div className="pt-16 pb-20 px-4">
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="ri-error-warning-line text-2xl text-red-500"></i>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Something went wrong</h3>
            <p className="text-gray-600 mb-4">{error}</p>
            <button
              onClick={fetchCaregivers}
              className="px-4 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
        <BottomNavigation />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <TopNavigation title="Find Caregivers" />
      
      <div className="pt-16 pb-20 px-4">
        {/* Search Section */}
        <div className="mt-6 mb-6">
          <Input
            placeholder="Search caregivers, specialties, or locations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            icon="ri-search-line"
            className="mb-4"
          />
          
          {/* Specialty Filter */}
          <div className="flex space-x-2 overflow-x-auto pb-2">
            {specialties.map((specialty) => (
              <button
                key={specialty}
                onClick={() => setSelectedSpecialty(specialty === 'All' ? '' : specialty)}
                className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors duration-200 ${
                  (selectedSpecialty === specialty) || (selectedSpecialty === '' && specialty === 'All')
                    ? 'bg-teal-500 text-white'
                    : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                }`}
              >
                {specialty}
              </button>
            ))}
          </div>
        </div>

        {/* Results Header */}
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold text-gray-900">
            {filteredCaregivers.length} Caregiver{filteredCaregivers.length !== 1 ? 's' : ''} Available
          </h2>
          <button className="flex items-center space-x-1 text-gray-600">
            <i className="ri-filter-line"></i>
            <span className="text-sm">Filter</span>
          </button>
        </div>

        {/* Caregivers Grid */}
        <div className="space-y-4">
          {filteredCaregivers.map((caregiver) => {
            const availability = getAvailabilityStatus(caregiver.availability_status, caregiver.updated_at);
            
            return (
              <Card 
                key={caregiver.id}
                onClick={() => navigate(`/caregiver/${caregiver.id}`)}
                className="overflow-hidden"
              >
                <div className="flex space-x-4">
                  <div className="relative">
                    <img
                      src={caregiver.users?.avatar_url || `https://readdy.ai/api/search-image?query=Professional%20healthcare%20caregiver%20portrait%2C%20friendly%20medical%20professional%2C%20clean%20white%20background%2C%20realistic%20photography%2C%20warm%20smile%2C%20professional%20attire%2C%20trustworthy%20appearance&width=80&height=80&seq=caregiver${caregiver.id}&orientation=squarish`}
                      alt={caregiver.users?.full_name || 'Caregiver'}
                      className="w-20 h-20 rounded-xl object-cover object-top"
                    />
                    {caregiver.availability_status === 'available' && (
                      <div className="absolute -top-1 -right-1 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                        <div className="w-2 h-2 bg-white rounded-full"></div>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <h3 className="font-semibold text-gray-900">
                        {caregiver.users?.full_name || 'Professional Caregiver'}
                      </h3>
                      {caregiver.verified && (
                        <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                          <i className="ri-check-line text-xs text-white"></i>
                        </div>
                      )}
                    </div>
                    
                    <p className="text-sm text-gray-600 mb-2">
                      {caregiver.experience_years} years experience
                      {caregiver.bio && ` • ${caregiver.bio.substring(0, 50)}...`}
                    </p>
                    
                    <div className="flex items-center space-x-3 mb-2">
                      <div className="flex items-center space-x-1">
                        <i className="ri-star-fill text-yellow-400 text-sm"></i>
                        <span className="text-sm font-medium text-gray-900">
                          {caregiver.rating > 0 ? caregiver.rating.toFixed(1) : 'New'}
                        </span>
                        <span className="text-sm text-gray-500">
                          ({caregiver.total_reviews} review{caregiver.total_reviews !== 1 ? 's' : ''})
                        </span>
                      </div>
                      {caregiver.location && (
                        <div className="flex items-center space-x-1">
                          <i className="ri-map-pin-line text-gray-400 text-sm"></i>
                          <span className="text-sm text-gray-600">{caregiver.location}</span>
                        </div>
                      )}
                    </div>
                    
                    <div className="flex flex-wrap gap-1 mb-2">
                      {caregiver.specialties.slice(0, 2).map((specialty, index) => (
                        <span
                          key={index}
                          className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full"
                        >
                          {specialty}
                        </span>
                      ))}
                      {caregiver.specialties.length > 2 && (
                        <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full">
                          +{caregiver.specialties.length - 2} more
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div className="text-right">
                    {caregiver.hourly_rate && (
                      <>
                        <p className="text-lg font-bold text-gray-900">${caregiver.hourly_rate}</p>
                        <p className="text-xs text-gray-500">per hour</p>
                      </>
                    )}
                    <div className={`mt-2 px-2 py-1 rounded-full text-xs font-medium ${availability.color}`}>
                      {availability.status}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {filteredCaregivers.length === 0 && !loading && (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="ri-search-line text-2xl text-gray-400"></i>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No caregivers found</h3>
            <p className="text-gray-600">Try adjusting your search or filters</p>
          </div>
        )}
      </div>

      <BottomNavigation />
    </div>
  );
}

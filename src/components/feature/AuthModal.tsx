
import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Button } from '../base/Button';
import { Input } from '../base/Input';
import { Card } from '../base/Card';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: any) => void;
}

type AuthMode = 'login' | 'register' | 'reset';
type UserRole = 'client' | 'caregiver' | 'admin';

export const AuthModal = ({ isOpen, onClose, onSuccess }: AuthModalProps) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [role, setRole] = useState<UserRole>('client');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    fullName: ''
  });

  if (!isOpen) return null;

  const validatePassword = (password: string) => {
    const minLength = password.length >= 8;
    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasNumber = /\d/.test(password);
    const hasSymbol = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    
    return {
      isValid: minLength && hasUpper && hasLower && hasNumber && hasSymbol,
      strength: [minLength, hasUpper, hasLower, hasNumber, hasSymbol].filter(Boolean).length
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    try {
      if (mode === 'register') {
        if (formData.password !== formData.confirmPassword) {
          throw new Error('Passwords do not match');
        }

        const passwordValidation = validatePassword(formData.password);
        if (!passwordValidation.isValid) {
          throw new Error('Password must be at least 8 characters with uppercase, lowercase, numbers, and symbols');
        }

        // Register user with Supabase Auth
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email: formData.email,
          password: formData.password,
          options: {
            data: {
              full_name: formData.fullName,
              role: role
            }
          }
        });

        if (authError) throw authError;

        if (authData.user) {
          // Create user profile in database
          const { error: profileError } = await supabase
            .from('users')
            .insert({
              id: authData.user.id,
              email: formData.email,
              full_name: formData.fullName,
              role: role
            });

          if (profileError) throw profileError;

          // If caregiver, create caregiver profile
          if (role === 'caregiver') {
            const { error: caregiverError } = await supabase
              .from('caregiver_profiles')
              .insert({
                user_id: authData.user.id,
                experience_years: 0,
                specialties: [],
                availability_status: 'offline',
                verified: false,
                rating: 0,
                total_reviews: 0
              });

            if (caregiverError) throw caregiverError;
          }

          setMessage('Registration successful! Please check your email to verify your account.');
        }
      } else if (mode === 'login') {
        const { data, error: loginError } = await supabase.auth.signInWithPassword({
          email: formData.email,
          password: formData.password
        });

        if (loginError) throw loginError;

        if (data.user) {
          // Fetch user profile
          const { data: userProfile, error: profileError } = await supabase
            .from('users')
            .select('*')
            .eq('id', data.user.id)
            .single();

          if (profileError) throw profileError;

          onSuccess(userProfile);
          onClose();
        }
      } else if (mode === 'reset') {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(formData.email, {
          redirectTo: `${window.location.origin}/reset-password`
        });

        if (resetError) throw resetError;

        setMessage('Password reset email sent! Please check your inbox.');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
    setError('');
  };

  const passwordValidation = validatePassword(formData.password);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <Card className="w-full max-w-md bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 flex items-center justify-center">
              <img 
                src="https://readdy.ai/api/search-image?query=CareConnect%20logo%2C%20healthcare%20tree%20symbol%2C%20green%20teal%20colors%2C%20professional%20medical%20care%20branding%2C%20clean%20modern%20design%2C%20connecting%20hearts%20with%20care%20tagline&width=32&height=32&seq=logo1&orientation=squarish"
                alt="CareConnect"
                className="w-full h-full object-contain"
              />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              {mode === 'login' ? 'Welcome Back' : mode === 'register' ? 'Join CareConnect' : 'Reset Password'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
          >
            <i className="ri-close-line text-xl text-gray-600 dark:text-gray-400"></i>
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          </div>
        )}

        {message && (
          <div className="mb-4 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
            <p className="text-sm text-green-600 dark:text-green-400">{message}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <Input
              label="Full Name"
              name="fullName"
              value={formData.fullName}
              onChange={handleInputChange}
              icon="ri-user-line"
              required
            />
          )}
          
          <Input
            label="Email"
            type="email"
            name="email"
            value={formData.email}
            onChange={handleInputChange}
            icon="ri-mail-line"
            required
          />
          
          {mode !== 'reset' && (
            <div>
              <Input
                label="Password"
                type="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                icon="ri-lock-line"
                required
              />
              {mode === 'register' && formData.password && (
                <div className="mt-2">
                  <div className="flex items-center space-x-2 mb-1">
                    <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-1">
                      <div 
                        className={`h-1 rounded-full transition-all duration-300 ${
                          passwordValidation.strength <= 2 ? 'bg-red-500' :
                          passwordValidation.strength <= 4 ? 'bg-yellow-500' : 'bg-green-500'
                        }`}
                        style={{ width: `${(passwordValidation.strength / 5) * 100}%` }}
                      />
                    </div>
                    <span className={`text-xs ${
                      passwordValidation.strength <= 2 ? 'text-red-500' :
                      passwordValidation.strength <= 4 ? 'text-yellow-500' : 'text-green-500'
                    }`}>
                      {passwordValidation.strength <= 2 ? 'Weak' :
                       passwordValidation.strength <= 4 ? 'Good' : 'Strong'}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    8+ characters with uppercase, lowercase, numbers, and symbols
                  </p>
                </div>
              )}
            </div>
          )}
          
          {mode === 'register' && (
            <>
              <Input
                label="Confirm Password"
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleInputChange}
                icon="ri-lock-line"
                required
              />
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  I am a:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['client', 'caregiver', 'admin'] as UserRole[]).map((roleOption) => (
                    <button
                      key={roleOption}
                      type="button"
                      onClick={() => setRole(roleOption)}
                      className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
                        role === roleOption
                          ? 'bg-teal-500 text-white'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                      }`}
                    >
                      {roleOption.charAt(0).toUpperCase() + roleOption.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
          
          <Button type="submit" fullWidth className="mt-6" disabled={loading}>
            {loading ? (
              <div className="flex items-center justify-center space-x-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>Processing...</span>
              </div>
            ) : (
              mode === 'login' ? 'Sign In' : mode === 'register' ? 'Create Account' : 'Send Reset Email'
            )}
          </Button>
        </form>

        <div className="mt-4 text-center space-y-2">
          {mode === 'login' && (
            <>
              <button
                onClick={() => setMode('reset')}
                className="text-teal-500 dark:text-teal-400 hover:text-teal-600 dark:hover:text-teal-300 text-sm font-medium block transition-colors duration-200"
              >
                Forgot your password?
              </button>
              <button
                onClick={() => setMode('register')}
                className="text-teal-500 dark:text-teal-400 hover:text-teal-600 dark:hover:text-teal-300 text-sm font-medium transition-colors duration-200"
              >
                Don't have an account? Sign up
              </button>
            </>
          )}
          
          {mode === 'register' && (
            <button
              onClick={() => setMode('login')}
              className="text-teal-500 dark:text-teal-400 hover:text-teal-600 dark:hover:text-teal-300 text-sm font-medium transition-colors duration-200"
            >
              Already have an account? Sign in
            </button>
          )}
          
          {mode === 'reset' && (
            <button
              onClick={() => setMode('login')}
              className="text-teal-500 dark:text-teal-400 hover:text-teal-600 dark:hover:text-teal-300 text-sm font-medium transition-colors duration-200"
            >
              Back to sign in
            </button>
          )}
        </div>
      </Card>
    </div>
  );
};

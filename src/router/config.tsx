
import { lazy } from 'react';
import { RouteObject } from 'react-router-dom';

// Lazy load components
const HomePage = lazy(() => import('../pages/home/page'));
const ExplorePage = lazy(() => import('../pages/explore/page'));
const ProfilePage = lazy(() => import('../pages/profile/page'));
const ClientDashboard = lazy(() => import('../pages/client-dashboard/page'));
const CaregiverDashboard = lazy(() => import('../pages/caregiver-dashboard/page'));
const AdminDashboard = lazy(() => import('../pages/admin/page'));
const NotFoundPage = lazy(() => import('../pages/NotFound'));

const routes: RouteObject[] = [
  {
    path: '/',
    element: <HomePage />
  },
  {
    path: '/explore',
    element: <ExplorePage />
  },
  {
    path: '/profile',
    element: <ProfilePage />
  },
  {
    path: '/client-dashboard',
    element: <ClientDashboard />
  },
  {
    path: '/caregiver-dashboard',
    element: <CaregiverDashboard />
  },
  {
    path: '/admin',
    element: <AdminDashboard />
  },
  {
    path: '*',
    element: <NotFoundPage />
  }
];

export default routes;

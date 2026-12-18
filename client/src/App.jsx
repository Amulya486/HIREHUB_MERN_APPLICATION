import { Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import JobsPage from './pages/JobsPage';
import JobDetailsPage from './pages/JobDetailsPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ProfilePage from './pages/ProfilePage';
import SeekerDashboardPage from './pages/seeker/SeekerDashboardPage';
import RecruiterDashboardPage from './pages/recruiter/RecruiterDashboardPage';
import CompanyPage from './pages/recruiter/CompanyPage';
import JobFormPage from './pages/recruiter/JobFormPage';
import ApplicantsPage from './pages/recruiter/ApplicantsPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';

function App() {
  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          {/* Public pages */}
          <Route path="/" element={<JobsPage />} />
          <Route path="/jobs/:id" element={<JobDetailsPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Any logged-in user */}
          <Route path="/profile" element={<ProtectedRoute roles={['seeker', 'recruiter']}><ProfilePage /></ProtectedRoute>} />

          {/* Job seeker */}
          <Route path="/seeker" element={<ProtectedRoute roles={['seeker']}><SeekerDashboardPage /></ProtectedRoute>} />

          {/* Recruiter */}
          <Route path="/recruiter" element={<ProtectedRoute roles={['recruiter']}><RecruiterDashboardPage /></ProtectedRoute>} />
          <Route path="/recruiter/company" element={<ProtectedRoute roles={['recruiter']}><CompanyPage /></ProtectedRoute>} />
          <Route path="/recruiter/jobs/new" element={<ProtectedRoute roles={['recruiter']}><JobFormPage /></ProtectedRoute>} />
          <Route path="/recruiter/jobs/:id/edit" element={<ProtectedRoute roles={['recruiter']}><JobFormPage /></ProtectedRoute>} />
          <Route path="/recruiter/jobs/:id/applicants" element={<ProtectedRoute roles={['recruiter']}><ApplicantsPage /></ProtectedRoute>} />

          {/* Admin */}
          <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboardPage /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </>
  );
}

export default App;

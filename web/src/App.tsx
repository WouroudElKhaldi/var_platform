import { Route, Routes } from 'react-router-dom'
import { PublicLayout } from '@/components/layout/PublicLayout'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { HomePage } from '@/features/home/HomePage'
import { FactCheckListingPage } from '@/features/fact-checks/pages/FactCheckListingPage'
import { FactCheckDetailPage } from '@/features/fact-checks/pages/FactCheckDetailPage'
import { ArticleListingPage } from '@/features/articles/pages/ArticleListingPage'
import { ArticleDetailPage } from '@/features/articles/pages/ArticleDetailPage'
import { ResourceListingPage } from '@/features/resources/pages/ResourceListingPage'
import { ResourceDetailPage } from '@/features/resources/pages/ResourceDetailPage'
import { WorkshopListingPage } from '@/features/workshops/pages/WorkshopListingPage'
import { WorkshopDetailPage } from '@/features/workshops/pages/WorkshopDetailPage'
import { WorkshopRegistrationPage } from '@/features/workshops/pages/WorkshopRegistrationPage'
import { AboutPage } from '@/features/static-pages/pages/AboutPage'
import { MethodologyPage } from '@/features/static-pages/pages/MethodologyPage'
import { FundingPage } from '@/features/static-pages/pages/FundingPage'
import { ContactPage } from '@/features/static-pages/pages/ContactPage'
import { TermsPage } from '@/features/static-pages/pages/TermsPage'
import { PrivacyPage } from '@/features/static-pages/pages/PrivacyPage'
import { GuidePage } from '@/features/static-pages/pages/GuidePage'
import { CorrectionPolicyPage } from '@/features/static-pages/pages/CorrectionPolicyPage'
import { NotFoundPage } from '@/features/static-pages/pages/NotFoundPage'
import { NewsletterConfirmPage } from '@/features/static-pages/pages/NewsletterConfirmPage'
import { NewsletterUnsubscribePage } from '@/features/static-pages/pages/NewsletterUnsubscribePage'
import { SearchResultsPage } from '@/features/search/pages/SearchResultsPage'
import { NewsDetailPage } from '@/features/news/pages/NewsDetailPage'
import { SubmitClaimPage } from '@/features/submissions/pages/SubmitClaimPage'
import { MyReportsPage } from '@/features/submissions/pages/MyReportsPage'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { RegisterPage } from '@/features/auth/pages/RegisterPage'
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage'
import { MyAccountPage } from '@/features/auth/pages/MyAccountPage'
import { PreferenceHydrator } from '@/features/auth/components/PreferenceHydrator'
import { DashboardRoutes } from '@/features/dashboard/DashboardRoutes'

// Two route trees, one app: public site at "/", staff dashboard at
// "/dashboard/*". Auth is real (Better Auth); permission *enforcement* is
// still Phase 4 — see the plan for what "real auth, mocked content" means here.
function App() {
  return (
    <>
      <PreferenceHydrator />
      <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/fact-checks" element={<FactCheckListingPage />} />
        <Route path="/fact-checks/:slug" element={<FactCheckDetailPage />} />
        <Route path="/articles" element={<ArticleListingPage />} />
        <Route path="/articles/:slug" element={<ArticleDetailPage />} />
        <Route path="/resources" element={<ResourceListingPage />} />
        <Route path="/resources/:id" element={<ResourceDetailPage />} />
        <Route path="/workshops" element={<WorkshopListingPage />} />
        <Route path="/workshops/:slug" element={<WorkshopDetailPage />} />
        <Route path="/workshops/:slug/register" element={<WorkshopRegistrationPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/methodology" element={<MethodologyPage />} />
        <Route path="/funding" element={<FundingPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/guide" element={<GuidePage />} />
        <Route path="/correction-policy" element={<CorrectionPolicyPage />} />
        <Route path="/search" element={<SearchResultsPage />} />
        <Route path="/news/:id" element={<NewsDetailPage />} />
        <Route path="/newsletter/confirm" element={<NewsletterConfirmPage />} />
        <Route path="/newsletter/unsubscribe" element={<NewsletterUnsubscribePage />} />
        <Route
          path="/my-account"
          element={
            <ProtectedRoute>
              <MyAccountPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-reports"
          element={
            <ProtectedRoute>
              <MyReportsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/submit-claim"
          element={
            <ProtectedRoute>
              <SubmitClaimPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Standalone — no site header/footer chrome, AuthLayout is its own
          full-screen experience. */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      <Route path="/dashboard/*" element={<DashboardRoutes />} />
      </Routes>
    </>
  )
}

export default App

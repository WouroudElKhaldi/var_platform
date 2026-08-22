import { Route, Routes } from 'react-router-dom'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { RequireAreaAccess } from '@/features/auth/components/RequireAreaAccess'
import { DashboardHomePage } from './pages/DashboardHomePage'
import { MyProfilePage } from './pages/MyProfilePage'
import { SubmissionInboxPage } from '@/features/submissions/pages/SubmissionInboxPage'
import { SubmissionDetailPage } from '@/features/submissions/pages/SubmissionDetailPage'
import { FactCheckEditorPage } from '@/features/fact-checks/pages/FactCheckEditorPage'
import { AllFactChecksPage } from '@/features/fact-checks/pages/AllFactChecksPage'
import { ReviewQueuePage } from '@/features/fact-checks/pages/ReviewQueuePage'
import { ArticlesManagerPage } from '@/features/articles/pages/ArticlesManagerPage'
import { ArticleEditorPage } from '@/features/articles/pages/ArticleEditorPage'
import { ResourcesManagerPage } from '@/features/resources/pages/ResourcesManagerPage'
import { WorkshopsManagerPage } from '@/features/workshops/pages/WorkshopsManagerPage'
import { WorkshopFormBuilderPage } from '@/features/workshops/pages/WorkshopFormBuilderPage'
import { WorkshopRegistrantsPage } from '@/features/workshops/pages/WorkshopRegistrantsPage'
import { MediaLibraryPage } from '@/features/media/pages/MediaLibraryPage'
import { CategoriesManagerPage } from '@/features/taxonomy/pages/CategoriesManagerPage'
import { VerdictsManagerPage } from '@/features/taxonomy/pages/VerdictsManagerPage'
import { TagsManagerPage } from '@/features/taxonomy/pages/TagsManagerPage'
import { CommentModerationPage } from '@/features/comments/moderation/CommentModerationPage'
import { ErrorReportsPage } from '@/features/error-reports/pages/ErrorReportsPage'
import { ContactMessagesPage } from '@/features/contact-messages/pages/ContactMessagesPage'
import { NewsletterSubscribersPage } from '@/features/newsletter/pages/NewsletterSubscribersPage'
import { EmailTemplatesPage } from '@/features/email-templates/pages/EmailTemplatesPage'
import { SendNewsletterPage } from '@/features/newsletter/pages/SendNewsletterPage'
import { TeamAccountsPage } from '@/features/team/pages/TeamAccountsPage'
import { RolesPermissionsPage } from '@/features/roles-permissions/pages/RolesPermissionsPage'
import { AnalyticsPage } from '@/features/analytics/pages/AnalyticsPage'
import { ActivityLogPage } from '@/features/activity-log/pages/ActivityLogPage'
import { AiChatbotPage } from '@/features/ai-chatbot/pages/AiChatbotPage'
import { SettingsPage } from '@/features/settings/pages/SettingsPage'
import { StaticPagesManagerPage } from '@/features/static-pages/pages/StaticPagesManagerPage'

export function DashboardRoutes() {
  return (
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route index element={<DashboardHomePage />} />
        <Route path="my-profile" element={<MyProfilePage />} />

        <Route
          path="submissions"
          element={
            <RequireAreaAccess area="submissions">
              <SubmissionInboxPage />
            </RequireAreaAccess>
          }
        />
        <Route
          path="submissions/:id"
          element={
            <RequireAreaAccess area="submissions">
              <SubmissionDetailPage />
            </RequireAreaAccess>
          }
        />
        <Route
          path="fact-checks"
          element={
            <RequireAreaAccess area="fact_checks">
              <AllFactChecksPage />
            </RequireAreaAccess>
          }
        />
        <Route
          path="fact-checks/new"
          element={
            <RequireAreaAccess area="fact_checks" level="edit">
              <FactCheckEditorPage />
            </RequireAreaAccess>
          }
        />
        <Route
          path="fact-checks/:id"
          element={
            <RequireAreaAccess area="fact_checks" level="edit">
              <FactCheckEditorPage />
            </RequireAreaAccess>
          }
        />
        <Route
          path="review-queue"
          element={
            <RequireAreaAccess area="review_queue">
              <ReviewQueuePage />
            </RequireAreaAccess>
          }
        />
        <Route
          path="articles"
          element={
            <RequireAreaAccess area="articles">
              <ArticlesManagerPage />
            </RequireAreaAccess>
          }
        />
        <Route
          path="articles/new"
          element={
            <RequireAreaAccess area="articles" level="edit">
              <ArticleEditorPage />
            </RequireAreaAccess>
          }
        />
        <Route
          path="articles/:id"
          element={
            <RequireAreaAccess area="articles" level="edit">
              <ArticleEditorPage />
            </RequireAreaAccess>
          }
        />
        <Route
          path="resources"
          element={
            <RequireAreaAccess area="resources">
              <ResourcesManagerPage />
            </RequireAreaAccess>
          }
        />

        <Route
          path="workshops"
          element={
            <RequireAreaAccess area="workshops">
              <WorkshopsManagerPage />
            </RequireAreaAccess>
          }
        />
        <Route
          path="workshops/:id/form-builder"
          element={
            <RequireAreaAccess area="workshops" level="edit">
              <WorkshopFormBuilderPage />
            </RequireAreaAccess>
          }
        />
        <Route
          path="workshops/:id/registrants"
          element={
            <RequireAreaAccess area="workshops">
              <WorkshopRegistrantsPage />
            </RequireAreaAccess>
          }
        />
        <Route
          path="media"
          element={
            <RequireAreaAccess area="media">
              <MediaLibraryPage />
            </RequireAreaAccess>
          }
        />

        <Route
          path="categories"
          element={
            <RequireAreaAccess area="categories">
              <CategoriesManagerPage />
            </RequireAreaAccess>
          }
        />
        <Route
          path="verdicts"
          element={
            <RequireAreaAccess area="verdicts">
              <VerdictsManagerPage />
            </RequireAreaAccess>
          }
        />
        <Route
          path="tags"
          element={
            <RequireAreaAccess area="tags">
              <TagsManagerPage />
            </RequireAreaAccess>
          }
        />

        <Route
          path="comments"
          element={
            <RequireAreaAccess area="comments">
              <CommentModerationPage />
            </RequireAreaAccess>
          }
        />
        <Route
          path="error-reports"
          element={
            <RequireAreaAccess area="error_reports">
              <ErrorReportsPage />
            </RequireAreaAccess>
          }
        />
        <Route
          path="contact-messages"
          element={
            <RequireAreaAccess area="contact_messages">
              <ContactMessagesPage />
            </RequireAreaAccess>
          }
        />

        <Route
          path="newsletter"
          element={
            <RequireAreaAccess area="newsletter">
              <NewsletterSubscribersPage />
            </RequireAreaAccess>
          }
        />
        <Route
          path="email-templates"
          element={
            <RequireAreaAccess area="email_templates">
              <EmailTemplatesPage />
            </RequireAreaAccess>
          }
        />
        <Route
          path="send-newsletter"
          element={
            <RequireAreaAccess area="send_newsletter">
              <SendNewsletterPage />
            </RequireAreaAccess>
          }
        />

        <Route
          path="team"
          element={
            <RequireAreaAccess area="team">
              <TeamAccountsPage />
            </RequireAreaAccess>
          }
        />
        <Route
          path="roles-permissions"
          element={
            <RequireAreaAccess area="roles_permissions">
              <RolesPermissionsPage />
            </RequireAreaAccess>
          }
        />
        <Route
          path="analytics"
          element={
            <RequireAreaAccess area="analytics">
              <AnalyticsPage />
            </RequireAreaAccess>
          }
        />
        <Route
          path="activity-log"
          element={
            <RequireAreaAccess area="activity_log">
              <ActivityLogPage />
            </RequireAreaAccess>
          }
        />
        <Route
          path="chatbot"
          element={
            <RequireAreaAccess area="ai_assistant">
              <AiChatbotPage />
            </RequireAreaAccess>
          }
        />
        <Route
          path="pages"
          element={
            <RequireAreaAccess area="static_pages">
              <StaticPagesManagerPage />
            </RequireAreaAccess>
          }
        />
        <Route
          path="settings"
          element={
            <RequireAreaAccess area="settings">
              <SettingsPage />
            </RequireAreaAccess>
          }
        />
      </Route>
    </Routes>
  )
}

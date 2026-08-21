import { Route, Routes } from 'react-router-dom'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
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

        <Route path="submissions" element={<SubmissionInboxPage />} />
        <Route path="submissions/:id" element={<SubmissionDetailPage />} />
        <Route path="fact-checks" element={<AllFactChecksPage />} />
        <Route path="fact-checks/new" element={<FactCheckEditorPage />} />
        <Route path="fact-checks/:id" element={<FactCheckEditorPage />} />
        <Route path="review-queue" element={<ReviewQueuePage />} />
        <Route path="articles" element={<ArticlesManagerPage />} />
        <Route path="articles/new" element={<ArticleEditorPage />} />
        <Route path="articles/:id" element={<ArticleEditorPage />} />
        <Route path="resources" element={<ResourcesManagerPage />} />

        <Route path="workshops" element={<WorkshopsManagerPage />} />
        <Route path="workshops/:id/form-builder" element={<WorkshopFormBuilderPage />} />
        <Route path="workshops/:id/registrants" element={<WorkshopRegistrantsPage />} />
        <Route path="media" element={<MediaLibraryPage />} />

        <Route path="categories" element={<CategoriesManagerPage />} />
        <Route path="verdicts" element={<VerdictsManagerPage />} />
        <Route path="tags" element={<TagsManagerPage />} />

        <Route path="comments" element={<CommentModerationPage />} />
        <Route path="error-reports" element={<ErrorReportsPage />} />
        <Route path="contact-messages" element={<ContactMessagesPage />} />

        <Route path="newsletter" element={<NewsletterSubscribersPage />} />
        <Route path="email-templates" element={<EmailTemplatesPage />} />
        <Route path="send-newsletter" element={<SendNewsletterPage />} />

        <Route path="team" element={<TeamAccountsPage />} />
        <Route path="roles-permissions" element={<RolesPermissionsPage />} />
        <Route path="analytics" element={<AnalyticsPage />} />
        <Route path="activity-log" element={<ActivityLogPage />} />
        <Route path="chatbot" element={<AiChatbotPage />} />
        <Route path="pages" element={<StaticPagesManagerPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  )
}

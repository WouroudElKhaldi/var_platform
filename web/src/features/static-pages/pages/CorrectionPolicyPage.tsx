import { StaticPageView } from '../components/StaticPageView'

// Content (title, intro, every section) is editable from the dashboard's Pages
// editor — see mocks/data/static-pages.json. The layout is a data field too, so
// this component only names which page it is.
export function CorrectionPolicyPage() {
  return <StaticPageView slug="correction-policy" />
}

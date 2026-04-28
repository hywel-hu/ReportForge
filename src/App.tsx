import { useEffect } from 'react';
import { useAppStore } from './store';
import { AppLayout } from './components/Layout/AppLayout';
import { HomePage } from './pages/HomePage';
import { TemplateList } from './pages/TemplateList';
import { TemplateDesigner } from './pages/TemplateDesigner';
import { ReportEditor } from './pages/ReportEditor';
import { ReportPreview } from './pages/ReportPreview';
import { Settings } from './pages/Settings';

function PageRouter() {
  const { currentPage, currentPageParams } = useAppStore();

  switch (currentPage) {
    case 'home':
      return <HomePage />;
    case 'templates':
      return <TemplateList />;
    case 'template-designer':
      return <TemplateDesigner templateId={currentPageParams.id} />;
    case 'report-editor':
      return <ReportEditor reportId={currentPageParams.id} templateId={currentPageParams.templateId} />;
    case 'report-preview':
      return <ReportPreview reportId={currentPageParams.id} />;
    case 'settings':
      return <Settings />;
    default:
      return <HomePage />;
  }
}

export default function App() {
  const { loadTemplates, loadReports } = useAppStore();

  useEffect(() => {
    loadTemplates();
    loadReports();
  }, []);

  return (
    <AppLayout>
      <PageRouter />
    </AppLayout>
  );
}

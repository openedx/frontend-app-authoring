import CourseExportPage from '@src/export-page/CourseExportPage';
import { CourseExportProvider } from '@src/export-page/CourseExportContext';

const ExportPage = () => (
  <CourseExportProvider>
    <CourseExportPage />
  </CourseExportProvider>
);

export default ExportPage;

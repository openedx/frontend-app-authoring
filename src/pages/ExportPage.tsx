import CourseExportPage from '../export-page/CourseExportPage';
import { CourseExportProvider } from '../export-page/CourseExportContext';

const ExportPage = () => (
  <CourseExportProvider>
    <CourseExportPage />
  </CourseExportProvider>
);

export default ExportPage;

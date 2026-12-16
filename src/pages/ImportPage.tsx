import CourseImportPage from '../import-page/CourseImportPage';
import { CourseImportProvider } from '../import-page/CourseImportContext';

const ImportPage = () => (
  <CourseImportProvider>
    <CourseImportPage />
  </CourseImportProvider>
);

export default ImportPage;

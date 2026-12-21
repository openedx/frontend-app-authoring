import CourseImportPage from '@src/import-page/CourseImportPage';
import { CourseImportProvider } from '@src/import-page/CourseImportContext';

const ImportPage = () => (
  <CourseImportProvider>
    <CourseImportPage />
  </CourseImportProvider>
);

export default ImportPage;

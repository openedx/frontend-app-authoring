import { Certificates } from '../certificates';
import { CertificatesProvider } from '../certificates/context';

const CertificatesPage = () => (
  <CertificatesProvider>
    <Certificates />
  </CertificatesProvider>
);

export default CertificatesPage;

import { Certificates } from '@src/certificates';
import { CertificatesProvider } from '@src/certificates/context';

const CertificatesPage = () => (
  <CertificatesProvider>
    <Certificates />
  </CertificatesProvider>
);

export default CertificatesPage;

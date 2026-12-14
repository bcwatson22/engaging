'use client';

import type { NextPage } from 'next';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect } from 'react';

import { Loading } from '@/components/pages/Loading/Loading';

const title = 'Downloading CV | Engaging Engineering';

const DownloadPage: NextPage = () => {
  /* oxlint-disable-next-line typescript/unbound-method */
  const { replace } = useRouter();

  const downloadFile = useCallback(() => {
    try {
      const link = document.createElement('a');
      link.setAttribute('href', '/billy-watson-cv.pdf');
      link.setAttribute('download', '');

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      /* Replaced rather than pushed, so Back from the CV leaves this page out
         instead of landing on it and downloading the PDF again. */
      replace('/cv');
    } catch (error) {
      console.error('Error downloading file:', error);
    }
  }, [replace]);

  useEffect(() => {
    downloadFile();
  }, [downloadFile]);

  return (
    <>
      <title>{title}</title>
      <Loading />
    </>
  );
};

export default DownloadPage;
export { title };

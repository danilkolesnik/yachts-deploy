import axios from 'axios';
import { URL } from '@/utils/constants';
import { downloadPdfBlob } from '@/utils/downloadPdf';

/**
 * Downloads the price-free client report for a completed offer.
 * @param {string} offerId
 */
export async function downloadClientReportPdf(offerId) {
  const token = localStorage.getItem('token');
  const headers = token ? { Authorization: `Bearer ${token}` } : {};

  const response = await axios.get(`${URL}/offer/${offerId}/client-report-pdf`, {
    responseType: 'blob',
    headers,
  });

  downloadPdfBlob(response, `client-report-${offerId}.pdf`);
}

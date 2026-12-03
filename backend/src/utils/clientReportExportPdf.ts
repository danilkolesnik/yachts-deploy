import { getTranslations } from './translations';
import { toAbsoluteMediaUrl } from './mediaReportExportPdf';
import {
  formatPartQuantity,
  getLineDescription,
  getLogoUrl,
  getPartArticleNumber,
  getPartLabel,
  getServiceName,
  getServiceQuantity,
  normalizeServices,
  resolveYachtFields,
} from './pdfFormatters';

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatWhen(value: unknown): string {
  if (!value) return '';
  const date = new Date(value as string);
  return isNaN(date.getTime()) ? '' : date.toLocaleString('en-GB');
}

function formatServiceQuantity(service: any): string {
  const quantity = getServiceQuantity(service);
  const unit = String(
    service?.unitsOfMeasurement ?? service?.value?.unitsOfMeasurement ?? '',
  ).trim();
  return unit ? `${quantity} ${escapeHtml(unit)}` : String(quantity);
}

function descriptionCell(item: any, lang?: string): string {
  const text = getLineDescription(item, lang);
  if (!text) return '—';
  return escapeHtml(text).replace(/\n/g, '<br>');
}

export function buildClientReportExportHtml(data: any): string {
  const t = getTranslations(data?.language);
  const yacht = resolveYachtFields(data);
  const services = normalizeServices(data?.services);
  const parts = Array.isArray(data?.parts) ? data.parts : [];
  const images = Array.isArray(data?.imageUrls) ? data.imageUrls.filter(Boolean) : [];
  const videos = Array.isArray(data?.videoUrls) ? data.videoUrls.filter(Boolean) : [];
  const yachtLocation = String(
    (Array.isArray(data?.yachts) && data.yachts[0]?.location) || data?.location || '',
  ).trim();

  const serviceRows = services.length
    ? services
        .map(
          (service: any, index: number) => `
        <tr>
          <td>${index + 1}</td>
          <td>${escapeHtml(getServiceName(service, data?.language))}</td>
          <td>${descriptionCell(service, data?.language)}</td>
          <td>${formatServiceQuantity(service)}</td>
        </tr>`,
        )
        .join('')
    : `<tr><td colspan="4">${escapeHtml(t.NO_ITEMS)}</td></tr>`;

  const partRows = parts.length
    ? parts
        .map(
          (part: any, index: number) => `
        <tr>
          <td>${index + 1}</td>
          <td>${escapeHtml(getPartLabel(part))}</td>
          <td>${escapeHtml(getPartArticleNumber(part))}</td>
          <td>${descriptionCell(part, data?.language)}</td>
          <td>${formatPartQuantity(part)}</td>
        </tr>`,
        )
        .join('')
    : `<tr><td colspan="5">${escapeHtml(t.NO_ITEMS)}</td></tr>`;

  const photosHtml = images.length
    ? `<div class="media-grid">
        ${images
          .map(
            (url: string, index: number) => `
          <div class="media-item">
            <img src="${escapeHtml(toAbsoluteMediaUrl(url))}" alt="${escapeHtml(t.IMAGE_LABEL)} ${index + 1}" />
            <p class="caption">${escapeHtml(t.IMAGE_LABEL)} ${index + 1}</p>
          </div>`,
          )
          .join('')}
      </div>`
    : `<p class="empty">${escapeHtml(t.NO_ITEMS)}</p>`;

  const videosHtml = videos.length
    ? `<ul class="video-list">
        ${videos
          .map((url: string, index: number) => {
            const absolute = toAbsoluteMediaUrl(url);
            return `
          <li>
            <strong>${escapeHtml(t.VIDEO_LABEL)} ${index + 1}</strong><br />
            <a href="${escapeHtml(absolute)}">${escapeHtml(absolute)}</a>
            <div class="hint">${escapeHtml(t.VIDEO_OPEN_HINT)}</div>
          </li>`;
          })
          .join('')}
      </ul>`
    : `<p class="empty">${escapeHtml(t.NO_ITEMS)}</p>`;

  const completed = formatWhen(data?.finishedAt);

  return `<!DOCTYPE html>
<html lang="${escapeHtml(data?.language || 'en')}">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(t.CLIENT_REPORT)} ${escapeHtml(data?.id ?? '')}</title>
  <style>
    * { box-sizing: border-box; font-family: Roboto, Arial, sans-serif; color: #111; }
    body { margin: 0; padding: 24px; background: #fff; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #000; padding-bottom: 16px; margin-bottom: 20px; }
    .logo { width: 140px; height: auto; }
    h1 { font-size: 22px; margin: 0 0 8px; }
    h2 { font-size: 16px; border-bottom: 1px solid #ccc; padding-bottom: 6px; margin: 28px 0 10px; }
    .meta { font-size: 12px; line-height: 1.55; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #ccc; padding: 6px 8px; text-align: left; vertical-align: top; }
    th { background: #f3f3f3; }
    .media-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
    .media-item { page-break-inside: avoid; }
    .media-item img { width: 100%; max-height: 320px; object-fit: contain; border: 1px solid #ccc; }
    .caption, .hint, .empty { font-size: 11px; color: #555; }
    .video-list { font-size: 12px; padding-left: 18px; }
    .video-list a { word-break: break-all; color: #0066cc; }
    .section { page-break-inside: avoid; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>${escapeHtml(t.CLIENT_REPORT)}</h1>
      <div class="meta">
        <div><strong>${escapeHtml(t.NUMBER)}:</strong> ${escapeHtml(data?.id ?? '')}</div>
        <div><strong>${escapeHtml(t.DATE)}:</strong> ${escapeHtml(formatWhen(data?.createdAt))}</div>
        ${completed ? `<div><strong>${escapeHtml(t.COMPLETED)}:</strong> ${escapeHtml(completed)}</div>` : ''}
        <div><strong>${escapeHtml(t.CUSTOMER)}:</strong> ${escapeHtml(data?.customerFullName ?? '')}</div>
        <div><strong>${escapeHtml(t.YACHT_NAME)}:</strong> ${escapeHtml(yacht.yachtName)}</div>
        <div><strong>${escapeHtml(t.YACHT_MODEL)}:</strong> ${escapeHtml(yacht.yachtModel)}</div>
        <div><strong>${escapeHtml(t.REG_NUMBER)}:</strong> ${escapeHtml(yacht.countryCode)}</div>
        ${yachtLocation ? `<div><strong>${escapeHtml(t.LOCATION)}:</strong> ${escapeHtml(yachtLocation)}</div>` : ''}
      </div>
    </div>
    <img class="logo" src="${escapeHtml(getLogoUrl())}" alt="Logo" />
  </div>

  <section class="section">
    <h2>${escapeHtml(t.PROVIDED_SERVICES)}</h2>
    <table>
      <thead>
        <tr>
          <th>${escapeHtml(t.NO)}</th>
          <th>${escapeHtml(t.SERVICE)}</th>
          <th>${escapeHtml(t.DESCRIPTION)}</th>
          <th>${escapeHtml(t.QUANTITY)}</th>
        </tr>
      </thead>
      <tbody>${serviceRows}</tbody>
    </table>
  </section>

  <section class="section">
    <h2>${escapeHtml(t.MATERIALS)}</h2>
    <table>
      <thead>
        <tr>
          <th>${escapeHtml(t.NO)}</th>
          <th>${escapeHtml(t.MATERIALS)}</th>
          <th>${escapeHtml(t.ARTICLE_NUMBER)}</th>
          <th>${escapeHtml(t.DESCRIPTION)}</th>
          <th>${escapeHtml(t.QUANTITY)}</th>
        </tr>
      </thead>
      <tbody>${partRows}</tbody>
    </table>
  </section>

  <section>
    <h2>${escapeHtml(t.IMAGES)}</h2>
    ${photosHtml}
  </section>

  <section>
    <h2>${escapeHtml(t.VIDEOS)}</h2>
    ${videosHtml}
  </section>
</body>
</html>`;
}

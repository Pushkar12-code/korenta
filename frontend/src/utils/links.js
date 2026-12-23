export function getFrontendOrigin() {
  if (import.meta.env.VITE_FRONTEND_URL) {
    return import.meta.env.VITE_FRONTEND_URL.replace(/\/$/, '');
  }
  return window.location.origin;
}

export function getPublicVerifyBaseUrl() {
  if (import.meta.env.VITE_PUBLIC_VERIFY_BASE_URL) {
    return import.meta.env.VITE_PUBLIC_VERIFY_BASE_URL.replace(/\/$/, '');
  }
  if (import.meta.env.VITE_FRONTEND_URL) {
    return `${import.meta.env.VITE_FRONTEND_URL.replace(/\/$/, '')}/verify`;
  }
  return 'https://www.korenta.online/verify';
}

export function buildLinkedInAddCertUrl({ domainTitle, certId, issueDateStr }) {
  const dt = issueDateStr
    ? new Date(issueDateStr + (issueDateStr.includes('T') ? '' : 'T00:00:00'))
    : new Date();
  const year = dt.getFullYear();
  const month = dt.getMonth() + 1;
  const certUrl = `${getPublicVerifyBaseUrl()}?id=${encodeURIComponent(certId)}`;

  return (
    `https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME` +
    `&name=${encodeURIComponent(`${domainTitle} Virtual Internship`)}` +
    `&organizationName=${encodeURIComponent('Korenta Technologies')}` +
    `&issueYear=${year}` +
    `&issueMonth=${month}` +
    `&certId=${encodeURIComponent(certId)}` +
    `&certUrl=${encodeURIComponent(certUrl)}`
  );
}

export function formatDurationLabel(days) {
  if (days === 90) return '3 Months (90 Days)';
  if (days === 30) return '1 Month (30 Days)';
  return `${days} Days`;
}

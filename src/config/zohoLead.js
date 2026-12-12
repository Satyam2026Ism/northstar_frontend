import {
  validateEmailAddress,
  validateMobileNumber,
  validatePersonName,
} from '../utils/formValidation';

export const ZOHO_WEBTOLEAD_URL = 'https://crm.zoho.in/crm/WebToLeadForm';

const ZOHO_HIDDEN_DEFAULTS = {
  xnQsjsdp: 'af78174875dc70c8bae91668fb749e5195bd4430aa7b18b96c6962927610937d',
  xmIwtLD: '6f15dc7ffc483e43a36cf8fde9787d0861cefdef5f8ac059bac47ed1a10afe25b1d67e705ff59c09c6ccd305ffed1d24',
  actionType: 'TGVhZHM=',
  returnURL: 'null',
  aG9uZXlwb3Q: '',
  'Lead Source': 'Website Leads',
  LEADCF39: 'Prospecting',
};

// Exact case-sensitive Zoho CRM LEADCF8 picklist values for active projects
const PROJECT_LEADCF8_MAP = {
  allura: 'NorthStar Allura',
  sanctuary: 'NorthStar Sanctuary',
  'sp-palacio': 'NorthStar SP Palacio',
  'park-avenue': 'NorthStar Park Avenue',
  'golden-valley': 'NorthStar Golden Valley',
};

/**
 * Resolves Zoho CRM LEADCF8 picklist value and formats Description context for fallback routes.
 */
export function resolveZohoProjectFields({ projectId = '', projectName = '', message = '' } = {}) {
  const trimmedMessage = String(message ?? '').trim();
  const mappedProject = projectId ? PROJECT_LEADCF8_MAP[projectId] : '';

  if (mappedProject) {
    return {
      leadCf8: mappedProject,
      description: trimmedMessage,
    };
  }

  const label = String(projectName ?? '').trim() || 'General Contact Us';
  const prefix = `[Project: ${label}]`;
  return {
    leadCf8: 'NorthStar Homes',
    description: trimmedMessage ? `${prefix}\n${trimmedMessage}` : prefix,
  };
}

/**
 * Validates required user inputs and builds a multipart/form-data payload for Zoho WebToLead.
 */
export function buildZohoLeadFormData({
  lastName,
  mobile,
  email,
  message = '',
  projectId = '',
  projectName = '',
  requireEmail = true,
}) {
  const cleanName = String(lastName ?? '').trim();
  const cleanMobile = String(mobile ?? '').trim();
  const cleanEmail = String(email ?? '').trim();

  const nameError = validatePersonName(cleanName, 'Name');
  if (nameError) {
    throw new Error(nameError);
  }
  const mobileError = validateMobileNumber(cleanMobile);
  if (mobileError) {
    throw new Error(mobileError);
  }
  const emailError = validateEmailAddress(cleanEmail, { required: requireEmail });
  if (emailError) {
    throw new Error(emailError);
  }

  const { leadCf8, description } = resolveZohoProjectFields({ projectId, projectName, message });

  const formData = new FormData();
  Object.entries(ZOHO_HIDDEN_DEFAULTS).forEach(([key, value]) => {
    formData.append(key, value);
  });

  const gclid =
    typeof window !== 'undefined'
      ? document.getElementById('zc_gad')?.value || new URLSearchParams(window.location.search).get('gclid') || ''
      : '';

  formData.append('zc_gad', gclid);
  formData.append('Last Name', cleanName.slice(0, 80));
  formData.append('Mobile', cleanMobile.slice(0, 30));
  formData.append('Email', cleanEmail.slice(0, 100));
  formData.append('LEADCF8', leadCf8);
  formData.append('Description', description);

  return formData;
}

/**
 * Submits a lead asynchronously to Zoho CRM WebToLead via FormData.
 */
export async function submitZohoLead(payload) {
  const formData = buildZohoLeadFormData(payload);

  const response = await fetch(ZOHO_WEBTOLEAD_URL, {
    method: 'POST',
    body: formData,
    cache: 'no-cache',
  });

  if (!response.ok) {
    throw new Error('Unable to submit your enquiry right now. Please try again.');
  }

  const contentType = (response.headers.get('Content-Type') || '').toLowerCase();
  if (contentType.includes('application/json')) {
    const data = await response.json();
    const isRejected =
      data?.actionsubmit === 'error_msg' ||
      data?.actionsubmit === 'captcha_error' ||
      data?.invalidCaptcha === 'true' ||
      data?.invalidCaptcha === true;

    if (isRejected) {
      throw new Error(data?.message || data?.actionvalue || 'Unable to submit your enquiry right now.');
    }
  } else {
    await response.text();
  }

  return { ok: true };
}

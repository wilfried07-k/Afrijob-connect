// On a physical device, `localhost` refers to the device itself. Configure the
// development API endpoint with EXPO_PUBLIC_API_BASE_URL in `.env.local`.
import type { DocumentPickerAsset } from 'expo-document-picker';
import { File as ExpoFile } from 'expo-file-system';

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:8000';

interface ApiErrorResponse {
  detail?: string;
  message?: string;
}

let authToken: string | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('La requête a expiré. Vérifiez votre connexion puis réessayez.');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function readApiResponse(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { detail: text };
  }
}

async function request<T>(path: string, method: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const response = await fetchWithTimeout(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = (await readApiResponse(response)) as T | ApiErrorResponse | null;

  if (!response.ok) {
    const errorMessage = (data as ApiErrorResponse | null)?.detail || (data as ApiErrorResponse | null)?.message || `Erreur serveur (${response.status})`;
    throw new Error(errorMessage);
  }

  return data as T;
}

async function multipartRequest<T>(path: string, body: FormData): Promise<T> {
  const headers: Record<string, string> = {};
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const response = await fetchWithTimeout(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers,
    body,
  });
  const data = (await readApiResponse(response)) as T | ApiErrorResponse | null;

  if (!response.ok) {
    const errorMessage = (data as ApiErrorResponse | null)?.detail || (data as ApiErrorResponse | null)?.message || `Erreur serveur (${response.status})`;
    throw new Error(errorMessage);
  }

  return data as T;
}

export type AccountType = 'candidate' | 'recruiter';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface GoogleLoginPayload {
  id_token: string;
  account_type?: AccountType;
  create_account?: boolean;
}

export interface RegisterPayload {
  full_name: string;
  email: string;
  phone: string;
  password: string;
  account_type: AccountType;
  referral_code?: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: 'bearer';
  account_type: AccountType | 'admin';
  user_id: number;
}

export interface ProfileInfo {
  user_id: number;
  full_name: string;
  email: string;
  phone?: string;
  account_type: 'candidate' | 'recruiter' | 'admin';
  candidate_profile_id?: number;
  company_id?: number;
  company_name?: string;
  job_title?: string;
  city?: string;
  summary?: string;
  skills?: string;
  years_experience?: number;
}

export interface CandidateProfileUpdatePayload {
  user_id: number;
  full_name?: string;
  job_title?: string;
  city?: string;
  summary?: string;
  skills?: string;
  years_experience?: number;
}

export interface CandidateProfile {
  id: number;
  user_id: number;
  job_title?: string;
  city?: string;
  summary?: string;
  skills?: string;
  years_experience?: number;
  cnps_matricule?: string;
}

export interface JobOffer {
  id: number;
  company_id: number;
  title: string;
  description: string;
  requirements: string;
  city?: string;
  contract_type?: string;
  salary_min?: number;
  salary_max?: number;
  status: string;
  created_at: string;
  company_name?: string;
  company_description?: string;
  company_kyc_verified?: boolean;
}

export interface FavoriteJob {
  job_offer_id: number;
  title: string;
  company_name?: string;
  city?: string;
  salary_min?: number;
  salary_max?: number;
  saved_at?: string;
}

export interface ApplicationDetail {
  id: number;
  job_offer_id: number;
  job_title: string;
  company_name?: string;
  company_id?: number;
  status: string;
  match_score?: number;
  created_at: string;
}

export interface NotificationItem {
  id: number;
  type: string;
  title: string;
  body: string;
  read: boolean;
  created_at: string;
}

export interface ConversationSummary {
  conversation_id: number;
  company_name?: string;
  last_message?: string;
  last_message_at?: string;
  unread_count?: number;
}

export interface MessageItem {
  id: number;
  conversation_id: number;
  sender_user_id: number;
  text: string;
  read: boolean;
  created_at: string;
}

export type CampaignSegment = 'candidates' | 'recruiters' | 'all' | 'premium';
export type CampaignChannel = 'SMS' | 'Email' | 'Push';
export interface MarketingCampaign {
  id: number;
  created_by_user_id: number;
  name: string;
  channel: CampaignChannel;
  content: string;
  audience_segment: CampaignSegment;
  audience_size: number;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface MarketingSummary {
  candidate_accounts: number;
  recruiter_accounts: number;
  campaigns_total: number;
  campaigns_prepared: number;
}

export async function getMarketingSummary(): Promise<MarketingSummary> {
  return request<MarketingSummary>('/admin/campaigns-summary', 'GET');
}
export async function listMarketingCampaigns(): Promise<MarketingCampaign[]> {
  return request<MarketingCampaign[]>('/admin/campaigns', 'GET');
}

export async function createMarketingCampaign(payload: Pick<MarketingCampaign, 'name' | 'channel' | 'content' | 'audience_segment'>): Promise<MarketingCampaign> {
  return request<MarketingCampaign>('/admin/campaigns', 'POST', payload);
}

export async function updateMarketingCampaignTarget(campaignId: number, payload: Pick<MarketingCampaign, 'name' | 'channel' | 'content' | 'audience_segment'> & { prepared: boolean }): Promise<MarketingCampaign> {
  return request<MarketingCampaign>(`/admin/campaigns/${campaignId}`, 'PATCH', payload);
}

export async function getMarketingCampaign(campaignId: number): Promise<MarketingCampaign> {
  return request<MarketingCampaign>(`/admin/campaigns/${campaignId}`, 'GET');
}
export interface BillingPayment {
  id: number;
  user_id: number;
  company_id: number;
  plan: string;
  amount_xaf: number;
  payment_method: string;
  external_reference?: string;
  status: string;
  created_at: string;
  reviewed_at?: string;
  subtotal_xaf?: number;
  discount_xaf?: number;
  promo_code?: string;
}

export interface BillingPromoCode {
  id: number;
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  active: boolean;
  expires_at?: string;
  max_uses?: number;
  created_by_user_id: number;
  created_at: string;
  used_count: number;
  reserved_count: number;
}

export interface BillingRefundRequest {
  id: number;
  payment_id: number;
  requester_user_id: number;
  reason: string;
  status: string;
  created_at: string;
  processed_at?: string;
  reviewed_by_user_id?: number;
  payout_reference?: string;
  reviewer_note?: string;
}

export interface AdminBillingRefund extends BillingRefundRequest {
  requester_name?: string;
  company_id: number;
  company_name?: string;
  amount_xaf: number;
}

export interface BillingSubscription {
  id: number;
  company_id: number;
  plan: string;
  starts_at: string;
  expires_at: string;
  status: string;
}

export async function getMyBillingSubscription(): Promise<BillingSubscription | null> {
  return request<BillingSubscription | null>('/billing/subscription/me', 'GET');
}
export async function createBillingPayment(payment_method: 'MTN Mobile Money' | 'Orange Money', promo_code?: string): Promise<BillingPayment> {
  return request<BillingPayment>('/billing/payments', 'POST', { plan: 'Premium', payment_method, ...(promo_code ? { promo_code } : {}) });
}

export async function submitBillingPaymentReference(paymentId: number, external_reference: string): Promise<BillingPayment> {
  return request<BillingPayment>(`/billing/payments/${paymentId}/reference`, 'PATCH', { external_reference });
}

export async function cancelBillingPayment(paymentId: number): Promise<BillingPayment> {
  return request<BillingPayment>(`/billing/payments/${paymentId}`, 'DELETE');
}

export async function listMyBillingPayments(): Promise<BillingPayment[]> {
  return request<BillingPayment[]>('/billing/payments/me', 'GET');
}

export async function createBillingRefundRequest(paymentId: number, reason: string): Promise<BillingRefundRequest> {
  return request<BillingRefundRequest>(`/billing/payments/${paymentId}/refunds`, 'POST', { reason });
}

export async function listMyBillingRefundRequests(): Promise<BillingRefundRequest[]> {
  return request<BillingRefundRequest[]>('/billing/refunds/me', 'GET');
}

export async function listAdminBillingPayments(status: string = 'Toutes'): Promise<BillingPayment[]> {
  return request<BillingPayment[]>(`/admin/billing/payments?status=${encodeURIComponent(status)}`, 'GET');
}

export async function reviewBillingPayment(paymentId: number, status: 'Payé' | 'Rejeté'): Promise<BillingPayment> {
  return request<BillingPayment>(`/admin/billing/payments/${paymentId}`, 'PATCH', { status });
}

export async function listAdminPromoCodes(): Promise<BillingPromoCode[]> {
  return request<BillingPromoCode[]>('/admin/promo-codes', 'GET');
}

export async function createAdminPromoCode(payload: {
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  expires_on?: string;
  max_uses?: number;
}): Promise<BillingPromoCode> {
  return request<BillingPromoCode>('/admin/promo-codes', 'POST', payload);
}

export async function updateAdminPromoCodeStatus(promoId: number, active: boolean): Promise<BillingPromoCode> {
  return request<BillingPromoCode>(`/admin/promo-codes/${promoId}`, 'PATCH', { active });
}

export async function listAdminBillingRefunds(status: string = 'En attente'): Promise<AdminBillingRefund[]> {
  return request<AdminBillingRefund[]>(`/admin/billing/refunds?status=${encodeURIComponent(status)}`, 'GET');
}

export async function reviewBillingRefund(
  refundId: number,
  payload: { status: 'Remboursé' | 'Rejeté'; payout_reference?: string; reviewer_note?: string },
): Promise<AdminBillingRefund> {
  return request<AdminBillingRefund>(`/admin/billing/refunds/${refundId}`, 'PATCH', payload);
}
export async function changePassword(current_password: string, new_password: string): Promise<{ updated: boolean }> {
  return request<{ updated: boolean }>('/auth/password/change', 'POST', { current_password, new_password });
}

export async function requestPasswordReset(email: string): Promise<{ message: string }> {
  return request<{ message: string }>('/auth/password/forgot', 'POST', { email });
}

export async function resetPassword(email: string, code: string, new_password: string): Promise<{ updated: boolean }> {
  return request<{ updated: boolean }>('/auth/password/reset', 'POST', { email, code, new_password });
}
export async function login(payload: LoginPayload): Promise<TokenResponse> {
  return request<TokenResponse>('/auth/login', 'POST', payload);
}

export async function loginWithGoogle(payload: GoogleLoginPayload): Promise<TokenResponse> {
  return request<TokenResponse>('/auth/google', 'POST', payload);
}

export async function register(payload: RegisterPayload): Promise<TokenResponse> {
  return request<TokenResponse>('/auth/register', 'POST', payload);
}

export async function getMyProfile(userId: number): Promise<ProfileInfo> {
  return request<ProfileInfo>(`/profile/me/${userId}`, 'GET');
}

export interface NetworkPerson {
  id: number;
  user_id: number;
  full_name: string;
  job_title?: string;
  city?: string;
}

export interface CandidateConnectionRequest {
  request_id: number;
  person: NetworkPerson;
}

export interface CandidateNetwork {
  connections: NetworkPerson[];
  suggestions: NetworkPerson[];
  sent_requests: CandidateConnectionRequest[];
  received_requests: CandidateConnectionRequest[];
  total_connections: number;
}

export interface FeedPost {
  id: number;
  author_user_id: number;
  author_name: string;
  author_role: 'candidate' | 'recruiter';
  body: string;
  created_at: string;
  reaction_count: number;
  comment_count: number;
  reacted_by_me: boolean;
}

export interface FeedComment {
  id: number;
  post_id: number;
  author_user_id: number;
  author_name: string;
  body: string;
  created_at: string;
}

export interface FeedPage {
  items: FeedPost[];
  next_offset: number | null;
}

export async function getMyNetwork(): Promise<CandidateNetwork> {
  return request<CandidateNetwork>('/network/me', 'GET');
}

export async function connectCandidate(candidateId: number): Promise<{ status: 'pending' | 'connected' }> {
  return request<{ status: 'pending' | 'connected' }>(`/network/${candidateId}`, 'POST');
}

export async function acceptConnectionRequest(requestId: number): Promise<{ connected: boolean }> {
  return request<{ connected: boolean }>(`/network/requests/${requestId}/accept`, 'POST');
}

export async function declineConnectionRequest(requestId: number): Promise<{ declined: boolean }> {
  return request<{ declined: boolean }>(`/network/requests/${requestId}/decline`, 'POST');
}

export async function cancelConnectionRequest(requestId: number): Promise<{ cancelled: boolean }> {
  return request<{ cancelled: boolean }>(`/network/requests/${requestId}`, 'DELETE');
}

export async function disconnectCandidate(candidateId: number): Promise<{ connected: boolean }> {
  return request<{ connected: boolean }>(`/network/${candidateId}`, 'DELETE');
}

export async function getJobs(params?: {
  keyword?: string;
  city?: string;
  contract_type?: string | string[];
  sector?: string;
  minimum_salary?: number;
  status?: string;
}): Promise<JobOffer[]> {
  const query = new URLSearchParams();
  if (params?.keyword) query.set('keyword', params.keyword);
  if (params?.city) query.set('city', params.city);
  if (Array.isArray(params?.contract_type)) {
    params.contract_type.forEach((type) => query.append('contract_type', type));
  } else if (params?.contract_type) {
    query.set('contract_type', params.contract_type);
  }
  if (params?.sector) query.set('sector', params.sector);
  if (params?.minimum_salary) query.set('minimum_salary', String(params.minimum_salary));
  if (params?.status) query.set('status', params.status);
  const path = '/jobs' + (query.toString() ? '?' + query.toString() : '');
  return request<JobOffer[]>(path, 'GET');
}

export async function getJob(jobId: number): Promise<JobOffer> {
  return request<JobOffer>(`/jobs/${jobId}`, 'GET');
}

export async function listFavorites(candidateProfileId: number): Promise<FavoriteJob[]> {
  return request<FavoriteJob[]>(`/favorites/${candidateProfileId}`, 'GET');
}

export async function saveFavorite(candidateProfileId: number, jobOfferId: number): Promise<FavoriteJob> {
  return request<FavoriteJob>(`/favorites/${candidateProfileId}/${jobOfferId}`, 'POST');
}

export async function removeFavorite(candidateProfileId: number, jobOfferId: number): Promise<{ removed: boolean }> {
  return request<{ removed: boolean }>(`/favorites/${candidateProfileId}/${jobOfferId}`, 'DELETE');
}

export async function listCandidateApplications(candidateProfileId: number): Promise<ApplicationDetail[]> {
  return request<ApplicationDetail[]>(`/applications/candidate/${candidateProfileId}`, 'GET');
}

export async function applyToJob(payload: {
  candidate_id: number;
  job_offer_id: number;
  motivation_message?: string;
  cv_file: DocumentPickerAsset;
  motivation_letter_file: DocumentPickerAsset;
}): Promise<ApplicationDetail> {
  const body = new FormData();
  body.append('candidate_id', String(payload.candidate_id));
  body.append('job_offer_id', String(payload.job_offer_id));
  if (payload.motivation_message) body.append('motivation_message', payload.motivation_message);
  body.append('cv_file', new ExpoFile(payload.cv_file.uri), payload.cv_file.name);
  body.append('motivation_letter_file', new ExpoFile(payload.motivation_letter_file.uri), payload.motivation_letter_file.name);
  return multipartRequest<ApplicationDetail>('/applications', body);
}

export interface JobApplicationCandidate {
  application_id: number;
  candidate_id: number;
  full_name?: string;
  job_title?: string;
  status: string;
  match_score?: number;
  job_offer_id: number;
  motivation_message?: string;
  cv_file_name?: string;
  motivation_letter_file_name?: string;
}

export async function listJobApplications(jobOfferId: number): Promise<JobApplicationCandidate[]> {
  return request<JobApplicationCandidate[]>(`/applications/job/${jobOfferId}`, 'GET');
}

export interface RankedCandidate {
  candidate_id: number;
  full_name: string;
  job_title?: string;
  match_score: number;
}

export async function getRecommendedCandidates(jobOfferId: number): Promise<RankedCandidate[]> {
  return request<RankedCandidate[]>(`/matching/recommendations/${jobOfferId}`, 'GET');
}

export interface ApplicationReview {
  application_id: number;
  status: string;
  motivation_message?: string;
  cv_file_name?: string;
  motivation_letter_file_name?: string;
  candidate_email?: string | null;
  candidate_phone?: string | null;
}

export async function getApplicationReview(applicationId: number): Promise<ApplicationReview> {
  return request<ApplicationReview>(`/applications/${applicationId}/review`, 'GET');
}

export async function getApplicationDocument(applicationId: number, documentType: 'cv' | 'motivation_letter'): Promise<Blob> {
  const headers: Record<string, string> = {};
  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  const response = await fetchWithTimeout(`${API_BASE_URL}/applications/${applicationId}/documents/${documentType}`, { headers });
  if (!response.ok) {
    const data = (await readApiResponse(response)) as ApiErrorResponse | null;
    throw new Error(data?.detail || data?.message || `Impossible de télécharger le document (${response.status}).`);
  }
  return response.blob();
}

export async function updateApplicationStatus(applicationId: number, status: string): Promise<void> {
  await request<unknown>('/applications/' + applicationId + '/status', 'PATCH', { status });
}
export interface CreateJobPayload {
  company_id: number;
  title: string;
  description: string;
  requirements: string;
  city?: string;
  contract_type?: string;
  salary_min?: number;
  salary_max?: number;
}

export interface UpdateJobPayload {
  title?: string;
  description?: string;
  requirements?: string;
  city?: string;
  contract_type?: string;
  salary_min?: number;
  salary_max?: number;
  status?: string;
}

export async function createJob(payload: CreateJobPayload): Promise<JobOffer> {
  return request<JobOffer>('/jobs', 'POST', payload);
}

export async function listCompanyJobs(companyId: number): Promise<JobOffer[]> {
  return request<JobOffer[]>(`/jobs/company/${companyId}`, 'GET');
}

export async function updateJob(jobId: number, payload: UpdateJobPayload): Promise<JobOffer> {
  return request<JobOffer>(`/jobs/${jobId}`, 'PATCH', payload);
}

export async function deleteJob(jobId: number): Promise<{ deleted: boolean }> {
  return request<{ deleted: boolean }>(`/jobs/${jobId}`, 'DELETE');
}

export interface AdminReport {
  id: number;
  job_offer_id?: number;
  reported_user_id?: number;
  reported_by_user_id: number;
  reason: string;
  status: string;
  created_at: string;
  job_title?: string;
  company_name?: string;
  reporter_name?: string;
  reported_user_name?: string;
}

export async function createReport(payload: { job_offer_id?: number; reported_user_id?: number; reason: string }): Promise<AdminReport> {
  return request<AdminReport>('/reports', 'POST', payload);
}
export interface BannedAccount {
  id: number;
  user_id: number;
  reason: string;
  definitive: boolean;
  banned_at: string;
  active: boolean;
}

export async function listAdminReports(status: string = 'En attente'): Promise<AdminReport[]> {
  return request<AdminReport[]>(`/admin/reports?status=${encodeURIComponent(status)}`, 'GET');
}

export async function resolveAdminReport(reportId: number, status: string, removeJob: boolean = false): Promise<{ updated: boolean }> {
  return request<{ updated: boolean }>(`/admin/reports/${reportId}`, 'PATCH', { status, remove_job: removeJob });
}

export async function listPendingKyc(): Promise<CompanyInfo[]> {
  return request<CompanyInfo[]>('/admin/kyc/pending', 'GET');
}

export async function reviewKycCompany(companyId: number, approve: boolean, notes?: string): Promise<{ company_id: number; kyc_verified: boolean; review_status: string }> {
  const query = new URLSearchParams({ approve: String(approve), ...(notes ? { notes } : {}) }).toString();
  return request<{ company_id: number; kyc_verified: boolean; review_status: string }>(`/admin/kyc/${companyId}?${query}`, 'PATCH');
}
export async function listBannedAccounts(): Promise<BannedAccount[]> {
  return request<BannedAccount[]>('/admin/banned', 'GET');
}

export async function unbanUser(userId: number): Promise<{ unbanned: boolean }> {
  return request<{ unbanned: boolean }>(`/admin/unban/${userId}`, 'PATCH');
}

export async function banUser(payload: { user_id: number; reason: string; definitive?: boolean }): Promise<BannedAccount> {
  return request<BannedAccount>('/admin/ban', 'POST', payload);
}

export interface NotificationPreferences {
  push_enabled: boolean;
  email_enabled: boolean;
  jobs: boolean;
  messages: boolean;
  applications: boolean;
  interviews: boolean;
  news: boolean;
  marketing: boolean;
}

export async function getNotificationPreferences(): Promise<NotificationPreferences> {
  return request<NotificationPreferences>('/notifications/preferences/me', 'GET');
}

export async function saveNotificationPreferences(preferences: NotificationPreferences): Promise<NotificationPreferences> {
  return request<NotificationPreferences>('/notifications/preferences/me', 'PUT', preferences);
}
export async function listNotifications(userId: number): Promise<NotificationItem[]> {
  return request<NotificationItem[]>(`/notifications/${userId}`, 'GET');
}

export async function markNotificationRead(notificationId: number): Promise<NotificationItem> {
  return request<NotificationItem>(`/notifications/${notificationId}/read`, 'PATCH');
}

export async function markAllNotificationsRead(userId: number): Promise<{ updated: number }> {
  return request<{ updated: number }>(`/notifications/user/${userId}/read-all`, 'PATCH');
}

export async function upsertCandidateProfile(payload: CandidateProfileUpdatePayload): Promise<ProfileInfo> {
  return request<ProfileInfo>('/profile/candidate', 'PUT', payload);
}

export interface CompanyInfo {
  id: number;
  owner_user_id: number;
  name: string;
  sector?: string;
  description?: string;
  cnps_employer_matricule?: string;
  kyc_verified: boolean;
  review_status?: string;
  review_notes?: string;
}
export interface CandidateProfilePublic {
  id: number;
  full_name?: string;
  email?: string | null;
  job_title?: string;
  city?: string;
  summary?: string;
  skills: string[];
  years_experience?: number;
  assessments?: { id: number; test_name: string; score: number; total_questions: number; percentage: number; badge: string; created_at: string }[];
  projects?: { id: number; title: string; description: string; skills: string[]; url?: string | null; created_at: string }[];
}

export interface InterviewSummary {
  interview_id: number;
  application_id: number;
  candidate_id?: number;
  job_title?: string;
  company_name?: string;
  candidate_name?: string;
  scheduled_at: string;
  mode: string;
  location_or_link?: string;
  status: string;
  report_status?: string | null;
}

export interface JobAlertItem {
  id: number;
  candidate_id: number;
  title: string;
  city?: string;
  frequency: string;
  active: boolean;
  created_at: string;
}

export async function getCandidateProfile(candidateId: number): Promise<CandidateProfilePublic> {
  return request<CandidateProfilePublic>(`/profile/candidate/${candidateId}`, 'GET');
}

export interface CompanyUpsertPayload {
  owner_user_id: number;
  name: string;
  sector?: string;
  description?: string;
  cnps_employer_matricule?: string;
}

export async function upsertCompany(payload: CompanyUpsertPayload): Promise<CompanyInfo> {
  return request<CompanyInfo>('/profile/company', 'PUT', payload);
}

export async function getCompany(companyId: number): Promise<CompanyInfo> {
  return request<CompanyInfo>(`/profile/company/${companyId}`, 'GET');
}

export async function listCandidateInterviews(candidateProfileId: number): Promise<InterviewSummary[]> {
  return request<InterviewSummary[]>(`/interviews/candidate/${candidateProfileId}`, 'GET');
}

export async function listCompanyInterviews(companyId: number): Promise<InterviewSummary[]> {
  return request<InterviewSummary[]>(`/interviews/company/${companyId}`, 'GET');
}

export async function updateInterviewStatus(interviewId: number, status: string): Promise<ScheduledInterview> {
  return request<ScheduledInterview>('/interviews/' + interviewId, 'PATCH', { status });
}

export interface SupportTicketItem {
  id: number;
  user_id: number;
  category: string;
  subject: string;
  body: string;
  status: string;
  created_at: string;
}

export async function createSupportTicket(payload: { category: string; subject: string; body: string }): Promise<SupportTicketItem> {
  return request<SupportTicketItem>('/support/tickets', 'POST', payload);
}

export async function listMySupportTickets(): Promise<SupportTicketItem[]> {
  return request<SupportTicketItem[]>('/support/tickets/me', 'GET');
}

export async function submitProductFeedback(payload: { applications_rating: number; usability_rating: number; value_rating: number; comment?: string }): Promise<{ id: number; created_at: string }> {
  return request<{ id: number; created_at: string }>('/feedback', 'POST', payload);
}
export interface DipeDeclarationItem {
  id: number;
  declaration_id: string;
  candidate_id: number;
  candidate_name?: string;
  contract_type: string;
  start_date: string;
  gross_salary: number;
  risk_rate_percent: number;
  status: string;
  created_at: string;
  message?: string;
}

export async function createDipeDeclaration(payload: {
  candidate_id: number;
  company_id: number;
  contract_type: string;
  start_date: string;
  gross_salary: number;
  risk_rate_percent: number;
  existing_matricule?: string;
  candidate_cni?: string;
}): Promise<DipeDeclarationItem> {
  return request<DipeDeclarationItem>('/cnps/declarations/dipe', 'POST', payload);
}

export async function listDipeDeclarations(companyId: number): Promise<DipeDeclarationItem[]> {
  return request<DipeDeclarationItem[]>(`/cnps/declarations/company/${companyId}`, 'GET');
}
export interface ScheduledInterview {
  id: number;
  application_id: number;
  scheduled_at: string;
  mode: string;
  location_or_link?: string;
  status: string;
}
export async function scheduleInterview(payload: {
  application_id: number;
  scheduled_at: string;
  mode?: string;
  location_or_link?: string;
}): Promise<ScheduledInterview> {
  return request<ScheduledInterview>('/interviews', 'POST', payload);
}

export async function createAlert(payload: {
  candidate_id: number;
  title: string;
  city?: string;
  frequency?: string;
}): Promise<JobAlertItem> {
  return request<JobAlertItem>('/alerts', 'POST', payload);
}

export async function listAlerts(candidateId: number): Promise<JobAlertItem[]> {
  return request<JobAlertItem[]>(`/alerts/${candidateId}`, 'GET');
}

export async function updateAlert(alertId: number, payload: {
  title?: string;
  city?: string;
  frequency?: string;
  active?: boolean;
}): Promise<JobAlertItem> {
  return request<JobAlertItem>(`/alerts/${alertId}`, 'PATCH', payload);
}

export async function deleteAlert(alertId: number): Promise<{ deleted: boolean }> {
  return request<{ deleted: boolean }>(`/alerts/${alertId}`, 'DELETE');
}

export async function getAlertMatches(alertId: number): Promise<JobOffer[]> {
  return request<JobOffer[]>(`/alerts/${alertId}/matches`, 'GET');
}

export async function withdrawApplication(applicationId: number): Promise<{ withdrawn: boolean }> {
  return request<{ withdrawn: boolean }>('/applications/' + applicationId, 'DELETE');
}

export async function startConversation(candidateId: number, companyId: number): Promise<{ id: number; candidate_id: number; company_id: number }> {
  return request<{ id: number; candidate_id: number; company_id: number }>('/messages/conversations', 'POST', { candidate_id: candidateId, company_id: companyId });
}
export async function listCandidateConversations(candidateProfileId: number): Promise<ConversationSummary[]> {
  return request<ConversationSummary[]>(`/messages/conversations/candidate/${candidateProfileId}`, 'GET');
}

export async function markConversationRead(conversationId: number): Promise<{ updated: number }> {
  return request<{ updated: number }>(`/messages/${conversationId}/read`, 'POST');
}

export async function markAllConversationsRead(): Promise<{ updated: number }> {
  return request<{ updated: number }>('/messages/conversations/read-all', 'POST');
}

export async function getConversationMessages(conversationId: number): Promise<MessageItem[]> {
  return request<MessageItem[]>(`/messages/${conversationId}`, 'GET');
}

export async function sendMessage(conversationId: number, payload: { sender_user_id: number; text: string }): Promise<MessageItem> {
  return request<MessageItem>(`/messages/${conversationId}`, 'POST', payload);
}

export async function getProfessionalFeed(offset = 0, limit = 20): Promise<FeedPage> {
  return request<FeedPage>(`/feed?offset=${offset}&limit=${limit}`, 'GET');
}

export async function createFeedPost(body: string): Promise<FeedPost> {
  return request<FeedPost>('/feed/posts', 'POST', { body });
}

export async function deleteFeedPost(postId: number): Promise<{ deleted: boolean }> {
  return request<{ deleted: boolean }>(`/feed/posts/${postId}`, 'DELETE');
}

export async function reactToFeedPost(postId: number): Promise<{ liked: boolean }> {
  return request<{ liked: boolean }>(`/feed/posts/${postId}/reactions/me`, 'PUT');
}

export async function removeFeedReaction(postId: number): Promise<{ liked: boolean }> {
  return request<{ liked: boolean }>(`/feed/posts/${postId}/reactions/me`, 'DELETE');
}

export async function getFeedComments(postId: number): Promise<FeedComment[]> {
  return request<FeedComment[]>(`/feed/posts/${postId}/comments`, 'GET');
}

export async function createFeedComment(postId: number, body: string): Promise<FeedComment> {
  return request<FeedComment>(`/feed/posts/${postId}/comments`, 'POST', { body });
}

export async function deleteFeedComment(postId: number, commentId: number): Promise<{ deleted: boolean }> {
  return request<{ deleted: boolean }>(`/feed/posts/${postId}/comments/${commentId}`, 'DELETE');
}

export interface CompanyReview {
  id: number;
  rating: number;
  role?: string;
  body: string;
  created_at: string;
}

export async function listCompanyReviews(companyId: number): Promise<CompanyReview[]> {
  return request<CompanyReview[]>('/reviews/company/' + companyId, 'GET');
}

export async function createCompanyReview(payload: { company_id: number; rating: number; role?: string; body: string }): Promise<CompanyReview> {
  return request<CompanyReview>('/reviews', 'POST', payload);
}
export interface CnpsAdminSummary {
  dipe_declarations_total: number;
  dipe_pending_transmission: number;
  companies_total: number;
  companies_verified: number;
}

export async function getCnpsAdminSummary(): Promise<CnpsAdminSummary> {
  return request<CnpsAdminSummary>('/cnps/admin/summary', 'GET');
}
export interface AdminDashboardSummary {
  users: number;
  open_jobs: number;
  pending_reports: number;
  pending_kyc: number;
  companies: number;
  verified_companies: number;
  active_bans: number;
}

export async function getAdminDashboardSummary(): Promise<AdminDashboardSummary> {
  return request<AdminDashboardSummary>('/admin/dashboard/summary', 'GET');
}

export interface AdminUserItem {
  id: number;
  full_name: string;
  email: string;
  account_type: AccountType | 'admin';
  created_at: string;
}

export async function listAdminUsers(params: { search?: string; account_type?: string } = {}): Promise<AdminUserItem[]> {
  const query = new URLSearchParams();
  if (params.search) query.set('search', params.search);
  if (params.account_type) query.set('account_type', params.account_type);
  return request<AdminUserItem[]>('/admin/users' + (query.toString() ? `?${query}` : ''), 'GET');
}

export async function createAdminUser(payload: { full_name: string; email: string; password: string; account_type: AccountType }): Promise<AdminUserItem> {
  return request<AdminUserItem>('/admin/users', 'POST', payload);
}

export async function updateAdminUser(userId: number, payload: { full_name?: string; account_type?: AccountType }): Promise<AdminUserItem> {
  return request<AdminUserItem>(`/admin/users/${userId}`, 'PATCH', payload);
}

export async function deleteAdminUser(userId: number): Promise<{ deleted: boolean }> {
  return request<{ deleted: boolean }>(`/admin/users/${userId}`, 'DELETE');
}

export async function listOpenAdminJobs(): Promise<JobOffer[]> {
  return request<JobOffer[]>('/admin/jobs/open', 'GET');
}
export interface CareerExperience {
  id: number;
  candidate_id: number;
  employer: string;
  job_title: string;
  start_date: string;
  end_date?: string | null;
  description?: string | null;
  created_at: string;
}

export async function listCareerExperiences(): Promise<CareerExperience[]> {
  return request<CareerExperience[]>('/career/me', 'GET');
}

export async function createCareerExperience(payload: {
  employer: string;
  job_title: string;
  start_date: string;
  end_date?: string;
  description?: string;
}): Promise<CareerExperience> {
  return request<CareerExperience>('/career/me', 'POST', payload);
}

export async function deleteCareerExperience(experienceId: number): Promise<{ deleted: boolean }> {
  return request<{ deleted: boolean }>('/career/me/' + experienceId, 'DELETE');
}

export interface CareerCoachMessage {
  role: 'user' | 'assistant';
  content: string;
}

export async function getCareerCoachReply(messages: CareerCoachMessage[]): Promise<{ reply: string }> {
  return request<{ reply: string }>('/career/coach', 'POST', { messages });
}

export async function createCareerDraft(
  template: 'motivation' | 'summary' | 'job',
  details: string,
): Promise<{ draft: string }> {
  return request<{ draft: string }>('/career/writing', 'POST', { template, details });
}

export async function getInterviewPracticeReply(messages: CareerCoachMessage[]): Promise<{ reply: string }> {
  return request<{ reply: string }>('/career/interview-practice', 'POST', { messages });
}

export interface InterviewReport {
  id: number;
  interview_id: number;
  recruiter_user_id: number;
  notes?: string | null;
  positives?: string | null;
  concerns?: string | null;
  technical_rating?: number | null;
  communication_rating?: number | null;
  soft_skills_rating?: number | null;
  impressions?: string | null;
  recommendation?: 'hire' | 'further' | 'reject' | null;
  status: string;
  updated_at: string;
}

export async function getInterviewReport(interviewId: number): Promise<InterviewReport | null> {
  return request<InterviewReport | null>('/interviews/' + interviewId + '/report', 'GET');
}

export async function saveInterviewReport(interviewId: number, payload: Partial<Omit<InterviewReport, 'id' | 'interview_id' | 'recruiter_user_id' | 'updated_at'>>): Promise<InterviewReport> {
  return request<InterviewReport>('/interviews/' + interviewId + '/report', 'PUT', payload);
}
export interface SkillAssessmentQuestion {
  id: string;
  prompt: string;
  options: string[];
}

export interface SkillAssessmentTest {
  id: string;
  name: string;
  questions: SkillAssessmentQuestion[];
}

export interface SkillAssessmentResult {
  id: number;
  candidate_id: number;
  test_id: string;
  test_name: string;
  score: number;
  total_questions: number;
  percentage: number;
  badge: string;
  created_at: string;
}

export async function listSkillAssessmentTests(): Promise<SkillAssessmentTest[]> {
  return request<SkillAssessmentTest[]>('/assessments/tests', 'GET');
}

export async function listMySkillAssessments(): Promise<SkillAssessmentResult[]> {
  return request<SkillAssessmentResult[]>('/assessments/me', 'GET');
}

export async function getSkillAssessment(id: number): Promise<SkillAssessmentResult> {
  return request<SkillAssessmentResult>('/assessments/' + id, 'GET');
}

export async function submitSkillAssessment(payload: { test_id: string; answers: { question_id: string; selected_option: number }[] }): Promise<SkillAssessmentResult> {
  return request<SkillAssessmentResult>('/assessments/submit', 'POST', payload);
}
export interface CompanyDirectorProfile {
  id: number;
  company_id: number;
  full_name: string;
  title: string;
  professional_email?: string | null;
  phone?: string | null;
  identity_status: string;
  updated_at: string;
}

export async function getCompanyDirector(): Promise<CompanyDirectorProfile | null> {
  return request<CompanyDirectorProfile | null>('/profile/company/me/director', 'GET');
}

export async function saveCompanyDirector(payload: {
  full_name: string;
  title: string;
  professional_email?: string;
  phone?: string;
}): Promise<CompanyDirectorProfile> {
  return request<CompanyDirectorProfile>('/profile/company/me/director', 'PUT', payload);
}
export interface ReferralSummary {
  code: string;
  total_signups: number;
  signups: { account_type: string; created_at: string }[];
}

export async function getMyReferrals(): Promise<ReferralSummary> {
  return request<ReferralSummary>('/referrals/me', 'GET');
}
export interface CandidatePortfolioProject {
  id: number;
  candidate_id: number;
  title: string;
  description: string;
  skills?: string | null;
  url?: string | null;
  created_at: string;
}

export async function listMyPortfolioProjects(): Promise<CandidatePortfolioProject[]> {
  return request<CandidatePortfolioProject[]>('/portfolio/me', 'GET');
}

export async function createPortfolioProject(payload: { title: string; description: string; skills: string[]; url?: string }): Promise<CandidatePortfolioProject> {
  return request<CandidatePortfolioProject>('/portfolio/me', 'POST', payload);
}

export async function deletePortfolioProject(projectId: number): Promise<{ deleted: boolean }> {
  return request<{ deleted: boolean }>('/portfolio/me/' + projectId, 'DELETE');
}

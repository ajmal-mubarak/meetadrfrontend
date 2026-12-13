import apiClient from './api/apiClient';
import { API_ENDPOINTS } from '../config/api';

export interface DiagnosticLab {
  id: string;
  name: string;
  name_ar?: string;
  photo: string;
  logo?: string;
  country: string;
  emirate: string;
  area?: string;
  location: string;
  address: string;
  address_ar?: string;
  latitude?: number | null;
  longitude?: number | null;
  google_maps_url?: string;
  phone_dial_code?: string;
  phone: string;
  operating_hours: string;
  website?: string;
  about: string;
  about_ar?: string;
  tests: string[];
  insurance_plans?: string;
  home_collection_available: boolean;
  available_days: string[];
  standard_slots: string[];
  status: 'Active' | 'Deactivated';
  bookings_count?: number;
  pending_bookings_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface LabBookingItem {
  id: string;
  lab_id: string;
  lab_name: string;
  lab_location: string;
  lab_address?: string;
  lab_phone?: string;
  lab_photo?: string;
  lab_logo?: string;
  booked_by_id?: string;
  patient_name: string;
  patient_phone: string;
  patient_email: string;
  dependent_id?: string | null;
  dependent_name?: string | null;
  selected_tests: string[];
  collection_type: 'walk_in' | 'home_collection';
  date: string;
  time_slot: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  notes?: string;
  cancel_reason?: string;
  cancelled_by_role?: string;
  created_at?: string;
  updated_at?: string;
}

export interface AdminLabsListResponse {
  results: DiagnosticLab[];
  count: number;
  total: number;
  active_count: number;
  deactivated_count: number;
}

export interface AdminLabBookingsListResponse {
  results: LabBookingItem[];
  count: number;
  total_count: number;
  pending_count: number;
  confirmed_count: number;
  completed_count: number;
  cancelled_count: number;
}

export interface LabWritePayload {
  name: string;
  name_ar?: string;
  photo?: string;
  logo?: string;
  country?: string;
  emirate?: string;
  area?: string;
  location?: string;
  address?: string;
  latitude?: number | string | null;
  longitude?: number | string | null;
  google_maps_url?: string;
  phone_dial_code?: string;
  phone?: string;
  operating_hours?: string;
  website?: string;
  about?: string;
  tests: string[];
  insurance_plans?: string;
  home_collection_available?: boolean;
  available_days?: string[];
  standard_slots?: string[];
  status?: 'Active' | 'Deactivated';
}

export const realLabService = {
  async getPublicLabs(params?: {
    search?: string;
    location?: string;
    test?: string;
  }): Promise<DiagnosticLab[]> {
    return await apiClient.get<DiagnosticLab[]>(API_ENDPOINTS.LABS.LIST, { params });
  },

  async getPublicLabById(id: string): Promise<DiagnosticLab> {
    return await apiClient.get<DiagnosticLab>(API_ENDPOINTS.LABS.DETAIL(id));
  },

  async bookLabTest(
    labId: string,
    payload: {
      selected_tests: string[];
      date: string;
      time_slot: string;
      collection_type: 'walk_in' | 'home_collection';
      dependent_id?: string | null;
      patient_phone?: string;
      notes?: string;
    }
  ): Promise<{ booking: LabBookingItem; message: string }> {
    const res = await apiClient.post<{ booking: LabBookingItem; message: string }>(
      API_ENDPOINTS.LABS.BOOK(labId),
      payload
    );
    window.dispatchEvent(new Event('meetadr:lab_booking_updated'));
    return res;
  },

  async getMyLabBookings(): Promise<LabBookingItem[]> {
    return await apiClient.get<LabBookingItem[]>(API_ENDPOINTS.PATIENTS.LAB_BOOKINGS);
  },

  async cancelMyLabBooking(bookingId: string, reason: string): Promise<{ booking: LabBookingItem; message: string }> {
    const res = await apiClient.post<{ booking: LabBookingItem; message: string }>(
      API_ENDPOINTS.PATIENTS.LAB_BOOKING_CANCEL(bookingId),
      { reason }
    );
    window.dispatchEvent(new Event('meetadr:lab_booking_updated'));
    return res;
  },

  async getAdminLabs(params?: {
    search?: string;
    status?: string;
    location?: string;
    test?: string;
  }): Promise<AdminLabsListResponse> {
    return await apiClient.get<AdminLabsListResponse>(API_ENDPOINTS.ADMIN.LABS, { params });
  },

  async createLab(payload: LabWritePayload): Promise<{ lab: DiagnosticLab; message: string }> {
    return await apiClient.post<{ lab: DiagnosticLab; message: string }>(API_ENDPOINTS.ADMIN.LABS, payload);
  },

  async updateLab(id: string, payload: Partial<LabWritePayload>): Promise<{ lab: DiagnosticLab; message: string }> {
    return await apiClient.patch<{ lab: DiagnosticLab; message: string }>(
      API_ENDPOINTS.ADMIN.LAB_DETAIL(id),
      payload
    );
  },

  async deleteLab(id: string): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.delete<{ success: boolean; message: string }>(
      API_ENDPOINTS.ADMIN.LAB_DETAIL(id)
    );
    window.dispatchEvent(new Event('meetadr:lab_booking_updated'));
    return res;
  },

  async toggleLabStatus(
    id: string,
    status?: 'Active' | 'Deactivated'
  ): Promise<{ id: string; status: 'Active' | 'Deactivated'; message: string }> {
    return await apiClient.patch<{ id: string; status: 'Active' | 'Deactivated'; message: string }>(
      API_ENDPOINTS.ADMIN.LAB_STATUS(id),
      status ? { status } : {}
    );
  },

  async getAdminLabBookings(params?: {
    status?: string;
    lab_id?: string;
    test?: string;
    collection_type?: string;
    date?: string;
    date_from?: string;
    date_to?: string;
    search?: string;
  }): Promise<AdminLabBookingsListResponse> {
    return await apiClient.get<AdminLabBookingsListResponse>(API_ENDPOINTS.ADMIN.LAB_BOOKINGS, { params });
  },

  async updateLabBookingStatus(
    id: string,
    status: 'pending' | 'confirmed' | 'completed' | 'cancelled',
    reason?: string
  ): Promise<{
    booking: LabBookingItem;
    pending_count: number;
    confirmed_count: number;
    completed_count: number;
    cancelled_count: number;
    total_count: number;
    message: string;
  }> {
    const res = await apiClient.patch<any>(API_ENDPOINTS.ADMIN.LAB_BOOKING_STATUS(id), {
      status,
      ...(reason ? { reason } : {}),
    });
    window.dispatchEvent(new Event('meetadr:lab_booking_updated'));
    return res;
  },

  async cancelAdminLabBooking(id: string, reason: string) {
    const res = await apiClient.post<any>(API_ENDPOINTS.ADMIN.LAB_BOOKING_CANCEL(id), { reason });
    window.dispatchEvent(new Event('meetadr:lab_booking_updated'));
    return res;
  },
};

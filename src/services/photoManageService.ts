/**
 * Photo Management API Service.
 * Connects the Platform Admin Photo Manager to Supabase Storage backend endpoints:
 *   GET    /api/v1/admin/photos/?category=doctors|hospitals|logos
 *   POST   /api/v1/admin/photos/upload/
 *   DELETE /api/v1/admin/photos/delete/
 */
import apiClient from './api/apiClient';
import { API_ENDPOINTS } from '../config/api';

export type PhotoCategory = 'doctors' | 'hospitals' | 'logos';

export interface StoragePhotoItem {
  name: string;
  path: string;
  category: PhotoCategory;
  url: string;
  size: number;
  content_type?: string;
  created_at?: string;
  updated_at?: string;
}

export interface PhotoListResponse {
  success: boolean;
  category: PhotoCategory;
  count: number;
  photos: StoragePhotoItem[];
}

export interface PhotoUploadResponse {
  success: boolean;
  category: PhotoCategory;
  total: number;
  uploaded_count: number;
  uploaded: StoragePhotoItem[];
  matched_doctors_count?: number;
  matched_doctors?: Array<{
    doctor_id: string;
    doctor_name: string;
    photo_url: string;
    filename: string;
  }>;
  matched_facilities_count?: number;
  matched_facilities?: Array<{
    facility_id: string;
    facility_type: string;
    facility_name: string;
    field: string;
    url: string;
    filename: string;
  }>;
  errors: Array<{ name: string; error: string }>;
}

export interface PhotoAutoMatchResponse {
  success: boolean;
  category?: PhotoCategory;
  scanned_photos: number;
  matched_count: number;
  matched_doctors?: Array<{
    doctor_id: string;
    doctor_name: string;
    photo_url: string;
    filename: string;
  }>;
  matched_facilities?: Array<{
    facility_id: string;
    facility_type: string;
    facility_name: string;
    field: string;
    url: string;
    filename: string;
  }>;
}

export const photoManageService = {
  /**
   * List photos for a specific category (doctors, hospitals, logos).
   */
  async listPhotos(category: PhotoCategory, limit: number = 200, offset: number = 0): Promise<StoragePhotoItem[]> {
    const res = await apiClient.get<PhotoListResponse>(API_ENDPOINTS.ADMIN.PHOTOS, {
      params: { category, limit, offset },
    });
    return res.photos || [];
  },

  /**
   * Upload multiple photos under a category to Supabase Storage.
   */
  async uploadPhotos(category: PhotoCategory, files: File[]): Promise<PhotoUploadResponse> {
    const formData = new FormData();
    formData.append('category', category);
    for (const file of files) {
      formData.append('files', file);
    }

    return await apiClient.post<PhotoUploadResponse>(API_ENDPOINTS.ADMIN.PHOTOS_UPLOAD, formData);
  },

  /**
   * Delete a single photo by path.
   */
  async deletePhoto(path: string): Promise<boolean> {
    const res = await apiClient.delete<{ success: boolean }>(API_ENDPOINTS.ADMIN.PHOTOS_DELETE, {
      body: { path },
      data: { path },
      params: { path },
    });
    return Boolean(res?.success);
  },

  /**
   * Delete multiple photos in bulk by paths.
   */
  async deletePhotos(paths: string[]): Promise<{ success: boolean; deleted_count: number }> {
    if (!paths || paths.length === 0) {
      return { success: true, deleted_count: 0 };
    }
    const res = await apiClient.delete<{ success: boolean; deleted_count?: number }>(
      API_ENDPOINTS.ADMIN.PHOTOS_DELETE,
      {
        body: { paths },
        data: { paths },
      }
    );
    return {
      success: Boolean(res?.success),
      deleted_count: res?.deleted_count ?? paths.length,
    };
  },

  /**
   * Auto-match stored photos/logos in Supabase Storage to Doctor/Hospital/Clinic records by name.
   */
  async autoMatch(category: PhotoCategory = 'doctors', overwrite: boolean = false): Promise<PhotoAutoMatchResponse> {
    return await apiClient.post<PhotoAutoMatchResponse>(API_ENDPOINTS.ADMIN.PHOTOS_AUTO_MATCH, {
      category,
      overwrite,
    });
  },

  async autoMatchDoctors(overwrite: boolean = false): Promise<PhotoAutoMatchResponse> {
    return this.autoMatch('doctors', overwrite);
  },
};


export type UserRole = 'patient' | 'doctor' | 'hospital' | 'admin' | 'subadmin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  mobile?: string;
  phone?: string;
  hospitalId?: string;
  doctorId?: string;
  avatar?: string;
  facility_id?: string;
  facility_type?: string;
  facility_name?: string;
  facilityName?: string;
}

export interface Doctor {
  id: string;
  name: string;
  nameAr?: string;
  photo: string;
  specialty: string;
  specialInterest?: string[];
  experience: string;
  experienceAr?: string;
  rating: number;
  reviewCount: number;
  location: string;
  hospitalId?: string;
  clinicId?: string;
  hospitalName?: string;
  hospitalNameAr?: string;
  clinicName?: string;
  affiliatedHospitals?: Array<{
    id: string;
    name: string;
    nameAr?: string;
    location?: string;
    photo?: string;
    isPrimary?: boolean;
  }>;
  affiliatedClinics?: Array<{
    id: string;
    name: string;
    nameAr?: string;
    location?: string;
    photo?: string;
    isPrimary?: boolean;
  }>;
  about: string;
  aboutAr?: string;
  education: string;
  availableDays: string[];
  availableSlots: string[];
  consultationFee?: number;
  experienceYears?: number;
  status?: 'Active' | 'Deactivated';
  isVerified?: boolean;
  isActive?: boolean;
  firstName?: string;
  lastName?: string;
  gender?: string;
  department?: string;
  qualifications?: string[];
  countryOfOrigin?: string;
  languages?: string[];
  phoneDialCode?: string;
  contactNumber?: string;
  email?: string;
}

export interface Hospital {
  id: string;
  name: string;
  nameAr?: string;
  photo: string;
  location: string;
  address: string;
  addressAr?: string;
  specialties: string[];
  doctorIds: string[];
  doctorCount: number;
  rating: number;
  reviewCount?: number;
  emergencyAvailable: boolean;
  phone: string;
  operatingHours: string;
  operatingHoursAr?: string;
  about: string;
  aboutAr?: string;
  insurancePlans?: string;  // comma-separated list from backend
  googleMapsUrl?: string;
  country?: string;
  emirate?: string;
  area?: string;
  latitude?: number | null;
  longitude?: number | null;
  phoneDialCode?: string;
  website?: string;
  logo?: string;
  facilityCategory?: 'Hospital' | 'Clinic' | 'Wellness';
  managerName?: string;
  managerPhone?: string;
  managerEmail?: string;
  status?: 'Active' | 'Deactivated';
}

export interface Clinic {
  id: string;
  name: string;
  nameAr?: string;
  photo: string;
  location: string;
  address: string;
  addressAr?: string;
  specialty: string;
  doctorIds: string[];
  doctorCount: number;
  rating: number;
  reviewCount?: number;
  phone: string;
  operatingHours: string;
  about: string;
  googleMapsUrl?: string;
  website?: string;
  logo?: string;
  insurancePlans?: string;
  status?: 'Active' | 'Deactivated';
}

export interface Patient {
  id: string;
  name: string;
  email: string;
  mobile: string;
  phone?: string;
  gender: string;
  age: number;
  bloodGroup: string;
}

export type AppointmentStatus =
  | 'Confirmed'
  | 'Cancelled'
  | 'Completed'
  | 'Upcoming'
  | 'Pending'
  | 'confirmed'
  | 'cancelled'
  | 'completed'
  | 'upcoming'
  | 'pending';

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  patientMobile: string;
  patientPhone?: string;
  patientEmail?: string;
  doctorId: string;
  doctorName: string;
  doctorPhoto?: string;
  hospitalId?: string;
  clinicId?: string;
  providerName: string;
  facilityName?: string;
  hospitalName?: string;
  specialty: string;
  location: string;
  date: string; // YYYY-MM-DD
  time: string; // e.g. "10:00 AM"
  timeSlot?: string;
  status: AppointmentStatus;
  billingType?: 'insurance' | 'self_pay';
  insuranceProvider?: string;
  insuranceNumber?: string;
  insuranceNetworkStatus?: 'in_network' | 'out_of_network' | 'self_pay';
  notes?: string;
  cancelReason?: string;
  cancelNote?: string;
  cancelledBy?: string;
  cancelledByName?: string;
  createdAt: string;
  isReviewed?: boolean;
  isDoctorReviewed?: boolean;
  isFacilityReviewed?: boolean;
  doctorReview?: {
    id?: string;
    rating: number;
    comment?: string;
  } | null;
  facilityReview?: {
    id?: string;
    rating: number;
    comment?: string;
  } | null;
  review?: {
    id?: string;
    rating: number;
    comment?: string;
  } | null;
  isDependent?: boolean;
  dependentId?: string | null;
  googleMapsUrl?: string;
}

export interface HealthCondition {
  id: string;
  name: string;
  specialty: string;
  letter: string;
  description: string;
}

export interface WaitlistEntry {
  id: string;
  name?: string;
  email: string;
  submittedAt: string;
  createdAt?: string;
}

export interface ProviderRequest {
  id: string;
  providerType: 'hospital' | 'clinic' | 'doctor';
  name: string;
  nameAr?: string;
  contactPerson?: string;
  specialty?: string;
  contactNumber: string;
  email: string;
  country: string;
  location: string;
  address?: string;
  googleMapsUrl?: string;
  submittedAt: string;
  createdAt?: string;
  status?: 'pending' | 'approved' | 'rejected';
  adminNotes?: string;
}

export interface FilterOptions {
  searchTerm?: string;
  providerType?: 'All' | 'Doctor' | 'Hospital' | 'Clinic';
  specialty?: string;
  location?: string;
  availability?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  description: string;
  notificationType: string;
  type?: string;
  link?: string;
  isRead: boolean;
  unread: boolean;
  createdAt: string;
  time?: string;
}


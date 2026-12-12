'use client';

import React, { useState } from 'react';
import { Upload, X, User, AlertCircle } from 'lucide-react';
import { INITIAL_CLASSES } from '@/lib/api';

export interface StudentFormData {
  name: string;
  class: string;
  section: string;
  roll: string;
  gender: string;
  dob: string;
  bloodGroup: string;
  religion: string;
  nationality: string;
  birthRegNo: string;
  prevSchool: string;
  photo: string;
  email: string;
  phone: string;
  secondaryPhone: string;
  fatherName: string;
  fatherPhone: string;
  fatherOccupation: string;
  motherName: string;
  motherPhone: string;
  motherOccupation: string;
  address: string;
  permanentAddress: string;
  feeStatus: string;
  admissionFee: string;
}

export const EMPTY_STUDENT_FORM: StudentFormData = {
  name: '',
  class: '6',
  section: 'A',
  roll: '',
  gender: 'Male',
  dob: '2012-05-15',
  bloodGroup: 'B+',
  religion: 'Islam',
  nationality: 'Bangladeshi',
  birthRegNo: '',
  prevSchool: '',
  photo: '',
  email: '',
  phone: '',
  secondaryPhone: '',
  fatherName: '',
  fatherPhone: '',
  fatherOccupation: '',
  motherName: '',
  motherPhone: '',
  motherOccupation: '',
  address: '',
  permanentAddress: '',
  feeStatus: 'pending',
  admissionFee: '',
};

interface StudentFormProps {
  mode: 'admin' | 'admission';
  initialData?: Partial<StudentFormData>;
  classes?: any[];
  existingStudents?: any[];
  onSubmit: (data: StudentFormData) => void;
  onCancel?: () => void;
  submitLabel?: string;
}

const MAX_PHOTO_BYTES = 300 * 1024; // strictly less than 300 KB

function computeNextAutoRoll(classId: string, section: string, list: any[] = []): string {
  const maxRoll = list
    .filter(s => String(s.class) === String(classId) && String(s.section || 'A') === String(section || 'A'))
    .reduce((max, s) => {
      const n = parseInt(String(s.roll || '0'), 10);
      return !Number.isNaN(n) && n > max ? n : max;
    }, 0);
  return String(maxRoll + 1).padStart(2, '0');
}

export default function StudentForm({
  mode,
  initialData,
  classes = INITIAL_CLASSES,
  existingStudents = [],
  onSubmit,
  onCancel,
  submitLabel,
}: StudentFormProps) {
  const isAdmission = mode === 'admission';
  const defaultClass = initialData?.class || (isAdmission ? '6' : '10');
  const defaultSection = initialData?.section || 'A';
  const initialAutoRoll = !isAdmission && !initialData?.roll
    ? computeNextAutoRoll(defaultClass, defaultSection, existingStudents)
    : initialData?.roll || '';

  const [form, setForm] = useState<StudentFormData>({
    ...EMPTY_STUDENT_FORM,
    class: defaultClass,
    section: defaultSection,
    roll: initialAutoRoll,
    address: isAdmission ? '' : 'Khagrachari Sadar, Khagrachari',
    ...initialData,
  });
  const [rollManuallyEdited, setRollManuallyEdited] = useState(Boolean(initialData?.roll));
  const [sameAddress, setSameAddress] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoInfo, setPhotoInfo] = useState<string | null>(null);

  const selectedClassObj = classes.find((c: any) => String(c.classId) === String(form.class));
  const availableSections: string[] = selectedClassObj?.sections?.length
    ? selectedClassObj.sections
    : ['A', 'B'];

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setPhotoError(null);
    setPhotoInfo(null);
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setPhotoError(
        isAdmission
          ? 'শুধুমাত্র ইমেজ ফাইল (JPG, PNG, WEBP) আপলোড করা যাবে।'
          : 'Please upload a valid image file (JPG, PNG, WEBP).'
      );
      e.target.value = '';
      return;
    }

    if (file.size >= MAX_PHOTO_BYTES) {
      const sizeKb = Math.round(file.size / 1024);
      setPhotoError(
        isAdmission
          ? `ছবির সাইজ ${sizeKb} KB — অনুগ্রহ করে ৩০০ KB-এর কম সাইজের ছবি আপলোড করুন।`
          : `Photo is ${sizeKb} KB. Please select a photo smaller than 300 KB.`
      );
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm(prev => ({ ...prev, photo: reader.result as string }));
        setPhotoInfo(`${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)`);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleClassChange = (newClassId: string) => {
    const cls = classes.find((c: any) => String(c.classId) === String(newClassId));
    const secs = cls?.sections?.length ? cls.sections : ['A', 'B'];
    const nextSec = secs.includes(form.section) ? form.section : secs[0];
    setForm(prev => ({
      ...prev,
      class: newClassId,
      section: nextSec,
      roll: !isAdmission && !rollManuallyEdited ? computeNextAutoRoll(newClassId, nextSec, existingStudents) : prev.roll,
    }));
  };

  const handleSectionChange = (newSec: string) => {
    setForm(prev => ({
      ...prev,
      section: newSec,
      roll: !isAdmission && !rollManuallyEdited ? computeNextAutoRoll(prev.class, newSec, existingStudents) : prev.roll,
    }));
  };

  const handleSameAddressToggle = (checked: boolean) => {
    setSameAddress(checked);
    if (checked) {
      setForm(prev => ({ ...prev, permanentAddress: prev.address }));
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: StudentFormData = {
      ...form,
      permanentAddress: sameAddress ? form.address : form.permanentAddress,
    };
    onSubmit(payload);
  };

  const inputClass =
    'w-full border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl px-3 py-2 text-xs sm:text-sm outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-100';
  const labelClass = 'text-xs font-semibold text-gray-600 dark:text-slate-300 block mb-1';

  return (
    <form onSubmit={handleFormSubmit} className="space-y-4 text-xs sm:text-sm">
      {/* Photo Upload Section */}
      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-dashed border-slate-300 dark:border-slate-700 flex flex-col sm:flex-row items-center gap-4">
        <div className="w-20 h-24 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center overflow-hidden shrink-0 shadow-sm relative">
          {form.photo ? (
            <>
              <img src={form.photo} alt="Student" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => {
                  setForm(prev => ({ ...prev, photo: '' }));
                  setPhotoInfo(null);
                  setPhotoError(null);
                }}
                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center shadow hover:bg-red-700"
                title="Remove photo"
              >
                <X size={12} />
              </button>
            </>
          ) : (
            <div className="text-center text-slate-400 p-1">
              <User size={24} className="mx-auto mb-0.5 opacity-60" />
              <span className="text-[9px] block leading-tight">
                {isAdmission ? 'ছবি' : 'Photo'}
              </span>
            </div>
          )}
        </div>

        <div className="flex-1 text-center sm:text-left space-y-1.5">
          <div className="font-bold text-slate-700 dark:text-slate-200 text-xs sm:text-sm">
            {isAdmission
              ? 'শিক্ষার্থীর ছবি (পাসপোর্ট সাইজ বা যেকোনো সাইজ, ৩০০ KB-এর কম)'
              : 'Student Photo (Less than 300 KB)'}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {isAdmission
              ? 'ফরম্যাট: JPG, PNG বা WEBP • সর্বোচ্চ সাইজ: 300 KB'
              : 'Accepted formats: JPG, PNG, WEBP • Maximum file size: 300 KB'}
          </p>
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-0.5">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer transition shadow-sm">
              <Upload size={13} />
              <span>{form.photo ? (isAdmission ? 'ছবি পরিবর্তন' : 'Change Photo') : (isAdmission ? 'ছবি আপলোড করুন' : 'Upload Photo')}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="hidden"
              />
            </label>
            {photoInfo && !photoError && (
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                {photoInfo}
              </span>
            )}
          </div>
          {photoError && (
            <div className="flex items-center gap-1.5 text-[11px] text-red-600 dark:text-red-400 font-semibold pt-0.5">
              <AlertCircle size={13} className="shrink-0" />
              <span>{photoError}</span>
            </div>
          )}
        </div>
      </div>

      {/* Personal & Academic Info */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <label className={labelClass}>
            {isAdmission ? 'শিক্ষার্থীর পূর্ণ নাম (Student Full Name) *' : 'Student Full Name *'}
          </label>
          <input
            type="text"
            required
            value={form.name}
            onChange={e => setForm({ ...form, name: e.target.value })}
            placeholder={isAdmission ? 'যেমন: সামিউল হক / Samiul Haque' : 'Enter full name'}
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>{isAdmission ? 'আবেদিত শ্রেণি (Class) *' : 'Class *'}</label>
          <select
            value={form.class}
            onChange={e => handleClassChange(e.target.value)}
            className={inputClass}
          >
            {classes.map((c: any) => (
              <option key={c.classId} value={String(c.classId)}>
                {c.name || `Class ${c.classId}`}
              </option>
            ))}
          </select>
        </div>

        {availableSections.length > 1 && (
          <div>
            <label className={labelClass}>{isAdmission ? 'সেকশন (Section)' : 'Section *'}</label>
            <select
              value={form.section}
              onChange={e => handleSectionChange(e.target.value)}
              className={inputClass}
            >
              {availableSections.map(sec => (
                <option key={sec} value={sec}>
                  Section {sec}
                </option>
              ))}
            </select>
          </div>
        )}

        {!isAdmission && (
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-gray-600 dark:text-slate-300">
                Roll Number (Auto)
              </label>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300">
                Auto-assigned
              </span>
            </div>
            <input
              type="text"
              value={form.roll}
              onChange={e => {
                setRollManuallyEdited(true);
                setForm({ ...form, roll: e.target.value });
              }}
              placeholder="Auto (e.g. 04)"
              className={inputClass}
            />
          </div>
        )}

        <div>
          <label className={labelClass}>{isAdmission ? 'জন্ম তারিখ (Date of Birth) *' : 'Date of Birth *'}</label>
          <input
            type="date"
            required
            value={form.dob}
            onChange={e => setForm({ ...form, dob: e.target.value })}
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>{isAdmission ? 'লিঙ্গ (Gender) *' : 'Gender *'}</label>
          <select
            value={form.gender}
            onChange={e => setForm({ ...form, gender: e.target.value })}
            className={inputClass}
          >
            <option value="Male">Male {isAdmission ? '(ছাত্র)' : ''}</option>
            <option value="Female">Female {isAdmission ? '(ছাত্রী)' : ''}</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <div>
          <label className={labelClass}>{isAdmission ? 'রক্তের গ্রুপ (Blood Group) *' : 'Blood Group *'}</label>
          <select
            value={form.bloodGroup}
            onChange={e => setForm({ ...form, bloodGroup: e.target.value })}
            className={inputClass}
          >
            {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map(bg => (
              <option key={bg} value={bg}>{bg}</option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelClass}>{isAdmission ? 'ধর্ম (Religion)' : 'Religion'}</label>
          <select
            value={form.religion}
            onChange={e => setForm({ ...form, religion: e.target.value })}
            className={inputClass}
          >
            <option value="Islam">Islam</option>
            <option value="Hinduism">Hinduism</option>
            <option value="Christianity">Christianity</option>
            <option value="Buddhism">Buddhism</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <div>
          <label className={labelClass}>{isAdmission ? 'জন্ম নিবন্ধন নম্বর (Birth Reg. No)' : 'Birth Registration No'}</label>
          <input
            type="text"
            value={form.birthRegNo}
            onChange={e => setForm({ ...form, birthRegNo: e.target.value })}
            placeholder="17-digit Birth Certificate No"
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>{isAdmission ? 'জাতীয়তা (Nationality)' : 'Nationality'}</label>
          <input
            type="text"
            value={form.nationality}
            onChange={e => setForm({ ...form, nationality: e.target.value })}
            className={inputClass}
          />
        </div>

        <div className={!isAdmission ? '' : 'sm:col-span-2'}>
          <label className={labelClass}>
            {isAdmission ? 'পূর্ববর্তী বিদ্যালয়ের নাম (Previous School)' : 'Previous School'}
          </label>
          <input
            type="text"
            value={form.prevSchool}
            onChange={e => setForm({ ...form, prevSchool: e.target.value })}
            placeholder={isAdmission ? 'যদি থাকে লিখুন' : 'Optional'}
            className={inputClass}
          />
        </div>

        {!isAdmission && (
          <div>
            <label className={labelClass}>Confirm Admission Fee (৳ Amount)</label>
            <input
              type="number"
              min="0"
              value={form.admissionFee}
              onChange={e => setForm({ ...form, admissionFee: e.target.value })}
              placeholder="e.g. 2500 (Recorded in Revenue)"
              className={`${inputClass} font-bold text-emerald-700 dark:text-emerald-300`}
            />
          </div>
        )}
      </div>

      {/* Parents Info */}
      <div className="pt-2 border-t border-gray-100 dark:border-slate-800">
        <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-2.5">
          {isAdmission ? 'পিতা ও মাতার তথ্য (Parents Information)' : 'ii. Parents Information'}
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className={labelClass}>{isAdmission ? 'পিতার নাম (Father Name) *' : "Father's Name *"}</label>
            <input
              type="text"
              required
              value={form.fatherName}
              onChange={e => setForm({ ...form, fatherName: e.target.value })}
              placeholder="Father's full name"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>{isAdmission ? 'পিতার মোবাইল (Father Phone)' : "Father's Phone"}</label>
            <input
              type="tel"
              value={form.fatherPhone}
              onChange={e => setForm({ ...form, fatherPhone: e.target.value })}
              placeholder="+880 17XX-XXXXXX"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>{isAdmission ? 'পিতার পেশা (Father Occupation)' : "Father's Occupation"}</label>
            <input
              type="text"
              value={form.fatherOccupation}
              onChange={e => setForm({ ...form, fatherOccupation: e.target.value })}
              placeholder="e.g. Service / Business"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>{isAdmission ? 'মাতার নাম (Mother Name) *' : "Mother's Name *"}</label>
            <input
              type="text"
              required
              value={form.motherName}
              onChange={e => setForm({ ...form, motherName: e.target.value })}
              placeholder="Mother's full name"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>{isAdmission ? 'মাতার মোবাইল (Mother Phone)' : "Mother's Phone"}</label>
            <input
              type="tel"
              value={form.motherPhone}
              onChange={e => setForm({ ...form, motherPhone: e.target.value })}
              placeholder="+880 18XX-XXXXXX"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>{isAdmission ? 'মাতার পেশা (Mother Occupation)' : "Mother's Occupation"}</label>
            <input
              type="text"
              value={form.motherOccupation}
              onChange={e => setForm({ ...form, motherOccupation: e.target.value })}
              placeholder="e.g. Homemaker / Teacher"
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* Contact & Address */}
      <div className="pt-2 border-t border-gray-100 dark:border-slate-800">
        <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-2.5">
          {isAdmission ? 'যোগাযোগ ও ঠিকানা (Contact & Address)' : 'Contact Details & Address'}
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>
              {isAdmission ? 'মোবাইল নম্বর ১ (Primary Phone) *' : 'Phone Number 1 (Primary) *'}
            </label>
            <input
              type="tel"
              required
              value={form.phone}
              onChange={e => setForm({ ...form, phone: e.target.value, fatherPhone: form.fatherPhone || e.target.value })}
              placeholder="+880 17XX-XXXXXX"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>
              {isAdmission ? 'মোবাইল নম্বর ২ (Secondary / Alternate Phone) *' : 'Phone Number 2 (Secondary / Parent) *'}
            </label>
            <input
              type="tel"
              required
              value={form.secondaryPhone}
              onChange={e => setForm({ ...form, secondaryPhone: e.target.value, motherPhone: form.motherPhone || e.target.value })}
              placeholder="+880 18XX-XXXXXX"
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>{isAdmission ? 'ইমেইল ঠিকানা (Email Address)' : 'Email Address'}</label>
            <input
              type="email"
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
              placeholder="student@email.com"
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>{isAdmission ? 'বর্তমান ঠিকানা (Present Address) *' : 'Present Address *'}</label>
            <input
              type="text"
              required
              value={form.address}
              onChange={e => {
                const val = e.target.value;
                setForm(prev => ({
                  ...prev,
                  address: val,
                  permanentAddress: sameAddress ? val : prev.permanentAddress,
                }));
              }}
              placeholder={isAdmission ? 'বাড়ি, রোড, এলাকা, জেলা' : 'House, Road, Area, City'}
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <label className="text-xs font-semibold text-gray-600 dark:text-slate-300">
                {isAdmission ? 'স্থায়ী ঠিকানা (Permanent Address)' : 'Permanent Address'}
              </label>
              <label className="inline-flex items-center gap-1.5 text-[11px] text-indigo-600 dark:text-indigo-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sameAddress}
                  onChange={e => handleSameAddressToggle(e.target.checked)}
                  className="rounded"
                />
                <span>{isAdmission ? 'বর্তমান ঠিকানার অনুরূপ' : 'Same as present address'}</span>
              </label>
            </div>
            <input
              type="text"
              value={sameAddress ? form.address : form.permanentAddress}
              disabled={sameAddress}
              onChange={e => setForm({ ...form, permanentAddress: e.target.value })}
              placeholder={isAdmission ? 'গ্রাম/শহর, ডাকঘর, উপজেলা, জেলা' : 'Permanent address'}
              className={`${inputClass} disabled:opacity-60`}
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-3 border-t border-gray-100 dark:border-slate-800">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="w-full sm:w-auto px-4 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            {isAdmission ? 'বাতিল করুন' : 'Cancel'}
          </button>
        )}
        <button
          type="submit"
          className={`w-full sm:w-auto sm:flex-initial px-6 py-2.5 min-h-[44px] rounded-xl font-bold text-white shadow transition ${
            isAdmission ? 'bg-amber-600 hover:bg-amber-500' : 'bg-indigo-600 hover:bg-indigo-700'
          }`}
        >
          {submitLabel || (isAdmission ? 'আবেদন দাখিল করুন' : 'Confirm & Add Student')}
        </button>
      </div>
    </form>
  );
}

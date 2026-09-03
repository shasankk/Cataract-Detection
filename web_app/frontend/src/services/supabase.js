import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey && supabaseUrl !== 'YOUR_SUPABASE_URL');

export const supabase = isSupabaseConfigured
    ? createClient(supabaseUrl, supabaseAnonKey)
    : null;

/**
 * Save a cataract scan record to the Supabase database
 */
export async function saveScanRecord({
    patientName = 'Anonymous Patient',
    patientId = null,
    diagnosis,
    confidence,
    severity = null,
    imageUrl = null,
    reportUrl = null,
    notes = null
}) {
    if (!isSupabaseConfigured || !supabase) {
        console.warn("Supabase not configured: skipping cloud record save.");
        return { data: null, error: null };
    }

    try {
        const { data, error } = await supabase
            .from('scans')
            .insert([
                {
                    patient_name: patientName,
                    patient_id: patientId,
                    diagnosis: diagnosis,
                    confidence: parseFloat(confidence),
                    severity: severity,
                    image_url: imageUrl,
                    report_url: reportUrl,
                    notes: notes
                }
            ])
            .select();

        if (error) {
            console.error("Error saving scan to Supabase:", error);
            return { data: null, error };
        }
        return { data: data[0], error: null };
    } catch (err) {
        console.error("Unexpected error saving scan to Supabase:", err);
        return { data: null, error: err };
    }
}

/**
 * Fetch scan history from the Supabase database
 */
export async function getScanHistory(limit = 50) {
    if (!isSupabaseConfigured || !supabase) {
        return { data: [], error: null, isMock: true };
    }

    try {
        const { data, error } = await supabase
            .from('scans')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(limit);

        if (error) {
            console.error("Error fetching scan history:", error);
            return { data: [], error, isMock: false };
        }
        return { data, error: null, isMock: false };
    } catch (err) {
        console.error("Unexpected error fetching scan history:", err);
        return { data: [], error: err, isMock: false };
    }
}

/**
 * Upload an eye scan image to Supabase Storage
 */
export async function uploadScanImage(file) {
    if (!isSupabaseConfigured || !supabase) {
        return null;
    }

    try {
        const fileExt = file.name ? file.name.split('.').pop() : 'jpg';
        const fileName = `scan_${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
        const filePath = `${fileName}`;

        const { error: uploadError } = await supabase.storage
            .from('eye-scans')
            .upload(filePath, file, { contentType: file.type || 'image/jpeg' });

        if (uploadError) {
            console.warn("Could not upload image to Supabase Storage:", uploadError);
            return null;
        }

        const { data } = supabase.storage
            .from('eye-scans')
            .getPublicUrl(filePath);

        return data?.publicUrl || null;
    } catch (err) {
        console.warn("Storage upload exception:", err);
        return null;
    }
}

/**
 * Upload generated PDF report to Supabase Storage
 */
export async function uploadReportPdf(pdfBlob, filename = 'report.pdf') {
    if (!isSupabaseConfigured || !supabase) {
        return null;
    }

    try {
        const uniqueName = `report_${Date.now()}_${filename}`;
        const { error: uploadError } = await supabase.storage
            .from('reports')
            .upload(uniqueName, pdfBlob, { contentType: 'application/pdf' });

        if (uploadError) {
            console.warn("Could not upload PDF report to Supabase Storage:", uploadError);
            return null;
        }

        const { data } = supabase.storage
            .from('reports')
            .getPublicUrl(uniqueName);

        return data?.publicUrl || null;
    } catch (err) {
        console.warn("Report storage upload exception:", err);
        return null;
    }
}

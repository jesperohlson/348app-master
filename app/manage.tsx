import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';

type Park = { id: number; name: string };
type Manufacturer = { id: number; name: string };

const COASTER_TYPES = ['Steel', 'Wooden', 'Hybrid', 'Inverted', 'Launch', 'Other'];
const STATUSES = ['Operating', 'Closed', 'SBNO', 'Under Construction'];

export default function ManageCoasterScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [parks, setParks] = useState<Park[]>([]);
  const [manufacturers, setManufacturers] = useState<Manufacturer[]>([]);
  const [selectedManufacturers, setSelectedManufacturers] = useState<number[]>([]);

  const [name, setName] = useState('');
  const [parkId, setParkId] = useState<number | null>(null);
  const [type, setType] = useState('Steel');
  const [heightFt, setHeightFt] = useState('');
  const [speedMph, setSpeedMph] = useState('');
  const [durationSec, setDurationSec] = useState('');
  const [yearOpened, setYearOpened] = useState('');
  const [status, setStatus] = useState('Operating');

  useEffect(() => {
    loadDropdowns();
    if (isEdit) loadCoaster();
  }, []);

  async function loadDropdowns() {
    const [parksRes, mfgRes] = await Promise.all([
      supabase.from('parks').select('id, name').order('name'),
      supabase.from('manufacturers').select('id, name').order('name'),
    ]);
    if (parksRes.data) setParks(parksRes.data);
    if (mfgRes.data) setManufacturers(mfgRes.data);
  }

  async function loadCoaster() {
    setLoading(true);
    const { data, error } = await supabase
      .from('coasters')
      .select('*, coastermanufacturers(manufacturer_id)')
      .eq('id', id)
      .single();
    if (error) {
      window.alert('Error: ' + error.message);
    } else {
      setName(data.name ?? '');
      setParkId(data.park_id ?? null);
      setType(data.type ?? 'Steel');
      setHeightFt(data.height_ft != null ? String(data.height_ft) : '');
      setSpeedMph(data.speed_mph != null ? String(data.speed_mph) : '');
      setDurationSec(data.duration_sec != null ? String(data.duration_sec) : '');
      setYearOpened(data.year_opened != null ? String(data.year_opened) : '');
      setStatus(data.status ?? 'Operating');
      setSelectedManufacturers(
        (data.coastermanufacturers ?? []).map((r: { manufacturer_id: number }) => r.manufacturer_id)
      );
    }
    setLoading(false);
  }

  function toggleManufacturer(mfgId: number) {
    setSelectedManufacturers((prev) =>
      prev.includes(mfgId) ? prev.filter((x) => x !== mfgId) : [...prev, mfgId]
    );
  }

  async function handleSave() {
    if (!name.trim()) {
      window.alert('Coaster name is required.');
      return;
    }
    setSaving(true);

    const payload = {
      name: name.trim(),
      park_id: parkId,
      type,
      height_ft: heightFt ? parseFloat(heightFt) : null,
      speed_mph: speedMph ? parseFloat(speedMph) : null,
      duration_sec: durationSec ? parseInt(durationSec) : null,
      year_opened: yearOpened ? parseInt(yearOpened) : null,
      status,
    };

    // Single RPC call: all three steps (upsert coaster + delete old links + insert new links)
    // run inside one PostgreSQL transaction, so they commit or roll back together.
    // Isolation level: READ COMMITTED (PostgreSQL default) — sufficient for single-user access.
    const { error: rpcError } = await supabase.rpc('save_coaster', {
      p_id:               isEdit ? parseInt(id!) : null,
      p_name:             payload.name,
      p_park_id:          payload.park_id,
      p_type:             payload.type,
      p_height_ft:        payload.height_ft,
      p_speed_mph:        payload.speed_mph,
      p_duration_sec:     payload.duration_sec,
      p_year_opened:      payload.year_opened,
      p_status:           payload.status,
      p_manufacturer_ids: selectedManufacturers,
    });
    if (rpcError) {
      window.alert('Error: ' + rpcError.message);
      setSaving(false);
      return;
    }

    setSaving(false);
    router.back();
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>{isEdit ? 'Edit Coaster' : 'Add Coaster'}</Text>

      <Text style={styles.label}>Name *</Text>
      <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="e.g. Millennium Force" />

      {/* Park picker */}
      <Text style={styles.label}>Park</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
        {parks.map((p) => (
          <TouchableOpacity
            key={p.id}
            style={[styles.chip, parkId === p.id && styles.chipSelected]}
            onPress={() => setParkId(p.id)}>
            <Text style={[styles.chipText, parkId === p.id && styles.chipTextSelected]}>
              {p.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Type picker */}
      <Text style={styles.label}>Type</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
        {COASTER_TYPES.map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.chip, type === t && styles.chipSelected]}
            onPress={() => setType(t)}>
            <Text style={[styles.chipText, type === t && styles.chipTextSelected]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Text style={styles.label}>Height (ft)</Text>
      <TextInput style={styles.input} value={heightFt} onChangeText={setHeightFt} keyboardType="numeric" placeholder="e.g. 310" />

      <Text style={styles.label}>Speed (mph)</Text>
      <TextInput style={styles.input} value={speedMph} onChangeText={setSpeedMph} keyboardType="numeric" placeholder="e.g. 93" />

      <Text style={styles.label}>Duration (seconds)</Text>
      <TextInput style={styles.input} value={durationSec} onChangeText={setDurationSec} keyboardType="numeric" placeholder="e.g. 102" />

      <Text style={styles.label}>Year Opened</Text>
      <TextInput style={styles.input} value={yearOpened} onChangeText={setYearOpened} keyboardType="numeric" placeholder="e.g. 2000" />

      {/* Status picker */}
      <Text style={styles.label}>Status</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
        {STATUSES.map((s) => (
          <TouchableOpacity
            key={s}
            style={[styles.chip, status === s && styles.chipSelected]}
            onPress={() => setStatus(s)}>
            <Text style={[styles.chipText, status === s && styles.chipTextSelected]}>{s}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Manufacturer checkboxes — populated from DB */}
      <Text style={styles.label}>Manufacturers</Text>
      <View style={styles.checkboxGroup}>
        {manufacturers.map((m) => {
          const checked = selectedManufacturers.includes(m.id);
          return (
            <TouchableOpacity
              key={m.id}
              style={styles.checkboxRow}
              onPress={() => toggleManufacturer(m.id)}>
              <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                {checked && <Text style={styles.checkmark}>✓</Text>}
              </View>
              <Text style={styles.checkboxLabel}>{m.name}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity style={styles.saveButton} onPress={handleSave} disabled={saving}>
        <Text style={styles.saveButtonText}>{saving ? 'Saving…' : 'Save Coaster'}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.cancelButton} onPress={() => router.back()}>
        <Text style={styles.cancelButtonText}>Cancel</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  content: { padding: 20, paddingTop: 60, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 22, fontWeight: 'bold', color: '#1e293b', marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', color: '#475569', marginBottom: 6, marginTop: 14 },
  input: {
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#1e293b',
  },
  chipRow: { flexDirection: 'row', marginBottom: 4 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#e2e8f0',
    marginRight: 8,
  },
  chipSelected: { backgroundColor: '#2563eb' },
  chipText: { color: '#475569', fontWeight: '500' },
  chipTextSelected: { color: '#fff' },
  checkboxGroup: { gap: 10 },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#94a3b8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  checkmark: { color: '#fff', fontSize: 13, fontWeight: 'bold' },
  checkboxLabel: { fontSize: 15, color: '#1e293b' },
  saveButton: {
    backgroundColor: '#2563eb',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 28,
  },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  cancelButton: {
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  cancelButtonText: { color: '#64748b', fontSize: 15 },
});

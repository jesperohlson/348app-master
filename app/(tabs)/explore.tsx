import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '@/lib/supabase';

type Park = { id: number; name: string };
type CoasterRow = {
  id: number;
  name: string;
  type: string;
  status: string;
  height_ft: number;
  speed_mph: number;
  duration_sec: number;
  parks: { name: string } | null;
};

const ALL = 'All';
const STATUSES = [ALL, 'Operating', 'Closed', 'SBNO', 'Under Construction'];
const TYPES = [ALL, 'Steel', 'Wooden', 'Hybrid', 'Inverted', 'Launch', 'Other'];

export default function ReportScreen() {
  const [parks, setParks] = useState<Park[]>([]);
  const [selectedPark, setSelectedPark] = useState<number | null>(null);
  const [selectedType, setSelectedType] = useState(ALL);
  const [selectedStatus, setSelectedStatus] = useState(ALL);

  const [results, setResults] = useState<CoasterRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    supabase
      .from('parks')
      .select('id, name')
      .order('name')
      .then(({ data }) => {
        if (data) setParks(data);
      });
  }, []);

  async function runReport() {
    setLoading(true);
    setHasSearched(true);

    let query = supabase
      .from('coasters')
      .select('id, name, type, status, height_ft, speed_mph, duration_sec, parks:park_id(name)');

    if (selectedPark !== null) query = query.eq('park_id', selectedPark);
    if (selectedType !== ALL) query = query.eq('type', selectedType);
    if (selectedStatus !== ALL) query = query.eq('status', selectedStatus);

    const { data, error } = await query.order('name');
    if (error) {
      window.alert('Error: ' + error.message);
    } else {
      setResults(data as CoasterRow[]);
    }
    setLoading(false);
  }

  function avg(values: (number | null)[]): string {
    const nums = values.filter((v): v is number => v != null);
    if (nums.length === 0) return '—';
    return (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1);
  }

  const stats = {
    count: results.length,
    avgHeight: avg(results.map((r) => r.height_ft)),
    avgSpeed: avg(results.map((r) => r.speed_mph)),
    avgDuration: avg(results.map((r) => r.duration_sec)),
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Coaster Report</Text>

      <ScrollView style={styles.filtersScroll} contentContainerStyle={styles.filters}>
        {/* Park filter — populated from DB */}
        <Text style={styles.label}>Park</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <TouchableOpacity
            style={[styles.chip, selectedPark === null && styles.chipSelected]}
            onPress={() => setSelectedPark(null)}>
            <Text style={[styles.chipText, selectedPark === null && styles.chipTextSelected]}>
              All Parks
            </Text>
          </TouchableOpacity>
          {parks.map((p) => (
            <TouchableOpacity
              key={p.id}
              style={[styles.chip, selectedPark === p.id && styles.chipSelected]}
              onPress={() => setSelectedPark(p.id)}>
              <Text style={[styles.chipText, selectedPark === p.id && styles.chipTextSelected]}>
                {p.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Type filter */}
        <Text style={styles.label}>Type</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {TYPES.map((t) => (
            <TouchableOpacity
              key={t}
              style={[styles.chip, selectedType === t && styles.chipSelected]}
              onPress={() => setSelectedType(t)}>
              <Text style={[styles.chipText, selectedType === t && styles.chipTextSelected]}>
                {t}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Status filter */}
        <Text style={styles.label}>Status</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {STATUSES.map((s) => (
            <TouchableOpacity
              key={s}
              style={[styles.chip, selectedStatus === s && styles.chipSelected]}
              onPress={() => setSelectedStatus(s)}>
              <Text style={[styles.chipText, selectedStatus === s && styles.chipTextSelected]}>
                {s}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <TouchableOpacity style={styles.runButton} onPress={runReport}>
          <Text style={styles.runButtonText}>Generate Report</Text>
        </TouchableOpacity>
      </ScrollView>

      {loading && <ActivityIndicator style={{ marginTop: 20 }} size="large" color="#2563eb" />}

      {hasSearched && !loading && (
        <>
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{stats.count}</Text>
              <Text style={styles.statLabel}>Coasters</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{stats.avgHeight}</Text>
              <Text style={styles.statLabel}>Avg Height (ft)</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{stats.avgSpeed}</Text>
              <Text style={styles.statLabel}>Avg Speed (mph)</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{stats.avgDuration}</Text>
              <Text style={styles.statLabel}>Avg Duration (s)</Text>
            </View>
          </View>

          <FlatList
            data={results}
            keyExtractor={(item) => String(item.id)}
            renderItem={({ item }) => (
              <View style={styles.row}>
                <Text style={styles.rowName}>{item.name}</Text>
                <Text style={styles.rowDetail}>
                  {item.parks?.name ?? '—'} • {item.type ?? '—'} • {item.status}
                </Text>
                <Text style={styles.rowDetail}>
                  {item.height_ft ? `${item.height_ft} ft` : '—'} •{' '}
                  {item.speed_mph ? `${item.speed_mph} mph` : '—'} •{' '}
                  {item.duration_sec ? `${item.duration_sec}s` : '—'}
                </Text>
              </View>
            )}
            ListEmptyComponent={
              <Text style={styles.empty}>No coasters match the selected filters.</Text>
            }
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9', paddingTop: 60 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1e293b', paddingHorizontal: 16, marginBottom: 8 },
  filtersScroll: { maxHeight: 280 },
  filters: { paddingHorizontal: 16, paddingBottom: 8 },
  label: { fontSize: 13, fontWeight: '600', color: '#475569', marginTop: 10, marginBottom: 6 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#e2e8f0',
    marginRight: 8,
  },
  chipSelected: { backgroundColor: '#2563eb' },
  chipText: { color: '#475569', fontWeight: '500', fontSize: 13 },
  chipTextSelected: { color: '#fff' },
  runButton: {
    backgroundColor: '#16a34a',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 4,
  },
  runButtonText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#1e293b',
    paddingVertical: 14,
    marginBottom: 10,
  },
  statBox: { alignItems: 'center' },
  statValue: { color: '#fff', fontSize: 18, fontWeight: '800' },
  statLabel: { color: '#94a3b8', fontSize: 11, marginTop: 2 },
  row: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 8,
    padding: 12,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  rowName: { fontSize: 15, fontWeight: '700', color: '#1e293b', marginBottom: 2 },
  rowDetail: { fontSize: 12, color: '#64748b' },
  empty: { textAlign: 'center', color: '#94a3b8', marginTop: 30, fontSize: 14 },
});

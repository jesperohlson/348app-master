import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';
import { supabase } from '@/lib/supabase';

type Coaster = {
  id: number;
  name: string;
  type: string;
  status: string;
  height_ft: number;
  speed_mph: number;
  parks: { name: string } | null;
};

export default function CoastersScreen() {
  const [coasters, setCoasters] = useState<Coaster[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  async function fetchCoasters() {
    setLoading(true);
    const { data, error } = await supabase
      .from('coasters')
      .select('id, name, type, status, height_ft, speed_mph, parks:park_id(name)')
      .order('name');
    if (error) {
      window.alert('Error: ' + error.message);
    } else {
      setCoasters(data as unknown as Coaster[]);
    }
    setLoading(false);
  }

  useFocusEffect(
    useCallback(() => {
      fetchCoasters();
    }, [])
  );

  async function handleDelete(id: number, name: string) {
    if (!window.confirm(`Delete "${name}"?`)) return;
    const { error } = await supabase.from('coasters').delete().eq('id', id);
    if (error) {
      window.alert('Error: ' + error.message);
    } else {
      fetchCoasters();
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Rollercoasters</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push({ pathname: '/manage', params: {} })}>
          <Text style={styles.addButtonText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={coasters}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardInfo}>
              <Text style={styles.coasterName}>{item.name}</Text>
              <Text style={styles.coasterDetail}>
                {item.parks?.name ?? 'Unknown Park'} • {item.type ?? 'N/A'}
              </Text>
              <Text style={styles.coasterDetail}>
                {item.height_ft ? `${item.height_ft} ft` : '—'} •{' '}
                {item.speed_mph ? `${item.speed_mph} mph` : '—'} • {item.status}
              </Text>
            </View>
            <View style={styles.cardActions}>
              <TouchableOpacity
                style={styles.editButton}
                onPress={() =>
                  router.push({ pathname: '/manage', params: { id: item.id } })
                }>
                <Text style={styles.editButtonText}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => handleDelete(item.id, item.name)}>
                <Text style={styles.deleteButtonText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>No coasters yet. Tap + Add to create one.</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9', paddingTop: 60 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1e293b' },
  addButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addButtonText: { color: '#fff', fontWeight: '600' },
  card: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 10,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  cardInfo: { flex: 1 },
  coasterName: { fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 2 },
  coasterDetail: { fontSize: 13, color: '#64748b' },
  cardActions: { flexDirection: 'row', gap: 8 },
  editButton: {
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  editButtonText: { color: '#0369a1', fontWeight: '600', fontSize: 13 },
  deleteButton: {
    backgroundColor: '#fee2e2',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  deleteButtonText: { color: '#dc2626', fontWeight: '600', fontSize: 13 },
  empty: { textAlign: 'center', color: '#94a3b8', marginTop: 40, fontSize: 15 },
});

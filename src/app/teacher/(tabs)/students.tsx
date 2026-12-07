/**
 * ÖĞRENCİLER (/teacher/students)
 * Öğretmenin öğrenci listesi: ad / e-posta / sınıf / hedefe göre arama, öğrenci ekleme ve detaya gitme.
 */
import { useRouter } from 'expo-router';
import { Fragment, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Divider, InlineEmpty, QueryState } from '@/components/common';
import { StudentRow } from '@/components/teacher';
import { Button, Card, EmptyState, Screen, TextField } from '@/components/ui';
import { spacing, typography } from '@/constants/theme';
import { useStudents } from '@/hooks/useStudents';

/** Türkçe kurallarıyla (İ/i, I/ı) büyük/küçük harf farkını yok sayan arama anahtarı. */
const normalize = (s: string) => s.toLocaleLowerCase('tr-TR').trim();

export default function StudentsScreen() {
  const router = useRouter();
  const { data, isLoading, error, refetch, isRefetching } = useStudents();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = normalize(search);
    if (!data || !q) return data ?? [];
    return data.filter((s) => [s.fullName, s.email, s.grade, s.target].some((v) => normalize(v).includes(q)));
  }, [data, search]);

  const addStudent = () => router.push('/teacher/student-form');

  return (
    <Screen onRefresh={refetch} refreshing={isRefetching}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={typography.title}>Öğrenciler</Text>
          {data && <Text style={typography.caption}>{data.length ? `${data.length} öğrenci` : 'Henüz öğrencin yok'}</Text>}
        </View>
        {!!data?.length && <Button title="+ Ekle" onPress={addStudent} style={styles.addButton} />}
      </View>

      <QueryState isLoading={isLoading} error={!data ? error : null} onRetry={refetch} />

      {data && data.length === 0 && (
        <Card>
          <EmptyState
            icon="person-add-outline"
            title="İlk öğrencini ekle"
            description="Öğrencin önce uygulamaya Öğrenci olarak kayıt olmalı. Sonra onu kayıt olduğu e-posta adresiyle buradan ekleyebilirsin."
          />
          <Button title="Öğrenci Ekle" onPress={addStudent} />
        </Card>
      )}

      {data && data.length > 0 && (
        <>
          <TextField
            label="Ara"
            placeholder="Ad, e-posta, sınıf veya hedef"
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
            autoCorrect={false}
            clearButtonMode="while-editing"
          />
          <Card>
            {filtered.length === 0 && <InlineEmpty icon="search-outline" text={`"${search.trim()}" ile eşleşen öğrenci yok.`} />}
            {filtered.map((s, i) => (
              <Fragment key={s.id}>
                {i > 0 && <Divider />}
                <StudentRow student={s} onPress={() => router.push({ pathname: '/teacher/student/[id]', params: { id: s.id } })} />
              </Fragment>
            ))}
          </Card>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  headerText: { flex: 1, gap: 2 },
  addButton: { height: 42, paddingHorizontal: spacing.lg },
});

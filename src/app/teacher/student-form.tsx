/**
 * ÖĞRENCİ EKLE / DÜZENLE (/teacher/student-form)
 * - Parametresiz: yeni öğrenci ekler. Öğrenci önce uygulamaya "Öğrenci" rolüyle kayıt olmalıdır;
 *   öğretmen onu kayıtlı e-postasıyla bulur (veri tabanındaki add_student_by_email fonksiyonu).
 * - ?id=<öğrenci id>: mevcut öğrencinin sınıf ve hedef bilgisini düzenler.
 */
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FormMessage } from '@/components/auth';
import { QueryState } from '@/components/common';
import { SuggestionChips } from '@/components/teacher';
import { Avatar, Button, Card, Screen, TextField } from '@/components/ui';
import { spacing, typography } from '@/constants/theme';
import { useAddStudent, useStudents, useUpdateStudent } from '@/hooks/useStudents';
import { toTurkishMessage } from '@/services/errors';
import type { Student } from '@/types';

const GRADE_OPTIONS = ['9. Sınıf', '10. Sınıf', '11. Sınıf', '12. Sınıf', 'Mezun'] as const;
const TARGET_OPTIONS = ['YKS - Sayısal', 'YKS - Eşit Ağırlık', 'YKS - Sözel', 'YKS - Dil', 'LGS'] as const;

export default function StudentFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data, isLoading, error, refetch } = useStudents();

  if (!data) {
    return (
      <Screen edges={[]}>
        <QueryState isLoading={isLoading} error={error} onRetry={refetch} />
      </Screen>
    );
  }

  const student = id ? data.find((s) => s.id === id) : undefined;
  if (id && !student) {
    return (
      <Screen edges={[]}>
        <FormMessage type="error" text="Bu öğrenci listende bulunamadı. Listeden çıkarılmış olabilir." />
      </Screen>
    );
  }
  return <StudentForm student={student} existing={data} />;
}

function StudentForm({ student, existing }: { student?: Student; existing: Student[] }) {
  const router = useRouter();
  const isEdit = !!student;
  const addStudent = useAddStudent();
  const updateStudent = useUpdateStudent();

  const [email, setEmail] = useState('');
  const [grade, setGrade] = useState(student?.grade ?? '');
  const [target, setTarget] = useState(student?.target ?? '');
  const [emailError, setEmailError] = useState<string>();
  const [formError, setFormError] = useState<string | null>(null);

  const saving = addStudent.isPending || updateStudent.isPending;

  const handleSubmit = async () => {
    setFormError(null);
    setEmailError(undefined);

    if (!isEdit) {
      const normalized = email.trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(normalized)) return setEmailError('Geçerli bir e-posta adresi girin.');
      const duplicate = existing.find((s) => s.email.toLowerCase() === normalized);
      // Veri tabanı aynı öğrenciyi tekrar eklemeye izin verir (sınıf/hedefi günceller); burada açıkça uyarıyoruz.
      if (duplicate) return setEmailError(`${duplicate.fullName} zaten listende. Bilgilerini öğrenci sayfasından düzenleyebilirsin.`);
    }

    try {
      if (student) {
        await updateStudent.mutateAsync({ studentId: student.id, grade, target });
        router.back();
      } else {
        const newId = await addStudent.mutateAsync({ email, grade, target });
        // Form kapanır, yeni öğrencinin detay sayfası açılır.
        router.replace({ pathname: '/teacher/student/[id]', params: { id: newId } });
      }
    } catch (e) {
      setFormError(toTurkishMessage(e));
    }
  };

  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: isEdit ? 'Öğrenciyi Düzenle' : 'Öğrenci Ekle' }} />
      {student ? (
        <Card style={styles.studentCard}>
          <Avatar name={student.fullName} size={44} />
          <View style={styles.studentText}>
            <Text style={typography.subheading}>{student.fullName}</Text>
            <Text style={typography.caption}>{student.email}</Text>
          </View>
        </Card>
      ) : (
        <FormMessage
          type="info"
          text="Öğrencin önce DersTakip'e “Öğrenci” olarak kayıt olmalı. Sonra kayıt olduğu e-posta adresini buraya yaz."
        />
      )}

      {formError && <FormMessage type="error" text={formError} />}

      <Card style={styles.form}>
        {!isEdit && (
          <TextField
            label="Öğrencinin e-postası"
            placeholder="ogrenci@mail.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            value={email}
            onChangeText={setEmail}
            error={emailError}
          />
        )}

        <TextField label="Sınıf (isteğe bağlı)" placeholder="Örn: 12. Sınıf" value={grade} onChangeText={setGrade} />
        <SuggestionChips options={GRADE_OPTIONS} value={grade} onSelect={setGrade} />

        <TextField label="Hedef (isteğe bağlı)" placeholder="Örn: YKS - Sayısal" value={target} onChangeText={setTarget} />
        <SuggestionChips options={TARGET_OPTIONS} value={target} onSelect={setTarget} />
      </Card>

      <Button title={isEdit ? 'Kaydet' : 'Öğrenciyi Ekle'} onPress={handleSubmit} loading={saving} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  studentCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  studentText: { flex: 1, gap: 2 },
  form: { gap: spacing.lg },
});

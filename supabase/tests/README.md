# Veri tabanı güvenlik testleri

Şemanın (RLS kuralları, tetikleyiciler) doğru çalıştığını düz bir PostgreSQL 15+ üzerinde doğrular.
**Bu dosyaları Supabase projenizde çalıştırmayın**: test kullanıcıları ekler.

```bash
createdb derstakip_test
psql -d derstakip_test -f supabase/tests/00_auth_stub.sql
psql -d derstakip_test -f supabase/migrations/20261207000000_init.sql
psql -d derstakip_test -f supabase/tests/rls_test.sql   # her satır "GEÇTİ" olmalı, sonunda "TÜM TESTLER TAMAM"
psql -d derstakip_test -f supabase/migrations/20261208000000_exam_results.sql
psql -d derstakip_test -f supabase/tests/exam_test.sql  # deneme sistemi; sonunda "DENEME TESTLERİ TAMAM"
psql -d derstakip_test -f supabase/migrations/20261209000000_video_assignments.sql
psql -d derstakip_test -f supabase/tests/video_test.sql  # video ödevleri; sonunda "VİDEO TESTLERİ TAMAM"
dropdb derstakip_test
```

Sıra önemlidir: `exam_test.sql`, `rls_test.sql`'in oluşturduğu kullanıcıları ve denemeleri kullanır ve
deneme migration'ının mevcut kayıtları doğru dönüştürdüğünü de test eder.

PostgreSQL kurulu değilse aynı dosyalar [PGlite](https://pglite.dev) (Node içinde çalışan PostgreSQL) ile de
çalıştırılabilir: dosyaları sırayla tek bir PGlite örneğinde `exec` edin (`\set` satırlarını atlayarak).

```text
Son çalıştırma (PGlite 0.6, PostgreSQL 17): 63 kontrol geçti.
```

# Veri tabanı güvenlik testleri

Şemanın (RLS kuralları, tetikleyiciler) doğru çalıştığını düz bir PostgreSQL 15+ üzerinde doğrular.
**Bu dosyaları Supabase projenizde çalıştırmayın**: test kullanıcıları ekler.

```bash
createdb derstakip_test
psql -d derstakip_test -f supabase/tests/00_auth_stub.sql
psql -d derstakip_test -f supabase/migrations/20261207000000_init.sql
psql -d derstakip_test -f supabase/tests/rls_test.sql   # her satır "GEÇTİ" olmalı, sonunda "TÜM TESTLER TAMAM"
dropdb derstakip_test
```

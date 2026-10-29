package dbschema_test

import (
	"context"
	"database/sql"
	"testing"

	"github.com/stretchr/testify/require"
	"github.com/uptrace/bun"
	"github.com/uptrace/bun/dialect/sqlitedialect"
	"github.com/uptrace/bun/driver/sqliteshim"

	"github.com/lwmacct/260605-miniport/internal/infra/dbschema"
	"github.com/lwmacct/260605-miniport/internal/repository"
)

func TestEnsureCurrentInitializesEmptyDatabaseAndAcceptsCurrentSchema(t *testing.T) {
	ctx := t.Context()
	db := newSchemaTestDB(t)
	models, statements := currentSchema()
	fingerprint := schemaFingerprint(t, ctx, models, statements)

	require.NoError(t, dbschema.EnsureCurrent(ctx, db, fingerprint, models))
	require.NoError(t, dbschema.Apply(ctx, db, models, statements))
	require.NoError(t, dbschema.EnsureCurrent(ctx, db, fingerprint, models))
}

func TestEnsureCurrentRejectsChangedFingerprint(t *testing.T) {
	ctx := t.Context()
	db := newSchemaTestDB(t)
	models, statements := currentSchema()
	fingerprint := schemaFingerprint(t, ctx, models, statements)

	require.NoError(t, dbschema.EnsureCurrent(ctx, db, fingerprint, models))
	require.NoError(t, dbschema.Apply(ctx, db, models, statements))

	changed := append([]string{}, statements...)
	changed[len(changed)-1] = `CREATE INDEX IF NOT EXISTS idx_port_groups_fingerprint_changed ON port_groups(status)`
	err := dbschema.EnsureCurrent(ctx, db, schemaFingerprint(t, ctx, models, changed), models)
	require.ErrorIs(t, err, dbschema.ErrSchemaMismatch)
}

func TestEnsureCurrentRejectsLegacyDatabaseWithoutMetadata(t *testing.T) {
	ctx := t.Context()
	db := newSchemaTestDB(t)
	models, statements := currentSchema()
	fingerprint := schemaFingerprint(t, ctx, models, statements)
	_, err := db.ExecContext(ctx, `CREATE TABLE users (id text PRIMARY KEY)`)
	require.NoError(t, err)

	err = dbschema.EnsureCurrent(ctx, db, fingerprint, models)
	require.ErrorIs(t, err, dbschema.ErrSchemaMismatch)
	require.Contains(t, err.Error(), "database is not empty")
}

func TestEnsureCurrentRejectsUnexpectedTable(t *testing.T) {
	ctx := t.Context()
	db := newSchemaTestDB(t)
	models, statements := currentSchema()
	fingerprint := schemaFingerprint(t, ctx, models, statements)

	require.NoError(t, dbschema.EnsureCurrent(ctx, db, fingerprint, models))
	require.NoError(t, dbschema.Apply(ctx, db, models, statements))
	_, err := db.ExecContext(ctx, `CREATE TABLE legacy_users (id text PRIMARY KEY)`)
	require.NoError(t, err)

	err = dbschema.EnsureCurrent(ctx, db, fingerprint, models)
	require.ErrorIs(t, err, dbschema.ErrSchemaMismatch)
	require.Contains(t, err.Error(), `unexpected table "legacy_users"`)
}

func TestFingerprintChangesWithSchemaStatements(t *testing.T) {
	ctx := t.Context()
	models, statements := currentSchema()
	current := schemaFingerprint(t, ctx, models, statements)
	changed := append([]string{`CREATE INDEX IF NOT EXISTS idx_port_groups_fingerprint_change ON port_groups(status)`}, statements...)
	require.NotEqual(t, current, schemaFingerprint(t, ctx, models, changed))
	require.Equal(t, current, schemaFingerprint(t, ctx, models, statements))
}

func newSchemaTestDB(t *testing.T) *bun.DB {
	t.Helper()
	sqldb, err := sql.Open(sqliteshim.ShimName, ":memory:")
	require.NoError(t, err)
	db := bun.NewDB(sqldb, sqlitedialect.New())
	t.Cleanup(func() { require.NoError(t, db.Close()) })
	return db
}

func currentSchema() ([]any, []string) {
	models := append(repository.GithubSchema(), repository.PortsvcSchema()...)
	statements := append(repository.GithubIndexesSchema(), repository.PortsvcIndexesSchema()...)
	return models, statements
}

func schemaFingerprint(t *testing.T, ctx context.Context, models []any, statements []string) string {
	t.Helper()
	fingerprint, err := dbschema.Fingerprint(ctx, models, statements)
	require.NoError(t, err)
	return fingerprint
}
